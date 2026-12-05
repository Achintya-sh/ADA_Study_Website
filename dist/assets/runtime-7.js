
/* ===== v6: weighted-graph and monotonic-structure labs =====
   Each lab precomputes frames with a pure function (exposed on window.ADA_LAB_ALGOS for tests)
   and renders them with the shared Stepper. Uses core helpers h, sv, btn, Stepper, parseNums, WIDGETS. */
(function () {
  'use strict';
  const INF = Infinity;
  const fmt = x => x === INF ? '∞' : x === -INF ? '−∞' : String(x).replace('-', '−');
  let gid = 0;

  /* ---------- graph painter with curved antiparallel edges ---------- */
  function drawG(o) {
    const id = 'g6m' + (++gid);
    const R = 17;
    const s = sv('svg', { viewBox: `0 0 ${o.W} ${o.H}`, style: `min-width:${Math.min(o.W, 480)}px`, role: 'img', 'aria-label': o.label || 'Graph drawing' });
    if (o.directed) {
      const defs = sv('defs');
      [['', 'var(--muted)'], ['T', 'var(--accent)'], ['L', 'var(--cur)'], ['X', 'var(--line)']].forEach(([k, col]) => {
        defs.append(sv('marker', { id: id + k, viewBox: '0 0 10 8', refX: 9, refY: 4, markerWidth: 8, markerHeight: 7, orient: 'auto' }, sv('path', { d: 'M0,0 L10,4 L0,8 z', fill: col })));
      });
      s.append(defs);
    }
    const has = new Set(o.edges.map(e => e.u + '>' + e.v));
    const labels = [];
    o.edges.forEach(e => {
      const a = o.pos[e.u], b = o.pos[e.v], cls = e.cls || '';
      const mk = cls.includes('look') ? 'L' : cls.includes('tree') ? 'T' : cls.includes('rej') ? 'X' : '';
      const bend = o.directed && has.has(e.v + '>' + e.u) ? 26 : 0;
      const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1;
      const cx = (a[0] + b[0]) / 2 - dy / L * bend, cy = (a[1] + b[1]) / 2 + dx / L * bend;
      const d1x = cx - a[0], d1y = cy - a[1], l1 = Math.hypot(d1x, d1y) || 1;
      const d2x = b[0] - cx, d2y = b[1] - cy, l2 = Math.hypot(d2x, d2y) || 1;
      const tip = o.directed ? R + 3 : R;
      const x1 = a[0] + d1x / l1 * R, y1 = a[1] + d1y / l1 * R, x2 = b[0] - d2x / l2 * tip, y2 = b[1] - d2y / l2 * tip;
      s.append(sv('path', { class: 'ed ' + cls, d: `M${x1},${y1} Q${cx},${cy} ${x2},${y2}`, 'marker-end': o.directed ? `url(#${id + mk})` : null }));
      if (e.w !== undefined) {
        // label a little nearer the tail (t = 0.42 on the curve) so crossing edges keep their labels apart
        const t = o.directed ? 0.42 : 0.5, q0 = (1 - t) * (1 - t), q1 = 2 * t * (1 - t), q2 = t * t;
        const mx = q0 * a[0] + q1 * cx + q2 * b[0], my = q0 * a[1] + q1 * cy + q2 * b[1];
        labels.push([mx, my, fmt(e.w), cls]);
      }
    });
    labels.forEach(([mx, my, t, cls]) => {
      const wdt = Math.max(22, 8 + 7 * t.length);
      s.append(sv('rect', { x: mx - wdt / 2, y: my - 10, width: wdt, height: 20, rx: 5, fill: 'var(--surface)', stroke: cls.includes('look') ? 'var(--cur)' : 'var(--line)' }));
      s.append(sv('text', { x: mx, y: my + 1, 'text-anchor': 'middle', 'dominant-baseline': 'central', 'font-size': 12, 'font-weight': 700, style: 'fill:var(--ink)' }, t));
    });
    o.pos.forEach((p, i) => {
      if (!p) return;
      const g = sv('g', { class: 'gn ' + ((o.nodeCls && o.nodeCls[i]) || '') }, sv('circle', { cx: p[0], cy: p[1], r: R }), sv('text', { x: p[0], y: p[1] }, o.names ? o.names[i] : i));
      if (o.sub && o.sub[i] !== undefined && o.sub[i] !== null) g.append(sv('text', { x: p[0], y: p[1] + (p[1] < o.H / 2 ? -26 : 31), 'font-size': 12, 'font-weight': 700, style: 'fill:var(--muted)' }, o.sub[i]));
      s.append(g);
    });
    return s;
  }
  const viz = () => h('div', { class: 'viz' });
  const capEl = () => h('p', { class: 'cap', 'aria-live': 'polite' });
  const setCap = (c, f) => { c.textContent = f.msg; c.className = 'cap' + (f.done ? (f.bad ? ' bad' : ' good') : ''); };
  function rowTable(heads, rows) {
    const t = h('table', { class: 'mat dpt' });
    t.append(h('tr', {}, ...heads.map(x => h('th', {}, x))));
    rows.forEach(r => t.append(h('tr', {}, ...r.map(c => (c && c.nodeType) ? c : (typeof c === 'object' && c !== null ? h(c.th ? 'th' : 'td', { class: c.cls || '' }, c.t) : h('td', {}, c))))));
    return h('div', { class: 'tw' }, t);
  }
  const chips = (arr, label, front) => h('div', { class: 'row' }, h('span', { class: 'mini' }, label),
    ...(arr.length ? arr.map((x, i) => h('span', { class: 'chip' + (front && i === 0 ? ' hot' : '') }, x)) : [h('span', { class: 'chip z' }, 'empty')]));

  /* =================================================================== */
  /* 1. Kahn's topological sort                                           */
  /* =================================================================== */
  const TOPO = {
    pos: [[300, 230], [470, 230], [150, 130], [300, 130], [470, 40], [150, 40]],
    base: [[5, 2], [5, 0], [4, 0], [4, 1], [2, 3], [3, 1]],
    cyc: [3, 5]
  };
  function topoFrames(n, E) {
    const indeg = Array(n).fill(0), adj = Array.from({ length: n }, () => []);
    E.forEach(([u, v]) => { adj[u].push(v); indeg[v]++; });
    const q = [], order = [], gone = new Set(), F = [];
    for (let v = 0; v < n; v++) if (indeg[v] === 0) q.push(v);
    const snap = (msg, x) => F.push(Object.assign({ indeg: indeg.slice(), q: q.slice(), order: order.slice(), gone: new Set(gone), msg }, x || {}));
    snap(`Count incoming edges. In-degree 0 means nothing must come first, so ${q.join(' and ') || 'no vertex'} ${q.length === 1 ? 'goes' : 'go'} into the queue.`);
    while (q.length) {
      const u = q.shift(); order.push(u);
      snap(`Pop ${u} and append it to the order. Every edge out of ${u} is now satisfied.`, { u });
      for (const v of adj[u]) {
        indeg[v]--; gone.add(u + '>' + v);
        if (indeg[v] === 0) q.push(v);
        snap(`Remove ${u} → ${v}: in-degree of ${v} drops to ${indeg[v]}.` + (indeg[v] === 0 ? ` It reaches 0, so ${v} joins the queue.` : ''), { u, v, look: u + '>' + v });
      }
    }
    const ok = order.length === n;
    snap(ok ? `Queue empty and all ${n} vertices are out: ${order.join(' → ')} is a topological order. Each vertex and edge is handled once: O(V + E).`
            : `Queue empty but only ${order.length} of ${n} vertices came out. The rest never reached in-degree 0: they lie on or behind a directed cycle, so no topological order exists.`, { done: true, bad: !ok });
    return { frames: F, order, ok };
  }
  function wTopo(b) {
    const cyc = h('input', { type: 'checkbox', 'aria-label': 'Add edge 3 to 5' });
    const v = viz(), info = h('div'), cap = capEl(), sp = h('div');
    let E = [];
    const stp = Stepper(sp, f => {
      const ncls = {};
      f.order.forEach(x => ncls[x] = 'dn'); f.q.forEach(x => ncls[x] = 'hl');
      if (f.u !== undefined) ncls[f.u] = 'cur';
      if (f.done && f.bad) for (let i = 0; i < 6; i++) if (!f.order.includes(i)) ncls[i] = 'hr';
      v.innerHTML = '';
      v.append(drawG({ W: 560, H: 280, pos: TOPO.pos, directed: true, label: 'Directed graph for Kahn’s algorithm',
        edges: E.map(([a, c]) => ({ u: a, v: c, cls: f.look === a + '>' + c ? 'look' : f.gone.has(a + '>' + c) ? 'rej' : '' })),
        nodeCls: ncls, sub: f.indeg.map(d => 'in ' + d) }));
      info.innerHTML = '';
      info.append(chips(f.q, 'Queue (front first): ', true), h('div', { class: 'row' }, h('span', { class: 'mini' }, 'Order: '), ...(f.order.length ? f.order.map(x => h('span', { class: 'chip' }, x)) : [h('span', { class: 'chip z' }, 'empty')])));
      setCap(cap, f);
    });
    function run() { E = TOPO.base.concat(cyc.checked ? [TOPO.cyc] : []); stp.set(topoFrames(6, E).frames); }
    cyc.addEventListener('change', run);
    b.append(h('p', { class: 'how' }, 'Grey numbers are in-degrees. Faded edges have been removed. Tick the box to add 3 → 5, which closes the cycle 5 → 2 → 3 → 5.'),
      h('div', { class: 'row' }, h('label', {}, cyc, ' add edge 3 → 5 (creates a cycle)')), v, info, cap, sp);
    run();
  }

  /* =================================================================== */
  /* 2. Bellman–Ford, edge by edge and round by round                     */
  /* =================================================================== */
  const BF = {
    pos: [[60, 150], [250, 50], [250, 250], [460, 50], [460, 250]],
    names: ['s', 't', 'y', 'x', 'z'],
    edges: [[0, 1, 6], [0, 2, 7], [1, 2, 8], [1, 3, 5], [1, 4, -4], [2, 3, -3], [2, 4, 9], [3, 1, -2], [4, 3, 7], [4, 0, 2]]
  };
  function bfFrames(n, E, src, copyMode, rounds) {
    let dist = Array(n).fill(INF), par = Array(n).fill(null); dist[src] = 0;
    const F = [], hist = [dist.slice()];
    const snap = (msg, x) => F.push(Object.assign({ dist: dist.slice(), par: par.slice(), hist: hist.map(r => r.slice()), msg }, x || {}));
    const R = rounds || n - 1;
    snap(`Start: dist[source] = 0, everything else ∞. Each round relaxes all ${E.length} edges in the fixed order shown. ${copyMode ? 'Copy mode: each round reads only the previous round’s values, so round k finds the best paths of at most k edges.' : 'In-place mode: an update can be used by a later edge in the same round, which only speeds things up.'}`, { round: 0 });
    let stoppedEarly = false;
    for (let r = 1; r <= R; r++) {
      const old = dist.slice(); let changed = false;
      for (let i = 0; i < E.length; i++) {
        const [u, v, w] = E[i], du = copyMode ? old[u] : dist[u];
        if (du !== INF && du + w < dist[v]) {
          const was = dist[v]; dist[v] = du + w; par[v] = u; changed = true;
          snap(`Round ${r}, edge ${u}→${v} (${fmt(w)}): ${fmt(du)} + ${fmt(w)} = ${fmt(du + w)} < ${fmt(was)}, so dist[${v}] = ${fmt(du + w)}.`, { round: r, ei: i, hit: true, v });
        } else {
          snap(`Round ${r}, edge ${u}→${v} (${fmt(w)}): ` + (du === INF ? `dist[${u}] is still ∞, nothing to offer.` : `${fmt(du)} + ${fmt(w)} = ${fmt(du + w)} is not below ${fmt(dist[v])}. No change.`), { round: r, ei: i });
        }
      }
      hist.push(dist.slice());
      if (!changed) { stoppedEarly = r; snap(`Round ${r} changed nothing, so no later round can change anything either: stop early. After round k every shortest path of at most k edges is exact, and with no negative cycle no shortest path needs more than V − 1 = ${n - 1} edges.`, { round: r, roundEnd: true }); break; }
      snap(`End of round ${r}. Distances so far are at most the best path of ≤ ${r} edge${r === 1 ? '' : 's'} (exactly that in copy mode).`, { round: r, roundEnd: true });
    }
    let cycle = false;
    if (!rounds && !stoppedEarly) {
      for (let i = 0; i < E.length; i++) {
        const [u, v, w] = E[i];
        if (dist[u] !== INF && dist[u] + w < dist[v]) { cycle = true; snap(`Check pass: edge ${u}→${v} still improves (${fmt(dist[u])} + ${fmt(w)} < ${fmt(dist[v])}). After V − 1 rounds that is only possible if a negative cycle is reachable: shortest paths are undefined.`, { round: 'check', ei: i, hit: true, done: true, bad: true }); break; }
      }
      if (!cycle) snap(`Check pass: no edge improves any more, so there is no reachable negative cycle. Total work O(V·E).`, { round: 'check', done: true });
    } else snap(rounds ? `Stopped after exactly ${rounds} round${rounds === 1 ? '' : 's'}: these are the best costs using at most ${rounds} edge${rounds === 1 ? '' : 's'}.` : `Final distances. Follow "from" backwards for a path. Worst case O(V·E).`, { round: 'end', done: true });
    return { frames: F, dist, cycle };
  }
  function wBellman(b) {
    const mode = h('select', { 'aria-label': 'Variant' },
      h('option', { value: 'inplace', text: 'In place (textbook)' }), h('option', { value: 'copy', text: 'Copy each round' }),
      h('option', { value: 'k2', text: 'Copy, exactly 2 rounds (≤ 2 edges)' }), h('option', { value: 'neg', text: 'Make x→t weight −8 (negative cycle)' }));
    const v = viz(), info = h('div'), cap = capEl(), sp = h('div');
    let E = BF.edges;
    const stp = Stepper(sp, f => {
      const ncls = {}; if (f.v !== undefined) ncls[f.v] = f.hit ? 'hb' : '';
      const ek = f.ei !== undefined ? E[f.ei] : null;
      const tree = f.done && !f.bad ? f.par.map((p, i) => p === null ? null : p + '>' + i).filter(Boolean) : [];
      v.innerHTML = '';
      v.append(drawG({ W: 520, H: 300, pos: BF.pos, names: BF.names, directed: true, label: 'Weighted directed graph with negative edges',
        edges: E.map(([a, c, w]) => ({ u: a, v: c, w, cls: ek && ek[0] === a && ek[1] === c ? 'look' : tree.includes(a + '>' + c) ? 'tree' : '' })),
        nodeCls: ncls, sub: f.dist.map(fmt) }));
      info.innerHTML = '';
      const order = h('div', { class: 'row' }, h('span', { class: 'mini' }, 'Edge order: '), ...E.map(([a, c, w], i) => h('span', { class: 'chip' + (i === f.ei ? ' hot' : '') }, `${BF.names[a]}→${BF.names[c]} ${fmt(w)}`)));
      const heads = ['after'].concat(BF.names);
      const rows = f.hist.map((r, i) => [{ t: i === 0 ? 'start' : 'round ' + i, th: true }].concat(r.map((d, j) => ({ t: fmt(d), cls: i > 0 && f.hist[i - 1][j] !== d ? 'mt' : '' }))));
      info.append(order, rowTable(heads, rows), h('div', { class: 'row' }, h('div', { class: 'stat' }, 'Round ', h('b', {}, String(f.round)))));
      setCap(cap, f);
    }, { extra: [{ label: 'Next round ▶▶', fn: (fr, i) => { for (let j = i + 1; j < fr.length; j++) if (fr[j].roundEnd || fr[j].done) return j; return fr.length - 1; } }] });
    function run() {
      const m = mode.value;
      E = BF.edges.map(e => e.slice());
      if (m === 'neg') E[7][2] = -8;
      stp.set(bfFrames(5, E, 0, m === 'copy' || m === 'k2', m === 'k2' ? 2 : 0).frames);
    }
    mode.addEventListener('change', run);
    b.append(h('p', { class: 'how' }, 'The textbook (CLRS) example with source s. Grey numbers are current distances; changed cells in the table are green. Use “Next round” to jump a whole round.'),
      h('div', { class: 'row' }, h('label', {}, 'Variant: ', mode)), v, info, cap, sp);
    run();
  }

  /* =================================================================== */
  /* 3. Floyd–Warshall matrix, one intermediate vertex at a time          */
  /* =================================================================== */
  const FW = {
    pos: [[80, 60], [380, 60], [380, 240], [80, 240]],
    edges: [[0, 1, 3], [1, 2, 2], [2, 3, 1], [3, 0, 2], [0, 2, 8], [3, 1, 7]]
  };
  function fwFrames(n, E) {
    const d = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => i === j ? 0 : INF));
    E.forEach(([u, v, w]) => { d[u][v] = Math.min(d[u][v], w); });
    const F = [], snap = (msg, x) => F.push(Object.assign({ d: d.map(r => r.slice()), msg }, x || {}));
    snap('Start: d[i][j] is the direct edge weight (∞ if none, 0 on the diagonal). That is the best path using no intermediate vertex at all.', { k: -1 });
    for (let k = 0; k < n; k++) {
      snap(`Now allow vertex ${k} as a stop. For every pair, test going through ${k}: d[i][j] = min(d[i][j], d[i][${k}] + d[${k}][j]). Row ${k} and column ${k} (amber) are the only values used.`, { k });
      let any = false;
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
        if (d[i][k] !== INF && d[k][j] !== INF && d[i][k] + d[k][j] < d[i][j]) {
          const was = d[i][j]; d[i][j] = d[i][k] + d[k][j]; any = true;
          snap(`d[${i}][${j}]: via ${k} costs d[${i}][${k}] + d[${k}][${j}] = ${fmt(d[i][k])} + ${fmt(d[k][j])} = ${fmt(d[i][j])} < ${fmt(was)}. Update.`, { k, i, j });
        }
      }
      if (!any) snap(`No pair improves by passing through ${k}.`, { k });
    }
    const neg = d.some((r, i) => r[i] < 0);
    snap(neg ? 'A negative number on the diagonal means some vertex reaches itself at negative cost: a negative cycle.' : `Done after ${n} phases: every entry is a true shortest distance. Three nested loops, k outermost: O(V³) time, O(V²) space.`, { k: n, done: true, bad: neg });
    return { frames: F, d };
  }
  function wFloyd(b) {
    const v = viz(), info = h('div'), cap = capEl(), sp = h('div'), n = 4;
    const stp = Stepper(sp, f => {
      const ncls = {}; if (f.k >= 0 && f.k < n) ncls[f.k] = 'hb';
      if (f.i !== undefined) { ncls[f.i] = 'hl'; ncls[f.j] = 'hl'; ncls[f.k] = 'hb'; }
      v.innerHTML = '';
      v.append(drawG({ W: 460, H: 300, pos: FW.pos, directed: true, label: 'Weighted directed graph for Floyd–Warshall',
        edges: FW.edges.map(([a, c, w]) => ({ u: a, v: c, w, cls: f.i !== undefined && ((a === f.i && c === f.k) || (a === f.k && c === f.j)) ? 'look' : '' })), nodeCls: ncls }));
      const rows = f.d.map((r, i) => [{ t: i, th: true }].concat(r.map((x, j) => ({ t: fmt(x), cls: (i === f.i && j === f.j) ? 'cur' : (f.i !== undefined && ((i === f.i && j === f.k) || (i === f.k && j === f.j))) ? 'src' : (i === f.k || j === f.k) && f.k < n ? 'mt' : '' }))));
      info.innerHTML = '';
      info.append(rowTable(['i \\ j'].concat([...Array(n).keys()]), rows), h('div', { class: 'row' }, h('div', { class: 'stat' }, 'Allowed stops: ', h('b', {}, f.k < 0 ? 'none' : f.k >= n ? '0..' + (n - 1) : '0..' + f.k))));
      setCap(cap, f);
    }, { extra: [{ label: 'Next k ▶▶', fn: (fr, i) => { for (let j = i + 1; j < fr.length; j++) if (fr[j].k !== fr[i].k) return j; return fr.length - 1; } }] });
    b.append(h('p', { class: 'how' }, 'Matrix row i, column j = best known cost from i to j. The red cell is being improved; the two blue cells are the halves of the detour through k.'), v, info, cap, sp);
    stp.set(fwFrames(n, FW.edges).frames);
  }

  /* =================================================================== */
  /* 4. Minimum spanning tree: Kruskal (with union-find) and Prim         */
  /* =================================================================== */
  const MST = {
    pos: [[60, 150], [220, 50], [220, 250], [380, 150], [520, 250], [520, 50]],
    edges: [[0, 1, 4], [0, 2, 3], [1, 2, 1], [1, 3, 2], [2, 3, 4], [3, 4, 2], [4, 5, 6], [3, 5, 7]]
  };
  const ek = (u, v) => u < v ? u + '-' + v : v + '-' + u;
  function kruskalFrames(n, E) {
    const par = [...Array(n).keys()], sz = Array(n).fill(1);
    const find = x => { while (par[x] !== x) { par[x] = par[par[x]]; x = par[x]; } return x; };
    const sorted = E.map((e, i) => [e[0], e[1], e[2], i]).sort((a, b) => a[2] - b[2] || a[3] - b[3]);
    const dec = Array(sorted.length).fill(''), F = [], tree = [];
    let total = 0;
    const snap = (msg, x) => F.push(Object.assign({ par: par.slice(), dec: dec.slice(), tree: tree.slice(), total, msg }, x || {}));
    snap('Sort the edges by weight (table on the right). Every vertex starts as its own component: parent[v] = v.', {});
    sorted.forEach(([u, v, w], i) => {
      const ru = find(u), rv = find(v);
      if (ru === rv) { dec[i] = 'skip'; snap(`${u}–${v} (${w}): find(${u}) = find(${v}) = ${ru}. Same component, so this edge would close a cycle. Skip it (cycle property: it is the heaviest edge on that cycle).`, { i, u, v }); return; }
      let a = ru, c = rv; if (sz[a] < sz[c]) [a, c] = [c, a];
      par[c] = a; sz[a] += sz[c]; tree.push(ek(u, v)); total += w; dec[i] = 'keep';
      snap(`${u}–${v} (${w}): roots ${ru} and ${rv} differ, so it joins two components. It is the lightest edge leaving either of them (cut property): keep it. Union by size: parent[${c}] = ${a}.`, { i, u, v });
    });
    const ok = tree.length === n - 1;
    snap(ok ? `Kept ${tree.length} = V − 1 edges, total weight ${total}. Sorting costs O(E log E); the union-find work is almost linear.` : `Only ${tree.length} edges kept: the graph is disconnected, so there is no spanning tree.`, { done: true, bad: !ok });
    return { frames: F, total, sorted };
  }
  function primFrames(n, E, start) {
    const adj = Array.from({ length: n }, () => []);
    E.forEach(([u, v, w]) => { adj[u].push([v, w]); adj[v].push([u, w]); });
    const inT = Array(n).fill(false), heap = [], tree = [], F = [];
    let total = 0;
    const snap = (msg, x) => F.push(Object.assign({ inT: inT.slice(), heap: heap.map(e => e.slice()), tree: tree.slice(), total, msg }, x || {}));
    const add = u => { inT[u] = true; adj[u].forEach(([v, w]) => { if (!inT[v]) heap.push([w, u, v]); }); heap.sort((a, b) => a[0] - b[0] || a[2] - b[2]); };
    add(start);
    snap(`Start the tree at ${start}. Push every edge leaving it into the heap as (weight, from, to).`, { cur: start });
    while (heap.length) {
      const [w, u, v] = heap.shift();
      if (inT[v]) { snap(`Pop (${w}, ${u}→${v}): ${v} is already in the tree, so this edge would make a cycle. Discard it (lazy deletion).`, { u, v }); continue; }
      tree.push(ek(u, v)); total += w; add(v);
      snap(`Pop (${w}, ${u}→${v}): the lightest edge leaving the tree, so it is safe by the cut property (tree vs. rest). Add ${v}, push its edges to outside vertices.`, { u, v, cur: v });
    }
    const ok = inT.every(Boolean);
    snap(ok ? `Heap empty, every vertex is in: total weight ${total}, the same as Kruskal. Each edge enters the heap at most twice: O(E log V).` : 'Heap empty but some vertices were never reached: the graph is disconnected.', { done: true, bad: !ok });
    return { frames: F, total };
  }
  function wMst(b) {
    const mode = h('select', { 'aria-label': 'Algorithm' }, h('option', { value: 'k', text: 'Kruskal (sort edges + union-find)' }), h('option', { value: 'p', text: 'Prim (grow from vertex 0, heap)' }));
    const v = viz(), info = h('div'), cap = capEl(), sp = h('div'), n = 6;
    let kr = null;
    const stp = Stepper(sp, f => {
      const ncls = {};
      if (mode.value === 'p') { f.inT.forEach((x, i) => { if (x) ncls[i] = 'dn'; }); if (f.cur !== undefined) ncls[f.cur] = 'cur'; }
      if (f.u !== undefined) { ncls[f.u] = ncls[f.u] || 'hl'; ncls[f.v] = ncls[f.v] || 'hl'; }
      const lookK = f.u !== undefined ? ek(f.u, f.v) : null;
      const skipped = mode.value === 'k' ? kr.sorted.filter((_, i) => f.dec[i] === 'skip').map(e => ek(e[0], e[1])) : [];
      v.innerHTML = '';
      v.append(drawG({ W: 580, H: 300, pos: MST.pos, label: 'Weighted undirected graph for MST',
        edges: MST.edges.map(([a, c, w]) => { const k = ek(a, c); return { u: a, v: c, w, cls: k === lookK ? 'look' : f.tree.includes(k) ? 'tree' : skipped.includes(k) ? 'rej' : '' }; }),
        nodeCls: ncls, sub: mode.value === 'k' ? f.par.map(p => 'p=' + p) : null }));
      info.innerHTML = '';
      if (mode.value === 'k') {
        info.append(rowTable(['edge', 'weight', 'decision'], kr.sorted.map(([a, c, w], i) => [{ t: `${a}–${c}`, cls: i === f.i ? 'cur' : '' }, { t: w, cls: i === f.i ? 'cur' : '' }, { t: f.dec[i] || '', cls: f.dec[i] === 'keep' ? 'mt' : f.dec[i] === 'skip' ? 'dim' : '' }])));
      } else info.append(chips(f.heap.map(([w, a, c]) => `(${w}, ${a}→${c})`), 'Heap (lightest first): ', true));
      info.append(h('div', { class: 'row' }, h('div', { class: 'stat' }, 'Tree edges ', h('b', {}, f.tree.length)), h('div', { class: 'stat' }, 'Total ', h('b', {}, f.total))));
      setCap(cap, f);
    });
    function run() { kr = kruskalFrames(n, MST.edges); stp.set(mode.value === 'k' ? kr.frames : primFrames(n, MST.edges, 0).frames); }
    mode.addEventListener('change', run);
    b.append(h('p', { class: 'how' }, 'Thick edges are in the tree, faded ones were rejected. In Kruskal mode the grey label under each vertex is its union-find parent.'),
      h('div', { class: 'row' }, h('label', {}, 'Algorithm: ', mode)), v, info, cap, sp);
    run();
  }

  /* =================================================================== */
  /* 5. Union-find forest: union by size and path compression             */
  /* =================================================================== */
  const DSU_OPS = {
    mixed: [['u', 0, 1], ['u', 2, 3], ['u', 4, 5], ['u', 6, 7], ['u', 0, 2], ['u', 4, 6], ['u', 0, 4], ['f', 7], ['f', 3]],
    chain: [['u', 1, 0], ['u', 2, 0], ['u', 3, 0], ['u', 4, 0], ['u', 5, 0], ['u', 6, 0], ['u', 7, 0], ['f', 1]]
  };
  function dsuFrames(n, ops, bySize, compress) {
    const par = [...Array(n).keys()], sz = Array(n).fill(1), F = [];
    const snap = (msg, x) => F.push(Object.assign({ par: par.slice(), msg }, x || {}));
    const find = (x, path) => {
      let r = x; while (par[r] !== r) { path.push(r); r = par[r]; }
      if (compress) path.forEach(y => { par[y] = r; });
      return r;
    };
    snap(`${n} separate sets: every element is its own root (parent[x] = x).`, {});
    ops.forEach(op => {
      if (op[0] === 'u') {
        const pa = [], pb = [], ra = find(op[1], pa), rb = find(op[2], pb);
        if (ra === rb) { snap(`union(${op[1]}, ${op[2]}): both already have root ${ra}. Nothing to do.`, { hl: [op[1], op[2]] }); return; }
        let a = ra, c = rb;
        if (bySize && sz[a] < sz[c]) [a, c] = [c, a];
        if (!bySize) { a = rb; c = ra; }
        par[c] = a; sz[a] += sz[c];
        snap(`union(${op[1]}, ${op[2]}): roots are ${ra} and ${rb}. ` + (bySize ? `Hang the smaller tree (root ${c}, size ${sz[c]}) under the larger (root ${a}), so no path gets longer than log₂ n.` : `Naive rule: hang root ${c} under root ${a}, whatever their sizes.`) + (compress && (pa.length + pb.length) ? ' The finds also flattened their paths.' : ''), { hl: [op[1], op[2]], root: a });
      } else {
        const path = []; const before = par.slice(); const r = find(op[1], path);
        snap(`find(${op[1]}): follow parents ${[op[1]].concat(path.slice(1), [r]).filter((x, i, A) => A.indexOf(x) === i).join(' → ')}, ${path.length} step${path.length === 1 ? '' : 's'}. ` + (compress && path.length > 1 ? `Path compression then points every vertex on that path straight at root ${r}.` : compress ? 'Already one step from the root.' : 'Without compression the path stays as long as it is.'), { hl: [op[1]], root: r, before });
      }
    });
    const depth = x => { let d = 0; while (par[x] !== x) { x = par[x]; d++; } return d; };
    const maxD = Math.max(...par.map((_, i) => depth(i)));
    snap(`Done. Deepest element is ${maxD} step${maxD === 1 ? '' : 's'} from its root. With both union by size and path compression a sequence of m operations costs O(m·α(n)), and α(n) ≤ 4 for any realistic n.`, { done: true });
    return { frames: F, par };
  }
  function forestLayout(par, W, H) {
    const n = par.length, kids = Array.from({ length: n }, () => []), roots = [];
    par.forEach((p, i) => { if (p === i) roots.push(i); else kids[p].push(i); });
    const width = x => kids[x].length ? kids[x].reduce((s, c) => s + width(c), 0) : 1;
    const total = roots.reduce((s, r) => s + width(r), 0), unit = W / Math.max(total, 1);
    const pos = Array(n), place = (x, left, d) => { const w = width(x); pos[x] = [left + w * unit / 2, 34 + d * 62]; let l = left; kids[x].forEach(c => { place(c, l, d + 1); l += width(c) * unit; }); };
    let l = 0; roots.forEach(r => { place(r, l, 0); l += width(r) * unit; });
    const maxY = Math.max(...pos.map(p => p[1]));
    return { pos, H: Math.max(H, maxY + 40) };
  }
  function wDsu(b) {
    const preset = h('select', { 'aria-label': 'Operations' }, h('option', { value: 'mixed', text: 'Pairs, then pairs of pairs, then find(7) and find(3)' }), h('option', { value: 'chain', text: 'Worst case for naive linking: union(k, 0) for k = 1..7, then find(1)' }));
    const bySize = h('input', { type: 'checkbox', checked: true, 'aria-label': 'Union by size' });
    const comp = h('input', { type: 'checkbox', checked: true, 'aria-label': 'Path compression' });
    const v = viz(), info = h('div'), cap = capEl(), sp = h('div'), n = 8;
    const stp = Stepper(sp, f => {
      const L = forestLayout(f.par, 520, 200), ncls = {};
      (f.hl || []).forEach(x => ncls[x] = 'hl'); if (f.root !== undefined) ncls[f.root] = 'hb';
      v.innerHTML = '';
      v.append(drawG({ W: 520, H: L.H, pos: L.pos, directed: true, label: 'Union-find forest; arrows point to parents',
        edges: f.par.map((p, i) => p === i ? null : { u: i, v: p, cls: '' }).filter(Boolean), nodeCls: ncls }));
      info.innerHTML = '';
      info.append(rowTable(['x'].concat([...Array(n).keys()]), [[{ t: 'parent[x]', th: true }].concat(f.par.map((p, i) => ({ t: p, cls: f.before && f.before[i] !== p ? 'mt' : p === i ? 'base' : '' })))]));
      setCap(cap, f);
    });
    function run() { stp.set(dsuFrames(n, DSU_OPS[preset.value], bySize.checked, comp.checked).frames); }
    [preset, bySize, comp].forEach(x => x.addEventListener('change', run));
    b.append(h('p', { class: 'how' }, 'Each tree is one set; its root names the set. Arrows point from a child to its parent. Turn the two optimisations off to see how tall the trees can get.'),
      h('div', { class: 'row' }, h('label', {}, 'Operations: ', preset)), h('div', { class: 'row' }, h('label', {}, bySize, ' union by size'), h('label', {}, comp, ' path compression')), v, info, cap, sp);
    run();
  }

  /* =================================================================== */
  /* 6. 0-1 BFS with a deque                                              */
  /* =================================================================== */
  const ZO = {
    pos: [[60, 150], [200, 50], [200, 250], [360, 50], [360, 250], [500, 150]],
    edges: [[0, 1, 1], [0, 2, 0], [2, 1, 1], [1, 3, 1], [2, 4, 1], [4, 3, 0], [3, 5, 1], [4, 5, 1]]
  };
  function zeroOneFrames(n, E, s) {
    const adj = Array.from({ length: n }, () => []);
    E.forEach(([u, v, w]) => { adj[u].push([v, w]); adj[v].push([u, w]); });
    const dist = Array(n).fill(INF), dq = [s], F = []; dist[s] = 0;
    const snap = (msg, x) => F.push(Object.assign({ dist: dist.slice(), dq: dq.slice(), msg }, x || {}));
    snap(`dist[${s}] = 0. The deque holds vertices; its front always has the smallest distance.`, {});
    while (dq.length) {
      const u = dq.shift();
      snap(`Pop ${u} from the front (dist ${dist[u]}).`, { u });
      for (const [v, w] of adj[u]) {
        if (dist[u] + w < dist[v]) {
          dist[v] = dist[u] + w;
          if (w === 0) dq.unshift(v); else dq.push(v);
          snap(`Edge ${u}–${v} costs ${w}: dist[${v}] = ${dist[v]}. ` + (w === 0 ? `A free edge keeps the same distance, so ${v} goes to the FRONT.` : `A cost-1 edge means one more, so ${v} goes to the BACK.`), { u, v, look: ek(u, v) });
        }
      }
    }
    snap(`Deque empty. The deque only ever held two distance values (d and d + 1), front ones smaller, so it behaved like Dijkstra’s heap at O(V + E) cost.`, { done: true });
    return { frames: F, dist };
  }
  function wZeroOne(b) {
    const v = viz(), info = h('div'), cap = capEl(), sp = h('div');
    const stp = Stepper(sp, f => {
      const ncls = {}; if (f.u !== undefined) ncls[f.u] = 'cur'; if (f.v !== undefined) ncls[f.v] = 'hl';
      v.innerHTML = '';
      v.append(drawG({ W: 560, H: 300, pos: ZO.pos, label: 'Graph with edge weights 0 and 1',
        edges: ZO.edges.map(([a, c, w]) => ({ u: a, v: c, w, cls: f.look === ek(a, c) ? 'look' : w === 0 ? 'tree' : '' })), nodeCls: ncls, sub: f.dist.map(fmt) }));
      info.innerHTML = '';
      info.append(chips(f.dq.map(x => `${x} (d=${fmt(f.dist[x])})`), 'Deque (front first): ', true));
      setCap(cap, f);
    });
    b.append(h('p', { class: 'how' }, 'Thick edges cost 0, thin edges cost 1. Grey numbers are distances from 0.'), v, info, cap, sp);
    stp.set(zeroOneFrames(6, ZO.edges, 0).frames);
  }

  /* =================================================================== */
  /* 7. Monotonic stack: next greater element, largest rectangle          */
  /* =================================================================== */
  function ngeFrames(a) {
    const n = a.length, ans = Array(n).fill(-1), st = [], F = [];
    const snap = (msg, x) => F.push(Object.assign({ st: st.slice(), ans: ans.slice(), msg }, x || {}));
    snap('Scan left to right. The stack holds indices still waiting for a bigger value; their values decrease from bottom to top.', {});
    for (let i = 0; i < n; i++) {
      while (st.length && a[st[st.length - 1]] < a[i]) {
        const j = st.pop(); ans[j] = a[i];
        snap(`a[${i}] = ${a[i]} is bigger than the top a[${j}] = ${a[j]}: ${a[i]} is the next greater element of index ${j}. Pop ${j}.`, { i, j });
      }
      st.push(i);
      snap(`Push index ${i} (value ${a[i]}). The stack stays decreasing: ${st.map(k => a[k]).join(' > ') || '—'}.`.replace(/ > /g, ' ≥ '), { i });
    }
    snap(`End of the array: indices still on the stack (${st.join(', ') || 'none'}) have no bigger value to their right, answer −1. Every index was pushed once and popped at most once: O(n) total.`, { done: true });
    return { frames: F, ans };
  }
  function histFrames(a) {
    const n = a.length, st = [], F = [];
    let best = 0, bestL = -1, bestR = -1;
    const snap = (msg, x) => F.push(Object.assign({ st: st.slice(), best, bestL, bestR, msg }, x || {}));
    snap('Scan left to right with an increasing stack of indices. A bar is popped when a shorter bar arrives: that shorter bar is its right limit, and the bar below it on the stack is its left limit. A height-0 sentinel at the end flushes the stack.', {});
    for (let i = 0; i <= n; i++) {
      const cur = i === n ? 0 : a[i];
      while (st.length && a[st[st.length - 1]] >= cur) {
        const j = st.pop(), left = st.length ? st[st.length - 1] : -1, wdt = i - left - 1, area = a[j] * wdt;
        if (area > best) { best = area; bestL = left + 1; bestR = i - 1; }
        snap(`${i === n ? 'Sentinel 0' : `a[${i}] = ${cur}`} ≤ a[${j}] = ${a[j]}: pop ${j}. Bar ${j} can stretch from index ${left + 1} to ${i - 1} (between the previous smaller ${left < 0 ? '(none)' : 'at ' + left} and the next smaller at ${i}), width ${wdt}, area ${a[j]} × ${wdt} = ${area}.` + (area === best ? ' New best.' : ''), { i, j, L: left + 1, R: i - 1 });
      }
      if (i < n) { st.push(i); snap(`Push index ${i} (height ${a[i]}). Heights on the stack increase upward.`, { i }); }
    }
    snap(`Largest rectangle: area ${best}, covering indices ${bestL}..${bestR}. Each bar is pushed and popped once: O(n).`, { done: true, L: bestL, R: bestR });
    return { frames: F, best };
  }
  function wMono(b) {
    const mode = h('select', { 'aria-label': 'Problem' }, h('option', { value: 'nge', text: 'Next greater element' }), h('option', { value: 'hist', text: 'Largest rectangle in a histogram' }));
    const inp = h('input', { type: 'text', value: '2, 7, 3, 5, 4, 6, 8, 1', 'aria-label': 'Array', style: 'min-width:14em' });
    const bars = h('div', { class: 'bars' }), side = h('div', { class: 'two' }), cap = capEl(), sp = h('div');
    let a = [], res = null;
    const stp = Stepper(sp, f => {
      const mx = Math.max(...a, 1);
      bars.innerHTML = '';
      a.forEach((x, k) => {
        let cls = '';
        if (mode.value === 'nge') { if (f.ans[k] !== -1) cls = 'le'; if (f.st.includes(k)) cls = 'ps'; if (k === f.j) cls = 'fin'; if (k === f.i) cls = 'pv'; }
        else { if (f.L !== undefined && k >= f.L && k <= f.R) cls = 'le'; if (f.st.includes(k)) cls = cls || 'ps'; if (k === f.j) cls = 'fin'; if (k === f.i) cls = 'pv'; }
        bars.append(h('div', { class: 'cell' }, h('div', { class: 'bw' }, h('div', { class: 'bar ' + cls, style: `height:${Math.max(8, x / mx * 160)}px` }, x)), h('div', { class: 'idx' }, k)));
      });
      side.innerHTML = '';
      const stk = h('div', { class: 'stk' }, ...f.st.map((k, z) => h('div', { class: 'blk' + (z === f.st.length - 1 ? ' tp' : '') }, `${k}: ${a[k]}`)));
      const right = h('div');
      if (mode.value === 'nge') right.append(h('div', { class: 'mini' }, 'answer[i]'), h('div', { class: 'arr' }, ...f.ans.map((x, k) => h('div', { class: 'ac ' + (x !== -1 ? 'g' : '') }, h('small', {}, k), fmt(x)))));
      else right.append(h('div', { class: 'row' }, h('div', { class: 'stat' }, 'Best area ', h('b', {}, f.best)), f.bestL >= 0 ? h('div', { class: 'stat' }, 'Span ', h('b', {}, `${f.bestL}..${f.bestR}`)) : null));
      side.append(h('div', {}, h('div', { class: 'mini' }, 'Stack (index: value, top highlighted)'), stk), right);
      setCap(cap, f);
    });
    function run() {
      a = parseNums(inp.value, 12).map(x => Math.max(0, Math.round(x)));
      if (!a.length) { cap.textContent = 'Enter some non-negative whole numbers.'; return; }
      res = mode.value === 'nge' ? ngeFrames(a) : histFrames(a);
      stp.set(res.frames);
    }
    mode.addEventListener('change', () => { inp.value = mode.value === 'hist' ? '2, 1, 5, 6, 2, 3' : '2, 7, 3, 5, 4, 6, 8, 1'; run(); });
    b.append(h('p', { class: 'how' }, 'Amber = the current index, blue = on the stack, solid green = being popped, tinted green = answered (or the rectangle being measured).'),
      h('div', { class: 'row' }, h('label', {}, 'Problem: ', mode), h('label', {}, 'Array: ', inp), btn('Run', run, 'pri')), bars, side, cap, sp);
    run();
  }

  /* =================================================================== */
  /* 8. Sliding window maximum with a monotonic deque                     */
  /* =================================================================== */
  function swFrames(a, k) {
    const n = a.length, dq = [], out = [], F = [];
    const snap = (msg, x) => F.push(Object.assign({ dq: dq.slice(), out: out.slice(), msg }, x || {}));
    snap(`Window size k = ${k}. The deque stores indices; their values decrease from front to back, so the front is always the window maximum.`, {});
    for (let i = 0; i < n; i++) {
      if (dq.length && dq[0] <= i - k) { const j = dq.shift(); snap(`Index ${j} has slid out of the window [${i - k + 1}..${i}]: drop it from the FRONT.`, { i, lo: i - k + 1, j }); }
      while (dq.length && a[dq[dq.length - 1]] <= a[i]) { const j = dq.pop(); snap(`a[${i}] = ${a[i]} ≥ a[${j}] = ${a[j]}: index ${j} is older and not bigger, so it can never be a maximum again. Drop it from the BACK.`, { i, lo: Math.max(0, i - k + 1), j }); }
      dq.push(i);
      if (i >= k - 1) out.push(a[dq[0]]);
      snap(`Push ${i} at the back.` + (i >= k - 1 ? ` Window [${i - k + 1}..${i}] is full: its maximum is a[${dq[0]}] = ${a[dq[0]]} (the front).` : ` The window is not full yet.`), { i, lo: Math.max(0, i - k + 1) });
    }
    snap(`Done: maxima ${out.join(', ')}. Each index enters and leaves the deque at most once: O(n), versus O(n·k) for rescanning every window.`, { done: true });
    return { frames: F, out };
  }
  function wSlide(b) {
    const inp = h('input', { type: 'text', value: '1, 3, -1, -3, 5, 3, 6, 7', 'aria-label': 'Array', style: 'min-width:14em' });
    const kin = h('input', { type: 'number', value: 3, min: 1, max: 8, 'aria-label': 'k', style: 'width:4em' });
    const arr = h('div', { class: 'arr' }), info = h('div'), cap = capEl(), sp = h('div');
    let a = [];
    const stp = Stepper(sp, f => {
      arr.innerHTML = '';
      a.forEach((x, k) => {
        const inW = f.i !== undefined && k >= f.lo && k <= f.i;
        arr.append(h('div', { class: 'ac ' + (k === f.j ? 'r' : k === f.i ? 'b' : f.dq.includes(k) ? 'a' : inW ? 'g' : (f.i !== undefined && k > f.i) ? 'd' : ''), style: 'min-width:48px' }, h('small', {}, k), fmt(x), h('small', {}, f.dq[0] === k ? 'front' : inW ? 'win' : ' ')));
      });
      info.innerHTML = '';
      info.append(h('div', { class: 'mini' }, 'Deque (front on the left)'), h('div', { class: 'qq' }, ...(f.dq.length ? f.dq.map((k, z) => h('div', { class: 'blk' + (z === 0 ? ' front' : '') }, `${k}: ${fmt(a[k])}`)) : [h('span', { class: 'mini' }, 'empty')])),
        h('div', { class: 'row' }, h('span', { class: 'mini' }, 'Output: '), ...(f.out.length ? f.out.map(x => h('span', { class: 'chip' }, fmt(x))) : [h('span', { class: 'chip z' }, 'none yet')])));
      setCap(cap, f);
    });
    function run() {
      a = parseNums(inp.value, 12).map(Math.round); const k = Math.max(1, Math.min(a.length, Math.round(+kin.value) || 1));
      if (!a.length) { cap.textContent = 'Enter some numbers.'; return; }
      stp.set(swFrames(a, k).frames);
    }
    b.append(h('p', { class: 'how' }, 'Green = inside the window, blue = in the deque, amber = the new index, red = being removed.'),
      h('div', { class: 'row' }, h('label', {}, 'Array: ', inp), h('label', {}, 'k: ', kin), btn('Run', run, 'pri')), arr, info, cap, sp);
    run();
  }

  window.ADA_LAB_ALGOS = { topoFrames, bfFrames, fwFrames, kruskalFrames, primFrames, dsuFrames, zeroOneFrames, ngeFrames, histFrames, swFrames, data: { TOPO, BF, FW, MST, ZO, DSU_OPS } };
  Object.assign(WIDGETS, { topo: wTopo, bford: wBellman, floyd: wFloyd, mst: wMst, dsu: wDsu, zobfs: wZeroOne, mono: wMono, slidewin: wSlide });
})();

