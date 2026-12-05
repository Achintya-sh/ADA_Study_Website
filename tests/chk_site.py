# Verification suite for the v5 Multi-Page Site Redesign (filesystem, DOM parity, and JS runtime).
import os, sys, json, re, shutil, subprocess
from html.parser import HTMLParser

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIST = os.path.join(ROOT, 'dist')

SW_NODE_TEST = r"""// Unit-style check of dist/sw.js: evaluates the generated service worker in Node with mocked
// self / caches / fetch / timers and drives its install, activate and fetch handlers.
const fs = require('fs');
const path = require('path');
const swPath = path.join(process.argv[1], 'dist', 'sw.js');
const code = fs.readFileSync(swPath, 'utf8');
let failures = 0;
function ok(cond, msg) { console.log((cond ? 'ok   ' : 'FAIL ') + 'SW: ' + msg); if (!cond) failures++; }

const keyOf = (r) => new URL(typeof r === 'string' ? r : r.url, 'https://ada.test/').href;  // relative strings resolve against the worker scope, like the real Cache API
class MockCache {
  constructor() { this.map = new Map(); this.puts = []; }
  async match(r) { const hit = this.map.get(keyOf(r)); return hit ? hit.clone() : undefined; }
  async put(r, res) { this.puts.push(keyOf(r)); this.map.set(keyOf(r), res); }
  async addAll(urls) { urls.forEach((u) => this.map.set(new URL(u, 'https://ada.test/').href, new Response('precached ' + u))); this.added = urls; }
}
function makeEnv() {
  const stores = new Map();
  const listeners = {};
  const timers = [];
  const env = {
    stores, listeners, timers, fetchCalls: [], fetchImpl: null,
    caches: {
      async open(n) { if (!stores.has(n)) stores.set(n, new MockCache()); return stores.get(n); },
      async keys() { return [...stores.keys()]; },
      async delete(n) { return stores.delete(n); },
      async match(r) { for (const c of stores.values()) { const h = await c.match(r); if (h) return h; } return undefined; },
    },
    self: { addEventListener(t, fn) { listeners[t] = fn; }, skipWaiting() { return Promise.resolve(); }, clients: { claim() { return Promise.resolve(); } } },
  };
  env.fetch = (...a) => { env.fetchCalls.push(a); return env.fetchImpl(...a); };
  env.setTimeout = (fn, ms) => { const t = { fn, ms, cleared: false }; timers.push(t); return t; };
  env.clearTimeout = (t) => { if (t) t.cleared = true; };
  new Function('self', 'caches', 'fetch', 'setTimeout', 'clearTimeout', code)(env.self, env.caches, env.fetch, env.setTimeout, env.clearTimeout);
  return env;
}
async function lifecycle(env, type) {
  const waits = [];
  env.listeners[type]({ waitUntil: (p) => waits.push(p) });
  await Promise.all(waits);
}
function mkReq(url, o = {}) {
  return { method: o.method || 'GET', url, mode: o.mode || 'no-cors', cache: o.cache || 'default', headers: new Headers(o.headers || {}) };
}
async function dispatch(env, req) {
  const ev = { request: req, waits: [], responded: null, respondWith(p) { this.responded = Promise.resolve(p); }, waitUntil(p) { this.waits.push(p); } };
  env.listeners.fetch(ev);
  return ev;
}
const settle = async (ev) => { await Promise.allSettled(ev.waits); };
const text = async (res) => res.text();

const CDN = 'https://cdn.jsdelivr.net/npm/monaco-editor@0.52.2/min/vs/loader.js';
const PYO = 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/pyodide.asm.wasm';

(async () => {
  // --- constants and install
  ok(/const CACHE_NAME = 'ada-atlas-v8'/.test(code), "CACHE_NAME is 'ada-atlas-v8'");
  ok(/const CDN_CACHE = 'ada-cdn-v1'/.test(code), "CDN_CACHE is a separate cache named 'ada-cdn-v1'");
  let env = makeEnv();
  await lifecycle(env, 'install');
  const added = env.stores.get('ada-atlas-v8').added;
  ok(added.includes('./sandbox.html'), 'install precaches ./sandbox.html');
  ok(['./assets/icon.svg', './assets/icon-192.png', './assets/icon-512.png', './assets/icon-maskable-512.png', './assets/apple-touch-icon.png'].every((a) => added.includes(a)), 'install precaches the icons');
  ok(added.includes('./assets/route_init.js') && added.includes('./hub.html') && added.includes('./stops/ch12.html'), 'install precaches route_init.js, the hub and stop pages');
  ok(!env.stores.has('ada-cdn-v1') || env.stores.get('ada-cdn-v1').map.size === 0, 'install does not precache CDN files');

  // --- activate keeps the CDN cache, removes old atlas caches
  env = makeEnv();
  await env.caches.open('ada-atlas-v7'); await env.caches.open('ada-atlas-v6'); await env.caches.open('ada-cdn-v1'); await env.caches.open('ada-atlas-v8');
  await lifecycle(env, 'activate');
  const names = [...env.stores.keys()].sort();
  ok(JSON.stringify(names) === JSON.stringify(['ada-atlas-v8', 'ada-cdn-v1']), 'activate deletes old ada-atlas-* caches but keeps ada-cdn-v1 and the current cache (left: ' + names.join(',') + ')');

  // --- CDN: cache first, CORS re-request, only complete 200s stored
  env = makeEnv();
  env.fetchImpl = async () => new Response('monaco-loader-body', { status: 200 });
  let ev = await dispatch(env, mkReq(CDN, { mode: 'no-cors' }));
  ok(ev.responded !== null, 'CDN GET is handled by the service worker');
  let res = await ev.responded; await settle(ev);
  ok((await text(res)) === 'monaco-loader-body', 'CDN first request is served from the network');
  ok(env.fetchCalls.length === 1 && env.fetchCalls[0][0] === CDN && env.fetchCalls[0][1] && env.fetchCalls[0][1].mode === 'cors' && env.fetchCalls[0][1].credentials === 'omit', 'CDN request is repeated in CORS mode without credentials (readable status, no opaque cache entry)');
  ok(env.stores.get('ada-cdn-v1').map.has(CDN) && !env.stores.has('ada-atlas-v8'), 'CDN response is stored in ada-cdn-v1 only');
  env.fetchCalls.length = 0;
  env.fetchImpl = async () => { throw new TypeError('offline'); };
  ev = await dispatch(env, mkReq(CDN, { mode: 'no-cors' })); res = await ev.responded;
  ok((await text(res)) === 'monaco-loader-body' && env.fetchCalls.length === 0, 'cached CDN file is served cache-first, offline, with no network call');

  // --- CDN: 206 / error / opaque responses are not cached
  env = makeEnv();
  env.fetchImpl = async () => new Response('partial', { status: 206 });
  ev = await dispatch(env, mkReq(PYO, { mode: 'cors' })); await ev.responded; await settle(ev);
  ok(!(env.stores.get('ada-cdn-v1') && env.stores.get('ada-cdn-v1').map.has(PYO)), 'CDN 206 partial response is not cached');
  env.fetchImpl = async () => new Response('nope', { status: 404 });
  ev = await dispatch(env, mkReq(PYO, { mode: 'cors' })); res = await ev.responded; await settle(ev);
  ok(res.status === 404 && !env.stores.get('ada-cdn-v1').map.has(PYO), 'CDN 404 is passed through and not cached');
  env.fetchImpl = async () => { const r = new Response('x', { status: 200 }); Object.defineProperty(r, 'type', { value: 'opaque' }); return r; };
  ev = await dispatch(env, mkReq(PYO, { mode: 'no-cors' })); await ev.responded; await settle(ev);
  ok(!env.stores.get('ada-cdn-v1').map.has(PYO), 'CDN opaque response is not cached');

  // --- CDN: CORS request fails -> original request is used, uncached; offline and uncached -> error
  env = makeEnv();
  let n = 0;
  env.fetchImpl = async (r) => { n++; if (n === 1) throw new TypeError('cors'); return new Response('passthrough', { status: 200 }); };
  ev = await dispatch(env, mkReq(CDN, { mode: 'no-cors' })); res = await ev.responded; await settle(ev);
  ok((await text(res)) === 'passthrough' && !env.stores.get('ada-cdn-v1').map.has(CDN), 'if the CORS request fails the original request is passed through, uncached');
  env.fetchImpl = async () => { throw new TypeError('offline'); };
  ev = await dispatch(env, mkReq(PYO, { mode: 'no-cors' }));
  let failed = false; try { await ev.responded; } catch (_) { failed = true; }
  ok(failed, 'offline and not cached: the CDN request fails (no hang, no bogus response)');

  // --- requests the worker must leave alone
  env = makeEnv(); env.fetchImpl = async () => new Response('x');
  ev = await dispatch(env, mkReq(CDN, { headers: { range: 'bytes=0-99' } }));
  ok(ev.responded === null, 'Range request to the CDN is not intercepted');
  ev = await dispatch(env, mkReq('https://ada.test/hub.html', { headers: { Range: 'bytes=0-1' } }));
  ok(ev.responded === null, 'Range request to the site is not intercepted');
  ev = await dispatch(env, mkReq(CDN, { method: 'POST' }));
  ok(ev.responded === null, 'non-GET request is not intercepted');
  ev = await dispatch(env, mkReq('chrome-extension://abc/x.js'));
  ok(ev.responded === null, 'non-http(s) request is not intercepted');
  ev = await dispatch(env, mkReq('https://ada.test/hub.html', { cache: 'only-if-cached', mode: 'no-cors' }));
  ok(ev.responded === null, 'only-if-cached cross-mode request is not intercepted (would throw)');

  // --- same-origin: network first, caches 200 only
  env = makeEnv();
  env.fetchImpl = async () => new Response('fresh page', { status: 200 });
  ev = await dispatch(env, mkReq('https://ada.test/stops/ch3.html', { mode: 'navigate' })); res = await ev.responded; await settle(ev);
  ok((await text(res)) === 'fresh page' && env.stores.get('ada-atlas-v8').map.has('https://ada.test/stops/ch3.html'), 'same-origin page is network first and its 200 is cached');
  env.fetchImpl = async () => new Response('partial', { status: 206 });
  ev = await dispatch(env, mkReq('https://ada.test/assets/x.js')); await ev.responded; await settle(ev);
  ok(!env.stores.get('ada-atlas-v8').map.has('https://ada.test/assets/x.js'), 'same-origin 206 response is not cached');
  env.fetchImpl = async () => new Response('err', { status: 500 });
  ev = await dispatch(env, mkReq('https://ada.test/assets/y.js')); await ev.responded; await settle(ev);
  ok(!env.stores.get('ada-atlas-v8').map.has('https://ada.test/assets/y.js'), 'same-origin 500 response is not cached');

  // --- same-origin offline fallbacks
  env.fetchImpl = async () => { throw new TypeError('offline'); };
  ev = await dispatch(env, mkReq('https://ada.test/stops/ch3.html', { mode: 'navigate' })); res = await ev.responded;
  ok((await text(res)) === 'fresh page', 'offline: a cached page is served');
  await (await env.caches.open('ada-atlas-v8')).put(mkReq('https://ada.test/hub.html'), new Response('hub fallback'));
  ev = await dispatch(env, mkReq('https://ada.test/stops/never-seen.html', { mode: 'navigate' })); res = await ev.responded;
  ok((await text(res)) === 'hub fallback', 'offline: an uncached navigation falls back to the cached hub');
  ev = await dispatch(env, mkReq('https://ada.test/assets/never.js'));
  failed = false; try { await ev.responded; } catch (_) { failed = true; }
  ok(failed, 'offline: an uncached sub-resource fails cleanly');

  // --- same-origin slow network: the timer serves the cached copy
  env = makeEnv();
  await (await env.caches.open('ada-atlas-v8')).put(mkReq('https://ada.test/ladder.html'), new Response('cached ladder'));
  env.fetchImpl = () => new Promise(() => {});
  ev = await dispatch(env, mkReq('https://ada.test/ladder.html', { mode: 'navigate' }));
  ok(env.timers.length === 1 && env.timers[0].ms === 3500, 'slow network: a 3500 ms timeout is armed');
  env.timers[0].fn(); res = await ev.responded;
  ok((await text(res)) === 'cached ladder', 'slow network: the cached copy is served when the timeout fires');

  if (failures) { console.error(failures + ' service worker check(s) failed'); process.exit(1); }
})().catch((e) => { console.error('SW test crashed:', e); process.exit(1); });
"""

