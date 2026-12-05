#!/usr/bin/env python3
"""
Builds the full-fledged multi-page ADA Exam Notebook v5 site into dist/:
- Runs build.py first to assemble the canonical notebook HTML (saved at dist/v4-classic.html)
- Extracts every stop into src/stops/<id>.html
- Extracts structured JSON datasets into dist/data/{ladder,quizzes,drills}.json
- Writes modular assets into dist/assets/{site.css,store.js,site_shell.js,focus_mode.js,runtime-N.js,search-text.js}
- Generates multi-page routes:
    dist/hub.html & dist/index.html (Command Hub)
    dist/ladder.html
    dist/stops/<id>.html  (ch0..ch17, b0..b10)
    dist/exam/<id>.html   (mock, drills, bugs, order, mistakes, practice, cards, cheat)
- Generates PWA manifest (dist/manifest.json) and offline service worker (dist/sw.js)
"""
import os, re, sys, json, shutil, subprocess
from html.parser import HTMLParser

ROOT = os.path.dirname(os.path.abspath(__file__))
P = lambda *a: os.path.join(ROOT, *a)

STOP_ORDER = [
    ('ch0', '0', 'Prerequisites primer', 'found'),
    ('b0', '0.5', 'Tracing code by hand', 'found'),
    ('ch1', '1', 'Problem-solving foundations', 'found'),
    ('b1', '1.5', 'Growth, limits and induction', 'found'),
    ('ch2', '2', 'Complexity analysis', 'found'),
    ('b2', '2.5', 'Swaps, pointers and partitions', 'trees'),
    ('ch3', '3', 'Quick Sort', 'trees'),
    ('b3', '3.5', 'Names, references, linked lists', 'trees'),
    ('ch4', '4', 'Binary Search Trees', 'trees'),
    ('b4', '4.5', 'Complete trees and priority queues', 'trees'),
    ('ch5', '5', 'Heaps', 'trees'),
    ('b5', '5.5', 'Counting choices', 'bt'),
    ('ch6', '6', 'Backtracking', 'bt'),
    ('b6', '6.5', 'Pairs, sets and grids', 'graph'),
    ('ch7', '7', 'Graphs: concepts and representation', 'graph'),
    ('b7', '7.5', 'One loop, two bags', 'graph'),
    ('ch8', '8', 'DFS and BFS', 'graph'),
    ('b8', '8.5', 'Caches and greedy choices', 'dp'),
    ('ch9', '9', 'Dynamic Programming I', 'dp'),
    ('b9', '9.5', 'Prefixes and 2D tables', 'dp'),
    ('ch10', '10', 'Dynamic Programming II (2D)', 'dp'),
    ('b10', '10.5', 'Choosing the technique', 'exam'),
    ('ch11', '11', 'Greedy algorithms', 'dp'),
    ('ch12', '12', 'Graphs II: order, cycles, weights', 'graph'),
    ('ch13', '13', 'Monotonic stacks and queues', 'trees'),
    ('ch14', '14', 'Contest toolkit', 'found'),
    ('ch15', '15', 'Bridges: tools you know, combined', 'dp'),
    ('ch16', '16', 'Contest readiness', 'found'),
    ('ch17', '17', 'Appendix: beyond the outline', 'found'),
]

EXAM_ORDER = [
    ('mock', 'X1', 'Mock quiz exam', 'exam'),
    ('drills', 'X2', 'Syntax recall drills', 'exam'),
    ('bugs', 'X3', 'Spot the bug', 'exam'),
    ('order', 'X4', 'Put the lines in order', 'exam'),
    ('mistakes', 'X5', 'My mistakes', 'exam'),
    ('practice', 'X6', 'Practice problems', 'exam'),
    ('cards', 'X7', 'Flashcards and glossary', 'exam'),
    ('cheat', 'X8', 'Cheat sheet', 'exam'),
]

ALL_SECTIONS = STOP_ORDER + [('ladder', 'L', 'The Ladder', 'ladder')] + EXAM_ORDER
STOP_IDS = {s[0] for s in STOP_ORDER}
EXAM_IDS = {s[0] for s in EXAM_ORDER}
ORDER_INDEX = {s[0]: idx for idx, s in enumerate(ALL_SECTIONS)}

REQUIRED_OFFSTAGE_IDS = {
    'top', 'mapDots', 'mapT',
    'blankList', 'blankScore', 'blankReset',
    'bugList', 'bugScore', 'bugReset',
    'parList', 'parScore', 'parReset',
    'mockStart', 'mockBox', 'mockResult', 'mockScore', 'mockLive',
    'deckSummary', 'deckGo', 'deckBox', 'deckClear'
}


# Focus mode pre-paint bootstrap (v7). Plain string, not an f-string, so braces stay single.
# Reads localStorage "ada-focus" and sets the <html> attributes focus_mode.js keeps in sync, before
# site.css paints. Only the listed values are accepted; anything else falls back to the default.
FM_FONT_URLS = {
    'lexend': 'https://fonts.googleapis.com/css2?family=Lexend:wght@400;600;700&display=swap',
    'plex': 'https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:ital,wght@0,400;0,600;0,700;1,400&display=swap',
}
FOCUS_PREPAINT_SCRIPT = (
    '<script>try{var d=document.documentElement,f=JSON.parse(localStorage.getItem("ada-focus")||"null");'
    'if(!f||typeof f!=="object"||Array.isArray(f))f={};'
    'if(f.on===true)d.setAttribute("data-focus","1");'
    'd.setAttribute("data-focus-accent",f.accent==="calm"?"calm":"vivid");'
    'if(f.palette==="site")d.setAttribute("data-focus-palette","site");'
    'var fo=f.font;if(fo==="lexend"||fo==="plex"||fo==="system")d.setAttribute("data-read-font",fo);'
    'if(f.size==="18"||f.size==="20"||f.size==="22")d.setAttribute("data-read-size",f.size);'
    'if(f.spacing==="wide")d.setAttribute("data-read-spacing","wide");'
    'if(f.measure==="64")d.setAttribute("data-read-measure","64");'
    'if(f.motion==="reduce")d.setAttribute("data-fm-motion","reduce");'
    'if(fo==="lexend"||fo==="plex"){var l=document.createElement("link");l.id="fmFontLink";l.rel="stylesheet";'
    'l.href=fo==="lexend"?"' + FM_FONT_URLS['lexend'] + '":"' + FM_FONT_URLS['plex'] + '";document.head.appendChild(l);}'
    '}catch(_){try{document.documentElement.setAttribute("data-focus-accent","vivid");}catch(__){}}</script>'
)


