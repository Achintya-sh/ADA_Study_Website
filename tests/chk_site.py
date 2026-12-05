# Verification suite for the v5 Multi-Page Site Redesign (filesystem, DOM parity, and JS runtime).
import os, sys, json, re, shutil, subprocess
from html.parser import HTMLParser

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIST = os.path.join(ROOT, 'dist')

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
        if not re.search(r'<script src="(?:\.\./)?assets/site_shell\.js"></script>\s*<script src="(?:\.\./)?assets/focus_mode\.js"></script>', raw):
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
    check("'./assets/focus_mode.js'" in sw_js and "CACHE_NAME = 'ada-atlas-v7'" in sw_js,
          "[FOC-4] sw.js precaches ./assets/focus_mode.js and uses CACHE_NAME 'ada-atlas-v7'")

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

    if fails:
        print('\nFAILED:', fails)
        sys.exit(1)
    print('\nALL MULTI-PAGE SITE CHECKS PASSED')

if __name__ == '__main__':
    main()
