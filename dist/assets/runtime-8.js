
/* ===== v8: stop 18, the Python toolkit labs =====
   heapq, deque vs list, bisect, functools.cache, Counter/defaultdict, itertools.
   Uses core helpers h, sv, btn, Stepper, parseNums, WIDGETS. Pure frame builders are exposed on
   window.ADA_PY_ALGOS so tests can check them without a browser. */
(function () {
  'use strict';
  const capEl = () => h('p', { class: 'cap', 'aria-live': 'polite' });
  const setCap = (c, msg, cls) => { c.textContent = msg; c.className = 'cap' + (cls ? ' ' + cls : ''); };
  const fmtN = x => x.toLocaleString('en-US');

  /* ---------- shared: a row of list cells with indices ---------- */
  function cells(arr, opts) {
    opts = opts || {};
    const row = h('div', { class: 'pyrow' });
    arr.forEach((v, i) => {
      const cls = 'pycell' + ((opts.hot || []).includes(i) ? ' hot' : '') + ((opts.dim || []).includes(i) ? ' dim' : '') + ((opts.ok || []).includes(i) ? ' ok' : '');
      row.append(h('div', { class: cls }, h('b', {}, String(v)), h('span', {}, String(i))));
    });
    if (!arr.length) row.append(h('span', { class: 'mini' }, '[ ]  (empty list)'));
    return row;
  }

  /* =====================================================================
     1. heapq: push, pop and heapify, one sift step at a time
     ===================================================================== */
  function heapFrames(op, a0, x) {
    const a = a0.slice(), F = [];
    const snap = (hot, msg, ok) => F.push({ a: a.slice(), hot: hot || [], ok: ok || [], msg });
    const swap = (i, j) => { const t = a[i]; a[i] = a[j]; a[j] = t; };
    function down(i, label) {
      for (;;) {
        const l = 2 * i + 1, r = l + 1; let m = i;
        if (l < a.length && a[l] < a[m]) m = l;
        if (r < a.length && a[r] < a[m]) m = r;
        if (m === i) { snap([i], `${label}: ${a[i]} at index ${i} is no bigger than its children, so it stays.`); return; }
        snap([i, m], `${label}: child ${a[m]} (index ${m}) is smaller than ${a[i]} (index ${i}), so swap them.`);
        swap(i, m); i = m;
      }
    }
    if (op === 'push') {
      a.push(x); let i = a.length - 1;
      snap([i], `heappush(${x}): append it at the end, index ${i}. Now sift it up.`);
      while (i > 0) {
        const p = (i - 1) >> 1;
        if (a[i] < a[p]) { snap([i, p], `${a[i]} < its parent ${a[p]} (index ${p}): swap.`); swap(i, p); i = p; }
        else { snap([i, p], `${a[i]} ≥ its parent ${a[p]}: stop. The heap rule holds again.`); break; }
      }
      if (i === 0) snap([0], `${x} reached the root: it is the new minimum.`);
      snap([], `Done. ${F.length - 1} steps, at most the height of the tree: O(log n).`, [0]);
    } else if (op === 'pop') {
      if (!a.length) { snap([], 'heappop on an empty heap raises IndexError. Check “if heap:” first.'); return F; }
      const top = a[0];
      snap([0], `heappop(): the answer is heap[0] = ${top}, the smallest item.`);
      const last = a.pop();
      if (a.length) {
        a[0] = last;
        snap([0], `Move the last item (${last}) to the root, then sift it down.`);
        down(0, 'Sift down');
      }
      snap([], `Returned ${top}. Work done: one path from root to leaf, O(log n).`, a.length ? [0] : []);
    } else {
      snap([], `heapify(list): fix every parent, from the last one (index ${Math.max(0, (a.length >> 1) - 1)}) back to the root.`);
      for (let i = (a.length >> 1) - 1; i >= 0; i--) down(i, `Fix index ${i}`);
      snap([], 'Done. Bottom-up heapify is O(n), cheaper than n pushes (O(n log n)).', [0]);
    }
    return F;
  }
  function heapTree(a, hot, neg) {
    const W = 560, lv = Math.max(1, Math.floor(Math.log2(Math.max(1, a.length))) + 1), H = 46 + 58 * (lv - 1) + 26;
    const s = sv('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'img', 'aria-label': 'The heap drawn as a tree' });
    const pos = a.map((_, i) => { const d = Math.floor(Math.log2(i + 1)), k = i + 1 - (1 << d), n = 1 << d; return [W * (k + 0.5) / n, 30 + 58 * d]; });
    a.forEach((_, i) => { if (i) { const p = pos[(i - 1) >> 1]; s.append(sv('line', { x1: p[0], y1: p[1], x2: pos[i][0], y2: pos[i][1], stroke: 'var(--line)', 'stroke-width': 2 })); } });
    a.forEach((v, i) => {
      const on = hot.includes(i);
      s.append(sv('circle', { cx: pos[i][0], cy: pos[i][1], r: 18, fill: on ? 'var(--hl)' : 'var(--surface)', stroke: on ? 'var(--cur)' : 'var(--lc)', 'stroke-width': on ? 3 : 2 }));
      s.append(sv('text', { x: pos[i][0], y: pos[i][1] + 5, 'text-anchor': 'middle', 'font-size': 14, 'font-weight': 700, style: 'fill:var(--ink)' }, String(v)));
      if (neg) s.append(sv('text', { x: pos[i][0], y: pos[i][1] + 32, 'text-anchor': 'middle', 'font-size': 11, style: 'fill:var(--muted)' }, 'means ' + (-v)));
    });
    return s;
  }
  function wPyHeap(b) {
    let heap = [3, 8, 5, 12, 9], neg = false;
    const val = h('input', { type: 'number', value: 1, style: 'width:80px', 'aria-label': 'Value to push' });
    const list = h('input', { type: 'text', value: '9 4 7 1 8 2 6', style: 'width:180px', 'aria-label': 'List to heapify' });
    const mode = h('select', { 'aria-label': 'Heap kind' }, h('option', { value: 'min', text: 'Min-heap (heapq default)' }), h('option', { value: 'max', text: 'Max-heap: push −x, pop gives −max' }));
    const arrBox = h('div'), viz = h('div', { class: 'viz' }), cap = capEl();
    const st = Stepper(b, f => {
      arrBox.innerHTML = ''; arrBox.append(h('div', { class: 'mini' }, 'The list itself (what Python stores):'), cells(f.a, { hot: f.hot, ok: f.ok }));
      viz.innerHTML = ''; viz.append(heapTree(f.a, f.hot, neg)); setCap(cap, f.msg, f.ok.length ? 'good' : '');
    });
    const run = (op, x) => { const F = heapFrames(op, heap, x); heap = F[F.length - 1].a; st.set(F); st.go(op === 'heapify' ? 0 : 0); };
    b.prepend(
      h('p', { class: 'how' }, 'A heap is a plain list where every parent is ≤ its children (index i has children 2i+1 and 2i+2). Push, pop or heapify and step through each swap. heap[0] is always the minimum, but the rest of the list is not sorted.'),
      h('div', { class: 'row' }, h('label', {}, 'Kind ', mode)),
      h('div', { class: 'row' }, val, btn('heappush(x)', () => { const x = Number(val.value); if (!Number.isFinite(x)) return; if (heap.length >= 15) { setCap(cap, 'This lab keeps at most 15 items. Pop a few first.'); return; } run('push', neg ? -x : x); }, 'pri'),
        btn('heappop()', () => run('pop')), list, btn('heapify(list)', () => { const xs = parseNums(list.value, 15); heap = neg ? xs.map(x => -x) : xs; run('heapify'); })));
    b.append(arrBox, viz, cap);
    mode.addEventListener('change', () => { neg = mode.value === 'max'; heap = neg ? [-12, -9, -5, -3, -8] : [3, 8, 5, 12, 9]; st.set([{ a: heap.slice(), hot: [], ok: [], msg: neg ? 'Max-heap trick: every value is stored negated, so the smallest stored value (−12) is the largest real one (12). Push −x, and negate what heappop returns.' : 'Back to a normal min-heap.' }]); });
    st.set([{ a: heap.slice(), hot: [], ok: [], msg: 'Start: [3, 8, 5, 12, 9] is a valid min-heap. Try heappush(1) and watch 1 climb to the root.' }]);
  }

  /* =====================================================================
     2. deque vs list: why list.pop(0) makes BFS slow
     ===================================================================== */
  function queueFrames(kind, items) {
    const F = [], a = items.slice();
    let moves = 0, head = 0;
    const snap = (hot, msg, dim) => F.push({ a: a.slice(), hot, dim: dim || [], moves, msg });
    snap([], kind === 'list' ? 'A list stores its items in one block that starts at index 0.' : 'A deque keeps a pointer to its first item, so the front can move.');
    for (let round = 0; round < 3; round++) {
      if (kind === 'list') {
        const x = a.shift(); snap([], `list.pop(0) removes ${x}…`);
        for (let i = 0; i < a.length; i++) { moves++; snap([i], `…then every remaining item shifts one place left (item ${a[i]} moves to index ${i}). Moves so far: ${moves}.`); }
      } else {
        const x = a[head]; head++; moves++;
        snap([], `deque.popleft() returns ${x}: the front pointer moves one place. Nothing else moves. Moves so far: ${moves}.`, Array.from({ length: head }, (_, i) => i));
      }
    }
    snap([], kind === 'list' ? `3 pops cost ${moves} moves. Over a whole BFS of n vertices that is about n²/2 moves: O(n²).` : `3 pops cost ${moves} moves. Over a whole BFS that is n moves: O(n). Use deque for every queue.`, kind === 'list' ? [] : Array.from({ length: head }, (_, i) => i));
    return F;
  }
  function wPyDeque(b) {
    const kind = h('select', { 'aria-label': 'Queue type' }, h('option', { value: 'list', text: 'list.pop(0)' }), h('option', { value: 'deque', text: 'deque.popleft()' }));
    const box = h('div'), cap = capEl();
    const st = Stepper(b, f => { box.innerHTML = ''; box.append(cells(f.a, { hot: f.hot, dim: f.dim }), h('div', { class: 'mini' }, 'Item moves so far: ' + f.moves)); setCap(cap, f.msg); });
    const nSel = h('select', { 'aria-label': 'Queue size' }, ...[1e3, 1e4, 1e5, 2e5, 1e6].map(n => h('option', { value: n, text: 'n = ' + fmtN(n), selected: n === 1e5 })));
    const cmp = h('div', { class: 'pycmp' });
    function paintCmp() {
      const n = +nSel.value, L = n * (n - 1) / 2, D = n, OPS = 3e7; // ~3·10⁷ simple element moves per second, a rough CPython figure
      const sec = x => x / OPS < 0.01 ? 'well under 0.01 s' : '≈ ' + (x / OPS).toFixed(x / OPS < 10 ? 2 : 0) + ' s';
      const mx = Math.log10(L + 1);
      cmp.innerHTML = '';
      [['list.pop(0)', L, 'bad'], ['deque.popleft()', D, 'good']].forEach(([name, v, c]) => cmp.append(h('div', { class: 'pybar-row' },
        h('code', {}, name), h('div', { class: 'pybar' }, h('i', { class: c, style: `width:${Math.max(2, 100 * Math.log10(v + 1) / mx)}%` })),
        h('span', {}, fmtN(Math.round(v)) + ' moves, ' + sec(v)))));
      cmp.append(h('p', { class: 'mini' }, 'Bar length is on a log scale. Times assume about 3·10⁷ element moves per second; real numbers vary, the gap does not.'));
    }
    nSel.addEventListener('change', paintCmp);
    const load = () => st.set(queueFrames(kind.value, [4, 7, 1, 9, 3, 6, 2, 8]));
    kind.addEventListener('change', load);
    b.prepend(h('p', { class: 'how' }, 'Pop from the front of a queue three times and count how many items have to move.'), h('div', { class: 'row' }, h('label', {}, 'Queue ', kind)));
    b.append(box, cap, h('div', { class: 'row' }, h('strong', {}, 'Whole BFS, n pops from the front: '), nSel), cmp);
    load(); paintCmp();
  }

  /* =====================================================================
     3. bisect: where would x go?
     ===================================================================== */
  const bisectL = (a, x) => { let lo = 0, hi = a.length; while (lo < hi) { const m = (lo + hi) >> 1; if (a[m] < x) lo = m + 1; else hi = m; } return lo; };
  const bisectR = (a, x) => { let lo = 0, hi = a.length; while (lo < hi) { const m = (lo + hi) >> 1; if (a[m] <= x) lo = m + 1; else hi = m; } return lo; };
  function wPyBisect(b) {
    let a = [1, 3, 3, 3, 5, 8, 13];
    const arrIn = h('input', { type: 'text', value: a.join(' '), style: 'width:200px', 'aria-label': 'Sorted list' });
    const xIn = h('input', { type: 'number', value: 3, style: 'width:80px', 'aria-label': 'x' });
    const box = h('div', { class: 'pybis' }), cap = capEl();
    function paint() {
      const x = Number(xIn.value), L = bisectL(a, x), R = bisectR(a, x);
      box.innerHTML = '';
      const row = h('div', { class: 'pyrow' });
      for (let k = 0; k <= a.length; k++) {
        const tags = [];
        if (k === L) tags.push(h('em', { class: 'l' }, 'left ' + L));
        if (k === R) tags.push(h('em', { class: 'r' }, 'right ' + R));
        row.append(h('div', { class: 'pygap' + (tags.length ? ' on' : '') }, ...tags));
        if (k < a.length) row.append(h('div', { class: 'pycell' + (k >= L && k < R ? ' hot' : '') }, h('b', {}, String(a[k])), h('span', {}, String(k))));
      }
      box.append(row);
      setCap(cap, `bisect_left(a, ${x}) = ${L}: the first index whose value is ≥ ${x}. bisect_right(a, ${x}) = ${R}: the first index whose value is > ${x}. ` +
        (R > L ? `So ${x} appears ${R - L} time${R - L > 1 ? 's' : ''} (right − left), at indices ${L}..${R - 1}.` : `${x} is not in the list; both say it would go at index ${L}.`) +
        ` Values < ${x}: ${L}. Values ≤ ${x}: ${R}.`);
    }
    const load = () => { a = parseNums(arrIn.value, 14).sort((p, q) => p - q); arrIn.value = a.join(' '); paint(); };
    arrIn.addEventListener('change', load); xIn.addEventListener('input', paint);
    b.append(h('p', { class: 'how' }, 'The list must already be sorted (this lab sorts it for you). Both functions return an insertion point, not a found/not-found answer. Equal values are the whole difference.'),
      h('div', { class: 'row' }, h('label', {}, 'a = ', arrIn), h('label', {}, 'x = ', xIn),
        btn('insort(a, x)', () => { if (a.length >= 14) return; a.splice(bisectR(a, Number(xIn.value)), 0, Number(xIn.value)); arrIn.value = a.join(' '); paint(); }, 'pri')),
      box, cap);
    paint();
  }

  /* =====================================================================
     4. functools.cache: the fib call tree with and without memory
     ===================================================================== */
  function fibTree(n, cached) {
    const memo = new Set(), nodes = [];
    let leaf = 0;
    function rec(k, depth) {
      const node = { k, depth, kids: [], hit: false, id: nodes.length };
      nodes.push(node);
      if (cached && memo.has(k)) { node.hit = true; node.x = leaf++; return node; }
      if (k >= 2) node.kids = [rec(k - 1, depth + 1), rec(k - 2, depth + 1)];
      if (cached) memo.add(k);
      node.x = node.kids.length ? (node.kids[0].x + node.kids[node.kids.length - 1].x) / 2 : leaf++;
      return node;
    }
    rec(n, 0);
    const seen = new Set();
    nodes.forEach(nd => { if (!nd.hit) { nd.dup = seen.has(nd.k); seen.add(nd.k); } });
    return { nodes, leaves: leaf, calls: nodes.length, hits: nodes.filter(x => x.hit).length };
  }
  function wPyCache(b) {
    const nSel = h('select', { 'aria-label': 'n' }, ...[3, 4, 5, 6, 7].map(n => h('option', { value: n, text: 'fib(' + n + ')', selected: n === 5 })));
    const cSel = h('select', { 'aria-label': 'Cache' }, h('option', { value: 0, text: 'plain recursion' }), h('option', { value: 1, text: 'with @cache' }));
    const viz = h('div', { class: 'viz' }), cap = capEl(), tbl = h('div');
    function paint() {
      const n = +nSel.value, cached = cSel.value === '1', T = fibTree(n, cached);
      const gap = 34, W = Math.max(200, T.leaves * gap + 20), depth = Math.max(...T.nodes.map(x => x.depth)), H = 40 + depth * 56 + 20;
      const s = sv('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, style: `min-width:${Math.min(W, 560)}px`, role: 'img', 'aria-label': 'Call tree of fib' });
      const X = nd => 20 + nd.x * gap + gap / 2, Y = nd => 26 + nd.depth * 56;
      T.nodes.forEach(nd => nd.kids.forEach(c => s.append(sv('line', { x1: X(nd), y1: Y(nd), x2: X(c), y2: Y(c), stroke: 'var(--line)', 'stroke-width': 2 }))));
      T.nodes.forEach(nd => {
        const fill = nd.hit ? 'var(--good-bg)' : nd.dup ? 'var(--bad-bg)' : 'var(--surface)', stroke = nd.hit ? 'var(--good)' : nd.dup ? 'var(--bad)' : 'var(--lc)';
        s.append(sv('circle', { cx: X(nd), cy: Y(nd), r: 14, fill, stroke, 'stroke-width': 2, 'stroke-dasharray': nd.hit ? '4 3' : null }));
        s.append(sv('text', { x: X(nd), y: Y(nd) + 5, 'text-anchor': 'middle', 'font-size': 12, 'font-weight': 700, style: 'fill:var(--ink)' }, String(nd.k)));
      });
      viz.innerHTML = ''; viz.append(s);
      const dups = T.nodes.filter(x => x.dup).length;
      setCap(cap, cached
        ? `With @cache: ${T.calls} calls. Each fib(k) is computed once (${n + 1} values); the ${T.hits} dashed green calls are cache hits that return at once. Work grows like n, not 1.6ⁿ.`
        : `Plain recursion: ${T.calls} calls, and ${dups} of them (red) recompute a value that was already computed elsewhere in the tree. The count roughly multiplies by 1.6 for each +1 to n.`, cached ? 'good' : '');
      tbl.innerHTML = '';
      const t = h('table', {}, h('tr', {}, h('th', {}, 'n'), h('th', {}, 'calls, plain'), h('th', {}, 'calls, @cache')));
      [10, 20, 30, 40].forEach(k => { const plain = 2 * fibN(k + 1) - 1; t.append(h('tr', {}, h('td', {}, String(k)), h('td', { class: 'n' }, fmtN(plain)), h('td', { class: 'n' }, fmtN(k === 0 ? 1 : 2 * k - 1)))); });
      tbl.append(h('div', { class: 'tbl-wrap' }, t));
    }
    const fibN = k => { let p = 0, q = 1; for (let i = 0; i < k; i++) [p, q] = [q, p + q]; return p; };
    nSel.addEventListener('change', paint); cSel.addEventListener('change', paint);
    b.append(h('p', { class: 'how' }, 'Each circle is one call fib(k). Switch the cache on and the repeated subtrees disappear.'),
      h('div', { class: 'row' }, h('label', {}, 'Call ', nSel), h('label', {}, 'Mode ', cSel)), viz, cap, tbl);
    paint();
  }

  /* =====================================================================
     5. Counter and defaultdict
     ===================================================================== */
  function wPyCount(b) {
    const txt = h('input', { type: 'text', value: 'eat tea tan ate nat bat tea', style: 'width:100%;max-width:420px', 'aria-label': 'Words' });
    const key = h('select', { 'aria-label': 'Group key' },
      h('option', { value: 'sorted', text: "''.join(sorted(w))  (anagrams)" }), h('option', { value: 'first', text: 'w[0]  (first letter)' }), h('option', { value: 'len', text: 'len(w)  (length)' }));
    const out = h('div', { class: 'pycount' });
    function paint() {
      const words = txt.value.trim().split(/\s+/).filter(Boolean).slice(0, 30);
      const cnt = new Map(); words.forEach(w => cnt.set(w, (cnt.get(w) || 0) + 1));
      const common = [...cnt.entries()].sort((p, q) => q[1] - p[1]);
      const max = Math.max(1, ...common.map(x => x[1]));
      out.innerHTML = '';
      const left = h('div', {}, h('div', { class: 'lbl2' }, 'Counter(words).most_common()'));
      common.forEach(([w, c]) => left.append(h('div', { class: 'pybar-row' }, h('code', {}, w), h('div', { class: 'pybar' }, h('i', { class: 'good', style: `width:${100 * c / max}%` })), h('span', {}, String(c)))));
      const kf = { sorted: w => [...w].sort().join(''), first: w => w[0], len: w => String(w.length) }[key.value];
      const groups = new Map(); words.forEach(w => { const k = kf(w); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(w); });
      const right = h('div', {}, h('div', { class: 'lbl2' }, 'groups = defaultdict(list); groups[key].append(w)'));
      groups.forEach((ws, k) => right.append(h('div', { class: 'pygrp' }, h('code', {}, JSON.stringify(k)), ' → ', h('span', {}, '[' + ws.map(w => "'" + w + "'").join(', ') + ']'))));
      out.append(left, right);
    }
    txt.addEventListener('input', paint); key.addEventListener('change', paint);
    const miss = h('div', { class: 'tbl-wrap' }, h('table', {},
      h('tr', {}, h('th', {}, 'd = …'), h('th', {}, "print(d['zebra'])"), h('th', {}, 'Is "zebra" now a key?')),
      h('tr', {}, h('td', {}, h('code', {}, 'dict()')), h('td', {}, 'KeyError'), h('td', {}, 'no')),
      h('tr', {}, h('td', {}, h('code', {}, 'Counter()')), h('td', {}, '0'), h('td', {}, 'no: reading a missing key does not add it')),
      h('tr', {}, h('td', {}, h('code', {}, 'defaultdict(int)')), h('td', {}, '0'), h('td', {}, h('b', {}, 'yes: reading creates d["zebra"] = 0')))));
    b.append(h('p', { class: 'how' }, 'Type words. Left: Counter counts them. Right: defaultdict(list) groups them by a key you choose. Below: what each kind of dict does with a key it has never seen.'),
      txt, h('div', { class: 'row' }, h('label', {}, 'Group by ', key)), out, miss);
    paint();
  }

  /* =====================================================================
     6. itertools explorer
     ===================================================================== */
  const fact = n => { let r = 1; for (let i = 2; i <= n; i++) r *= i; return r; };
  const nCr = (n, r) => r < 0 || r > n ? 0 : Math.round(fact(n) / (fact(r) * fact(n - r)));
  function iterGen(fn, xs, r) {
    const out = [], n = xs.length;
    if (fn === 'permutations') { const used = Array(n).fill(false), cur = []; (function go() { if (cur.length === r) { out.push(cur.slice()); return; } for (let i = 0; i < n; i++) if (!used[i]) { used[i] = true; cur.push(xs[i]); go(); cur.pop(); used[i] = false; } })(); }
    else if (fn === 'combinations') { const cur = []; (function go(s) { if (cur.length === r) { out.push(cur.slice()); return; } for (let i = s; i < n; i++) { cur.push(xs[i]); go(i + 1); cur.pop(); } })(0); }
    else if (fn === 'cwr') { const cur = []; (function go(s) { if (cur.length === r) { out.push(cur.slice()); return; } for (let i = s; i < n; i++) { cur.push(xs[i]); go(i); cur.pop(); } })(0); }
    else if (fn === 'product') { const cur = []; (function go() { if (cur.length === r) { out.push(cur.slice()); return; } for (let i = 0; i < n; i++) { cur.push(xs[i]); go(); cur.pop(); } })(); }
    else if (fn === 'pairwise') { for (let i = 0; i + 1 < n; i++) out.push([xs[i], xs[i + 1]]); }
    else if (fn === 'accumulate') { let s = 0; xs.forEach(x => { s += Number(x); out.push([s]); }); }
    else if (fn === 'groupby') { xs.forEach(x => { if (out.length && out[out.length - 1][0] === x) out[out.length - 1][1].push(x); else out.push([x, [x]]); }); }
    return out;
  }
  function wPyIter(b) {
    const items = h('input', { type: 'text', value: 'A B C D', style: 'width:160px', 'aria-label': 'Items' });
    const fn = h('select', { 'aria-label': 'Function' },
      ...[['permutations', 'permutations(items, r)'], ['combinations', 'combinations(items, r)'], ['cwr', 'combinations_with_replacement(items, r)'], ['product', 'product(items, repeat=r)'],
        ['accumulate', 'accumulate(numbers)'], ['pairwise', 'pairwise(items)'], ['groupby', 'groupby(items)']].map(([v, t]) => h('option', { value: v, text: t })));
    const rSel = h('select', { 'aria-label': 'r' }, ...[1, 2, 3, 4].map(r => h('option', { value: r, text: 'r = ' + r, selected: r === 2 })));
    const out = h('div', { class: 'pyiter' }), cap = capEl();
    function paint() {
      let xs = items.value.trim().split(/[\s,]+/).filter(Boolean).slice(0, 8);
      const f = fn.value, r = +rSel.value, n = xs.length;
      rSel.disabled = !['permutations', 'combinations', 'cwr', 'product'].includes(f);
      if (f === 'accumulate' && xs.some(x => !Number.isFinite(Number(x)))) { xs = ['3', '1', '4', '1', '5']; items.value = xs.join(' '); }
      const res = iterGen(f, xs, r);
      out.innerHTML = '';
      res.slice(0, 120).forEach(t => out.append(h('span', { class: 'chip' }, f === 'groupby' ? `${t[0]}: [${t[1].join(', ')}]` : f === 'accumulate' ? String(t[0]) : '(' + t.join(', ') + ')')));
      if (res.length > 120) out.append(h('span', { class: 'mini' }, ` … and ${res.length - 120} more`));
      const formula = {
        permutations: `n!/(n−r)! = ${n}!/${n - r}! = ${r > n ? 0 : fact(n) / fact(n - r)}. Order matters, no repeats.`,
        combinations: `C(n, r) = C(${n}, ${r}) = ${nCr(n, r)}. Order does not matter, no repeats. Output is in sorted-by-position order.`,
        cwr: `C(n + r − 1, r) = C(${n + r - 1}, ${r}) = ${nCr(n + r - 1, r)}. Order does not matter, repeats allowed (coins, multisets).`,
        product: `nʳ = ${n}^${r} = ${Math.pow(n, r)}. Every position picks any item: a nested loop r deep. Bitmask brute force is product([0, 1], repeat=n).`,
        accumulate: 'Running totals: prefix sums in one line. Add initial=0 to get the leading 0 that prefix-sum formulas want.',
        pairwise: `${Math.max(0, n - 1)} neighbouring pairs (Python 3.10+). Handy for “difference between consecutive items”.`,
        groupby: 'groupby only groups items that are next to each other. Sort first if you want one group per distinct value.'
      }[f];
      setCap(cap, `${res.length} result${res.length === 1 ? '' : 's'}. ${formula}`);
    }
    [items, fn, rSel].forEach(e => e.addEventListener(e === items ? 'input' : 'change', paint));
    b.append(h('p', { class: 'how' }, 'Pick a function and see every tuple it yields, with the count formula. These are lazy iterators in Python: wrap them in list(...) to see them all.'),
      h('div', { class: 'row' }, h('label', {}, 'items ', items), fn, rSel), cap, out);
    paint();
  }

  window.ADA_PY_ALGOS = { heapFrames, queueFrames, bisectL, bisectR, fibTree, iterGen };
  Object.assign(WIDGETS, { pyheap: wPyHeap, pydeque: wPyDeque, pybisect: wPyBisect, pycache: wPyCache, pycount: wPyCount, pyiter: wPyIter });
})();

/* ===== Solved questions: "Got it" ticks (localStorage ada-solved) =====
   A tick that carries data-lad="<Ladder key>" has no copy of its own: it reads and writes the Ladder's
   own store (ada-ladder-v2), so ticking a question here ticks the same or nearest problem on the Ladder
   and the other way round. Ticks without data-lad (families, questions with no Ladder problem) stay in ada-solved. */
(function () {
  var K = 'ada-solved', LK = 'ada-ladder-v2';
  function load() { try { var a = JSON.parse(localStorage.getItem(K) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  function save(a) { try { localStorage.setItem(K, JSON.stringify(a)); } catch (e) {} }
  function loadLad() { try { var o = JSON.parse(localStorage.getItem(LK) || '{}'); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch (e) { return {}; } }
  function saveLad(o) {
    try { localStorage.setItem(LK, JSON.stringify(o)); } catch (e) {}
    try { window.dispatchEvent(new Event('ada-ladder-change')); } catch (e) {}
  }
  function progress() {
    document.querySelectorAll('.sq-prog').forEach(function (p) {
      var sec = p.closest('section');
      if (!sec) return;
      var boxes = sec.querySelectorAll('input[data-sq]:not([data-lc])'), c = 0;
      boxes.forEach(function (b) { if (b.checked) c++; });
      p.textContent = c + ' of ' + boxes.length + ' marked "Got it"';
    });
  }
  function syncLad() {
    var l = loadLad();
    document.querySelectorAll('input[data-lad]').forEach(function (b) { b.checked = !!l[b.getAttribute('data-lad')]; });
    progress();
  }
  function init(root) {
    root = root || document;
    var done = new Set(load()), lad = loadLad(), moved = false;
    root.querySelectorAll('input[data-sq]').forEach(function (cb) {
      var id = cb.getAttribute('data-sq'), key = cb.getAttribute('data-lad'), head = cb.closest('.sq-head'), art = head ? head.closest('.sq') : null;
      if (key) {
        /* a tick saved before the link existed moves over to the Ladder */
        if (done.has(id)) { if (!lad[key]) lad[key] = Date.now(); done.delete(id); moved = true; }
        cb.checked = !!lad[key];
      } else {
        cb.checked = done.has(id);
      }
      if (art) art.classList.toggle('done', cb.checked);
      cb.addEventListener('change', function () {
        if (key) {
          var l = loadLad();
          if (cb.checked) { if (!l[key]) l[key] = Date.now(); } else delete l[key];
          saveLad(l);
          syncLad();
        } else {
          var s = new Set(load());
          if (cb.checked) s.add(id); else s.delete(id);
          save(Array.from(s));
        }
        if (art) art.classList.toggle('done', cb.checked);
        progress();
      });
    });
    if (moved) { save(Array.from(done)); saveLad(lad); }
    progress();
  }
  window.__sqInit = init;

  /* ===== Infinite scroll through stops 19-23: when the bottom of a stop nears the viewport, the next stop is fetched and appended ===== */
  var ORDER = ['ch19', 'ch20', 'ch21', 'ch22', 'ch23', 'ch24', 'ch25', 'ch26'];
  var NAMES = { ch20: ['20', 'Solved: sorting, trees and heaps'], ch21: ['21', 'Solved: backtracking'], ch22: ['22', 'Solved: graphs'], ch23: ['23', 'Solved: dynamic programming and leftovers'], ch24: ['24', 'Solved: greedy'], ch25: ['25', 'Solved: 1D DP, knapsack and the rest'], ch26: ['26', 'Must-do: questions you should be able to solve'] };
  function scrollInit() {
    var m = location.pathname.match(/\/(ch(?:19|2[0-6]))\.html$/);
    var stage = document.getElementById('activeStopStage');
    if (!m || !stage || !('IntersectionObserver' in window)) return;
    var pager = stage.querySelector('.stop-pager');
    var last = m[1], loading = false, titles = {};
    var sentinel = document.createElement('div');
    sentinel.id = 'sqSentinel'; sentinel.setAttribute('aria-hidden', 'true'); sentinel.style.height = '1px';
    if (pager) stage.insertBefore(sentinel, pager); else stage.appendChild(sentinel);
    function sidebarActive(id) {
      var nav = document.getElementById('navLines');
      if (!nav) return;
      var cur = nav.querySelector('a.active');
      var nxt = Array.prototype.find.call(nav.querySelectorAll('a'), function (a) { return (a.getAttribute('href') || '').endsWith(id + '.html'); });
      if (cur && nxt && cur !== nxt) { cur.classList.remove('active'); nxt.classList.add('active'); }
    }
    var seen = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        var id = e.target.id;
        if (titles[id]) document.title = titles[id];
        try { history.replaceState(null, '', id + '.html'); } catch (_) {}
        sidebarActive(id);
      });
    }, { rootMargin: '0px 0px -75% 0px' });
    var first = stage.querySelector('section.topic[id="' + last + '"]');
    if (first) { titles[last] = document.title; seen.observe(first); }
    function setPager() {
      if (!pager) return;
      var nextLink = pager.querySelectorAll('a')[1];
      var i = ORDER.indexOf(last);
      if (!nextLink) return;
      if (i >= ORDER.length - 1) { nextLink.style.display = 'none'; return; }
      nextLink.setAttribute('href', ORDER[i + 1] + '.html');
      var nm = NAMES[ORDER[i + 1]];
      var dir = nextLink.querySelector('.sp-dir'), name = nextLink.querySelector('.sp-name');
      if (dir) dir.textContent = 'Next Stop [' + nm[0] + '] \u2192';
      if (name) name.textContent = nm[1];
    }
    function loadNext() {
      var i = ORDER.indexOf(last);
      if (loading || i < 0 || i >= ORDER.length - 1) return;
      loading = true;
      var id = ORDER[i + 1];
      fetch(id + '.html').then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); }).then(function (t) {
        var doc = new DOMParser().parseFromString(t, 'text/html');
        var sec = doc.querySelector('#activeStopStage section.topic[id="' + id + '"]');
        if (!sec || sec.textContent.length < 200) throw new Error('empty');
        var node = document.importNode(sec, true);
        node.classList.add('sq-appended');
        stage.insertBefore(node, sentinel);
        titles[id] = doc.title;
        if (typeof mountCode === 'function') mountCode();
        init(node);
        progress();
        seen.observe(node);
        last = id; setPager(); loading = false;
        if (last === ORDER[ORDER.length - 1]) io.disconnect();
      }).catch(function () { loading = false; });
    }
    var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) loadNext(); }, { rootMargin: '900px 0px' });
    io.observe(sentinel);
    setPager();
  }
  function openTarget() {
    var id = decodeURIComponent((location.hash || '').slice(1));
    if (!id) return;
    var el = document.getElementById(id);
    var d = el && el.querySelector && el.querySelector('details');
    if (d) d.open = true;
  }
  window.addEventListener('hashchange', openTarget);
  function boot() {
    init(); scrollInit(); openTarget();
    window.addEventListener('ada-ladder-change', syncLad);
    window.addEventListener('ada-store-imported', syncLad);
    window.addEventListener('storage', function (e) { if (e.key === LK || e.key === null) syncLad(); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();