def extract_sections(html):
    """Extract every <section class="topic"...>...</section> block by id and stamp data-order."""
    sections = {}
    pattern = re.compile(
        r'(<section class="topic(?:\s+half)?" id="([^"]+)"[^>]*>.*?\n</section>)',
        re.S
    )
    for m in pattern.finditer(html):
        full_sec, sid = m.group(1), m.group(2)
        ord_idx = ORDER_INDEX.get(sid, 99)
        full_sec = re.sub(
            r'^<section class="topic(\s+half)?" id="([^"]+)"',
            lambda sm: f'<section class="topic{sm.group(1) or ""}" id="{sm.group(2)}" data-order="{ord_idx}"',
            full_sec,
            count=1
        )
        sections[sid] = full_sec
    return sections


def make_offstage_stub(sec_html, sid):
    """Reduce an offstage section to an empty skeleton.

    The base runtime only needs, from sections that are not on screen:
    the <section> tag itself (id, data-group, data-num, data-title, data-order drive the
    sidebar, progress counts and map dots) and empty elements carrying the ids in
    REQUIRED_OFFSTAGE_IDS (scripts attach listeners / write into them unconditionally).
    Everything else (prose, code, labs, quizzes) is dropped, which is what keeps each route small.
    """
    open_m = re.match(r'<section\b[^>]*>', sec_html)
    assert open_m, f'offstage section {sid} has no opening tag'
    hooks = []
    for m in re.finditer(r'<([a-zA-Z][\w-]*)\b[^>]*\sid="([^"]+)"[^>]*>', sec_html[open_m.end():]):
        tag, hid = m.group(1), m.group(2)
        if hid in REQUIRED_OFFSTAGE_IDS:
            hooks.append(m.group(0) + ('' if tag.lower() in ('input', 'img', 'br', 'hr') else f'</{tag}>'))
    return open_m.group(0) + ''.join(hooks) + '</section>'


RUNTIME_SCRIPT_RE = re.compile(r'<script>(.*?)</script>', re.S)
_RUNTIME = []  # shared runtime script bodies, identical on every route


def _record_runtime(bodies):
    if not _RUNTIME:
        _RUNTIME.extend(bodies)
    assert bodies == _RUNTIME, 'runtime scripts differ between routes; cannot share assets/runtime-N.js'


def externalize_runtime_scripts(h, prefix):
    """Move the shared notebook runtime (plain inline <script> blocks after </main>) into
    assets/runtime-N.js so the browser downloads and caches it once instead of on every page.
    Each block stays a separate classic script, so execution order and error isolation are unchanged."""
    main_close = h.index('</main>')
    head, tail = h[:main_close], h[main_close:]
    bodies = []

    def repl(m):
        bodies.append(m.group(1))
        return f'<script src="{prefix}assets/runtime-{len(bodies)}.js"></script>'

    tail = RUNTIME_SCRIPT_RE.sub(repl, tail)
    return head + tail, bodies


def extract_json_datasets(html):
    """Evaluate the notebook's data script blocks in Node to dump clean JSON files."""
    os.makedirs(P('dist', 'data'), exist_ok=True)
    scripts = re.findall(r'<script>\n?(.*?)</script>', html, re.S)
    data_js = '\n;\n'.join(scripts[:6])
    extractor = r"""
const fs = require('fs');
global.window = global;
global.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
global.document = {
  querySelectorAll: () => [],
  querySelector: () => null,
  getElementById: () => null,
  createElement: () => ({ style: {}, classList: { add: () => {} }, appendChild: () => {}, addEventListener: () => {}, setAttribute: () => {} }),
  addEventListener: () => {},
  body: { appendChild: () => {}, classList: { toggle: () => {}, add: () => {} } },
  documentElement: { setAttribute: () => {}, getAttribute: () => 'dark' }
};
global.matchMedia = () => ({ matches: false, addEventListener: () => {} });
""" + data_js + r"""
;
const outDir = process.argv[1];
const path = require('path');
fs.writeFileSync(path.join(outDir, 'ladder.json'), JSON.stringify(window.LADDER2 || LADDER, null, 2));
fs.writeFileSync(path.join(outDir, 'quizzes.json'), JSON.stringify(QUIZ, null, 2));
fs.writeFileSync(path.join(outDir, 'drills.json'), JSON.stringify({
  topic_names: TOPIC_NAMES,
  extra_qs: EXTRA_QS,
  blanks: BLANKS,
  bugs: BUGS,
  parsons: PARSONS
}, null, 2));
"""
    patched_extractor = extractor.replace('const LAD = [], seen = new Set();', 'const LAD = [], seen = new Set(); window.LADDER2 = LAD;')
    res = subprocess.run(['node', '-e', patched_extractor, P('dist', 'data')], capture_output=True, text=True)
    if res.returncode != 0:
        raise RuntimeError('JSON extraction failed:\n' + res.stderr)