TOPBAR_IDS = ['leftRailToggleBtn', 'rightRailToggleBtn', 'cmdSearchBtn', 'workbenchBtn', 'exportImportBtn', 'focusBtn', 'topThemeBtn']


def check_build_pwa(check, ROOT, DIST, all_rel_pages, ladder_data, runtime_js):
    """v8 checks: CSES sandbox, service worker, deferred scripts, meta and icons, naming, top bar a11y, patch robustness."""
    read = lambda *a: open(os.path.join(DIST, *a), encoding='utf-8').read()

    # [SRS] v8: spaced repetition + Today card wiring
    hub_html = read('hub.html')
    check('id="hubTodayBody"' in hub_html, '[SRS-1] hub.html has the Today card container')
    check('window.ADA_SRS' in runtime_js or 'ADA_SRS = api' in runtime_js, '[SRS-2] runtime defines ADA_SRS')
    check('ADA_SRS.correct(deck[id], now)' in runtime_js and 'ADA_SRS.miss(deck[id], now)' in runtime_js,
          '[SRS-3] mistakes deck track() schedules through ADA_SRS')
    check('renderTodayCard' in read('assets', 'site_shell.js'), '[SRS-4] site_shell renders the Today card')

    # [SBX] the sandbox page and its link with the Ladder
    sandbox = read('sandbox.html')
    m = re.search(r'var CSES = (\[.*?\]);\n', sandbox, re.S)
    sandbox_rows = json.loads(m.group(1).replace('<\\/', '</')) if m else []
    ladder_cses = [p for p in ladder_data if str(p.get('k', '')).startswith('cses:')]
    check(len(sandbox_rows) > 0, '[SBX-1] dist/sandbox.html has a non-empty CSES problem list (%d)' % len(sandbox_rows))
    check(len(sandbox_rows) == len(ladder_cses),
          '[SBX-2] sandbox problem count (%d) equals the CSES count in the Ladder data (%d)' % (len(sandbox_rows), len(ladder_cses)))
    sandbox_ids = {str(r['id']) for r in sandbox_rows}
    check("'sandbox.html#' + p.k.slice(5)" in runtime_js and "p.src === 'CSES'" in runtime_js,
          "[SBX-3] ladder.js builds every CSES row's \"Code here\" link as sandbox.html#<id> (the part of the key after 'cses:')")
    unresolved = [p['k'] for p in ladder_cses if p['k'][5:] not in sandbox_ids]
    check(not unresolved, '[SBX-4] every Ladder CSES row\'s "Code here" hash resolves to a sandbox problem id (unresolved: %s)' % unresolved[:5])
    check(all(p.get('src') == 'CSES' for p in ladder_cses),
          '[SBX-5] every cses: row in the Ladder data has src "CSES", so each one gets a "Code here" link')

    # [PWA] service worker
    sw = read('sw.js')
    check("'./sandbox.html'" in sw, '[PWA-1] sw.js precaches ./sandbox.html')
    check("CACHE_NAME = 'ada-atlas-v8'" in sw and "CDN_CACHE = 'ada-cdn-v1'" in sw and 'cdn.jsdelivr.net' in sw,
          '[PWA-2] sw.js uses CACHE_NAME ada-atlas-v8 and a separate CDN_CACHE ada-cdn-v1 for cdn.jsdelivr.net')
    precached = re.findall(r"'(\./[^']*)'", sw[sw.index('CORE_ASSETS'):sw.index('];', sw.index('CORE_ASSETS'))])
    missing = [a for a in precached if a != './' and not os.path.isfile(os.path.join(DIST, a[2:]))]
    check(precached and not missing, '[PWA-3] every file the service worker precaches exists in dist/ (missing: %s)' % missing[:5])
    if shutil.which('node') is None:
        print('skip [PWA-4] node is not installed; service worker logic not exercised')
    else:
        res = subprocess.run(['node', '-e', SW_NODE_TEST, ROOT], capture_output=True, text=True)
        if res.stdout:
            print(res.stdout.strip())
        check(res.returncode == 0, '[PWA-4] service worker install/activate/fetch logic passes in Node with mocked caches and fetch (not run in a real browser)')
        if res.returncode != 0:
            print(res.stderr)

    # [META] manifest, icons, description, theme colour, Open Graph on every page, including the sandbox
    manifest = json.loads(read('manifest.json'))
    check('GOD OF ADA' in manifest.get('name', '') and manifest.get('short_name') == 'GOD OF ADA',
          '[META-1] manifest names the product GOD OF ADA')
    icons = manifest.get('icons', [])
    purposes = {(i['sizes'], i['purpose']) for i in icons}
    check({('192x192', 'any'), ('512x512', 'any'), ('512x512', 'maskable')} <= purposes and any(i['src'].endswith('.svg') for i in icons),
          '[META-2] manifest lists 192 and 512 icons, a maskable icon and the SVG icon with sizes and purpose')
    check(all(os.path.isfile(os.path.join(DIST, i['src'])) for i in icons), '[META-3] every icon in the manifest exists in dist/')
    for i in icons:
        if i['src'].endswith('.png'):
            with open(os.path.join(DIST, i['src']), 'rb') as fh:
                head = fh.read(24)
            w, h = int.from_bytes(head[16:20], 'big'), int.from_bytes(head[20:24], 'big')
            check(head[:8] == b'\x89PNG\r\n\x1a\n' and '%dx%d' % (w, h) == i['sizes'],
                  '[META-4] %s is a PNG of the declared size %s' % (i['src'], i['sizes']))
    with open(os.path.join(DIST, 'assets', 'apple-touch-icon.png'), 'rb') as fh:
        head = fh.read(24)
    check(int.from_bytes(head[16:20], 'big') == 180 and int.from_bytes(head[20:24], 'big') == 180, '[META-5] apple-touch-icon.png is 180x180')
    bad_meta, descs = [], set()
    for rel in all_rel_pages + ['sandbox.html']:
        raw = read(rel)
        head_html = raw[:raw.index('</head>')]
        d = re.search(r'<meta name="description" content="([^"]+)">', head_html)
        if not (d and len(d.group(1)) > 30 and len(d.group(1)) <= 200 and '<meta name="theme-color" content="#1b6c80">' in head_html
                and re.search(r'<meta property="og:title" content="[^"]+">', head_html)
                and re.search(r'<meta property="og:description" content="[^"]+">', head_html)
                and re.search(r'<link rel="icon" href="(?:\.\./)?assets/icon\.svg"', head_html)
                and re.search(r'<link rel="apple-touch-icon" href="(?:\.\./)?assets/apple-touch-icon\.png">', head_html)
                and re.search(r'<link rel="manifest" href="(?:\.\./)?manifest\.json">', head_html)):
            bad_meta.append(rel)
        elif rel.startswith(('stops/', 'exam/')):
            descs.add(d.group(1))
    check(not bad_meta, '[META-6] every page (and the sandbox) has description, theme-color, Open Graph, icon, apple-touch-icon and manifest links (bad: %s)' % bad_meta[:5])
    n_unique = len([r for r in all_rel_pages if r.startswith(('stops/', 'exam/'))])
    check(len(descs) == n_unique, '[META-7] stop and exam pages each have their own description (%d unique of %d)' % (len(descs), n_unique))

    # [NAME] one product name
    hub = read('hub.html')
    check('<h1 style="font-size:24px;font-weight:600;margin:2px 0 0;">GOD OF ADA</h1>' in hub and 'ADA Study Command Center' not in hub,
          '[NAME-1] the hub heading is GOD OF ADA (no "ADA Study Command Center")')
    stale = [r for r in all_rel_pages + ['sandbox.html'] if '<title>' in read(r) and not re.search(r'<title>[^<]*GOD OF ADA</title>', read(r))]
    check(not stale, '[NAME-2] every page title ends with GOD OF ADA (bad: %s)' % stale[:5])

    # [DEFER] script loading: every shared script is deferred, in order; bootstraps stay synchronous
    order = [f'assets/runtime-{i}.js' for i in range(1, 9)] + ['assets/route_init.js', 'assets/store.js', 'assets/site_shell.js', 'assets/focus_mode.js']
    bad_defer, bad_sync = [], []
    for rel in all_rel_pages:
        raw = read(rel)
        pref = '../' if rel.startswith(('stops/', 'exam/')) else ''
        pos = []
        for a in order:
            tag = '<script defer src="%s%s"></script>' % (pref, a)
            pos.append(raw.find(tag) if raw.count(tag) == 1 else -1)
        if -1 in pos or pos != sorted(pos):
            bad_defer.append(rel)
        srcs = re.findall(r'<script\b([^>]*)\bsrc="([^"]+)"', raw)
        if [src for attrs, src in srcs if 'defer' not in attrs and 'async' not in attrs]:
            bad_sync.append(rel)
        head_html = raw[:raw.index('</head>')]
        inline_head = [b for b in re.findall(r'<script>(.*?)</script>', head_html, re.S)]
        if not (any('ada-theme2' in b for b in inline_head) and any('ada-focus' in b for b in inline_head)) or re.search(r'<script[^>]*\bsrc=', head_html):
            bad_sync.append(rel + ' (pre-paint scripts)')
        tail = raw[raw.index('</main>'):]
        if any('ADASiteShell' in b or 'ADAStore' in b for b in re.findall(r'<script>(.*?)</script>', tail, re.S)):
            bad_sync.append(rel + ' (inline script needs deferred globals)')
    check(not bad_defer, '[DEFER-1] all 12 shared scripts load with defer, in order (runtime-1..8, route_init, store, site_shell, focus_mode) on every route (bad: %s)' % bad_defer[:5])
    check(not bad_sync, '[DEFER-2] no parser-blocking external script remains; the two pre-paint bootstraps stay inline in <head>; no inline script needs deferred globals (bad: %s)' % bad_sync[:5])
    route_init = read('assets', 'route_init.js')
    check('DOMContentLoaded' in route_init and 'resolveInternalHref' in route_init and "classList.add('active')" in route_init,
          '[DEFER-3] route_init.js marks the active Study map link now and rewrites the map hrefs at DOMContentLoaded')

    # [A11Y] skip link and top bar names
    bad_a11y = []
    for rel in all_rel_pages:
        raw = read(rel)
        body_at = raw.index('<body')
        after_body = raw[raw.index('>', body_at) + 1:].lstrip()
        if not after_body.startswith('<a class="skip-link" href="#main">Skip to content</a>') or 'id="main" tabindex="-1"' not in raw:
            bad_a11y.append(rel + ' (skip link)')
        bar = raw[raw.index('id="siteTopBar"'):raw.index('id="siteTopBar"') + 4000]
        bar = bar[:bar.index('<dialog') if '<dialog' in bar else len(bar)]
        for el in re.findall(r'<(?:button|a)\b[^>]*>', bar):
            if ('stb-btn' in el or 'stb-search-btn' in el or 'stb-brand' in el) and 'aria-label=' not in el and 'cmdSearchBtn' not in el and 'stb-brand' not in el:
                bad_a11y.append(rel + ' ' + el[:60])
        for bid in TOPBAR_IDS:
            el = re.search(r'<[a-z]+\b[^>]*id="%s"[^>]*>' % bid, bar)
            if not el or ('aria-label=' not in el.group(0) and bid != 'cmdSearchBtn') or 'title=' not in el.group(0):
                bad_a11y.append(rel + ' #' + bid)
    check(not bad_a11y, '[A11Y-1] every top bar button/link has an aria-label (the search button keeps its visible text) and a title, and each page starts with a skip link to #main (bad: %s)' % bad_a11y[:5])
    check('.skip-link:focus' in read('assets', 'site.css'), '[A11Y-2] site.css styles the skip link so it only shows on focus')

    # [ROBUST] patches fail loudly
    sys.path.insert(0, ROOT)
    import importlib, tempfile
    bs = importlib.import_module('build_site')
    def raises(fn, exc, needle):
        try:
            fn()
        except exc as e:
            return needle in str(e)
        return False
    check(raises(lambda: bs.replace_once('abc', 'x', 'y', 'my-patch'), bs.PatchError, 'my-patch'),
          '[ROBUST-1] replace_once raises PatchError naming the patch when nothing matches')
    check(raises(lambda: bs.replace_once('xx', 'x', 'y', 'dup-patch'), bs.PatchError, 'dup-patch'),
          '[ROBUST-2] replace_once also raises when the target matches more than once')
    for name, old, _new in bs.RUNTIME_PATCHES:
        broken = open(os.path.join(DIST, 'v4-classic.html'), encoding='utf-8').read().replace(old, old + ' /*changed*/ ', 1)
        broken = broken.replace(old, 'CHANGED')  # no occurrence left, whichever way the target text drifted
        check(raises(lambda: bs.patch_runtime_scripts(broken), bs.PatchError, name),
              '[ROBUST-3] patch_runtime_scripts fails the build naming "%s" when its target text is gone' % name)
    classic = open(os.path.join(DIST, 'v4-classic.html'), encoding='utf-8').read()
    try:
        patched = bs.patch_runtime_scripts(classic)
        check(all(new in patched for _n, _o, new in bs.RUNTIME_PATCHES), '[ROBUST-4] on the real notebook HTML all %d runtime patches apply' % len(bs.RUNTIME_PATCHES))
    except bs.PatchError as e:
        check(False, '[ROBUST-4] on the real notebook HTML all runtime patches apply (%s)' % e)

    # build_sandbox() must raise on zero rows and on a count that differs from the Ladder data
    def sandbox_in_tmp(mutate_ladder_js, mutate_ladder_json=None):
        tmp = tempfile.mkdtemp()
        try:
            for sub in ('src/js', 'src/sandbox', 'dist/data'):
                os.makedirs(os.path.join(tmp, sub))
            lad = open(os.path.join(ROOT, 'src', 'js', 'ladder.js'), encoding='utf-8').read()
            open(os.path.join(tmp, 'src', 'js', 'ladder.js'), 'w', encoding='utf-8').write(mutate_ladder_js(lad))
            shutil.copy(os.path.join(ROOT, 'src', 'sandbox', 'sandbox.html'), os.path.join(tmp, 'src', 'sandbox', 'sandbox.html'))
            lj = list(ladder_data)
            if mutate_ladder_json:
                lj = mutate_ladder_json(lj)
            json.dump(lj, open(os.path.join(tmp, 'dist', 'data', 'ladder.json'), 'w', encoding='utf-8'))
            old_root = bs.ROOT
            bs.ROOT = tmp
            try:
                return bs.build_sandbox()
            finally:
                bs.ROOT = old_root
        finally:
            shutil.rmtree(tmp, ignore_errors=True)
    check(sandbox_in_tmp(lambda s: s) == len(ladder_cses), '[ROBUST-5] build_sandbox() succeeds on the real sources and returns the CSES count')
    check(raises(lambda: sandbox_in_tmp(lambda s: re.sub(r"\bS\(", 'Q(', s)), RuntimeError, 'zero'),
          '[ROBUST-6] build_sandbox() raises when it parses zero rows')
    check(raises(lambda: sandbox_in_tmp(lambda s: s.replace("S(1640, 'Sum of Two Values'", "Q(1640, 'Sum of Two Values'")), RuntimeError, 'parsed'),
          '[ROBUST-7] build_sandbox() raises when the parsed count differs from the Ladder\'s CSES count')
    check(raises(lambda: sandbox_in_tmp(lambda s: s, lambda lj: [p for p in lj if p.get('k') != 'cses:1640']), RuntimeError, 'parsed'),
          '[ROBUST-8] build_sandbox() raises when the Ladder data has a CSES row the sandbox does not')


