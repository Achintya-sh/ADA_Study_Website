#!/usr/bin/env python3
"""Verify every Codeforces row on the Ladder against the official API (stdlib only).

Source of truth: https://codeforces.com/api/problemset.problems (structured JSON, so the old
"rating follows tags in the HTML list" parsing mistake cannot happen). For each C(...) row it checks
  * the problem exists (contestId + index),
  * the row title equals the official name,
  * the row rating equals the official rating (rows with no official rating are reported 'unrated'),
  * (informational) the row's pattern text against the official tags.
It cannot verify the hand-written hints/tricks (the 'h' and 'v' fields); those are listed as unverified.

One API request in total (cached on disk with --cache so reruns make none). Resumable by design:
the report is rewritten at the end and the cache avoids refetching.

  python3 tools/verify_cf.py
  python3 tools/verify_cf.py --refresh          # refetch the API instead of the cache
  python3 tools/verify_cf.py --report PATH --repo PATH --cache PATH
"""
import argparse
import json
import os
import re
import sys
import tempfile

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ladder_data import ROOT, Http, load_ladder, norm, save_report  # noqa: E402

API = 'https://codeforces.com/api/problemset.problems'


def fetch(cache, refresh):
    if not refresh and os.path.exists(cache):
        return json.load(open(cache, encoding='utf-8')), 'cache'
    code, body = Http().request(API)
    if code != 200:
        raise SystemExit('Codeforces API answered HTTP %s' % code)
    data = json.loads(body)
    if data.get('status') != 'OK':
        raise SystemExit('Codeforces API status: %s' % data.get('comment'))
    json.dump(data, open(cache, 'w', encoding='utf-8'))
    return data, 'network'


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--repo', default=ROOT)
    ap.add_argument('--report', default=os.path.join(ROOT, 'tools', 'reports', 'verify-cf.json'))
    ap.add_argument('--cache', default=os.path.join(tempfile.gettempdir(), 'ada_cf_problemset.json'))
    ap.add_argument('--refresh', action='store_true')
    a = ap.parse_args()

    rows, _, how = load_ladder(a.repo)
    cf_rows = [r for r in rows if r['src'] == 'CF']
    data, where = fetch(a.cache, a.refresh)
    probs = {'%s%s' % (p['contestId'], p['index']): p for p in data['result']['problems'] if 'contestId' in p}
    print('loaded %d rows (%s), %d CF rows; API data from %s (%d problems)' % (len(rows), how, len(cf_rows), where, len(probs)))
    results, counts = {}, {}
    for r in cf_rows:
        pid = r['k'][3:]
        res = {'title_in_ladder': r['t'], 'rating_in_ladder': r.get('cf'), 'has_hint': bool(r.get('h') or r.get('v'))}
        p = probs.get(pid)
        if not p:
            res['status'] = 'not_found'
        else:
            res.update({'api_name': p['name'], 'api_rating': p.get('rating'), 'api_tags': p.get('tags', [])})
            want = re.sub(r'^CF \S+ ', '', r['t'])
            issues = []
            if norm(want) != norm(p['name']):
                issues.append('title')
            if p.get('rating') is None:
                issues.append('unrated')
            elif p['rating'] != r.get('cf'):
                issues.append('rating')
            res['status'] = 'ok' if not issues else '+'.join(issues)
            tags = {t.lower() for t in p.get('tags', [])}
            words = {w.strip().lower() for w in re.split(r'/|\+|,', r.get('pat', '')) if w.strip()}
            res['tags_not_in_pattern_text'] = sorted(tags - words)[:6] if not (tags & words) else []
        results[pid] = res
        counts[res['status']] = counts.get(res['status'], 0) + 1
        if res['status'] != 'ok':
            print('%-12s %-9s %s ladder=%s api=%s %s' % (res['status'], pid, r['t'], r.get('cf'), res.get('api_rating'), res.get('api_name', '')))
    report = {'source': API, 'api_data_from': where, 'rows_checked': len(cf_rows), 'counts': counts, 'results': results,
              'hints_unverifiable': sorted(k for k, v in results.items() if v['has_hint'])}
    save_report(a.report, report)
    print('counts:', counts)
    print('rows with a hand-written hint/trick (not verifiable by API): %d' % len(report['hints_unverifiable']))
    print('report: %s' % a.report)
    return 0 if set(counts) <= {'ok'} else 1


if __name__ == '__main__':
    sys.exit(main())