def rewrite_links_for_context(fragment_html, page_kind):
    """Rewrite href="#ch12", href="#ladder", href="#mock", href="#v-..." for multi-page routes."""
    prefix = '../' if page_kind in ('stop', 'exam') else ''

    def repl(m):
        target = m.group(1)
        if target in STOP_IDS:
            return f'href="{"" if page_kind == "stop" else prefix + "stops/"}{target}.html"'
        if target == 'ladder':
            return f'href="{prefix}ladder.html"'
        if target.startswith('v-'):
            return f'href="{prefix}ladder.html#{target}"'
        if target in EXAM_IDS:
            return f'href="{"" if page_kind == "exam" else prefix + "exam/"}{target}.html"'
        return m.group(0)

    return re.sub(r'href="#([^"]+)"', repl, fragment_html)


def build_top_bar_html(page_kind, active_num, active_title):
    prefix = '../' if page_kind in ('stop', 'exam') else ''
    return f'''<div id="siteTopBar" role="banner">
  <div style="display:flex;align-items:center;gap:8px;min-width:0;">
    <button type="button" id="leftRailToggleBtn" class="stb-btn stb-icon-btn" aria-controls="rail" aria-expanded="true" title="Toggle Study Map sidebar ([)" aria-label="Toggle Study Map sidebar">◧</button>
    <a class="stb-brand" href="{prefix}hub.html">
      <span class="stb-mark">ADA</span>
      <span class="stb-brand-text">GOD OF ADA</span>
    </a>
    <span class="stb-breadcrumb">/ [{active_num}] {active_title}</span>
  </div>
  <button type="button" id="cmdSearchBtn" class="stb-search-btn" aria-label="Search stops and problems">
    <span>Search 29 stops, 380 problems &amp; templates…</span>
    <span class="stb-kbd">⌘K</span>
  </button>
  <div class="stb-actions">
    <a class="stb-btn" href="{prefix}hub.html" title="Command Hub">🗺️ <span class="stb-lbl">Hub</span></a>
    <a class="stb-btn" href="{prefix}ladder.html" title="380-Problem Ladder">🪜 <span class="stb-lbl">Ladder (380)</span></a>
    <button type="button" id="workbenchBtn" class="stb-btn" aria-pressed="false" title="Toggle Split Workbench (\\)">⧉ <span class="stb-lbl-md">Workbench Split</span></button>
    <button type="button" id="rightRailToggleBtn" class="stb-btn stb-icon-btn" aria-expanded="true" title="Toggle Right Sidebar (])" aria-label="Toggle Right Sidebar">◨</button>
    <button type="button" id="exportImportBtn" class="stb-btn" title="Export or Import Progress JSON">⇅ <span class="stb-lbl-md">Backup / Sync</span></button>
    <span id="fmStreak" class="fm-streak" hidden aria-live="polite"></span>
    <button type="button" id="focusBtn" class="stb-btn" aria-haspopup="dialog" aria-expanded="false" aria-controls="fmPanel" title="Focus mode and reading settings (F)">◎ <span class="stb-lbl-md">Focus</span></button>
    <button type="button" id="topThemeBtn" class="stb-btn stb-icon-btn" title="Switch light or dark theme" aria-label="Switch light or dark theme">◐</button>
  </div>
</div>'''


def build_dialogs_html():
    return '''<dialog id="cmdPaletteDialog" closedby="any" class="ada-dialog" aria-labelledby="cmdDlgTitle">
  <div class="ada-dlg-head">
    <strong id="cmdDlgTitle">Jump to Stop, Algorithm, or Ladder Problem</strong>
    <form method="dialog" style="margin:0"><button type="submit" class="stb-btn">Esc</button></form>
  </div>
  <div class="ada-dlg-body">
    <input type="search" id="cmdSearchInput" placeholder="Type e.g. Dijkstra, Kahn, Tree DP, Chakravyuh, LC 743…" style="width:100%;padding:9px 12px;border-radius:6px;border:1px solid var(--fs-border);background:var(--fs-raised);color:var(--fs-text);font-size:14px;" />
    <div id="cmdSearchResults" class="cmd-results"></div>
  </div>
  <div class="ada-dlg-foot">
    <span><kbd>⌘K</kbd> Search</span>
    <span><kbd>[</kbd> Study Map</span>
    <span><kbd>]</kbd> Right Pane</span>
    <span><kbd>\\</kbd> Workbench</span>
    <span><kbd>Alt</kbd>+<kbd>←</kbd>/<kbd>→</kbd> Prev/Next Stop</span>
  </div>
</dialog>

<dialog id="exportImportDialog" closedby="any" class="ada-dialog" aria-labelledby="expDlgTitle">
  <div class="ada-dlg-head">
    <strong id="expDlgTitle">Portable Progress — Export / Import JSON (Roadmap P1)</strong>
    <form method="dialog" style="margin:0"><button type="submit" class="stb-btn">Close</button></form>
  </div>
  <div class="ada-dlg-body">
    <p style="margin:0 0 12px;font-size:13px;color:var(--fs-muted);">Export your understood stops, 380-problem Ladder ticks, and Mistakes Deck to a JSON file, or paste/import an export from another device. Merging never overwrites newer progress.</p>
    <div style="display:flex;gap:8px;margin-bottom:12px;">
      <button type="button" id="downloadExportBtn" class="stb-btn">⬇ Download Progress (.json)</button>
      <button type="button" id="applyImportBtn" class="stb-btn">⬆ Merge Imported JSON</button>
    </div>
    <textarea id="importJsonTextarea" rows="7" placeholder=\'{"app":"ada-notebook","schema":1,"data":{...}}\' style="width:100%;font-family:var(--f-mono);font-size:12px;padding:10px;border-radius:6px;border:1px solid var(--fs-border);background:var(--fs-raised);color:var(--fs-text);"></textarea>
    <div id="importFeedbackMsg" style="margin-top:8px;font-size:13px;font-weight:500;"></div>
  </div>
</dialog>

<button type="button" id="backToTopBtn" class="stb-btn back-to-top-btn" hidden aria-label="Scroll back to top" title="Scroll back to top">↑ Top</button>'''


