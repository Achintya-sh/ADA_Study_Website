import re, sys, os, json
ROOT = os.path.dirname(os.path.abspath(__file__))
P = lambda *a: os.path.join(ROOT, *a)
H = open(P('src', 'original', 'nb.html'), encoding='utf-8').read()      # the original notebook
SN = open(P('src', 'snippets', 'snips.py'), encoding='utf-8').read()
CODE = {m.group(1): m.group(2).rstrip() + '\n' for m in re.finditer(r'#@@ (\w+)\n(.*?)(?=\n#@@ |\Z)', SN, re.S)}

def tpl(path):
    s = open(path, encoding='utf-8').read()
    return {m.group(1): m.group(2).strip('\n') for m in re.finditer(r'<!--@@ (\w+) -->\n(.*?)(?=\n<!--@@ |\Z)', s, re.S)}
T = {}
for f in ('templates_a.html', 'templates_b.html', 'templates_c.html', 'templates_d.html', 'templates_e.html'):
    T.update(tpl(P('src', 'templates', f)))

def replace_once(text, old, new, name):
    """str.replace that must match exactly once: a patch whose target text changed fails the build, naming the patch."""
    n = text.count(old)
    if n != 1:
        raise SystemExit('patch "%s": expected exactly 1 match, found %d for %r (the target text in the sources changed)' % (name, n, old[:80]))
    return text.replace(old, new)

def fill(html):
    def rep(m):
        name = m.group(1)
        if name not in CODE: raise SystemExit('missing code block ' + name)
        return '<script type="text/plain" class="code">\n' + CODE[name] + '</script>'
    return re.sub(r'\{\{code:(\w+)\}\}', rep, html)

def section(id_):
    m = re.search(r'<section class="topic" id="%s"[^>]*>.*?\n</section>' % id_, H, re.S)
    if not m: raise SystemExit('no section ' + id_)
    return m

def body(id_, keep_idea=False):
    s = section(id_).group(0)
    s = re.sub(r'^<section[^>]*>\n', '', s)
    s = re.sub(r'<div class="topic-head">.*?</div></div>\n', '', s, count=1, flags=re.S)
    if not keep_idea:
        s = re.sub(r'<div class="box idea">.*?</div>\n', '', s, count=1, flags=re.S)
    s = re.sub(r'<div class="quiz" data-quiz="\w+"></div>\n?', '', s)
    s = re.sub(r'\n</section>$', '', s)
    return s.strip('\n')

def head(id_, num, title, meta, group):
    return ('<section class="topic" id="%s" data-group="%s" data-num="%s" data-title="%s">\n'
            '<div class="topic-head"><div class="badge">%s</div><div><div class="meta">%s</div><h2>%s</h2></div></div>\n') % (id_, group, num, title, num, meta, title)

# ---------- new stops
c2, c3, c4 = body('c2'), body('c3'), body('c4', keep_idea=True)
ch11 = (head('ch11', '11', 'Greedy algorithms', 'Dynamic programming and greedy line · weeks 1–12', 'dp') + c4 + '\n' + T['ch11_extra'] + '\n' + T['ch11_more'] +
        '\n<div class="quiz" data-quiz="c4"></div>\n</section>')
ch12 = head('ch12', '12', 'Graphs II: order, cycles, weights', 'Graphs line · week 11', 'graph') + T['ch12'] + '\n</section>'
ch13 = head('ch13', '13', 'Monotonic stacks and queues', 'Sorting and trees line · a stop your outline lists', 'trees') + T['ch13'] + '\n</section>'
ch14 = head('ch14', '14', 'Contest toolkit', 'Foundations line · Python, limits, routine, tricks', 'found') + T['ch14'] + '\n</section>'
ch15 = head('ch15', '15', 'Bridges: tools you know, combined', 'Dynamic programming and greedy line · tree DP, DAG DP, binary search, union-find, heaps, trie', 'dp') + T['ch15'] + '\n</section>'
ch16 = head('ch16', '16', 'Contest readiness', 'Foundations line · constraints, Python pitfalls, templates, interview, 3-hour mock', 'found') + T['ch16'] + '\n</section>'
ch17 = head('ch17', '17', 'Appendix: beyond the outline', 'Foundations line · merge sort, amortised analysis, hashing, what comes next', 'found') + T['ch17'] + '\n</section>'
ch18 = head('ch18', '18', 'Python toolkit: the standard library', 'Foundations line · sys, math, deque, Counter, heapq, bisect, itertools, functools', 'found') + T['ch18'] + '\n</section>'
ladder = head('ladder', 'L', 'The Ladder', 'Practise at the edge of your ability', 'ladder') + T['ladder'] + '\n</section>'
new_block = '\n\n'.join([
    '<!-- ===================================================== 11 -->', ch11,
    '<!-- ===================================================== 12 -->', ch12,
    '<!-- ===================================================== 13 -->', ch13,
    '<!-- ===================================================== 14 -->', ch14,
    '<!-- ===================================================== 15 -->', ch15,
    '<!-- ===================================================== 16 -->', ch16,
    '<!-- ===================================================== 17 -->', ch17,
    '<!-- ===================================================== 18 -->', ch18,
    '<!-- ===================================================== LADDER -->', ladder]) + '\n\n'

