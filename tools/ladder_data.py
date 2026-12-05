"""Shared helpers for the Ladder link checkers (stdlib only).

load_ladder() returns the Ladder rows exactly as the site builds them. It evaluates
src/js/ladder.js in Node (the same way build_site.py exports dist/data/ladder.json), and
falls back to a regex parser for the L(...), S(...) and C(...) calls when Node is missing.
Http is a small polite client: one request per second per host, a clear User-Agent, timeouts.
"""
import json
import os
import re
import ssl
import subprocess
import time
import urllib.error
import urllib.parse
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
USER_AGENT = 'ada-study-link-checker/1.0 (personal study site; <=1 request/second/host)'
MARKER = "LAD.forEach(p => { p.eff = eff(p); p.tier = tierOf(p); });"
EST = {'e': 900, 'm': 1300, 'M': 1500, 'h': 1750}


def _old_ladder(root):
    """The original 102-problem LeetCode ladder lives in src/original/nb.html as one JSON line."""
    txt = open(os.path.join(root, 'src', 'original', 'nb.html'), encoding='utf-8').read()
    m = re.search(r'^const LADDER = (\{.*\});\s*$', txt, re.M)
    if not m:
        raise RuntimeError('const LADDER = {...}; not found in src/original/nb.html')
    return json.loads(m.group(1))


def _load_with_node(root):
    js = open(os.path.join(root, 'src', 'js', 'ladder.js'), encoding='utf-8').read()
    if MARKER not in js:
        raise RuntimeError('marker line not found in ladder.js; update tools/ladder_data.py')
    head = js.split(MARKER)[0] + MARKER
    prog = ("global.window = global; global.LADDER = JSON.parse(process.env.OLD_LADDER);\n"
            + head + "\nconsole.log(JSON.stringify({ rows: LAD, tiers: TIERS.map(t => [t[0], t[1], t[2]]) }));\n})();\n")
    env = dict(os.environ, OLD_LADDER=json.dumps(_old_ladder(root)))
    res = subprocess.run(['node', '-e', prog], capture_output=True, text=True, env=env, timeout=60)
    if res.returncode != 0:
        raise RuntimeError('node failed: ' + res.stderr[-500:])
    out = json.loads(res.stdout)
    return out['rows'], out['tiers']


def _tt(slug):
    up = {'i', 'ii', 'iii', 'iv', 'v', 'bst', 'lru', 'dfs', 'bfs'}
    ws = []
    for w in slug.split('-'):
        w = w.upper() if w in up else re.sub(r'^(\d)sum$', r'\1Sum', w)
        ws.append(w[:1].upper() + w[1:] if w == w.lower() or w[:1].islower() else w)
    return ' '.join(ws)


def _unq(s):
    return s.replace("\\'", "'").replace('\\\\', '\\')


def _load_with_regex(root):
    """Fallback: handles the L/S/C call shapes used in ladder.js. Titles for L() are derived from the slug."""
    js = open(os.path.join(root, 'src', 'js', 'ladder.js'), encoding='utf-8').read()
    rows, seen = [], set()
    for topic, lst in _old_ladder(root).items():
        for p in lst:
            rows.append({'k': str(p['id']), 't': '%s. %s' % (p['id'], p['t']), 'src': 'LC', 'topic': topic,
                         'u': 'https://leetcode.com/problems/%s/' % p['s'], 'lc': p.get('r') or None,
                         'est': None if p.get('r') else 1250})
            seen.add(str(p['id']))
    q = r"'((?:[^'\\]|\\.)*)'"
    for m in re.finditer(r"\bL\((\d+), " + q + r", '(\w+)', " + q + r", '(\w)'(?:, (\d+))?\)", js):
        i, slug, topic, pat, d, lc = m.groups()
        if i in seen:
            continue
        seen.add(i)
        rows.append({'k': i, 't': '%s. %s' % (i, _tt(slug)), 'src': 'LC', 'topic': topic, 'pat': _unq(pat),
                     'u': 'https://leetcode.com/problems/%s/' % slug, 'lc': int(lc) if lc else None,
                     'est': None if lc else EST[d]})
    for m in re.finditer(r"\bS\((\d+), " + q + r", '(\w+)', " + q + r", (\d+)\)", js):
        i, t, topic, pat, est = m.groups()
        if 'cses:' + i in seen:
            continue
        seen.add('cses:' + i)
        rows.append({'k': 'cses:' + i, 't': 'CSES ' + _unq(t), 'src': 'CSES', 'topic': topic, 'pat': _unq(pat),
                     'u': 'https://cses.fi/problemset/task/' + i, 'est': int(est)})
    for m in re.finditer(r"\bC\('(\d+[A-Z]\d?)', " + q + r", '(\w+)', " + q + r", (\d+)", js):
        i, t, topic, pat, cf = m.groups()
        if 'cf:' + i in seen:
            continue
        seen.add('cf:' + i)
        mm = re.match(r'^(\d+)([A-Z]\d?)$', i)
        rows.append({'k': 'cf:' + i, 't': 'CF %s %s' % (i, _unq(t)), 'src': 'CF', 'topic': topic, 'pat': _unq(pat),
                     'u': 'https://codeforces.com/problemset/problem/%s/%s' % mm.groups(), 'cf': int(cf)})
    return rows, None