def build_right_rails_html(page_kind):
    prefix = '../' if page_kind in ('stop', 'exam') else ''
    return f'''<div id="rightRailResizer" class="ada-resizer" role="separator" aria-orientation="vertical" aria-label="Resize right sidebar" tabindex="0" title="Drag to resize right pane · Double-click to reset"></div>
<aside id="onThisStop" aria-label="On this stop">
  <div class="ots-card">
    <div class="ots-title">
      <span>On This Stop</span>
      <button type="button" id="otsCollapseBtn" class="ots-collapse-btn" title="Collapse Outline (])" aria-label="Collapse Outline sidebar">»</button>
    </div>
    <button type="button" id="otsDoneBtn" class="stb-btn" style="width:100%;justify-content:center;margin-bottom:10px;font-weight:600;">○ Mark Stop Understood</button>
    <ul id="onThisStopList" class="ots-list"></ul>
  </div>
  <div class="ots-card">
    <div class="ots-title">
      <span>Practice on Ladder</span>
      <span>Top Picks</span>
    </div>
    <div id="otsLadderList" style="display:flex;flex-direction:column;gap:5px;margin-bottom:8px;"></div>
    <div style="display:flex;flex-direction:column;gap:6px;border-top:1px solid var(--fs-border);padding-top:8px;">
      <a class="stb-btn" href="{prefix}ladder.html">🪜 Open Full Ladder (380)</a>
      <a class="stb-btn" href="{prefix}exam/mock.html">⚡ Take 20-Q Mock Exam</a>
      <a class="stb-btn" href="{prefix}exam/mistakes.html">🎯 Review Mistakes Deck</a>
      <a class="stb-btn" href="{prefix}exam/cheat.html">📋 Final Template Sheet</a>
    </div>
  </div>
</aside>

<aside id="workbenchDock" data-group="found" aria-label="Interactive Workbench Split Pane">
  <div class="wb-header">
    <strong style="font-size:13px;white-space:nowrap;">Interactive Workbench</strong>
    <div class="wb-tabs">
      <button type="button" class="wb-tab active" data-wb-tab="code">Code</button>
      <button type="button" class="wb-tab" data-wb-tab="labs">Labs</button>
      <button type="button" class="wb-tab" data-wb-tab="quiz">Quiz</button>
      <button type="button" id="wbWidthCycleBtn" class="wb-close-btn" title="Cycle Workbench width (Compact / 50-50 / Wide)" aria-label="Cycle Workbench width">⇔</button>
      <button type="button" id="workbenchCloseBtn" class="wb-close-btn" title="Close Split Workbench (\\)" aria-label="Close Split Workbench">✕</button>
    </div>
  </div>
  <div id="workbenchBody" class="wb-body"></div>
</aside>'''


def build_stop_pager_html(active_id, page_kind):
    """Sequential Prev/Next navigation that preserves all 11 bridge half-stops (b0..b10) and ch0..ch17."""
    order = STOP_ORDER if page_kind == 'stop' else (EXAM_ORDER if page_kind == 'exam' else ALL_SECTIONS)
    idx = next((i for i, item in enumerate(order) if item[0] == active_id), -1)
    if idx == -1:
        return ''
    prev_item = order[idx - 1] if idx > 0 else None
    next_item = order[idx + 1] if idx + 1 < len(order) else None

    cards = []
    if prev_item:
        cards.append(f'<a href="{prev_item[0]}.html"><span class="sp-dir">← Previous Stop [{prev_item[1]}]</span><span class="sp-name">{prev_item[2]}</span></a>')
    else:
        prefix = '../' if page_kind in ('stop', 'exam') else ''
        cards.append(f'<a href="{prefix}hub.html"><span class="sp-dir">← Command Hub</span><span class="sp-name">Course Transit Map &amp; Overview</span></a>')

    if next_item:
        cards.append(f'<a href="{next_item[0]}.html" style="text-align:right"><span class="sp-dir">Next Stop [{next_item[1]}] →</span><span class="sp-name">{next_item[2]}</span></a>')
    else:
        prefix = '../' if page_kind in ('stop', 'exam') else ''
        cards.append(f'<a href="{prefix}ladder.html" style="text-align:right"><span class="sp-dir">Up Next →</span><span class="sp-name">The Ladder (380 Problems)</span></a>')

    return '<nav class="stop-pager" aria-label="Stop pagination">' + ''.join(cards) + '</nav>'