# ---------- cut the old contest line (c1..c5) and drop in the new stops
a = H.index('<!-- ===================================================== C1 -->')
mock = H.index('<section class="topic" id="mock"')
H = H[:a] + new_block + H[mock:]

# ---------- patterns appended to existing stops (before each stop's own quiz)
def inject(stop_quiz, html, after=''):
    global H
    marker = '<div class="quiz" data-quiz="%s"></div>' % stop_quiz
    assert H.count(marker) == 1, (marker, H.count(marker))
    H = H.replace(marker, html + '\n' + marker + after)

inject('s7', T['ch7_weights']); inject('s3', T['ch3']); inject('s4', T['ch4']); inject('s5', T['ch5']); inject('s6', T['ch6'])
inject('s8', T['ch8_head'] + '\n' + c2 + '\n' + T['ch8_func'], '\n<div class="quiz" data-quiz="c2"></div>\n<div class="quiz" data-quiz="e0"></div>')
inject('s10', T['ch10_head'] + '\n' + c3 + '\n' + T['ch10_knap'] + '\n' + T['ch10_conv'], '\n<div class="quiz" data-quiz="c3"></div>\n<div class="quiz" data-quiz="e2"></div>')

H = fill(H)

# ---------- internal links from the dissolved lines
# The old rewrite of href="#c1".."#c5" / "#e0".."#e4" (to LINK below) matched nothing on every build (the
# sections that carried those links are gone), so it was removed. A new link to a dissolved id would be a
# dead link, so it is an error: point it at the stop that now holds the material.
LINK = {'c1': 'ch14', 'c2': 'ch8', 'c3': 'ch10', 'c4': 'ch11', 'c5': 'ladder', 'e0': 'ch8', 'e1': 'ch14', 'e2': 'ch10', 'e3': 'ch12', 'e4': 'ladder'}
_dead = sorted(set(re.findall(r'href="#(c[1-5]|e[0-4])"', H)))
if _dead:
    raise SystemExit('dead links to dissolved stops: %s; use %s instead' % (_dead, {k: LINK[k] for k in _dead}))
H = replace_once(H, '<a href="#ch9">stop 9</a></td></tr>\n<tr><td>Signal Propagation', '<a href="#ch10">stop 10</a></td></tr>\n<tr><td>Signal Propagation', 'signal-propagation-link')

# ---------- intro, title, plan
H = replace_once(H, '<h1>Algorithms from zero: 22 stops to exam day</h1>', '<h1>Algorithms from zero: 30 stops, then the Ladder</h1>', 'intro-h1')
H = replace_once(H, '<title>ADA exam notes: complexity, sorting, trees, graphs, DP</title>', '<title>GOD OF ADA (single-page classic): complexity, sorting, trees, graphs, DP</title>', 'classic-title')
_m = re.search(r'<p><b>Coding contest coming up\?</b>.*?</p>', H, re.S)
if not _m: raise SystemExit('patch "intro-contest-paragraph": the "Coding contest coming up?" paragraph is gone from nb.html')
old_p = _m.group(0)
H = H.replace(old_p, '<p><b>Coding contests and the end-sem?</b> Every topic ends with a <i>Patterns for contests</i> section: the words that give a problem away, tested Python templates, and the twists, with the problems from your own contests marked. Stops 11–17 add greedy, Graphs II, monotonic stacks, the contest toolkit, tools combined, contest readiness and an appendix beyond the outline. <b>The Ladder</b> (last stop before Exam prep) holds the practice problems for every topic, rated on both Codeforces and LeetCode scales.</p>')
H = replace_once(H, '<li><b>Session 5, 1½ h</b>', '<li><b>Session 5, 3 h</b> Stops 11 to 14: greedy, Graphs II, monotonic stacks and the toolkit, then your first Ladder problems at the Foundation tier</li>\n    <li><b>Session 6, 3 h</b> Stops 15 to 17: tools combined, contest readiness (type the template sheet from memory), then the three-hour mock contest</li>\n    <li><b>Session 7, 1½ h</b>', 'session-plan-5')
box = '''</header>

<section class="box tip" style="margin-top:28px">
  <div class="lbl" data-ico="🧭">What changed</div>
  <p>The separate Contest line is gone: its templates now sit inside the topic that owns them, under <i>Patterns for contests</i>. New stops: <a href="#ch11">11 Greedy</a>, <a href="#ch12">12 Graphs II</a>, <a href="#ch13">13 Monotonic stacks</a>, <a href="#ch14">14 Contest toolkit</a>. <a href="#ladder">The Ladder</a> holds every practice problem, from warm-ups to the Ego tier, with XP, ranks and a streak.</p>
  <p><b>Version 4:</b> a rebuilt <a href="#ch12">Graphs II</a> (topological sort, Dijkstra, Bellman–Ford, Floyd–Warshall and spanning trees in full), greedy exchange arguments, memo → table → one-row conversions in <a href="#ch10">stop 10</a>, new stops <a href="#ch15">15 Bridges</a>, <a href="#ch16">16 Contest readiness</a> and <a href="#ch17">17 Appendix</a>, three-problem LeetCode mocks on the Ladder, and new quiz, spot-the-bug, fill-in and ordering items. The exam-prep stops are now labelled X1 to X8.</p>
  <p><b>Version 6:</b> weighted graphs and monotonic structures, researched from university and textbook sources: a new <a href="#ch7">weights section in stop 7</a>; labs in <a href="#ch12">stop 12</a> for topological sort, 0-1 BFS, Bellman–Ford, Floyd–Warshall, Kruskal and Prim, and union-find, plus diagrams; and stack and deque labs with fuller theory in <a href="#ch13">stop 13</a>.</p>
</section>'''
assert H.count('</header>') == 1
H = H.replace('</header>', box)

