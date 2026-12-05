#!/usr/bin/env python3
"""Check every CSES and LeetCode link on the Ladder (stdlib only).

CSES : GET the task page; it must return 200 and its <title> ("CSES - <name>") must match the row's title.
LeetCode : the public GraphQL endpoint (https://leetcode.com/graphql, question(titleSlug)) must return
           a question whose frontend id equals the row's id and whose slug equals the URL slug.
           LeetCode pages themselves answer 403 to scripts, so the problem pages are NOT fetched.
           If GraphQL is blocked the row is recorded as 'blocked', never guessed.
LC ratings (optional, --lc-ratings) : compared with the public zerotrac dataset of contest ratings.

Polite: <= 1 request per second per host, clear User-Agent, timeouts. Resumable: the JSON report is
rewritten after every request; a rerun skips rows already decided and retries 'error'/'blocked'.

  python3 tools/check_links.py                      # check everything, resume from the report
  python3 tools/check_links.py --only cses          # or: --only lc
  python3 tools/check_links.py --recheck            # ignore the saved report
  python3 tools/check_links.py --report PATH --repo PATH --limit N
"""
import argparse
import json
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ladder_data import ROOT, Http, load_ladder, load_report, norm, save_report  # noqa: E402

DECIDED = {'ok', 'wrong_title', 'not_found', 'wrong_id', 'wrong_slug'}
GQL = 'https://leetcode.com/graphql'
Q = 'query q($titleSlug: String!){ question(titleSlug:$titleSlug){ questionFrontendId title titleSlug difficulty } }'
RATINGS = 'https://zerotrac.github.io/leetcode_problem_rating/data.json'


def html_unescape(s):
    import html
    return html.unescape(s)


def check_cses(http, row):
    code, body = http.request(row['u'])
    exp = re.sub(r'^CSES ', '', row['t'])
    if code == 404:
        return {'status': 'not_found', 'http': code, 'expected': exp}
    if code != 200:
        return {'status': 'error', 'http': code, 'expected': exp}
    m = re.search(r'<title>\s*CSES - (.*?)\s*</title>', body, re.S)
    got = html_unescape(m.group(1)) if m else None
    if got is None or got == '404':
        return {'status': 'not_found' if got == '404' else 'error', 'http': code, 'expected': exp, 'title': got}
    return {'status': 'ok' if norm(got) == norm(exp) else 'wrong_title', 'http': code, 'expected': exp, 'title': got}


def check_lc(http, row):
    slug = re.search(r'/problems/([^/]+)/', row['u']).group(1)
    code, body = http.request(GQL, data=json.dumps({'query': Q, 'variables': {'titleSlug': slug}}).encode(),
                              headers={'Content-Type': 'application/json', 'Referer': 'https://leetcode.com/'})
    if code in (403, 429, 503) or not body.lstrip().startswith('{'):
        return {'status': 'blocked', 'http': code, 'slug': slug}
    try:
        data = json.loads(body)
    except ValueError:
        return {'status': 'blocked', 'http': code, 'slug': slug}
    q = (data.get('data') or {}).get('question')
    if not q:
        return {'status': 'not_found', 'http': code, 'slug': slug, 'detail': str(data.get('errors'))[:200]}
    rid = row['k']
    res = {'http': code, 'slug': slug, 'frontend_id': q['questionFrontendId'], 'title': q['title'],
           'difficulty': q['difficulty'], 'api_slug': q['titleSlug']}
    if q['questionFrontendId'] != rid:
        res['status'] = 'wrong_id'
    elif q['titleSlug'] != slug:
        res['status'] = 'wrong_slug'
    else:
        res['status'] = 'ok'
        want = re.sub(r'^\d+\.\s*', '', row['t'])
        if norm(want) != norm(q['title']):
            res['title_note'] = 'row title %r differs from LeetCode title %r' % (want, q['title'])
    return res


def check_lc_ratings(http, rows, report):
    """Compare lc ratings on the rows with the zerotrac contest-rating dataset (informational)."""
    code, body = http.request(RATINGS)
    if code != 200:
        print('zerotrac ratings unavailable (HTTP %s); skipped' % code)
        return
    by_id = {str(d['ID']): d for d in json.loads(body)}
    out = {}
    for r in rows:
        if r['src'] != 'LC':
            continue
        z = by_id.get(r['k'])
        zr = round(z['Rating']) if z else None
        out[r['k']] = {'ladder_lc': r.get('lc'), 'zerotrac': zr}
    report['lc_ratings'] = out


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--repo', default=ROOT)
    ap.add_argument('--report', default=os.path.join(ROOT, 'tools', 'reports', 'link-check.json'))
    ap.add_argument('--only', choices=['cses', 'lc'])
    ap.add_argument('--recheck', action='store_true')
    ap.add_argument('--limit', type=int, default=0, help='stop after N requests (for a trial run)')
    ap.add_argument('--lc-ratings', action='store_true', help='also compare lc ratings with the zerotrac dataset')
    a = ap.parse_args()

    rows, _, how = load_ladder(a.repo)
    print('loaded %d rows (%s)' % (len(rows), how))
    report = {} if a.recheck else load_report(a.report)
    report.setdefault('results', {})
    http, n = Http(), 0
    todo = [r for r in rows if (r['src'] == 'CSES' and a.only in (None, 'cses')) or (r['src'] == 'LC' and a.only in (None, 'lc'))]
    for r in todo:
        if report['results'].get(r['k'], {}).get('status') in DECIDED and report['results'][r['k']].get('url') == r['u'] and report['results'][r['k']].get('title_in_ladder') == r['t']:
            continue
        if a.limit and n >= a.limit:
            break
        try:
            res = check_cses(http, r) if r['src'] == 'CSES' else check_lc(http, r)
        except Exception as e:  # network error, timeout: retried on the next run
            res = {'status': 'error', 'detail': '%s: %s' % (type(e).__name__, e)}
        res.update({'url': r['u'], 'src': r['src'], 'title_in_ladder': r['t']})
        report['results'][r['k']] = res
        n += 1
        save_report(a.report, report)
        if res['status'] != 'ok':
            print('%-8s %-10s %s -> %s' % (res['status'], r['k'], r['t'], {k: v for k, v in res.items() if k in ('title', 'frontend_id', 'api_slug', 'http', 'detail')}))
    if a.lc_ratings:
        check_lc_ratings(http, rows, report)
    counts = {}
    for k, v in report['results'].items():
        key = (v['src'], v['status'])
        counts[key] = counts.get(key, 0) + 1
    report['counts'] = {'%s/%s' % k: v for k, v in sorted(counts.items())}
    report['rows_total'] = {s: sum(1 for r in rows if r['src'] == s) for s in ('LC', 'CSES')}
    save_report(a.report, report)
    print('requests made this run: %d' % n)
    for k, v in sorted(report['counts'].items()):
        print('  %-24s %d' % (k, v))
    print('report: %s' % a.report)
    bad = [v for v in report['results'].values() if v['status'] != 'ok']
    return 1 if bad else 0


if __name__ == '__main__':
    sys.exit(main())