def build_command_hub_html():
    groups = [
        ('Foundations & Contest Readiness', [('ch0', '0'), ('b0', '0.5'), ('ch1', '1'), ('b1', '1.5'), ('ch2', '2'), ('ch14', '14'), ('ch16', '16'), ('ch17', '17')]),
        ('Sorting, Trees, Heaps & Monotonic', [('b2', '2.5'), ('ch3', '3'), ('b3', '3.5'), ('ch4', '4'), ('b4', '4.5'), ('ch5', '5'), ('ch13', '13')]),
        ('Backtracking & Combinatorics', [('b5', '5.5'), ('ch6', '6')]),
        ('Graphs I & Graphs II (Topo, Shortest Paths, MST)', [('b6', '6.5'), ('ch7', '7'), ('b7', '7.5'), ('ch8', '8'), ('ch12', '12')]),
        ('Dynamic Programming, Greedy & Combined Bridges', [('b8', '8.5'), ('ch9', '9'), ('b9', '9.5'), ('ch10', '10'), ('ch11', '11'), ('ch15', '15'), ('b10', '10.5')]),
    ]
    title_map = {s[0]: s[2] for s in ALL_SECTIONS}
    rows_html = []
    for gname, items in groups:
        pills = []
        for sid, snum in items:
            pills.append(f'<a class="hub-stop-pill" href="stops/{sid}.html"><strong>{snum}</strong> {title_map[sid]}</a>')
        rows_html.append(f'<div class="hub-line-row"><div class="hub-line-head"><span>{gname}</span><span style="color:var(--fs-muted);font-size:12px;">{len(items)} stops</span></div><div class="hub-stop-pills">{"".join(pills)}</div></div>')

    exam_pills = [f'<a class="hub-stop-pill" href="exam/{eid}.html"><strong>{enum}</strong> {etitle}</a>' for eid, enum, etitle, _ in EXAM_ORDER]

    return f'''<section id="commandHubView">
  <div style="display:flex;align-items:baseline;justify-content:space-between;flex-wrap:wrap;gap:12px;margin-bottom:16px;">
    <div>
      <h1 style="font-size:24px;font-weight:600;margin:0;">ADA Study Command Center</h1>
      <p style="margin:4px 0 0;font-size:14px;color:var(--fs-muted);">29 course stops, 147+ brute-force-verified Python templates, 380 rated Ladder problems, and 8 interactive exam tools.</p>
    </div>
    <div style="display:flex;flex-wrap:wrap;gap:8px;">
      <a class="stb-btn" id="hubResumeBtn" href="stops/ch12.html">Resume Stop 12: Graphs II →</a>
      <a class="stb-btn" href="ladder.html">Open The Ladder →</a>
      <a class="stb-btn" href="v4-classic.html" title="Open classic single-file notebook">Single-Page Classic View</a>
    </div>
  </div>

  <div id="hubKpiStrip" class="hub-kpi-strip">
    <div class="hub-kpi">
      <div class="hub-kpi-lbl">Stops understood</div>
      <div class="hub-kpi-val" id="hubKpiStops">0 / 29</div>
      <div class="hub-kpi-sub">Across 5 transit lines</div>
    </div>
    <div class="hub-kpi">
      <div class="hub-kpi-lbl">Ladder solved</div>
      <div class="hub-kpi-val" id="hubKpiLadder">0 / 380</div>
      <div class="hub-kpi-sub">Warm-up → Exam → Ego tier</div>
    </div>
    <div class="hub-kpi">
      <div class="hub-kpi-lbl">Mistakes deck</div>
      <div class="hub-kpi-val" id="hubKpiDeck">0</div>
      <div class="hub-kpi-sub">Queued for spaced review</div>
    </div>
    <div class="hub-kpi">
      <div class="hub-kpi-lbl">Backup status</div>
      <div class="hub-kpi-val" id="hubKpiSync">Ready</div>
      <div class="hub-kpi-sub">JSON Export / Import</div>
    </div>
  </div>

  <div class="hub-grid">
    <div class="hub-panel">
      <h3>Interactive Course Transit Lines (Click any stop to open its dedicated page)</h3>
      <div class="hub-line-list">
        {''.join(rows_html)}
      </div>
    </div>
    <div style="display:flex;flex-direction:column;gap:16px;">
      <div class="hub-panel">
        <h3>Exam Prep &amp; Drill Suite (X1–X8)</h3>
        <div class="hub-stop-pills">
          {''.join(exam_pills)}
        </div>
      </div>
      <div class="hub-panel">
        <h3>High-Yield End-Sem Priority Path</h3>
        <ol style="margin:0;padding-left:18px;font-size:13.5px;line-height:1.6;">
          <li><a href="stops/ch12.html"><strong>Stop 12: Graphs II</strong></a> — Topo sort, Dijkstra stale-entry proof, Bellman-Ford, MST</li>
          <li><a href="stops/ch10.html"><strong>Stop 10: DP II</strong></a> &amp; <a href="stops/ch11.html"><strong>Stop 11: Greedy</strong></a> — Knapsack family &amp; exchange proofs</li>
          <li><a href="stops/ch15.html"><strong>Stop 15: Bridges</strong></a> — Tree DP, DAG DP, Binary Search + Graph check</li>
          <li><a href="stops/ch16.html"><strong>Stop 16: Contest Readiness</strong></a> — 13 memory templates &amp; 3-hour mock</li>
          <li><a href="ladder.html"><strong>The Ladder</strong></a> — Timed 3-problem Codeforces &amp; LeetCode mocks</li>
        </ol>
      </div>
    </div>
  </div>
</section>'''