# ---------- v4: relabel the exam-prep stops X1..X8 (ids and storage keys are untouched)
for k, (id_, old) in enumerate([('mock', 11), ('drills', 12), ('bugs', 13), ('order', 14), ('mistakes', 15), ('practice', 16), ('cards', 17), ('cheat', 18)], 1):
    m = re.search(r'(<section class="topic" id="%s"[^>]*data-num=")%d(".*?<div class="badge">)%d(</div>)' % (id_, old, old), H, re.S)
    assert m, id_
    H = H[:m.start()] + m.group(1) + 'X%d' % k + m.group(2) + 'X%d' % k + m.group(3) + H[m.end():]

# ---------- v4: hero map gets a second row for the stops added after the original route (11-17)
assert H.count('viewBox="0 0 940 170" width="940" height="170"') == 1
H = H.replace('viewBox="0 0 940 170" width="940" height="170"', 'viewBox="0 0 940 200" width="940" height="200"')
assert H.count('<g id="mapDots"></g>') == 1
H = H.replace('<g id="mapDots"></g>', '<path d="M45 148 H425" stroke="var(--line)" stroke-width="4" stroke-linecap="round"/><text x="30" y="122" font-size="12" font-weight="700" style="fill:var(--muted)">Added stops</text><g id="mapDots"></g>')
assert H.count('ch10:[870,60]};') == 1
H = H.replace('ch10:[870,60]};', 'ch10:[870,60],ch11:[60,148],ch12:[110,148],ch13:[160,148],ch14:[210,148],ch15:[260,148],ch16:[310,148],ch17:[360,148],ch18:[410,148]};')