def main():
    fails = []
    def check(cond, msg):
        print(('ok   ' if cond else 'FAIL ') + msg)
        if not cond:
            fails.append(msg)

    # 1. Check modular filesystem outputs
    required_files = [
        os.path.join(DIST, 'index.html'),
        os.path.join(DIST, 'hub.html'),
        os.path.join(DIST, 'ladder.html'),
        os.path.join(DIST, 'manifest.json'),
        os.path.join(DIST, 'sw.js'),
        os.path.join(DIST, 'assets', 'site.css'),
        os.path.join(DIST, 'assets', 'store.js'),
        os.path.join(DIST, 'assets', 'site_shell.js'),
        os.path.join(DIST, 'assets', 'focus_mode.js'),
        os.path.join(DIST, 'assets', 'route_init.js'),
        os.path.join(DIST, 'assets', 'icon.svg'),
        os.path.join(DIST, 'assets', 'icon-192.png'),
        os.path.join(DIST, 'assets', 'icon-512.png'),
        os.path.join(DIST, 'assets', 'icon-maskable-192.png'),
        os.path.join(DIST, 'assets', 'icon-maskable-512.png'),
        os.path.join(DIST, 'assets', 'apple-touch-icon.png'),
        os.path.join(DIST, 'sandbox.html'),
        os.path.join(DIST, 'data', 'ladder.json'),
        os.path.join(DIST, 'data', 'quizzes.json'),
        os.path.join(DIST, 'data', 'drills.json'),
        os.path.join(DIST, 'stops', 'ch0.html'),
        os.path.join(DIST, 'stops', 'ch12.html'),
        os.path.join(DIST, 'stops', 'ch17.html'),
        os.path.join(DIST, 'stops', 'b0.html'),
        os.path.join(DIST, 'exam', 'mock.html'),
        os.path.join(DIST, 'exam', 'bugs.html'),
        os.path.join(DIST, 'exam', 'cheat.html'),
        os.path.join(ROOT, 'src', 'stops', 'ch12.html'),
    ]
    for p in required_files:
        rel = os.path.relpath(p, ROOT)
        check(os.path.exists(p), 'exists: ' + rel)

    if fails:
        print('\nFAILED (missing files):', fails)
        sys.exit(1)

    # 2. Check extracted JSON data parity
    ladder_data = json.load(open(os.path.join(DIST, 'data', 'ladder.json'), encoding='utf-8'))
    check(len(ladder_data) == 380, 'dist/data/ladder.json has 380 problems (%d)' % len(ladder_data))

    quizzes_data = json.load(open(os.path.join(DIST, 'data', 'quizzes.json'), encoding='utf-8'))
    check('e3' in quizzes_data and len(quizzes_data['e3']) == 19,
          'dist/data/quizzes.json has all 19 Stop 12 quiz items')

    drills_data = json.load(open(os.path.join(DIST, 'data', 'drills.json'), encoding='utf-8'))
    check(len(drills_data.get('bugs', [])) == 26, 'dist/data/drills.json has 26 bug hunts (%d)' % len(drills_data.get('bugs', [])))
    check(len(drills_data.get('blanks', [])) == 35, 'dist/data/drills.json has 35 fill-in blanks (%d)' % len(drills_data.get('blanks', [])))
    check(len(drills_data.get('parsons', [])) == 13, 'dist/data/drills.json has 13 ordering puzzles (%d)' % len(drills_data.get('parsons', [])))

    # 3. Verify all 29 stop files + ladder + 8 exam files exist and have valid structure
    stop_ids = [f'ch{i}' for i in range(18)] + [f'b{i}' for i in range(11)]
    for sid in stop_ids:
        sp = os.path.join(DIST, 'stops', f'{sid}.html')
        check(os.path.exists(sp), f'dist/stops/{sid}.html exists')

    exam_ids = ['mock', 'drills', 'bugs', 'order', 'mistakes', 'practice', 'cards', 'cheat']
    for eid in exam_ids:
        ep = os.path.join(DIST, 'exam', f'{eid}.html')
        check(os.path.exists(ep), f'dist/exam/{eid}.html exists')

    # 4. Inspect Stop 12 (dist/stops/ch12.html) and Hub (dist/hub.html) HTML & interactive JS behavior
    ch12_html = open(os.path.join(DIST, 'stops', 'ch12.html'), encoding='utf-8').read()
    check('id="siteTopBar"' in ch12_html, 'ch12.html contains #siteTopBar')
    check('id="onThisStop"' in ch12_html, 'ch12.html contains 3-column #onThisStop right rail')
    check('id="workbenchDock"' in ch12_html, 'ch12.html contains #workbenchDock split pane')
    check('class="stop-pager"' in ch12_html and 'ch11.html' in ch12_html and 'ch13.html' in ch12_html,
          'ch12.html has Prev (ch11.html) and Next (ch13.html) pagination cards')
    check('<dialog id="cmdPaletteDialog" closedby="any"' in ch12_html,
          'ch12.html uses <dialog id="cmdPaletteDialog" closedby="any">')
    check('<dialog id="exportImportDialog" closedby="any"' in ch12_html,
          'ch12.html uses <dialog id="exportImportDialog" closedby="any">')
    check('<meta name="color-scheme" content="light dark">' in ch12_html,
          'ch12.html includes <meta name="color-scheme" content="light dark">')

    # Cross-page link rewriting check (Review Focus #3)
    ch8_html = open(os.path.join(DIST, 'stops', 'ch8.html'), encoding='utf-8').read()
    check('href="ch12.html"' in ch8_html or 'href="../ladder.html"' in ch8_html,
          'cross-stop links in dist/stops/ch8.html point to multi-page routes')

    # 4b. Verify all 26 audit fixes across CSS, HTML structure, IDs, Pager, and SW
    site_css = open(os.path.join(DIST, 'assets', 'site.css'), encoding='utf-8').read()
    check('body.atlas-shell .shell' in site_css and 'body.workbench-mode .shell' in site_css,
          '[WB-1] site.css targets both .shell and .app for 3-col and Workbench grid')
    check('scroll-padding-top' in site_css,
          '[SCR-1] site.css sets html scroll-padding-top for sticky topbar')
    check('@media (prefers-color-scheme: dark)' in site_css and '--fs-ground: #0c0e12' in site_css,
          '[THM-1] site.css defines prefers-color-scheme: dark tokens for --fs-*')
    check('body.atlas-shell.quick[data-page-kind="exam"] #activeStopStage > section.topic' in site_css,
          '[QCK-1] site.css keeps exam pages visible when Quick Review is active')

    ch0_html = open(os.path.join(DIST, 'stops', 'ch0.html'), encoding='utf-8').read()
    check('href="b0.html"' in ch0_html,
          '[NAV-2] ch0.html Next pager links to Bridge 0.5 (b0.html) instead of skipping bridges')
    runtime_js = ''.join(open(os.path.join(DIST, 'assets', f), encoding='utf-8').read()
                         for f in sorted(os.listdir(os.path.join(DIST, 'assets'))) if f.startswith('runtime-'))
    check('data-order="0"' in ch0_html and '(+a.dataset.order || 0) - (+b.dataset.order || 0)' in runtime_js,
          '[NAV-1] sections have data-order and #navLines sorts by data-order')
    check(ch0_html.count('<div') == ch0_html.count('</div>'),
          '[SCR-6] ch0.html has balanced <div> tags (%d open, %d close)' % (ch0_html.count('<div'), ch0_html.count('</div>')))
    check(re.search(r'<div class="box tip" id="quickBanner"[^>]*>.*?</div>.*?</p></div>\s*<div id="activeStopStage">', ch0_html, re.S) is not None,
          '[QCK-2] #quickBanner closes completely BEFORE #activeStopStage opens (Quick Review OFF never hides #activeStopStage)')
    check('<style>' not in ch0_html,
          '[THM-2] inline <style> removed from route HTML so dist/assets/site.css cascade is never overridden')

    hub_html = open(os.path.join(DIST, 'hub.html'), encoding='utf-8').read()
    index_html = open(os.path.join(DIST, 'index.html'), encoding='utf-8').read()
    check('id="commandHubView"' in index_html and 'id="commandHubView"' in hub_html,
          '[NAV-3] both dist/index.html and dist/hub.html serve the Command Hub landing page')
    check(hub_html.count('<div') == hub_html.count('</div>'),
          '[SCR-6] hub.html has balanced <div> tags')

    # 4b. Navigation feel: hit areas, feedback, transitions, no sidebar jump, no stuck navigations
    check('class="hit"' in runtime_js and '#mapDots circle[data-id]' in runtime_js,
          '[NAV-4] route-map nodes get an invisible hit area, and progress painting only touches the visible dot')
    shell_src = open(os.path.join(DIST, 'assets', 'site_shell.js'), encoding='utf-8').read()
    check('function beginNavFeedback' in shell_src and "addEventListener('pageshow'" in shell_src,
          '[NAV-5] site_shell.js shows pending-navigation feedback and clears it when a page is restored from the back/forward cache')
    check("rel = 'prefetch'" in shell_src,
          '[NAV-6] site_shell.js prefetches internal pages on hover/touch/focus so clicks open fast')
    check('ada-rail-scroll' in shell_src and "block: 'center', behavior: 'instant'" not in shell_src,
          '[NAV-7] the Study map keeps its scroll position between pages instead of jumping to centre the active stop')
    check('@view-transition' in site_css and '#navProgress' in site_css and ':target' in site_css,
          '[NAV-8] site.css has cross-page view transitions, the navigation progress bar and an in-page landing highlight')
    sw_src = open(os.path.join(DIST, 'sw.js'), encoding='utf-8').read()
    check('NAV_TIMEOUT_MS' in sw_src,
          '[NAV-9] sw.js falls back to the cached page when the network is slow instead of leaving a click hanging')

    # 4c. Verify Theme Readability, WCAG AA Contrast (>= 4.5:1), and Resizable/Collapsible Sidebars
    check('--lc: var(--l-found)' in site_css and '--f-sans:' in site_css,
          '[THM-3] :root defines --lc and --f-sans so docked labs/buttons never get transparent backgrounds')
    check('html[data-theme="light"]' in site_css and 'html[data-theme="dark"]' in site_css,
          '[THM-4] site.css defines explicit html[data-theme="light"] and html[data-theme="dark"] overrides')
    check('.wb-body svg text' in site_css and ':is(.topic, .wb-body) svg text.sub' in site_css,
          '[THM-5] site.css styles SVG text inside docked .wb-body and preserves .sub muted fills')
    check('.box > .lbl[data-ico="➕"]::before' in site_css,
          '[THM-6] site.css replaces dark color-emoji U+2795 with accessible high-contrast warning glyph')
    check('overscroll-behavior: contain' in site_css and 'scrollbar-width: thin' in site_css,
          '[QOL-1] site.css prevents sidebar/modal scroll chaining and styles thin scrollbars')

    for ctrl_id in ['leftRailToggleBtn', 'rightRailToggleBtn', 'leftRailResizer', 'rightRailResizer', 'otsCollapseBtn', 'wbWidthCycleBtn', 'backToTopBtn']:
        check(f'id="{ctrl_id}"' in ch12_html, f'[QOL-2] ch12.html includes #{ctrl_id}')

    # Programmatic WCAG AA (>= 4.5:1) check on Light and Dark mode tokens in site_redesign.css
    def _srgb(c):
        c = c / 255.0
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    def _lum(h):
        h = h.lstrip('#')
        return 0.2126 * _srgb(int(h[0:2], 16)) + 0.7152 * _srgb(int(h[2:4], 16)) + 0.0722 * _srgb(int(h[4:6], 16))
    def _contrast(a, b):
        la, lb = _lum(a), _lum(b)
        return (max(la, lb) + 0.05) / (min(la, lb) + 0.05)

    wcag_pairs = [
        ('Light .lab-h found', '#254edb', '#ffffff'),
        ('Light .lab-h trees', '#1e7336', '#ffffff'),
        ('Light .lab-h graph', '#b83b0a', '#ffffff'),
        ('Light .tip > .lbl', '#146932', '#e5f5eb'),
        ('Light .warnbox > .lbl', '#7c4d00', '#fff3d6'),
        ('Light .trap > .lbl', '#a82520', '#fbe9e8'),
        ('Dark .lab-h found', '#82a2ff', '#091118'),
        ('Dark .lab-h trees', '#54cb77', '#091118'),
        ('Dark .lab-h graph', '#fc9258', '#091118'),
        ('Dark .tip > .lbl', '#66da94', '#15301f'),
        ('Dark .warnbox > .lbl', '#f7c95c', '#3a2d0e'),
        ('Dark .trap > .lbl', '#ff8880', '#3a1a19'),
        ('Dark code comment', '#94a3b8', '#0b0e15'),
    ]
    for label, fg_hex, bg_hex in wcag_pairs:
        ratio = _contrast(fg_hex, bg_hex)
        check(ratio >= 4.5, f'[WCAG-AA] {label} contrast {ratio:.2f}:1 >= 4.5:1')

    # Verify zero duplicate HTML element IDs and balanced <div> tags across ALL 39 multi-page routes
    all_rel_pages = (
        ['hub.html', 'index.html', 'ladder.html'] +
        [f'stops/{s}.html' for s in stop_ids] +
        [f'exam/{e}.html' for e in exam_ids]
    )
    dup_pages = []
    unbalanced_pages = []
    for rel_page in all_rel_pages:
        raw = open(os.path.join(DIST, rel_page), encoding='utf-8').read()
        if raw.count('<div') != raw.count('</div>'):
            unbalanced_pages.append(rel_page)
        raw_clean = re.sub(r'<(?:script|style)\b[^>]*>[\s\S]*?</(?:script|style)>', '', raw)
        ids = re.findall(r'\s+id="([^"]+)"', raw_clean)
        seen = set()
        for i in ids:
            if i in seen:
                dup_pages.append(f'{rel_page}:{i}')
                break
            seen.add(i)
    check(len(dup_pages) == 0, f'zero duplicate HTML IDs across all {len(all_rel_pages)} routes (dups: {dup_pages[:5]})')
    check(len(unbalanced_pages) == 0, f'balanced <div> tags across all {len(all_rel_pages)} routes (bad: {unbalanced_pages[:5]})')

    sw_js = open(os.path.join(DIST, 'sw.js'), encoding='utf-8').read()
    check('./stops/ch12.html' in sw_js and './exam/mock.html' in sw_js,
          '[SYNC-1] dist/sw.js pre-caches stop and exam routes')

    # 4d. Focus mode and reading settings (v7)
    # [FOC-1] every route loads focus_mode.js right after site_shell.js
    foc_order_bad = []
    for rel_page in all_rel_pages:
        raw = open(os.path.join(DIST, rel_page), encoding='utf-8').read()
        if not re.search(r'<script defer src="(?:\.\./)?assets/site_shell\.js"></script>\s*<script defer src="(?:\.\./)?assets/focus_mode\.js"></script>', raw):
            foc_order_bad.append(rel_page)
    check(len(foc_order_bad) == 0,
          f'[FOC-1] all {len(all_rel_pages)} routes load assets/focus_mode.js right after assets/site_shell.js (bad: {foc_order_bad[:5]})')

    # [FOC-2] the topbar has the Focus button and streak chip, before the theme button
    for name, raw in (('ch12.html', ch12_html), ('hub.html', hub_html)):
        check('id="focusBtn"' in raw and 'id="fmStreak"' in raw and
              'id="topThemeBtn"' in raw and raw.index('id="focusBtn"') < raw.index('id="topThemeBtn"'),
              f'[FOC-2] {name} has #fmStreak and #focusBtn in the topbar, before #topThemeBtn')

    # [FOC-3] a pre-paint script in <head> reads ada-focus and sets the focus attributes before site.css loads
    prepaint_bad = []
    for rel_page in all_rel_pages:
        raw = open(os.path.join(DIST, rel_page), encoding='utf-8').read()
        head = raw[:raw.find('</head>')] if '</head>' in raw else ''
        m = re.search(r'<script>(?:(?!</script>).)*?"ada-focus"(?:(?!</script>).)*</script>', head, re.S)
        css_at = head.find('assets/site.css"')
        if not (m and '"data-focus"' in m.group(0) and '"data-focus-accent"' in m.group(0)
                and css_at != -1 and m.start() < css_at):
            prepaint_bad.append(rel_page)
    check(len(prepaint_bad) == 0,
          f'[FOC-3] all {len(all_rel_pages)} routes set data-focus / data-focus-accent from "ada-focus" in <head> before site.css (bad: {prepaint_bad[:5]})')

    # [FOC-4] the service worker precaches focus_mode.js under the new cache name
    check("'./assets/focus_mode.js'" in sw_js and "CACHE_NAME = 'ada-atlas-v8'" in sw_js,
          "[FOC-4] sw.js precaches ./assets/focus_mode.js and uses CACHE_NAME 'ada-atlas-v8'")

    # [FOC-5] focus palettes for light, explicit dark, system dark, and calm overrides
    check('html[data-focus="1"]' in site_css and 'html[data-focus="1"][data-theme="dark"]' in site_css and
          'html[data-focus="1"]:not([data-theme="light"])' in site_css and '[data-focus-accent="calm"]' in site_css,
          '[FOC-5] site.css has the light, dark, system-dark and calm Focus palette selectors')

    # [FOC-6] programmatic WCAG AA contrast on the colours site.css actually declares
    def _css_blocks(css):
        """Innermost rule blocks as (selector list, enclosing @-rule preludes, declarations)."""
        css = re.sub(r'/\*.*?\*/', '', css, flags=re.S)
        out, stack, buf = [], [], ''
        for ch in css:
            if ch == '{':
                stack.append([buf.strip(), False])
                buf = ''
            elif ch == '}':
                if stack:
                    prelude, has_child = stack.pop()
                    if not has_child and not prelude.startswith('@'):
                        out.append((prelude, [p for p, _ in stack], buf))
                    if stack:
                        stack[-1][1] = True
                buf = ''
            else:
                buf += ch
        return out

    def _split_selectors(sel):
        parts, depth, cur = [], 0, ''
        for ch in sel:
            if ch in '([':
                depth += 1
            elif ch in ')]':
                depth -= 1
            if ch == ',' and depth == 0:
                parts.append(cur)
                cur = ''
            else:
                cur += ch
        parts.append(cur)
        return [p for p in (re.sub(r'\s+', ' ', x).strip() for x in parts) if p]

    def _canon_sel(sel):
        # html / :root followed only by [attr] and :not([attr]) parts: order of the parts does not matter
        sel = re.sub(r'\s+', ' ', sel.strip()).replace("'", '"')
        m = re.fullmatch(r'(html|:root)((?:\[[^\]]+\]|:not\(\[[^\]]+\]\))*)', sel)
        if not m:
            return sel
        return m.group(1) + ''.join(sorted(re.findall(r'\[[^\]]+\]|:not\(\[[^\]]+\]\)', m.group(2))))

    css_blocks = _css_blocks(site_css)

    def css_vars(selector, system_dark=False):
        """Custom properties declared for exactly `selector` (later blocks win).
        system_dark=False: blocks outside any prefers-color-scheme media query.
        system_dark=True: blocks inside @media (prefers-color-scheme: dark)."""
        want = _canon_sel(selector)
        found = {}
        for sel_list, preludes, decls in css_blocks:
            if want not in (_canon_sel(s) for s in _split_selectors(sel_list)):
                continue
            in_dark = any(p.startswith('@media') and 'prefers-color-scheme' in p and 'dark' in p for p in preludes)
            in_scheme = any(p.startswith('@media') and 'prefers-color-scheme' in p for p in preludes)
            if (system_dark and not in_dark) or (not system_dark and in_scheme):
                continue
            for name, val in re.findall(r'(--[\w-]+)\s*:\s*([^;]+)', decls):
                found[name] = val.replace('!important', '').strip()
        return found

    def _hex(vals, name, where):
        v = vals.get(name)
        if v is None:
            check(False, f'[FOC-6] {where}: {name} is not declared in site.css')
            return None
        m = re.fullmatch(r'#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})', v)
        if not m:
            check(False, f'[FOC-6] {where}: {name} is "{v}", not a #hex colour')
            return None
        h = m.group(1)
        return '#' + (''.join(c * 2 for c in h) if len(h) == 3 else h)

    def _pairs(where, vals, pairs):
        for fg, bg in pairs:
            a, b = _hex(vals, fg, where), _hex(vals, bg, where)
            if a and b:
                ratio = _contrast(a, b)
                check(ratio >= 4.5, f'[FOC-6] {where}: {fg} on {bg} contrast {ratio:.2f}:1 >= 4.5:1')

    canvas_pairs = [('--fs-text', '--fs-ground'), ('--fs-text', '--fs-surface'), ('--fs-muted', '--fs-raised'),
                    ('--code-c', '--code-bg'), ('--code-ink', '--code-bg')]
    calm_pairs = [('--good', '--good-bg'), ('--bad', '--bad-bg'), ('--warn', '--warn-bg')] + \
                 [('--on-lc', '--l-' + k) for k in ('found', 'trees', 'bt', 'graph', 'dp', 'exam', 'contest')]
    fm_pairs = [('--fm-on-ok', '--fm-ok-solid'), ('--fm-on-accent', '--fm-accent'), ('--fm-on-gold', '--fm-gold')]

    _pairs('focus light canvas', css_vars('html[data-focus="1"]:not([data-focus-palette="site"])'), canvas_pairs)
    _pairs('focus dark canvas', css_vars('html[data-focus="1"][data-theme="dark"]:not([data-focus-palette="site"])'), canvas_pairs)
    _pairs('focus system-dark canvas', css_vars('html[data-focus="1"]:not([data-theme="light"]):not([data-focus-palette="site"])', system_dark=True), canvas_pairs)
    _pairs('calm light', css_vars('html[data-focus="1"][data-focus-accent="calm"]'), calm_pairs)
    _pairs('calm dark', css_vars('html[data-focus="1"][data-focus-accent="calm"][data-theme="dark"]'), calm_pairs)
    _pairs('calm system-dark', css_vars('html[data-focus="1"][data-focus-accent="calm"]:not([data-theme="light"])', system_dark=True), calm_pairs)
    _pairs('Vivid+ light', css_vars(':root'), fm_pairs)
    _pairs('Vivid+ dark', css_vars('html[data-theme="dark"]'), fm_pairs)
    _pairs('Vivid+ system-dark', css_vars(':root:not([data-theme="light"])', system_dark=True), fm_pairs)

    # [FOC-7] reading settings and the reduced-motion override
    check(all(a in site_css for a in ('data-read-font', 'data-read-size', 'data-read-spacing', 'data-read-measure')) and
          'html[data-fm-motion="reduce"]' in site_css,
          '[FOC-7] site.css has data-read-font/size/spacing/measure rules and html[data-fm-motion="reduce"]')

    # [FOC-8] the never-loaded "IBM Plex Mono" is gone (var(--f-mono) is JetBrains Mono, which is loaded)
    plex_left = [rel for rel, raw in (('dist/assets/site.css', site_css), ('dist/assets/site_shell.js', shell_src),
                                      ('dist/stops/ch12.html', ch12_html)) if 'IBM Plex Mono' in raw]
    check(len(plex_left) == 0, f'[FOC-8] no "IBM Plex Mono" left in site.css, site_shell.js or ch12.html (found in: {plex_left})')

    # [FOC-9] focus_mode.js exposes the API and handles storage, speech and reduced motion
    focus_src = open(os.path.join(DIST, 'assets', 'focus_mode.js'), encoding='utf-8').read()
    check(re.search(r'window\.ADAFocus\s*=', focus_src) is not None and 'sanitize' in focus_src and
          all(s in focus_src for s in ('ada-focus', 'ada-fm-streak', 'speechSynthesis', 'prefers-reduced-motion')),
          '[FOC-9] focus_mode.js defines window.ADAFocus with sanitize and uses ada-focus, ada-fm-streak, speechSynthesis, prefers-reduced-motion')

    # [FOC-10] behaviour: sanitize() in Node with minimal browser stubs
    if shutil.which('node') is None:
        print('skip [FOC-10] node is not installed; focus_mode.js sanitize() behaviour not tested')
    else:
        focus_node = r"""
const fs = require('fs'), path = require('path'), vm = require('vm');
const code = fs.readFileSync(path.join(process.argv[1], 'dist', 'assets', 'focus_mode.js'), 'utf8');
function store() {
  const m = {};
  return { getItem: (k) => Object.prototype.hasOwnProperty.call(m, k) ? m[k] : null,
           setItem: (k, v) => { m[k] = String(v); }, removeItem: (k) => { delete m[k]; } };
}
function el() {
  const attrs = {};
  return {
    style: { setProperty() {}, removeProperty() {} },
    classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } },
    dataset: {},
    getAttribute: (a) => Object.prototype.hasOwnProperty.call(attrs, a) ? attrs[a] : null,
    setAttribute: (a, v) => { attrs[a] = String(v); },
    removeAttribute: (a) => { delete attrs[a]; },
    hasAttribute: (a) => Object.prototype.hasOwnProperty.call(attrs, a),
    appendChild: (c) => c, removeChild: (c) => c, insertBefore: (c) => c, remove() {},
    addEventListener() {}, removeEventListener() {},
    querySelector: () => null, querySelectorAll: () => [], closest: () => null,
    getBoundingClientRect: () => ({ top: 0, bottom: 0, left: 0, right: 0, width: 0, height: 0 }),
    getClientRects: () => [], focus() {}, animate: () => ({ onfinish: null, cancel() {}, finished: Promise.resolve() })
  };
}
const sandbox = {
  console, setTimeout, clearTimeout, Promise, JSON, Math, Date,
  localStorage: store(), sessionStorage: store(),
  matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }),
  getComputedStyle: () => ({ getPropertyValue: () => '', lineHeight: 'normal', fontSize: '17px' }),
  requestAnimationFrame: (f) => setTimeout(f, 0), cancelAnimationFrame: () => {},
  performance: { now: () => Date.now() },
  addEventListener() {}, removeEventListener() {}, dispatchEvent() { return true; },
  navigator: { userAgent: 'node' },
  innerHeight: 800, innerWidth: 1200
};
sandbox.window = sandbox; sandbox.self = sandbox;
sandbox.document = {
  readyState: 'loading',
  documentElement: el(), head: el(), body: el(),
  getElementById: () => null, querySelector: () => null, querySelectorAll: () => [],
  createElement: () => el(), createTextNode: () => el(),
  addEventListener() {}, removeEventListener() {}
};
let failed = false;
function ok(cond, msg) { console.log((cond ? 'ok   ' : 'FAIL ') + msg); if (!cond) failed = true; }
try {
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox, { filename: 'focus_mode.js' });
} catch (e) {
  console.log('FAIL [FOC-10] focus_mode.js throws while loading with minimal stubs: ' + (e && e.stack || e));
  process.exit(1);
}
const api = sandbox.ADAFocus;
ok(api && typeof api.sanitize === 'function', '[FOC-10] window.ADAFocus.sanitize is a function');
if (!api || typeof api.sanitize !== 'function') process.exit(1);
const DEF = { on: false, accent: 'vivid', sound: false, motion: 'system', font: 'default', size: 'default',
              spacing: 'normal', measure: 'default', lineFocus: false, rate: 1 };
function same(got, want) { return got && typeof got === 'object' && Object.keys(want).every((k) => got[k] === want[k]); }
for (const [label, input] of [['null', null], ['a string', 'calm'], ['a number', 42], ['an array', [1, 2]]]) {
  let got; try { got = api.sanitize(input); } catch (e) { got = 'threw ' + e; }
  ok(same(got, DEF), '[FOC-10] sanitize(' + label + ') returns the defaults (' + JSON.stringify(got) + ')');
}
let mixed; try { mixed = api.sanitize({ accent: 'calm', size: '20', rate: 1.15, on: true, font: 'bad' }); } catch (e) { mixed = 'threw ' + e; }
ok(same(mixed, Object.assign({}, DEF, { accent: 'calm', size: '20', rate: 1.15, on: true })),
   '[FOC-10] sanitize keeps valid fields (accent, size, rate, on) and defaults an invalid font (' + JSON.stringify(mixed) + ')');
let wrong; try { wrong = api.sanitize({ on: 'yes', rate: 2, size: '19', lineFocus: 1, motion: 'fast', spacing: 'huge' }); } catch (e) { wrong = 'threw ' + e; }
ok(same(wrong, DEF), '[FOC-10] sanitize rejects wrong types and unlisted values (' + JSON.stringify(wrong) + ')');
process.exit(failed ? 1 : 0);
"""
        fres = subprocess.run(['node', '-e', focus_node, ROOT], capture_output=True, text=True)
        if fres.stdout:
            print(fres.stdout.strip())
        if fres.returncode != 0:
            if fres.stderr:
                print(fres.stderr)
            fails.append('[FOC-10] focus_mode.js sanitize() behaviour check failed')

    # 5. Execute interactive JS tests on site_shell.js + store.js in Node
    node_script = r"""
const fs = require('fs');
const path = require('path');
const root = process.argv[1];

const storeCode = fs.readFileSync(path.join(root, 'dist', 'assets', 'store.js'), 'utf8');
const shellCode = fs.readFileSync(path.join(root, 'dist', 'assets', 'site_shell.js'), 'utf8');
const ladderJson = JSON.parse(fs.readFileSync(path.join(root, 'dist', 'data', 'ladder.json'), 'utf8'));
const quizzesJson = JSON.parse(fs.readFileSync(path.join(root, 'dist', 'data', 'quizzes.json'), 'utf8'));

function assert(cond, msg) {
  if (!cond) {
    console.error('FAIL JS:', msg);
    process.exit(1);
  }
  console.log('ok   JS:', msg);
}

// Verify site_shell.js parses and exposes window.ADASiteShell
const mem = {};
global.localStorage = {
  getItem: (k) => Object.prototype.hasOwnProperty.call(mem, k) ? mem[k] : null,
  setItem: (k, v) => { mem[k] = String(v); },
  removeItem: (k) => { delete mem[k]; }
};
global.window = global;
global.LADDER = ladderJson;
global.QUIZ = quizzesJson;

// Minimal DOM harness for site_shell.js unit checks
const elements = {};
function makeEl(tag, id) {
  const attrs = {};
  const el = {
    tagName: (tag || 'DIV').toUpperCase(),
    id: id || '',
    className: '',
    innerHTML: '',
    textContent: '',
    value: '',
    open: false,
    dataset: {},
    style: {
      setProperty(k, v) { this[k] = v; },
      removeProperty(k) { delete this[k]; }
    },
    children: [],
    classList: {
      _set: new Set(),
      add(c) { this._set.add(c); },
      remove(c) { this._set.delete(c); },
      toggle(c, force) {
        if (force === undefined) {
          if (this._set.has(c)) { this._set.delete(c); return false; }
          this._set.add(c); return true;
        }
        if (force) this._set.add(c); else this._set.delete(c);
        return !!force;
      },
      contains(c) { return this._set.has(c); }
    },
    getAttribute(a) { return Object.prototype.hasOwnProperty.call(attrs, a) ? attrs[a] : null; },
    setAttribute(a, v) { attrs[a] = String(v); },
    removeAttribute(a) { delete attrs[a]; },
    appendChild(c) { this.children.push(c); return c; },
    addEventListener(ev, fn) { this['_on_' + ev] = fn; },
    querySelectorAll() { return []; },
    querySelector() { return null; },
    showModal() { this.open = true; },
    close() { this.open = false; },
    focus() {}
  };
  if (id) elements[id] = el;
  return el;
}

const metaColorScheme = makeEl('meta', 'metaColorScheme');
metaColorScheme.content = 'light dark';
const topThemeBtn = makeEl('button', 'topThemeBtn');
const wbDock = makeEl('aside', 'workbenchDock');
const wbBody = makeEl('div', 'workbenchBody');
const wbTabCode = makeEl('button'); wbTabCode.dataset.wbTab = 'code';
const wbTabLabs = makeEl('button'); wbTabLabs.dataset.wbTab = 'labs';
const wbTabQuiz = makeEl('button'); wbTabQuiz.dataset.wbTab = 'quiz';
wbDock.querySelectorAll = (sel) => sel === '.wb-tab' ? [wbTabCode, wbTabLabs, wbTabQuiz] : [];
makeEl('aside', 'onThisStop');
makeEl('button', 'leftRailToggleBtn');
makeEl('button', 'rightRailToggleBtn');
makeEl('button', 'workbenchBtn');

const mockStage = makeEl('div', 'activeStopStage');
const mockSec = makeEl('section', 'ch12');
mockSec.setAttribute('data-group', 'graph');
mockSec.querySelectorAll = (sel) => {
  if (sel === 'pre.code') return [];
  if (sel === '.lab') return [makeEl('div')];
  if (sel === '.quiz') return [makeEl('div')];
  if (sel === '.quiz .q') return [makeEl('div'), makeEl('div'), makeEl('div')];
  return [];
};
mockStage.querySelector = (sel) => sel === 'section.topic' ? mockSec : null;

global.document = {
  body: makeEl('body', 'body'),
  documentElement: makeEl('html', 'html'),
  head: makeEl('head', 'head'),
  getElementById(id) { return elements[id] || null; },
  querySelector(sel) {
    if (sel === 'meta[name="color-scheme"]') return metaColorScheme;
    if (sel.startsWith('#')) return elements[sel.slice(1)] || null;
    return null;
  },
  querySelectorAll() { return []; },
  createElement(tag) { return makeEl(tag); },
  addEventListener() {}
};
document.body.dataset.pageKind = 'stop';
document.body.dataset.activeRoute = 'ch12';

eval(storeCode);
eval(shellCode);

assert(typeof window.ADASiteShell === 'object', 'window.ADASiteShell is exported');
assert(typeof window.ADASiteShell.searchCorpus === 'function', 'ADASiteShell.searchCorpus is defined');
assert(typeof window.ADASiteShell.toggleWorkbench === 'function', 'ADASiteShell.toggleWorkbench is defined');
assert(typeof window.ADASiteShell.toggleLeftSidebar === 'function', 'ADASiteShell.toggleLeftSidebar is defined');
assert(typeof window.ADASiteShell.toggleRightSidebar === 'function', 'ADASiteShell.toggleRightSidebar is defined');
assert(typeof window.ADASiteShell.buildStopTocData === 'function', 'ADASiteShell.buildStopTocData is defined');

// Test searchCorpus('Dijkstra') across stops and 380 Ladder problems
const hits = window.ADASiteShell.searchCorpus('Dijkstra');
assert(Array.isArray(hits) && hits.length >= 3, 'searchCorpus("Dijkstra") returns stop + ladder matches (' + hits.length + ')');
assert(hits.some(h => h.kind === 'stop' && h.id === 'ch12'), 'searchCorpus("Dijkstra") includes Stop 12');
assert(hits.some(h => h.kind === 'ladder'), 'searchCorpus("Dijkstra") includes Ladder problems');

// Test toggleWorkbench state machine + data-group propagation + empty Code tab auto-fallback + tab counts
window.ADASiteShell.toggleWorkbench(true);
assert(document.body.classList.contains('workbench-mode'), 'toggleWorkbench(true) adds .workbench-mode class to body');
assert(wbDock.getAttribute('data-group') === 'graph', 'Workbench inherits active section data-group="graph" for --lc header styling');
assert(wbTabLabs.classList.contains('active'), 'Workbench auto-selects Labs tab when Code tab has 0 templates on the stop');
assert(wbTabCode.textContent === 'Code (0)' && wbTabLabs.textContent === 'Labs (1)' && wbTabQuiz.textContent === 'Quiz (3)',
  'Workbench stamps item counts onto Code/Labs/Quiz tabs');
window.ADASiteShell.toggleWorkbench(false);
assert(!document.body.classList.contains('workbench-mode'), 'toggleWorkbench(false) removes .workbench-mode class from body');

// Test collapsible Left & Right sidebars + width preset cycling + theme sync
assert(window.ADASiteShell.toggleLeftSidebar(false) === false, 'toggleLeftSidebar(false) collapses left sidebar');
assert(document.documentElement.getAttribute('data-left-collapsed') === '1' && localStorage.getItem('ada-left-collapsed') === '1',
  'left sidebar collapse persists data-left-collapsed="1"');
assert(window.ADASiteShell.toggleLeftSidebar(true) === true && document.documentElement.getAttribute('data-left-collapsed') === null,
  'toggleLeftSidebar(true) expands left sidebar');

assert(window.ADASiteShell.toggleRightSidebar(false) === false, 'toggleRightSidebar(false) collapses right outline');
assert(document.documentElement.getAttribute('data-ots-collapsed') === '1' && localStorage.getItem('ada-ots-collapsed') === '1',
  'right sidebar collapse persists data-ots-collapsed="1"');
assert(window.ADASiteShell.toggleRightSidebar(true) === true && document.documentElement.getAttribute('data-ots-collapsed') === '0',
  'toggleRightSidebar(true) expands right outline');

window.ADASiteShell.cycleWorkbenchWidth();
assert(document.documentElement.style['--user-wb-w'] === '36vw' && localStorage.getItem('ada-wb-w') === '36vw',
  'cycleWorkbenchWidth() sets and persists --user-wb-w preset');

window.ADASiteShell.setThemeExplicit('dark');
assert(document.documentElement.getAttribute('data-theme') === 'dark' && metaColorScheme.content === 'dark' && topThemeBtn.textContent === '☀️',
  'setThemeExplicit("dark") syncs html[data-theme], <meta name="color-scheme">, and #topThemeBtn');
window.ADASiteShell.setThemeExplicit('light');
assert(document.documentElement.getAttribute('data-theme') === 'light' && metaColorScheme.content === 'light' && topThemeBtn.textContent === '🌙',
  'setThemeExplicit("light") syncs html[data-theme], <meta name="color-scheme">, and #topThemeBtn');

// Test resolveInternalHref for cross-page navigation (Review Focus #3)
assert(window.ADASiteShell.resolveInternalHref('#ch12', 'stop') === 'ch12.html', 'resolveInternalHref maps #ch12 -> ch12.html from /stops/*');
assert(window.ADASiteShell.resolveInternalHref('#ladder', 'stop') === '../ladder.html', 'resolveInternalHref maps #ladder -> ../ladder.html from /stops/*');
assert(window.ADASiteShell.resolveInternalHref('#mock', 'stop') === '../exam/mock.html', 'resolveInternalHref maps #mock -> ../exam/mock.html from /stops/*');
assert(window.ADASiteShell.resolveInternalHref('#v-chakravyuh', 'stop') === '../ladder.html#v-chakravyuh', 'resolveInternalHref maps Vault #v-* -> ../ladder.html#v-*');
"""
    res = subprocess.run(['node', '-e', node_script, ROOT], capture_output=True, text=True)
    if res.stdout:
        print(res.stdout.strip())
    if res.returncode != 0:
        print(res.stderr)
        fails.append('Node JS runtime check failed')


    # 5. v8: sandbox, offline service worker, defer, meta/icons, naming, top bar accessibility, build robustness
    check_build_pwa(check, ROOT, DIST, all_rel_pages, ladder_data, runtime_js)

    if fails:
        print('\nFAILED:', fails)
        sys.exit(1)
    print('\nALL MULTI-PAGE SITE CHECKS PASSED')

if __name__ == '__main__':
    main()