def patch_runtime_scripts(html):
    """Patch base runtime scripts so multi-page routes preserve sidebar order, expose window.LADDER, and link EXTRA_QS."""
    # 1. Expose window.LADDER2 = LAD; window.LADDER = LAD; inside ladder.js IIFE
    html = html.replace(
        'const LAD = [], seen = new Set();',
        'const LAD = [], seen = new Set(); window.LADDER2 = LAD; window.LADDER = LAD;',
        1
    )
    # 2. Refresh Ladder table & XP bars when ada-ladder-change fires (e.g. after JSON import)
    html = html.replace(
        "window.addEventListener('ada-ladder-change', () => { done = ls2Get(KEY, {}); });",
        "window.addEventListener('ada-ladder-change', () => { done = ls2Get(KEY, {}); paintHead(); paintTable(); });",
        1
    )
    # 3. Sort sections by data-order so #navLines never scrambles when an active section is placed in #activeStopStage
    html = html.replace(
        'const sections = $$("section.topic");',
        'const sections = $$("section.topic").sort((a, b) => (+a.dataset.order || 0) - (+b.dataset.order || 0));',
        1
    )
    # 4. Only run #navLines IntersectionObserver on classic all-in-one view (not multi-page routes)
    html = html.replace(
        'sections.forEach(s => io.observe(s));',
        'if (!document.getElementById("adaOffstagePool")) sections.forEach(s => io.observe(s));',
        1
    )
    # 5. Map EXTRA_QS topics to stop section IDs in #mockResult so every missed Mock Exam topic is clickable
    html = html.replace(
        'const extras = shuffle(EXTRA_QS.map((q, qi) => Object.assign({topic: q.t, sec: null, mid: `q:extra:${qi}`}, q))).slice(0, 6);',
        'const EXTRA_SEC = {"Quick Sort":"ch3","Heaps":"ch5","Binary trees and BSTs":"ch4","DFS and BFS":"ch8","Backtracking":"ch6","Complexity":"ch2","Dynamic programming I":"ch9","Dynamic programming II":"ch10","Graphs II":"ch12","Greedy":"ch11","Monotonic stacks":"ch13","Contest toolkit":"ch14","Bridges":"ch15"};\n  const extras = shuffle(EXTRA_QS.map((q, qi) => Object.assign({topic: q.t, sec: EXTRA_SEC[q.t] || null, mid: `q:extra:${qi}`}, q))).slice(0, 6);',
        1
    )
    # 6. Offstage sections are empty skeletons, so the sidebar search also consults the
    #    shared full-text index (assets/search-text.js, loaded async) for stops not on this page
    html = html.replace(
        'const hit = !term || txt.includes(term);',
        'const hit = !term || txt.includes(term) || ((window.ADA_SECTION_TEXT || {})[s.id] || "").includes(term);',
        1
    )
    return html


class _TextExtractor(HTMLParser):
    def __init__(self):
        super().__init__()
        self.parts = []

    def handle_data(self, data):
        self.parts.append(data)


def build_search_text(sections_map):
    """Lower-cased text of every section (what section.textContent gave the search before)."""
    out = {}
    for sid, sec_html in sections_map.items():
        t = _TextExtractor()
        t.feed(sec_html)
        out[sid] = re.sub(r'\s+', ' ', ''.join(t.parts)).strip().lower()
    return 'window.ADA_SECTION_TEXT = ' + json.dumps(out, ensure_ascii=False) + ';\n'