# ---------- CSS
css = '''
/* ---------- patterns, ladder ---------- */
[data-group=ladder]{--lc:var(--l-contest)}
.pat-head{margin:38px 0 12px;padding:10px 14px;border-left:6px solid var(--lc);background:var(--surface-2);border-radius:0 10px 10px 0;font-size:21px}
.xpbar{height:10px;border-radius:99px;background:var(--surface-2);border:1px solid var(--line);overflow:hidden;margin:2px 0}
.xpbar i{display:block;height:100%;background:var(--l-contest);transition:width .4s}
.tierbars{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px 14px;margin:6px 0 2px}
.tb{display:flex;flex-direction:column;gap:3px;font-size:13.5px;color:var(--muted)}
.tb b{color:var(--ink);font-family:var(--f-mono)}
.tbar{height:7px;border-radius:99px;background:var(--surface-2);border:1px solid var(--line);overflow:hidden}
.tbar i{display:block;height:100%}
.tabs{display:flex;flex-wrap:wrap;gap:6px}
.lab[data-w=ladder2] table td:nth-child(3){white-space:nowrap}
.prob details > p{margin:8px 0}
.ed.rej{stroke:var(--line);stroke-dasharray:5 4;opacity:.7}
.fig{margin:18px 0;padding:12px;border:1px solid var(--line);border-radius:12px;background:var(--surface)}
.fig svg{display:block;max-width:100%;height:auto;margin:0 auto}
.fig figcaption{font-size:14.5px;color:var(--muted);margin-top:8px}
.fig .gn circle{cursor:default}
/* ---------- stop 18: Python toolkit labs ---------- */
.pyrow{display:flex;flex-wrap:wrap;gap:4px;align-items:flex-end;margin:6px 0}
.pycell{display:flex;flex-direction:column;align-items:center;min-width:38px;padding:6px 6px 3px;border:2px solid var(--line);border-radius:8px;background:var(--surface);font-family:var(--f-mono,monospace);transition:background .2s,border-color .2s}
.pycell b{font-size:15px;color:var(--ink)}
.pycell span{font-size:11px;color:var(--muted)}
.pycell.hot{background:var(--hl);border-color:var(--cur)}
.pycell.ok{border-color:var(--good);background:var(--good-bg)}
.pycell.dim{opacity:.35;border-style:dashed}
.pygap{width:6px;align-self:stretch;position:relative;border-radius:3px}
.pygap.on{width:auto;min-width:6px;background:transparent;display:flex;flex-direction:column;justify-content:flex-end;gap:2px}
.pygap em{font-style:normal;font-size:11.5px;font-weight:700;white-space:nowrap;padding:1px 6px;border-radius:99px}
.pygap em.l{background:var(--accent-soft,var(--surface-2));color:var(--ink);border:1px solid var(--accent)}
.pygap em.r{background:var(--warn-bg,var(--surface-2));color:var(--ink);border:1px solid var(--warn,var(--line))}
.pybar-row{display:grid;grid-template-columns:minmax(110px,auto) 1fr auto;gap:10px;align-items:center;margin:4px 0;font-size:14px}
.pybar{height:14px;border-radius:99px;background:var(--surface-2);border:1px solid var(--line);overflow:hidden}
.pybar i{display:block;height:100%;transition:width .4s}
.pybar i.good{background:var(--good)} .pybar i.bad{background:var(--bad)}
.pycount{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:16px;margin:10px 0}
.pycount .lbl2,.pycmp .lbl2{font-family:var(--f-mono,monospace);font-size:12.5px;color:var(--muted);margin-bottom:6px}
.pygrp{font-size:14px;margin:3px 0}
.pyiter{display:flex;flex-wrap:wrap;gap:5px;max-height:260px;overflow:auto}
@media (prefers-reduced-motion:reduce){.pycell,.pybar i{transition:none}}
</style>'''
i = H.index('</style>'); H = H[:i] + css + H[i + len('</style>'):]

# ---------- JS
H, _n = re.subn(r'const GROUPS = \[.*?\];', 'const GROUPS = [["found","Foundations"],["trees","Sorting and trees"],["bt","Backtracking"],["graph","Graphs"],["dp","Dynamic programming and greedy"],["ladder","The Ladder"],["exam","Exam prep"]];', H, count=1, flags=re.S)
if _n != 1: raise SystemExit('patch "nav-groups": const GROUPS = [...] not found exactly once in nb.html (%d)' % _n)
n_before = H.count('sec: k.startsWith("s") ? "ch" + k.slice(1) : k')
H = H.replace('sec: k.startsWith("s") ? "ch" + k.slice(1) : k', 'sec: (window.SECMAP || {})[k] || (k.startsWith("s") ? "ch" + k.slice(1) : k)')
assert n_before == 1, n_before
ew, lj = open(P('src', 'js', 'e_widgets.js'), encoding='utf-8').read(), open(P('src', 'js', 'ladder.js'), encoding='utf-8').read()
sys.path.insert(0, P('src', 'data'))
import exam_v4
cx = open(P('src', 'js', 'c_extra.js'), encoding='utf-8').read().replace('__V4_DATA__', json.dumps(exam_v4.DATA, ensure_ascii=False))
cx += '\n' + open(P('src', 'js', 'srs.js'), encoding='utf-8').read()
assert '</script>' not in cx
lm = open(P('src', 'js', 'lc_mocks.js'), encoding='utf-8').read()
gw = open(P('src', 'js', 'g_widgets.js'), encoding='utf-8').read()
assert '</script>' not in gw
pw = open(P('src', 'js', 'py_widgets.js'), encoding='utf-8').read()
assert '</script>' not in pw
core = H.index('/* ===== core helpers')
ends = [m.start() + core for m in re.finditer('</script>', H[core:])]
pos = ends[1] + len('</script>')
H = H[:pos] + '\n<script>\n' + ew + '\n</script>\n<script>\n' + lj + '\n</script>\n<script>\n' + cx + '\n</script>\n<script>\n' + lm + '\n</script>\n<script>\n' + gw + '\n</script>\n<script>\n' + pw + '\n</script>' + H[pos:]

open(P('dist', 'index.html'), 'w', encoding='utf-8').write(H)
print('built', len(H), 'bytes')