def load_ladder(root=ROOT, prefer_node=True):
    """Returns (rows, tiers, how). tiers is None for the regex fallback."""
    if prefer_node:
        try:
            rows, tiers = _load_with_node(root)
            return rows, tiers, 'node'
        except (OSError, RuntimeError, subprocess.SubprocessError, ValueError) as e:
            print('note: node evaluation failed (%s); using the regex parser' % e)
    rows, tiers = _load_with_regex(root)
    return rows, tiers, 'regex'


def norm(s):
    """Loose comparison key for titles: lower case, alphanumerics only, curly quotes folded."""
    s = (s or '').replace('’', "'").replace('&#39;', "'").replace('&amp;', '&').replace('&quot;', '"')
    return re.sub(r'[^a-z0-9]+', '', s.lower())


def ssl_context():
    """Certificate verification stays ON. Some python.org installs ship no CA bundle (every https call then
    fails with CERTIFICATE_VERIFY_FAILED), so fall back to the operating system's bundle when the default is empty."""
    ctx = ssl.create_default_context()
    if ctx.cert_store_stats().get('x509_ca', 0) or ctx.cert_store_stats().get('x509', 0):
        return ctx
    for cafile in (os.environ.get('SSL_CERT_FILE'), '/etc/ssl/cert.pem', '/etc/ssl/certs/ca-certificates.crt',
                   '/etc/pki/tls/certs/ca-bundle.crt'):
        if cafile and os.path.exists(cafile):
            return ssl.create_default_context(cafile=cafile)
    return ctx


class Http:
    """One request per second per host, timeouts, a clear User-Agent."""

    def __init__(self, delay=1.1, timeout=30):
        self.delay, self.timeout, self.last = delay, timeout, {}
        self.ctx = ssl_context()

    def request(self, url, data=None, headers=None):
        host = urllib.parse.urlsplit(url).netloc
        wait = self.last.get(host, 0) + self.delay - time.time()
        if wait > 0:
            time.sleep(wait)
        h = {'User-Agent': USER_AGENT, 'Accept-Language': 'en'}
        h.update(headers or {})
        req = urllib.request.Request(url, data=data, headers=h)
        try:
            with urllib.request.urlopen(req, timeout=self.timeout, context=self.ctx) as r:
                return r.status, r.read().decode('utf-8', 'replace')
        except urllib.error.HTTPError as e:
            return e.code, e.read().decode('utf-8', 'replace')
        finally:
            self.last[host] = time.time()


def load_report(path):
    try:
        return json.load(open(path, encoding='utf-8'))
    except (OSError, ValueError):
        return {}


def save_report(path, report):
    os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True)
    tmp = path + '.tmp'
    with open(tmp, 'w', encoding='utf-8') as f:
        json.dump(report, f, indent=1, ensure_ascii=False, sort_keys=True)
    os.replace(tmp, path)