def render_route_page(base_html, sections_map, active_ids, page_kind, page_title, badge_num, is_hub=False):
    """Assemble a standalone multi-page HTML document for a specific route."""
    prefix = '../' if page_kind in ('stop', 'exam') else ''

    # 1. Inject <meta name="color-scheme" content="light dark">, pre-paint ada-theme2 + sidebar state bootstrap,
    #    the Focus mode / reading settings pre-paint (FOCUS_PREPAINT_SCRIPT), and site.css
    head_inject = f'''<meta name="color-scheme" content="light dark">
<script>try{{var r=document.documentElement,t=JSON.parse(localStorage.getItem("ada-theme2"));if(!t)t=localStorage.getItem("color-scheme");if(t==="dark"||t==="light"){{r.setAttribute("data-theme",t);document.querySelector('meta[name="color-scheme"]').content=t;}}var lc=localStorage.getItem("ada-left-collapsed");if(lc==="1")r.setAttribute("data-left-collapsed","1");var oc=localStorage.getItem("ada-ots-collapsed");if(oc==="1"||oc==="0")r.setAttribute("data-ots-collapsed",oc);var lw=parseInt(localStorage.getItem("ada-left-rail-w")||"",10);if(lw>=180&&lw<=420)r.style.setProperty("--user-left-rail-w",lw+"px");var ow=parseInt(localStorage.getItem("ada-ots-w")||"",10);if(ow>=200&&ow<=380)r.style.setProperty("--user-ots-w",ow+"px");var ww=localStorage.getItem("ada-wb-w");if(ww&&/^(\\d{{3,4}}px|\\d{{2}}vw)$/.test(ww))r.style.setProperty("--user-wb-w",ww);}}catch(_){{}}</script>
{FOCUS_PREPAINT_SCRIPT}
<link rel="manifest" href="{prefix}manifest.json">
<link rel="stylesheet" href="{prefix}assets/site.css">'''

    h = re.sub(r'<title>.*?</title>',
               lambda _: f'<title>{page_title} — GOD OF ADA</title>\n' + head_inject, base_html, count=1)
    # Remove the redundant inline <style>...</style> block because dist/assets/site.css already contains base_css + redesign_css in the right cascade order
    h = re.sub(r'<style>[\s\S]*?</style>\s*', '', h, count=1)

    # 2. Add body class and data-page-kind
    route_id = active_ids[0] if active_ids else 'hub'
    h = h.replace('<body>', f'<body class="atlas-shell" data-page-kind="{page_kind}" data-active-route="{route_id}">', 1)

    # 3. Extract the header + intro boxes and the sections block inside <main class="main" id="main">
    main_tag = '<main class="main" id="main">'
    main_start = h.index(main_tag) + len(main_tag)
    first_sec = h.index('<section class="topic" id="ch0"')
    last_sec_m = list(re.finditer(r'</section>', h[:h.index('</main>')]))[-1]
    last_sec_end = last_sec_m.end()

    raw_header = h[main_start:first_sec]
    # Strip the opening <div class="col"> and extract the entire #quickBanner (which has a nested <div class="lbl">)
    raw_header = re.sub(r'^\s*<div class="col">\s*', '', raw_header, count=1)
    qb_match = re.search(r'(<div class="box tip" id="quickBanner"[^>]*>.*?</div>.*?</p></div>)\s*', raw_header, re.S)
    quick_banner_html = qb_match.group(1) if qb_match else ''
    if qb_match:
        raw_header = raw_header[:qb_match.start()] + raw_header[qb_match.end():]

    active_html_parts = []
    offstage_html_parts = []

    if is_hub:
        active_html_parts.append(build_command_hub_html())
        active_html_parts.append(rewrite_links_for_context(raw_header, page_kind))
    else:
        offstage_html_parts.append(raw_header)

    for sid, _, _, _ in ALL_SECTIONS:
        sec_raw = sections_map[sid]
        if sid in active_ids and not is_hub:
            rewritten = rewrite_links_for_context(sec_raw, page_kind)
            active_html_parts.append(rewritten)
            if page_kind in ('stop', 'exam'):
                active_html_parts.append(build_stop_pager_html(sid, page_kind))
        else:
            offstage_html_parts.append(make_offstage_stub(sec_raw, sid))

    new_main_inner = (
        '\n<div class="col">\n' +
        quick_banner_html + '\n' +
        '<div id="activeStopStage">\n' +
        '\n'.join(active_html_parts) +
        '\n</div>\n<div id="adaOffstagePool" hidden style="display:none!important" aria-hidden="true">\n' +
        '\n'.join(offstage_html_parts) +
        '\n</div>\n</div>\n'
    )

    h = h[:main_start] + new_main_inner + h[h.index('</main>'):]

    # 4. Inject Top Bar right after <body ...>, Left Resizer before <main>, and Right Rails right after </main>
    body_tag_end = h.index('>', h.index('<body')) + 1
    top_bar = build_top_bar_html(page_kind, badge_num, page_title)
    h = h[:body_tag_end] + '\n' + top_bar + '\n' + h[body_tag_end:]

    left_resizer = '<div id="leftRailResizer" class="ada-resizer" role="separator" aria-orientation="vertical" aria-label="Resize Study Map sidebar" aria-controls="rail" tabindex="0" title="Drag to resize Study Map · Double-click to reset"></div>'
    h = h.replace('<main class="main" id="main">', left_resizer + '\n<main class="main" id="main">', 1)

    main_close = h.index('</main>') + len('</main>')
    right_rails = build_right_rails_html(page_kind)
    h = h[:main_close] + '\n' + right_rails + '\n' + h[main_close:]

    # 5. Patch runtime scripts and inject dialogs + store.js + site_shell.js + focus_mode.js + sidebar multi-page link enhancer
    h = patch_runtime_scripts(h)
    h, runtime_bodies = externalize_runtime_scripts(h, prefix)
    _record_runtime(runtime_bodies)

    nav_rewrite_js = f'''<script async src="{prefix}assets/search-text.js"></script>
<script src="{prefix}assets/store.js"></script>
<script src="{prefix}assets/site_shell.js"></script>
<script src="{prefix}assets/focus_mode.js"></script>
<script>
(function(){{
  var ctx = "{page_kind}";
  var activeId = "{route_id}";
  var navLinks = document.querySelectorAll('#navLines a[href^="#"]');
  Array.prototype.forEach.call(navLinks, function(a){{
    var raw = a.getAttribute('href');
    if (window.ADASiteShell && window.ADASiteShell.resolveInternalHref) {{
      a.setAttribute('href', window.ADASiteShell.resolveInternalHref(raw, ctx));
    }}
    if (raw === '#' + activeId) {{
      a.classList.add('active');
    }} else {{
      a.classList.remove('active');
    }}
  }});
  // Hub card + saved Study map scroll, before the first paint so the map does not jump.
  if (window.ADASiteShell && window.ADASiteShell.prepareStudyMapRail) window.ADASiteShell.prepareStudyMapRail();
}})();
</script>'''

    dialogs = build_dialogs_html()
    h = h.replace('</body>', dialogs + '\n' + nav_rewrite_js + '\n</body>', 1)
    return h


def write_pwa_files():
    manifest = {
        "name": "GOD OF ADA — Interactive Algorithms & Exam Prep Atlas",
        "short_name": "GOD OF ADA",
        "start_url": "./hub.html",
        "display": "standalone",
        "background_color": "#0c0e12",
        "theme_color": "#1b6c80",
        "description": "29 interactive stops, 147+ brute-force-tested Python templates, 380 rated Ladder problems, and 8 exam tools."
    }
    open(P('dist', 'manifest.json'), 'w', encoding='utf-8').write(json.dumps(manifest, indent=2))

    stop_routes = [f"'./stops/{sid}.html'" for sid, _, _, _ in STOP_ORDER]
    exam_routes = [f"'./exam/{eid}.html'" for eid, _, _, _ in EXAM_ORDER]
    runtime_assets = [f"'./assets/runtime-{i}.js'" for i in range(1, len(_RUNTIME) + 1)]
    extra_assets = ',\n  '.join(runtime_assets + stop_routes + exam_routes)

    # Routes are small now (shared runtime lives in assets/runtime-N.js), so precaching
    # every page keeps the whole atlas usable offline for roughly 1-2 MB in total.
    # dist/data/*.json are export artefacts, not read by any page, so they are not precached.
    sw_code = f"""const CACHE_NAME = 'ada-atlas-v7';
const CORE_ASSETS = [
  './',
  './index.html',
  './hub.html',
  './ladder.html',
  './manifest.json',
  './assets/site.css',
  './assets/store.js',
  './assets/site_shell.js',
  './assets/focus_mode.js',
  './assets/search-text.js',
  {extra_assets}
];

self.addEventListener('install', (event) => {{
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)).then(() => self.skipWaiting())
  );
}});

self.addEventListener('activate', (event) => {{
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
}});

// Network first, so a fresh deploy shows up at once. But a click must never hang on a slow or
// flaky connection: if the network has not answered within NAV_TIMEOUT_MS and a cached copy
// exists, serve that copy and let the network response refresh the cache in the background.
const NAV_TIMEOUT_MS = 3500;

self.addEventListener('fetch', (event) => {{
  const req = event.request;
  if (req.method !== 'GET') return;
  const network = fetch(req).then((res) => {{
    if (res && (res.ok || res.type === 'opaque')) {{
      const clone = res.clone();
      caches.open(CACHE_NAME).then((cache) => cache.put(req, clone)).catch(() => {{}});
    }}
    return res;
  }});
  event.waitUntil(network.then(() => {{}}, () => {{}}));
  event.respondWith(new Promise((resolve, reject) => {{
    let done = false;
    const finish = (res) => {{ if (!done && res) {{ done = true; resolve(res); }} }};
    const timer = setTimeout(() => {{ caches.match(req).then(finish); }}, NAV_TIMEOUT_MS);
    network.then((res) => {{ clearTimeout(timer); finish(res); }}, () => {{
      clearTimeout(timer);
      if (done) return;
      caches.match(req)
        .then((hit) => hit || (req.mode === 'navigate' ? caches.match('./hub.html') : undefined))
        .then((hit) => {{ if (hit) finish(hit); else if (!done) {{ done = true; reject(new TypeError('offline and not cached')); }} }});
    }});
  }}));
}});
"""
    open(P('dist', 'sw.js'), 'w', encoding='utf-8').write(sw_code)


def main():
    # 1. Run build.py to produce canonical dist/index.html
    subprocess.run([sys.executable, P('build.py')], check=True)
    base_html = open(P('dist', 'index.html'), encoding='utf-8').read()

    # 2. Extract all 38 sections into src/stops/<id>.html
    os.makedirs(P('src', 'stops'), exist_ok=True)
    sections_map = extract_sections(base_html)
    assert len(sections_map) == 38, f'Expected 38 sections, got {len(sections_map)}'
    for sid, sec_html in sections_map.items():
        open(P('src', 'stops', f'{sid}.html'), 'w', encoding='utf-8').write(sec_html + '\n')

    # 3. Extract structured JSON files into dist/data/
    extract_json_datasets(base_html)

    # 4. Write modular assets into dist/assets/
    os.makedirs(P('dist', 'assets'), exist_ok=True)
    style_m = re.search(r'<style>(.*?)</style>', base_html, re.S)
    base_css = style_m.group(1) if style_m else ''
    redesign_css = open(P('src', 'css', 'site_redesign.css'), encoding='utf-8').read()
    open(P('dist', 'assets', 'site.css'), 'w', encoding='utf-8').write(base_css + '\n\n' + redesign_css)
    shutil.copyfile(P('src', 'js', 'store.js'), P('dist', 'assets', 'store.js'))
    shutil.copyfile(P('src', 'js', 'site_shell.js'), P('dist', 'assets', 'site_shell.js'))
    shutil.copyfile(P('src', 'js', 'focus_mode.js'), P('dist', 'assets', 'focus_mode.js'))

    # 5. Save byte-identical v4 single file at dist/v4-classic.html
    shutil.copyfile(P('dist', 'index.html'), P('dist', 'v4-classic.html'))

    os.makedirs(P('dist', 'stops'), exist_ok=True)
    os.makedirs(P('dist', 'exam'), exist_ok=True)

    # 6. Render Command Hub to both dist/hub.html and dist/index.html so http://localhost:8080/ opens the Hub directly
    hub_html = render_route_page(base_html, sections_map, [], 'root', 'Command Hub', 'HUB', is_hub=True)
    open(P('dist', 'hub.html'), 'w', encoding='utf-8').write(hub_html)
    open(P('dist', 'index.html'), 'w', encoding='utf-8').write(hub_html)

    ladder_html = render_route_page(base_html, sections_map, ['ladder'], 'root', 'The Ladder (380 Problems & Vault)', 'L')
    open(P('dist', 'ladder.html'), 'w', encoding='utf-8').write(ladder_html)

    for sid, snum, stitle, _ in STOP_ORDER:
        stop_page = render_route_page(base_html, sections_map, [sid], 'stop', stitle, f'Stop {snum}')
        open(P('dist', 'stops', f'{sid}.html'), 'w', encoding='utf-8').write(stop_page)

    for eid, enum, etitle, _ in EXAM_ORDER:
        exam_page = render_route_page(base_html, sections_map, [eid], 'exam', etitle, enum)
        open(P('dist', 'exam', f'{eid}.html'), 'w', encoding='utf-8').write(exam_page)

    # 7. Write the shared runtime scripts collected while rendering routes
    for old in os.listdir(P('dist', 'assets')):
        if re.fullmatch(r'runtime-\d+\.js', old):
            os.remove(P('dist', 'assets', old))
    for i, body in enumerate(_RUNTIME, 1):
        open(P('dist', 'assets', f'runtime-{i}.js'), 'w', encoding='utf-8').write(body)
    open(P('dist', 'assets', 'search-text.js'), 'w', encoding='utf-8').write(build_search_text(sections_map))

    # 8. Write PWA manifest.json and sw.js
    write_pwa_files()

    print(f'built multi-page site: 38 extracted stops in src/stops/, 29 dist/stops/*.html, 8 dist/exam/*.html, dist/hub.html, dist/index.html, dist/ladder.html, dist/data/*.json, dist/assets/*')


if __name__ == '__main__':
    main()
