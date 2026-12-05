

/* ===== core helpers ===== */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const NS = 'http://www.w3.org/2000/svg';
const sleep = ms => new Promise(r => setTimeout(r, ms));
function h(tag, attrs, ...kids) {
  const e = document.createElement(tag);
  setAttrs(e, attrs); addKids(e, kids); return e;
}
function sv(tag, attrs, ...kids) {
  const e = document.createElementNS(NS, tag);
  setAttrs(e, attrs); addKids(e, kids); return e;
}
function setAttrs(e, attrs) {
  for (const k in (attrs || {})) {
    const v = attrs[k];
    if (v === null || v === undefined || v === false) continue;
    if (k === 'class') e.setAttribute('class', v);
    else if (k === 'text') e.textContent = v;
    else if (k === 'html') e.innerHTML = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? '' : v);
  }
}
function addKids(e, kids) {
  for (const k of kids.flat()) {
    if (k === null || k === undefined || k === false) continue;
    e.append(k.nodeType ? k : document.createTextNode(String(k)));
  }
}
const lsGet = (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
function parseNums(str, max = 14) {
  return str.split(/[\s,;]+/).filter(s => s.length).map(Number).filter(x => Number.isFinite(x)).slice(0, max);
}
function btn(label, fn, cls) { return h('button', { class: 'btn ' + (cls || ''), type: 'button', onclick: fn }, label); }

/* ===== code blocks ===== */
function highlight(src) {
  const re = /(#[^\n]*)|("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')|\b(def|return|if|elif|else|for|while|in|not|and|or|None|True|False|import|from|class|continue|break|is|lambda|pass|yield|with|as|try|except|raise|global|nonlocal|self)\b|\b(\d+(?:\.\d+)?)\b|([A-Za-z_]\w*)(?=\()/g;
  const map = ['c', 's', 'k', 'n', 'f'];
  let out = '', last = 0, m;
  while ((m = re.exec(src))) {
    out += esc(src.slice(last, m.index));
    let cls = '';
    for (let k = 1; k < m.length; k++) if (m[k] !== undefined) { cls = map[k - 1]; break; }
    out += '<span class="tk-' + cls + '">' + esc(m[0]) + '</span>';
    last = re.lastIndex;
  }
  return out + esc(src.slice(last));
}
function mountCode() {
  $$('script.code').forEach(s => {
    const src = s.textContent.replace(/^\n/, '').replace(/\s+$/, '');
    const pre = h('pre', { class: 'code' });
    pre.append(h('code', { html: highlight(src) }));
    if (src.split('\n').length >= 4) {
      const cp = h('button', { class: 'copy', type: 'button', text: 'Copy' });
      cp.addEventListener('click', () => {
        const ok = () => { cp.textContent = 'Copied'; setTimeout(() => cp.textContent = 'Copy', 1400); };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(src).then(ok, () => { cp.textContent = 'Select and copy'; });
        else cp.textContent = 'Select and copy';
      });
      pre.append(cp);
    }
    s.replaceWith(pre);
  });
}

/* ===== Stepper: precomputed frames + controls ===== */
function Stepper(host, render, opts = {}) {
  let frames = [], idx = 0, timer = null;
  const prev = btn('◀ Prev', () => go(idx - 1));
  const next = btn('Next ▶', () => go(idx + 1), 'pri');
  const play = btn('Play', () => togglePlay());
  const reset = btn('Reset', () => go(0));
  const rng = h('input', { type: 'range', min: 0, max: 0, value: 0, 'aria-label': 'Step' });
  const pos = h('span', { class: 'pos' });
  const spd = h('select', { 'aria-label': 'Speed' }, h('option', { value: 1100, text: 'Slow' }), h('option', { value: 600, text: 'Medium', selected: true }), h('option', { value: 200, text: 'Fast' }));
  rng.addEventListener('input', () => go(+rng.value));
  const extra = (opts.extra || []).map(x => btn(x.label, () => { const n = x.fn(frames, idx); if (n !== undefined && n !== null) go(n); }));
  const bar = h('div', { class: 'stp' }, reset, prev, play, next, rng, pos, spd, extra);
  host.append(bar);
  function stop() { if (timer) { clearInterval(timer); timer = null; play.textContent = 'Play'; } }
  function togglePlay() {
    if (timer) return stop();
    if (idx >= frames.length - 1) go(0);
    play.textContent = 'Pause';
    timer = setInterval(() => { if (idx >= frames.length - 1) stop(); else go(idx + 1); }, +spd.value);
  }
  spd.addEventListener('change', () => { if (timer) { stop(); togglePlay(); } });
  function go(i) {
    idx = clamp(i, 0, frames.length - 1);
    rng.value = idx; pos.textContent = frames.length ? `Step ${idx + 1} / ${frames.length}` : '';
    prev.disabled = idx <= 0; next.disabled = idx >= frames.length - 1;
    if (frames.length) render(frames[idx], idx, frames);
    if (idx >= frames.length - 1) stop();
  }
  return { set(f) { stop(); frames = f; rng.max = Math.max(0, f.length - 1); go(0); }, go, stop };
}

/* ===== Quiz ===== */
const QUIZ = {
  s1: [
    { q: 'A problem says n can be up to 100,000 and your time limit is about one second. Which running time is realistic?', o: ['O(n²)', 'O(n log n)', 'O(2ⁿ)', 'O(n!)'], a: 1, why: 'n² = 10¹⁰ operations is far above the ~10⁸ budget. n log n ≈ 1.7 million is comfortable.' },
    { q: 'Which clue most strongly suggests backtracking?', o: ['"Find the shortest path in an unweighted graph"', '"List every valid way to place 8 queens"', '"Find the 5 largest values in a stream"', '"Keep keys sorted while inserting"'], a: 1, why: '"List every valid arrangement" means complete search with constraints. Shortest path is BFS, top-k is a heap, sorted insertion is a BST.' },
    { q: 'Is the recursive factorial function a divide-and-conquer algorithm?', o: ['Yes, it has a base case', 'Yes, it splits n into n−1 and 1', 'No, it shrinks by a constant (n−1), not by a fraction of the input', 'No, because it is not recursive'], a: 2, why: 'Divide and conquer splits the input into fractions (like n/2). Factorial just peels off one element at a time.' },
    { q: 'What is the space complexity of recursive factorial(n)?', o: ['O(1)', 'O(log n)', 'O(n)', 'O(n²)'], a: 2, why: 'n frames are on the call stack at the deepest point.' },
    { q: 'You wrote a solution and want to catch off-by-one errors. What is the most effective step?', o: ['Re-read the code once more', 'Dry run on edge cases: empty, one element, duplicates', 'Add more variables', 'Rewrite it recursively'], a: 1, why: 'Tracing small and extreme inputs by hand exposes boundary mistakes quickly.' }
  ],
  s2: [
    { q: 'For f(n) = 3n² + 10n + 5, which statement is correct?', o: ['f(n) = Θ(n²)', 'f(n) = Θ(n)', 'f(n) = Θ(n³)', 'f(n) = o(n²)'], a: 0, why: 'f is both O(n²) (c=4, n₀=11) and Ω(n²) (c=3, n₀=1), so Θ(n²). It is O(n³) too, but not Θ(n³).' },
    { q: 'What is the complexity of: i = 1; while i < n: i *= 2 ?', o: ['O(n)', 'O(log n)', 'O(√n)', 'O(n log n)'], a: 1, why: 'i doubles each time, reaching n after log₂n steps.' },
    { q: 'for i in range(n): for j in range(i): work() runs work() how many times?', o: ['n', 'n log n', 'n(n−1)/2, which is O(n²)', '2ⁿ'], a: 2, why: '0 + 1 + … + (n−1) = n(n−1)/2.' },
    { q: 'T(n) = 9T(n/3) + n². What does the Master theorem give?', o: ['Θ(n²)', 'Θ(n² log n)', 'Θ(n³)', 'Θ(n log n)'], a: 1, why: 'a=9, b=3, so n^c = n². f(n) = n² equals it: Case 2, giving n² log n.' },
    { q: 'T(n) = 2T(n/2) + n log n. Which is true?', o: ['Case 1 applies', 'Case 2 applies', 'Case 3 applies', 'The basic Master theorem does not apply (gap case)'], a: 3, why: 'n log n is larger than n but not polynomially larger (log n < n^ε). Recursion tree gives Θ(n log² n).' },
    { q: 'The best-case running time of linear search is:', o: ['O(n)', 'O(1)', 'O(log n)', 'O(n²)'], a: 1, why: 'The target is in the first position: one comparison.' },
    { q: 'Which statement about Big-O and worst case is right?', o: ['They mean the same thing', 'Big-O is a kind of bound on a function; worst case is a choice of input. They are different ideas', 'Big-O is only for best case', 'Θ can only describe worst case'], a: 1, why: 'You can give O, Ω or Θ bounds for the best, average or worst case separately.' }
  ],
  s3: [
    { q: 'With the last element as pivot, which input makes Quick Sort run in O(n²)?', o: ['Random order', 'Already sorted', 'Pivot is always the median', 'An array of size 1'], a: 1, why: 'On sorted input, the last element is the maximum, so partition gives 0 and n−1 each time.' },
    { q: 'After one call to partition, the pivot is:', o: ['Somewhere in the left half', 'At its final sorted position', 'Always at index 0', 'Swapped to the end'], a: 1, why: 'Everything left of it is ≤ it and everything right of it is bigger, so it is exactly where it belongs.' },
    { q: 'A 1:9 split at every level gives:', o: ['O(n²)', 'O(n log n)', 'O(n)', 'O(2ⁿ)'], a: 1, why: 'Any constant-proportion split keeps the depth O(log n) and each level costs O(n).' },
    { q: 'Average-case extra space of Quick Sort is:', o: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'], a: 1, why: 'Partition is in place; only the recursion stack uses memory, about log n deep on average.' },
    { q: 'In Lomuto partition, what does k represent?', o: ['The pivot value', 'The index of the last element in the "≤ pivot" zone', 'The number of swaps', 'The scanner position'], a: 1, why: 'k starts at lo−1 and grows each time an element ≤ pivot is found. The pivot ends at k+1.' },
    { q: 'Is Quick Sort stable?', o: ['Yes, always', 'No, swaps can reorder equal elements', 'Only for sorted input', 'Only when randomized'], a: 1, why: 'Merge Sort is stable; the long-distance swaps in partition break stability.' },
    { q: 'An array of n equal values is sorted with Lomuto partition (≤ pivot, last element pivot). The time is:', o: ['O(n)', 'O(n log n)', 'O(n²)', 'O(1)'], a: 2, why: 'Every element is ≤ pivot, so k runs to hi−1 and the split is n−1 : 0 every time.' }
  ],
  s4: [
    { q: 'Which traversal of a BST outputs keys in sorted order?', o: ['Preorder', 'Inorder', 'Postorder', 'Level order'], a: 1, why: 'Inorder visits left, node, right, matching the BST ordering.' },
    { q: 'Inserting 1, 2, 3, 4, 5 (in that order) into an empty plain BST gives a tree of height:', o: ['2', '3', '4', '5'], a: 2, why: 'Every key goes to the right of the previous one: a chain of 5 nodes has height 4 (edges).' },
    { q: 'To delete a node with two children, replace it with:', o: ['Its left child', 'Its inorder successor (minimum of the right subtree)', 'The root', 'Its parent'], a: 1, why: 'The successor is the smallest key bigger than the deleted one, so the BST rule survives. The predecessor also works.' },
    { q: 'What is wrong with checking only "left child < node < right child" to validate a BST?', o: ['Nothing', 'It ignores that every node in a subtree must respect all ancestors', 'It is too slow', 'It only works for balanced trees'], a: 1, why: 'Root 10, left child 5, and 5\'s right child 15 passes the local check but 15 is in the left subtree of 10.' },
    { q: 'Search in a BST costs:', o: ['Always O(log n)', 'O(h), where h is the height', 'Always O(n)', 'O(1)'], a: 1, why: 'One path from the root. h ≈ log n if balanced and n if skewed.' },
    { q: 'You insert 5, 3, 8, 1, 4. What is the inorder traversal?', o: ['5 3 1 4 8', '1 3 4 5 8', '1 4 3 8 5', '5 3 8 1 4'], a: 1, why: 'Inorder of a BST is sorted: 1 3 4 5 8.' },
    { q: 'Which traversal would you use to copy a tree (create the parent before its children)?', o: ['Preorder', 'Inorder', 'Postorder', 'None'], a: 0, why: 'Preorder visits the node first, so a parent is created before its children.' }
  ],
  s5: [
    { q: 'In a 0-indexed array heap, the parent of index 6 is:', o: ['2', '3', '5', '12'], a: 0, why: '(6 − 1) // 2 = 2.' },
    { q: 'Building a heap from n unsorted values using the bottom-up method takes:', o: ['O(n)', 'O(n log n)', 'O(log n)', 'O(n²)'], a: 0, why: 'Most nodes are near the leaves and sift only a short distance; the sum of heights is O(n).' },
    { q: 'When deleting the max from a max-heap, you swap the new root with its:', o: ['Left child always', 'Smaller child', 'Larger child', 'Parent'], a: 2, why: 'Swapping with the larger child keeps the new parent ≥ both children.' },
    { q: 'Which operation is slow in a heap?', o: ['Peek the max', 'Insert', 'Search for an arbitrary value', 'Delete the max'], a: 2, why: 'Siblings are unordered, so a search may have to look at every node: O(n).' },
    { q: 'To find the k-th largest of n numbers in O(n log k), you keep:', o: ['A max-heap of all n items', 'A min-heap of size k', 'A sorted array', 'A BST of size n'], a: 1, why: 'The min-heap holds the k largest seen so far; its top is the k-th largest.' },
    { q: 'Inserting into a heap of n items takes at most how many swaps?', o: ['1', 'About log₂ n', 'n', 'n log n'], a: 1, why: 'The new node climbs one level per swap; the height is about log₂ n.' },
    { q: 'Which of these is a valid max-heap array?', o: ['[10, 20, 5]', '[20, 10, 5]', '[5, 10, 20]', '[10, 5, 20]'], a: 1, why: 'Only [20, 10, 5] has the root ≥ both children.' }
  ],
  s6: [
    { q: 'What are the three steps repeated at every position in backtracking?', o: ['Divide, conquer, combine', 'Choose, explore, undo', 'Sort, search, insert', 'Push, pop, peek'], a: 1, why: 'Make a choice, recurse, then remove the choice before trying the next one.' },
    { q: 'How many permutations of n distinct items are there?', o: ['2ⁿ', 'n²', 'n!', 'nⁿ'], a: 2, why: 'n choices for the first slot, n−1 for the second, and so on.' },
    { q: 'Pruning means:', o: ['Deleting the answer', 'Skipping a branch as soon as it can no longer lead to a valid solution', 'Sorting the choices', 'Memoizing results'], a: 1, why: 'The whole subtree of a rejected choice is never explored.' },
    { q: 'In N-Queens (row by row), why do we only check rows above the current one?', o: ['Queens below are not dangerous', 'Rows below are still empty at that time', 'The board is symmetric', 'It is an optimisation that changes the answer'], a: 1, why: 'We fill from the top, so only rows 0 .. row−1 can hold queens.' },
    { q: 'How many solutions does the 4-Queens problem have?', o: ['1', '2', '4', '24'], a: 1, why: 'There are exactly two: columns (1,3,0,2) and (2,0,3,1).' },
    { q: 'You store a result with res.append(cur) and later cur.pop() runs. What happens?', o: ['Nothing, it is stored safely', 'The stored result changes too, because it is the same list', 'An error is raised', 'The result is sorted'], a: 1, why: 'Lists are references. Save a copy: res.append(cur[:]).' },
    { q: 'The number of subsets of an n-element set, which backtracking enumerates, is:', o: ['n!', '2ⁿ', 'n²', 'n log n'], a: 1, why: 'Each element is either included or excluded.' }
  ],
  s7: [
    { q: 'In an undirected graph with 7 edges, the sum of all vertex degrees is:', o: ['7', '14', '49', '21'], a: 1, why: 'Each edge adds 1 to two vertices: 2E = 14.' },
    { q: 'Space used by an adjacency matrix for V vertices:', o: ['O(V)', 'O(V + E)', 'O(V²)', 'O(E)'], a: 2, why: 'A V × V table, regardless of how many edges exist.' },
    { q: 'Which representation is best for a sparse graph with 100,000 vertices?', o: ['Adjacency matrix', 'Adjacency list', 'None', 'A 2D array of strings'], a: 1, why: 'The list needs O(V + E); the matrix would need 10¹⁰ cells.' },
    { q: 'The adjacency matrix of an undirected graph is:', o: ['Symmetric', 'Always all ones', 'Upper triangular', 'Diagonal'], a: 0, why: 'An undirected edge i–j sets both [i][j] and [j][i].' },
    { q: 'Time to test whether an edge u–v exists in an adjacency list?', o: ['O(1)', 'O(deg(u))', 'O(V²)', 'O(log V)'], a: 1, why: 'You scan u\'s neighbour list. A matrix does it in O(1).' },
    { q: 'In a directed graph, the sum of all in-degrees equals:', o: ['V', '2E', 'E', 'V²'], a: 2, why: 'Each edge contributes exactly one to some vertex\'s in-degree (and one to an out-degree).' }
  ],
  s8: [
    { q: 'Which data structure drives BFS?', o: ['Stack', 'Queue', 'Heap', 'BST'], a: 1, why: 'FIFO order discovers vertices level by level.' },
    { q: 'BFS gives the shortest path in which kind of graph?', o: ['Weighted with positive weights', 'Unweighted (each edge counts as 1)', 'Only DAGs', 'Only trees'], a: 1, why: 'BFS minimises the number of edges. Weighted graphs need Dijkstra.' },
    { q: 'When should BFS mark a vertex as visited?', o: ['When it is dequeued', 'When it is enqueued', 'After all neighbours are done', 'Never'], a: 1, why: 'Marking at enqueue prevents the same vertex being queued twice.' },
    { q: 'Time complexity of DFS using adjacency lists:', o: ['O(V)', 'O(E)', 'O(V + E)', 'O(V²)'], a: 2, why: 'Every vertex is entered once and every edge is examined once or twice.' },
    { q: 'In a directed graph, DFS finds a back edge. This means:', o: ['The graph is a tree', 'The graph has a cycle', 'The graph is connected', 'The graph is bipartite'], a: 1, why: 'A back edge points to an ancestor still on the stack, closing a cycle.' },
    { q: 'How do you count connected components in an undirected graph?', o: ['Run BFS once', 'Start a new DFS/BFS from each unvisited vertex and count the starts', 'Count the edges', 'Sort the vertices'], a: 1, why: 'Each fresh start reaches exactly one new component.' },
    { q: 'Rotting oranges uses multi-source BFS because:', o: ['There is more than one rotten orange at time 0, all spreading simultaneously', 'DFS cannot be used on grids', 'It needs a heap', 'The grid is directed'], a: 0, why: 'Putting all rotten oranges in the queue at the start makes each BFS level equal to one minute.' },
    { q: 'DFS on an adjacency matrix has time:', o: ['O(V + E)', 'O(V²)', 'O(E)', 'O(V log V)'], a: 1, why: 'Finding the neighbours of each vertex scans a whole row of length V.' }
  ],
  s9: [
    { q: 'Which pair of properties must a problem have for DP to apply?', o: ['Sorted input and unique keys', 'Overlapping subproblems and optimal substructure', 'Greedy choice and a heap', 'A graph and a queue'], a: 1, why: 'Overlapping subproblems make caching worthwhile; optimal substructure lets us build the answer from sub-answers.' },
    { q: 'Climbing stairs (steps of 1 or 2): the recurrence is', o: ['dp[i] = dp[i−1] × dp[i−2]', 'dp[i] = dp[i−1] + dp[i−2]', 'dp[i] = max(dp[i−1], dp[i−2])', 'dp[i] = dp[i−2] + 1'], a: 1, why: 'The last move is either a 1-step from i−1 or a 2-step from i−2; the ways add.' },
    { q: 'Time complexity of the naive recursive climbing stairs?', o: ['O(n)', 'O(n²)', 'O(2ⁿ)', 'O(log n)'], a: 2, why: 'Each call makes two more calls and subproblems repeat enormously.' },
    { q: 'Memoized climbing stairs has time complexity:', o: ['O(2ⁿ)', 'O(n)', 'O(1)', 'O(n²)'], a: 1, why: 'Each of the n+1 distinct subproblems is computed once, in O(1) work.' },
    { q: 'House Robber recurrence:', o: ['dp[i] = dp[i−1] + nums[i]', 'dp[i] = max(dp[i−1], dp[i−2] + nums[i])', 'dp[i] = min(dp[i−1], dp[i−2]) + nums[i]', 'dp[i] = dp[i−2] + dp[i−1]'], a: 1, why: 'Either skip house i (keep dp[i−1]) or rob it (add to dp[i−2]).' },
    { q: 'For nums = [2, 7, 9, 3, 1] the House Robber answer is:', o: ['10', '11', '12', '13'], a: 2, why: 'Rob houses 0, 2 and 4: 2 + 9 + 1 = 12.' },
    { q: 'To reduce the space of House Robber to O(1) you keep:', o: ['Only the answer', 'The last two dp values', 'The whole table', 'A heap'], a: 1, why: 'dp[i] depends only on dp[i−1] and dp[i−2].' },
    { q: 'Which is NOT a feature of memoization?', o: ['Top-down recursion with a cache', 'Solves only the subproblems needed', 'Fills a table with loops from the smallest case', 'Avoids recomputation'], a: 2, why: 'Filling a table with loops from small to large is tabulation (bottom-up).' }
  ]
};
function mountQuiz(el, key) {
  const qs = QUIZ[key]; if (!qs) return;
  let score = 0, answered = 0;
  const sc = h('span', { class: 'score' });
  const upd = () => sc.textContent = `Score ${score} / ${qs.length}`;
  const box = h('div', { class: 'quiz' }, h('h4', {}, 'Check yourself  ', sc));
  qs.forEach((q, qi) => box.append(buildQ(q, qi, ok => { answered++; if (ok) score++; upd(); })));
  upd(); el.replaceWith(box);
}
function buildQ(q, qi, onAns) {
  const why = h('p', { class: 'why', hidden: true });
  const wrap = h('div', { class: 'q' }, h('p', {}, `${qi + 1}. ${q.q}`));
  const opts = h('div', { class: 'opts' });
  const bs = q.o.map((t, i) => h('button', { class: 'opt', type: 'button', text: t }));
  bs.forEach((b, i) => b.addEventListener('click', () => {
    bs.forEach((x, j) => { x.disabled = true; if (j === q.a) x.classList.add('ok'); });
    if (i !== q.a) b.classList.add('no');
    why.hidden = false; why.textContent = (i === q.a ? 'Correct. ' : 'Not quite. ') + q.why;
    onAns(i === q.a);
  }));
  opts.append(...bs); wrap.append(opts, why); return wrap;
}
function mountDrill() {
  const box = $('#drill'); if (!box) return;
  const all = Object.values(QUIZ).flat();
  function build() {
    box.innerHTML = '';
    const pick = all.slice().sort(() => Math.random() - .5).slice(0, 10);
    let score = 0, done = 0;
    const sc = h('span', { class: 'score' }, 'Score 0 / 10');
    box.append(h('h4', {}, 'Mixed drill  ', sc, '  ', btn('New set', build)));
    pick.forEach((q, i) => box.append(buildQ(q, i, ok => { done++; if (ok) score++; sc.textContent = `Score ${score} / 10` + (done === 10 ? ' (finished)' : ''); })));
  }
  build();
}

/* ===== formatting helpers ===== */
function fmtBig(x) {
  if (!Number.isFinite(x)) return '∞ (too large)';
  if (x < 1e6) return (Math.round(x * 100) / 100).toLocaleString('en-US');
  return x.toExponential(2).replace('e+', ' × 10^');
}
function fmtTime(ops) {
  const s = ops / 1e9;
  if (!Number.isFinite(s)) return 'forever';
  if (s < 1e-6) return 'under a microsecond';
  if (s < 1e-3) return (s * 1e6).toFixed(1) + ' µs';
  if (s < 1) return (s * 1e3).toFixed(1) + ' ms';
  if (s < 60) return s.toFixed(1) + ' s';
  if (s < 3600) return (s / 60).toFixed(1) + ' min';
  if (s < 86400) return (s / 3600).toFixed(1) + ' hours';
  if (s < 3.15e7) return (s / 86400).toFixed(1) + ' days';
  const y = s / 3.15e7;
  if (y > 1.4e10) return 'longer than the age of the universe';
  return y < 1e6 ? y.toFixed(1) + ' years' : y.toExponential(1).replace('e+', ' × 10^') + ' years';
}
const FUNCS = [
  { n: 'log n', f: n => Math.log2(n), c: 'var(--c1)' },
  { n: 'n', f: n => n, c: 'var(--c2)' },
  { n: 'n log n', f: n => n * Math.log2(n), c: 'var(--c3)' },
  { n: 'n²', f: n => n * n, c: 'var(--c4)' },
  { n: '2ⁿ', f: n => Math.pow(2, n), c: 'var(--c5)' },
  { n: 'n!', f: n => { let r = 1; for (let i = 2; i <= n; i++) r *= i; return r; }, c: 'var(--fg)' }
];

/* ===== Lab: feasibility ===== */
function wFeasible(b) {
  const inp = h('input', { type: 'number', value: 100000, min: 1, id: 'feas-n' });
  const tb = h('div', { class: 'tw' });
  const note = h('p', { class: 'cap' });
  function upd() {
    const n = clamp(+inp.value || 1, 1, 1e9);
    const rows = [['O(1)', 1], ['O(log n)', Math.log2(n)], ['O(n)', n], ['O(n log n)', n * Math.log2(n)], ['O(n²)', n * n], ['O(n³)', n * n * n], ['O(2ⁿ)', n > 1000 ? Infinity : Math.pow(2, n)], ['O(n!)', n > 170 ? Infinity : FUNCS[5].f(n)]];
    const t = h('table', {}, h('tr', {}, h('th', {}, 'Complexity'), h('th', {}, 'Operations'), h('th', {}, 'Verdict (limit 10⁸ ops)')));
    let best = null;
    rows.forEach(([name, ops]) => {
      const ok = ops <= 1e8, mid = ops > 1e8 && ops <= 1e9;
      if (ok) best = name;
      t.append(h('tr', { class: ok ? 'hl' : '' }, h('td', {}, name), h('td', { class: 'n' }, fmtBig(ops)), h('td', {}, ok ? 'Fast enough' : mid ? 'Borderline (seconds to ten seconds)' : 'Too slow')));
    });
    tb.innerHTML = ''; tb.append(t);
    note.textContent = `For n = ${n.toLocaleString('en-US')}, the slowest class that still fits is ${best || 'none'}. Anything below it in the table is too slow in practice.`;
  }
  inp.addEventListener('input', upd);
  b.append(h('div', { class: 'row' }, h('label', {}, 'Largest input size n: ', inp), btn('10', () => { inp.value = 10; upd(); }), btn('20', () => { inp.value = 20; upd(); }), btn('1,000', () => { inp.value = 1000; upd(); }), btn('100,000', () => { inp.value = 100000; upd(); }), btn('10,000,000', () => { inp.value = 1e7; upd(); })), tb, note);
  upd();
}

/* ===== Lab: growth of functions ===== */
function wGrowth(b) {
  const sl = h('input', { type: 'range', min: 1, max: 100, value: 10, id: 'gr-n', 'aria-label': 'n' });
  const lab = h('b', {}, '10');
  const chart = h('div', { class: 'viz' });
  const tb = h('div', { class: 'tw' });
  const W = 560, H = 250, L = 40, R = 14, T = 12, B = 30, XM = 20, YM = 300;
  const X = n => L + (n - 1) / (XM - 1) * (W - L - R), Y = v => H - B - clamp(v, 0, YM) / YM * (H - T - B);
  function draw(n) {
    const s = sv('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Plot of log n, n, n log n, n squared and 2 to the n for n from 1 to 20' });
    for (let v = 0; v <= YM; v += 100) { s.append(sv('line', { x1: L, x2: W - R, y1: Y(v), y2: Y(v), stroke: 'var(--line)' }), sv('text', { x: L - 6, y: Y(v) + 4, 'text-anchor': 'end', 'font-size': 10, fill: 'var(--muted)' }, v)); }
    for (let x = 5; x <= XM; x += 5) s.append(sv('text', { x: X(x), y: H - 10, 'text-anchor': 'middle', 'font-size': 10, fill: 'var(--muted)' }, x));
    s.append(sv('text', { x: W / 2, y: H - 0, 'text-anchor': 'middle', 'font-size': 10, fill: 'var(--muted)' }, 'input size n (curves are cut off at 300 operations)'));
    FUNCS.slice(0, 5).forEach(fn => {
      const pts = []; for (let x = 1; x <= XM; x += 0.25) pts.push(X(x).toFixed(1) + ',' + Y(fn.f(x)).toFixed(1));
      s.append(sv('polyline', { points: pts.join(' '), fill: 'none', stroke: fn.c, 'stroke-width': 2.4 }));
    });
    if (n <= XM) s.append(sv('line', { x1: X(n), x2: X(n), y1: T, y2: H - B, stroke: 'var(--cur)', 'stroke-dasharray': '4 3' }));
    chart.innerHTML = ''; chart.append(s);
  }
  function table(n) {
    const t = h('table', {}, h('tr', {}, h('th', {}, 'Function'), h('th', {}, `Operations at n = ${n}`), h('th', {}, 'Time at 10⁹ ops/s'), h('th', {}, 'If n doubles')));
    FUNCS.forEach(fn => {
      const v = fn.n === 'n!' && n > 170 ? Infinity : fn.n === '2ⁿ' && n > 1000 ? Infinity : fn.f(n);
      let ratio = '';
      if (fn.n === '2ⁿ') ratio = '× 2ⁿ (squares itself)'; else if (fn.n === 'n!') ratio = 'astronomically more';
      else { const r = fn.f(2 * n) / fn.f(n); ratio = '× ' + (Math.round(r * 100) / 100); }
      const sw = h('span', { style: `display:inline-block;width:10px;height:10px;border-radius:2px;background:${fn.c};margin-right:6px` });
      t.append(h('tr', {}, h('td', {}, sw, fn.n), h('td', { class: 'n' }, fmtBig(v)), h('td', {}, fmtTime(v)), h('td', {}, ratio)));
    });
    tb.innerHTML = ''; tb.append(t);
  }
  function upd() { const n = +sl.value; lab.textContent = n; draw(n); table(n); }
  sl.addEventListener('input', upd);
  b.append(h('div', { class: 'row' }, h('label', {}, 'n = ', lab), sl), chart, tb, h('p', { class: 'cap' }, 'Read the last column: doubling n makes a linear algorithm twice as slow, a quadratic one four times slower, and an exponential one catastrophically slower. That column is what "order of growth" means.'));
  upd();
}

/* ===== Lab: Big-O constants ===== */
function wBigO(b) {
  const A = h('input', { type: 'number', value: 3, id: 'bo-a' }), Bc = h('input', { type: 'number', value: 10, id: 'bo-b' }), Cc = h('input', { type: 'number', value: 5, id: 'bo-c' });
  const g = h('select', { id: 'bo-g' }, ...[['n²', n => n * n], ['n', n => n], ['n log n', n => n * Math.log2(n)], ['n³', n => n * n * n]].map(([t], i) => h('option', { value: i, text: 'g(n) = ' + t })));
  const G = [n => n * n, n => n, n => n * Math.log2(n), n => n * n * n];
  const mode = h('select', { id: 'bo-m' }, h('option', { value: 'O', text: 'Test O: f(n) ≤ c·g(n)' }), h('option', { value: 'W', text: 'Test Ω: f(n) ≥ c·g(n)' }));
  const cs = h('input', { type: 'range', min: 0.5, max: 10, step: 0.5, value: 4, id: 'bo-cs' }), n0s = h('input', { type: 'range', min: 1, max: 40, step: 1, value: 11, id: 'bo-n0' });
  const cl = h('b', {}, '4'), nl = h('b', {}, '11');
  const viz = h('div', { class: 'viz' }), cap = h('p', { class: 'cap' });
  function upd() {
    const a = +A.value, bb = +Bc.value, cc = +Cc.value, gi = +g.value, c = +cs.value, n0 = +n0s.value, m = mode.value;
    cl.textContent = c; nl.textContent = n0;
    const f = n => a * n * n + bb * n + cc, gg = n => c * G[gi](n);
    let bad = null;
    for (let n = n0; n <= 5000; n++) { const ok = m === 'O' ? f(n) <= gg(n) + 1e-9 : f(n) >= gg(n) - 1e-9; if (!ok) { bad = n; break; } }
    const W = 520, H = 220, NM = 50, L = 36, B = 22;
    let ymax = Math.max(f(NM), gg(NM)) * 1.05;
    const X = n => L + n / NM * (W - L - 10), Y = v => H - B - clamp(v, 0, ymax) / ymax * (H - B - 10);
    const s = sv('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'f(n) compared with c times g(n)' });
    s.append(sv('rect', { x: X(n0), y: 6, width: W - 10 - X(n0), height: H - B - 6, fill: 'var(--accent-soft)', opacity: .6 }));
    const pf = [], pg = []; for (let n = 1; n <= NM; n += .5) { pf.push(X(n).toFixed(1) + ',' + Y(f(n)).toFixed(1)); pg.push(X(n).toFixed(1) + ',' + Y(gg(n)).toFixed(1)); }
    s.append(sv('polyline', { points: pf.join(' '), fill: 'none', stroke: 'var(--c1)', 'stroke-width': 2.6 }), sv('polyline', { points: pg.join(' '), fill: 'none', stroke: 'var(--c3)', 'stroke-width': 2.6, 'stroke-dasharray': '6 4' }));
    s.append(sv('line', { x1: L, x2: W - 10, y1: H - B, y2: H - B, stroke: 'var(--muted)' }), sv('text', { x: X(n0), y: H - 6, 'text-anchor': 'middle', 'font-size': 10, fill: 'var(--cur)' }, 'n₀=' + n0));
    s.append(sv('text', { x: L + 6, y: 16, 'font-size': 11, fill: 'var(--c1)' }, 'f(n) solid'), sv('text', { x: L + 90, y: 16, 'font-size': 11, fill: 'var(--c3)' }, 'c·g(n) dashed'));
    viz.innerHTML = ''; viz.append(s);
    const sym = m === 'O' ? '≤' : '≥';
    if (bad === null) { cap.className = 'cap good'; cap.textContent = `Valid witness (checked n = ${n0} … 5000): f(n) ${sym} ${c}·g(n) for all those n. So f(n) = ${m === 'O' ? 'O' : 'Ω'}(${g.selectedOptions[0].text.slice(7)}) with c = ${c}, n₀ = ${n0}.`; }
    else { cap.className = 'cap bad'; cap.textContent = `Fails at n = ${bad}: f(${bad}) = ${Math.round(f(bad))} but c·g(${bad}) = ${Math.round(gg(bad))}. Try a different c, a bigger n₀, or a different g.`; }
  }
  [A, Bc, Cc, g, mode, cs, n0s].forEach(e => e.addEventListener('input', upd));
  b.append(h('div', { class: 'row' }, h('label', {}, 'f(n) = ', A, 'n² + ', Bc, 'n + ', Cc), g, mode), h('div', { class: 'row' }, h('label', {}, 'c = ', cl, cs), h('label', {}, 'n₀ = ', nl, n0s)), viz, cap, h('p', { class: 'mini' }, 'Shaded area is the region n ≥ n₀ where the inequality must hold. Try g(n) = n with Test O: no constant works, because n² outgrows any multiple of n.'));
  upd();
}

/* ===== Lab: linear search ===== */
function wSearch(b) {
  const data = [7, 3, 9, 1, 5, 8, 2, 6, 4, 0];
  const tgt = h('input', { type: 'number', value: 5, id: 'ls-t' });
  const arr = h('div', { class: 'arr' }), cap = h('p', { class: 'cap' }), st = h('div', { class: 'stats' });
  const avg = h('p', { class: 'mini' });
  const sp = h('div');
  const stp = Stepper(sp, (f) => {
    arr.innerHTML = '';
    data.forEach((v, i) => arr.append(h('div', { class: 'ac ' + (f.found === i ? 'g' : i === f.i ? 'a' : i < f.i ? 'd' : '') }, h('small', {}, i), v)));
    cap.textContent = f.msg; cap.className = 'cap' + (f.found >= 0 ? ' good' : f.end ? ' bad' : '');
    st.innerHTML = ''; st.append(h('div', { class: 'stat' }, 'Comparisons: ', h('b', {}, f.cmp)));
  });
  function run() {
    const t = +tgt.value, fr = [];
    let found = -1;
    for (let i = 0; i < data.length; i++) {
      const hit = data[i] === t;
      fr.push({ i, cmp: i + 1, found: hit ? i : -1, msg: `Compare a[${i}] = ${data[i]} with target ${t}: ${hit ? 'equal. Found at index ' + i + ' after ' + (i + 1) + ' comparison(s).' : 'not equal, move on.'}` });
      if (hit) { found = i; break; }
    }
    if (found < 0) fr.push({ i: data.length, cmp: data.length, found: -1, end: true, msg: `Reached the end after ${data.length} comparisons: ${t} is not in the array. This is the worst case, n comparisons.` });
    stp.set(fr);
    const total = data.reduce((s, _, i) => s + i + 1, 0);
    avg.textContent = `Average over the ${data.length} targets that are present: (1+2+…+${data.length}) / ${data.length} = ${total / data.length} comparisons, about n/2. Still O(n).`;
  }
  b.append(h('div', { class: 'row' }, h('label', {}, 'Target: ', tgt), btn('Search', run, 'pri'), btn('Best (first item)', () => { tgt.value = data[0]; run(); }), btn('Worst (last item)', () => { tgt.value = data[data.length - 1]; run(); }), btn('Not present', () => { tgt.value = 99; run(); })), arr, cap, st, sp, avg);
  run();
}

/* ===== Lab: Master theorem ===== */
function wMaster(b) {
  const A = h('input', { type: 'number', value: 2, min: 1, step: 1, id: 'ms-a' }), Bb = h('input', { type: 'number', value: 2, min: 1.01, step: 0.5, id: 'ms-b' }), D = h('input', { type: 'number', value: 1, step: 0.5, id: 'ms-d' });
  const lg = h('select', { id: 'ms-l' }, h('option', { value: 0, text: 'f(n) = n^d' }), h('option', { value: 1, text: 'f(n) = n^d · log n' }));
  const out = h('div'), cap = h('p', { class: 'cap' });
  const fmtE = x => Math.abs(x - Math.round(x)) < 1e-9 ? String(Math.round(x)) : x.toFixed(3);
  const pw = e => e === 0 ? '1' : e === 1 ? 'n' : 'n^' + fmtE(e);
  function upd() {
    const a = +A.value, bb = +Bb.value, d = +D.value, L = +lg.value;
    if (!(a >= 1) || !(bb > 1)) { cap.textContent = 'Need a ≥ 1 and b > 1.'; cap.className = 'cap bad'; return; }
    const c = Math.log(a) / Math.log(bb);
    const eq = Math.abs(d - c) < 1e-9;
    let cs, ans, why;
    if (!L) {
      if (eq) { cs = 'Case 2 (balanced)'; ans = `Θ(${c === 0 ? '' : pw(c) + ' · '}log n)`; why = 'f(n) matches n^c: every level of the tree costs the same, and there are log n levels.'; }
      else if (d < c) { cs = 'Case 1 (leaves dominate)'; ans = `Θ(${pw(c)})`; why = `f(n) = n^${fmtE(d)} is polynomially smaller than n^${fmtE(c)}. The bottom level, with n^c leaves, does almost all the work.`; }
      else { cs = 'Case 3 (root dominates)'; const reg = a / Math.pow(bb, d); ans = `Θ(${pw(d)})`; why = `f(n) is polynomially larger. Regularity: a·f(n/b) = ${fmtE(reg)}·f(n), and ${fmtE(reg)} < 1 ✓. The top level dominates.`; }
    } else {
      if (d < c) { cs = 'Case 1 (leaves dominate)'; ans = `Θ(${pw(c)})`; why = 'The extra log factor does not make f polynomially bigger than n^c, and d < c still leaves f polynomially smaller.'; }
      else if (eq) { cs = 'Gap: the basic theorem does not apply'; ans = `Θ(${c === 0 ? '' : pw(c) + ' · '}log² n)`; why = 'f(n) = n^c · log n is bigger than n^c but not by a polynomial factor. Use the recursion tree: each of the log n levels costs about n^c·log n, giving an extra log factor. (The extended Master theorem states this.)'; }
      else { cs = 'Case 3 (root dominates)'; ans = `Θ(${pw(d)} · log n)`; why = 'f(n) is polynomially larger than n^c, so the root level dominates.'; }
    }
    const r = a / Math.pow(bb, d);
    out.innerHTML = '';
    out.append(h('div', { class: 'tw' }, h('table', {}, h('tr', {}, h('th', {}, 'Step'), h('th', {}, 'Value')),
      h('tr', {}, h('td', {}, 'a (subproblems), b (shrink)'), h('td', { class: 'n' }, `${a}, ${bb}`)),
      h('tr', {}, h('td', {}, 'c = log_b(a)'), h('td', { class: 'n' }, `log_${bb}(${a}) = ${fmtE(c)}`)),
      h('tr', {}, h('td', {}, 'Watershed n^c'), h('td', { class: 'n' }, pw(c))),
      h('tr', {}, h('td', {}, 'f(n)'), h('td', { class: 'n' }, L ? `${pw(d)} · log n` : pw(d))),
      h('tr', {}, h('td', {}, 'Level-to-level ratio a / b^d (when f = n^d)'), h('td', { class: 'n' }, fmtE(r) + (r < 1 ? ' (<1: levels shrink, root heavy)' : r > 1 ? ' (>1: levels grow, leaf heavy)' : ' (=1: all levels equal)'))),
      h('tr', { class: 'hl' }, h('td', {}, 'Verdict'), h('td', {}, cs)),
      h('tr', { class: 'hl' }, h('td', {}, 'Answer'), h('td', {}, h('b', {}, ans))))));
    cap.className = 'cap'; cap.textContent = why;
  }
  const pre = (label, a, b2, d, l) => btn(label, () => { A.value = a; Bb.value = b2; D.value = d; lg.value = l; upd(); });
  [A, Bb, D, lg].forEach(e => e.addEventListener('input', upd));
  b.append(h('div', { class: 'row' }, h('label', {}, 'T(n) = ', A, ' · T(n / ', Bb, ') + '), lg, h('label', {}, 'd = ', D)),
    h('div', { class: 'row' }, pre('Merge sort', 2, 2, 1, 0), pre('Binary search', 1, 2, 0, 0), pre('27T(n/3)+n²', 27, 3, 2, 0), pre('9T(n/3)+n²', 9, 3, 2, 0), pre('3T(n/3)+n²', 3, 3, 2, 0), pre('Strassen', 7, 2, 2, 0), pre('2T(n/2)+n log n', 2, 2, 1, 1)), out, cap);
  upd();
}
/* ===== Lab: Quick Sort stepper ===== */
function qsFrames(arr) {
  const a = arr.slice(), frames = [], fin = new Set();
  let cmp = 0, sw = 0, maxDepth = 0;
  const snap = o => frames.push(Object.assign({ a: a.slice(), fin: [...fin], cmp, sw, depth: 0, maxDepth }, o));
  function qs(lo, hi, d) {
    if (lo > hi) return;
    maxDepth = Math.max(maxDepth, d);
    if (lo === hi) { fin.add(lo); snap({ lo, hi, depth: d, msg: `Sub-array [${lo}..${hi}] has a single element (${a[lo]}). One element is already sorted, so it is final.` }); return; }
    const pivot = a[hi]; let k = lo - 1;
    snap({ lo, hi, depth: d, piv: hi, k, pos: null, msg: `Sort positions ${lo}..${hi}. Pivot = last element = ${pivot}. k starts at lo−1 = ${k}: the "≤ pivot" zone is empty.` });
    for (let pos = lo; pos < hi; pos++) {
      cmp++;
      if (a[pos] <= pivot) {
        k++;
        const x = a[k], y = a[pos];
        if (k !== pos) { a[k] = y; a[pos] = x; sw++; }
        snap({ lo, hi, depth: d, piv: hi, k, pos, sw2: [k, pos], msg: `a[${pos}] = ${y} ≤ ${pivot}. Grow the zone: k → ${k}. ${k !== pos ? `Swap a[${k}] (${x}) with a[${pos}] (${y}).` : 'k equals pos, so nothing needs to move.'}` });
      } else {
        snap({ lo, hi, depth: d, piv: hi, k, pos, msg: `a[${pos}] = ${a[pos]} > ${pivot}. Leave it; it sits between k and pos in the "> pivot" zone. k stays ${k}.` });
      }
    }
    const x = a[k + 1];
    if (k + 1 !== hi) { a[k + 1] = a[hi]; a[hi] = x; sw++; }
    fin.add(k + 1);
    snap({ lo, hi, depth: d, piv: k + 1, k, pos: null, sw2: [k + 1, hi], msg: `Scan finished. Swap the pivot with a[k+1] = a[${k + 1}]. The pivot ${pivot} is now at index ${k + 1}, its final position. Left part: ${k + 1 > lo ? lo + '..' + k : 'empty'}. Right part: ${k + 2 <= hi ? (k + 2) + '..' + hi : 'empty'}.` });
    qs(lo, k, d + 1); qs(k + 2, hi, d + 1);
  }
  qs(0, a.length - 1, 0);
  frames.push({ a: a.slice(), fin: a.map((_, i) => i), cmp, sw, depth: 0, maxDepth, done: true, msg: `Sorted. ${cmp} comparisons, ${sw} swaps, deepest recursion ${maxDepth + 1} calls.` });
  return frames;
}
function wQS(b) {
  const inp = h('input', { type: 'text', value: '7, 4, 10, 1, 9, 6, 3, 8, 2, 5', id: 'qs-in', 'aria-label': 'Array' });
  const bars = h('div', { class: 'bars' }), cap = h('p', { class: 'cap' }), st = h('div', { class: 'stats' });
  const sp = h('div');
  const stp = Stepper(sp, f => {
    const mx = Math.max(...f.a, 1), mn = Math.min(...f.a, 0);
    bars.innerHTML = '';
    f.a.forEach((v, i) => {
      const inR = f.lo === undefined || (i >= f.lo && i <= f.hi);
      let cls = 'bar';
      if (f.done || f.fin.includes(i)) cls += ' fin';
      else if (!inR) cls += ' out';
      else if (f.piv === i) cls += ' pv';
      else if (f.pos === i) cls += ' ps';
      else if (f.k !== undefined && f.k !== null && i >= f.lo && i <= f.k) cls += ' le';
      else if (f.pos !== null && f.pos !== undefined && i > (f.k ?? -1) && i < f.pos) cls += ' gt';
      if (f.sw2 && f.sw2.includes(i)) cls += ' sw';
      const tags = [];
      if (!f.done && f.lo !== undefined) { if (i === f.lo) tags.push('lo'); if (i === f.hi) tags.push('hi'); if (f.k === i) tags.push('k'); if (f.pos === i) tags.push('pos'); }
      const ht = 20 + (v - Math.min(mn, 0)) / ((mx - Math.min(mn, 0)) || 1) * 150;
      bars.append(h('div', { class: 'cell' }, h('div', { class: 'bw' }, h('div', { class: cls, style: `height:${ht}px` }, v)), h('div', { class: 'tg' }, tags.join(' ')), h('div', { class: 'idx' }, i)));
    });
    cap.textContent = f.msg;
    st.innerHTML = '';
    st.append(h('div', { class: 'stat' }, 'Comparisons ', h('b', {}, f.cmp)), h('div', { class: 'stat' }, 'Swaps ', h('b', {}, f.sw)), h('div', { class: 'stat' }, 'Recursion depth ', h('b', {}, f.done ? '-' : f.depth + 1)));
  }, { extra: [{ label: 'Next partition ⏭', fn: (fr, i) => { for (let j = i + 1; j < fr.length; j++) if (fr[j].piv !== undefined && fr[j].pos === null && !fr[j].sw2) return j; return fr.length - 1; } }] });
  function load(arr) { inp.value = arr.join(', '); run(); }
  function run() { let a = parseNums(inp.value, 14); if (a.length < 2) a = [3, 1, 2]; stp.set(qsFrames(a)); }
  const rnd = () => Array.from({ length: 10 }, () => 1 + Math.floor(Math.random() * 20));
  b.append(h('div', { class: 'row' }, h('label', {}, 'Array (max 14 numbers): '), inp, btn('Load', run, 'pri')),
    h('div', { class: 'row' }, btn('Notes example', () => load([7, 4, 10, 1, 9, 6, 3, 8, 2, 5])), btn('Random', () => load(rnd())), btn('Sorted (worst case)', () => load([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])), btn('Reverse sorted', () => load([10, 9, 8, 7, 6, 5, 4, 3, 2, 1])), btn('All equal', () => load([4, 4, 4, 4, 4, 4, 4, 4])), btn('Perfect splits', () => load([1, 3, 2, 5, 7, 6, 4]))),
    h('div', { class: 'row mini' }, h('span', { class: 'chip' }, 'amber: pivot'), h('span', { class: 'chip' }, 'blue: pos (scanner)'), h('span', { class: 'chip' }, 'green tint: ≤ pivot zone'), h('span', { class: 'chip' }, 'red tint: > pivot zone'), h('span', { class: 'chip' }, 'solid green: final position'), h('span', { class: 'chip' }, 'faded: outside the current call')),
    bars, cap, st, sp, h('p', { class: 'mini' }, 'Try the sorted preset. Watch every pivot land at the far right of its range: the split is always 0 and n−1. Then try "Random" and compare the comparison counts.'));
  run();
}

/* ===== Lab: Quick Sort experiment ===== */
function qsCount(a0, randomPivot) {
  const a = a0.slice(); let cmp = 0, maxDepth = 0;
  const st = [[0, a.length - 1, 1]];
  while (st.length) {
    const [lo, hi, d] = st.pop();
    if (lo >= hi) continue;
    maxDepth = Math.max(maxDepth, d);
    if (randomPivot) { const r = lo + Math.floor(Math.random() * (hi - lo + 1)); [a[r], a[hi]] = [a[hi], a[r]]; }
    const p = a[hi]; let k = lo - 1;
    for (let j = lo; j < hi; j++) { cmp++; if (a[j] <= p) { k++; [a[k], a[j]] = [a[j], a[k]]; } }
    [a[k + 1], a[hi]] = [a[hi], a[k + 1]];
    st.push([lo, k, d + 1], [k + 2, hi, d + 1]);
  }
  return { cmp, maxDepth };
}
function wQSExp(b) {
  const sl = h('input', { type: 'range', min: 16, max: 2000, step: 16, value: 512, id: 'qe-n', 'aria-label': 'n' });
  const nl = h('b', {}, '512'), out = h('div'), cap = h('p', { class: 'cap' });
  function run() {
    const n = +sl.value; nl.textContent = n;
    const rnd = Array.from({ length: n }, (_, i) => i).sort(() => Math.random() - .5);
    const srt = Array.from({ length: n }, (_, i) => i);
    const rows = [
      ['Random order, last-element pivot', qsCount(rnd, false)],
      ['Sorted order, last-element pivot', qsCount(srt, false)],
      ['Sorted order, randomized pivot', qsCount(srt, true)]
    ];
    const nlg = n * Math.log2(n), nn = n * (n - 1) / 2;
    const max = Math.max(nn, ...rows.map(r => r[1].cmp));
    const t = h('table', {}, h('tr', {}, h('th', {}, 'Scenario'), h('th', {}, 'Comparisons'), h('th', {}, 'Compared with n·log₂n'), h('th', {}, 'Deepest recursion'), h('th', {}, '')));
    rows.forEach(([name, r]) => t.append(h('tr', {}, h('td', {}, name), h('td', { class: 'n' }, r.cmp.toLocaleString('en-US')), h('td', { class: 'n' }, (r.cmp / nlg).toFixed(2) + ' ×'), h('td', { class: 'n' }, r.maxDepth), h('td', { style: 'min-width:140px' }, h('div', { style: `height:10px;border-radius:5px;background:var(--accent);width:${Math.max(2, r.cmp / max * 100)}%` })))));
    t.append(h('tr', { class: 'hl2' }, h('td', {}, 'Reference: n·log₂n'), h('td', { class: 'n' }, Math.round(nlg).toLocaleString('en-US')), h('td', {}, '1.00 ×'), h('td', {}, ''), h('td', {})), h('tr', { class: 'hl2' }, h('td', {}, 'Reference: n(n−1)/2'), h('td', { class: 'n' }, nn.toLocaleString('en-US')), h('td', { class: 'n' }, (nn / nlg).toFixed(1) + ' ×'), h('td', {}, ''), h('td', {})));
    out.innerHTML = ''; out.append(h('div', { class: 'tw' }, t));
    cap.textContent = `At n = ${n}, sorted input with a last-element pivot needs about ${(rows[1][1].cmp / rows[0][1].cmp).toFixed(0)} times more comparisons than random input, and its recursion goes ${rows[1][1].maxDepth} calls deep. Randomizing the pivot cures it. Drag n higher and watch the gap widen: quadratic against n log n.`;
  }
  sl.addEventListener('input', run);
  b.append(h('div', { class: 'row' }, h('label', {}, 'Array size n = ', nl, sl), btn('Re-run (new random data)', run)), out, cap);
  run();
}

/* ===== Lab: BST ===== */
function wBST(b) {
  let root = null, idc = 0, hl = {}, busy = false;
  const mk = v => ({ id: ++idc, v, l: null, r: null });
  const inp = h('input', { type: 'number', value: 45, id: 'bst-v', 'aria-label': 'Key' });
  const viz = h('div', { class: 'viz' }), log = h('div', { class: 'log' }), st = h('div', { class: 'stats' });
  const outp = h('div', { class: 'arr' });
  const ctl = [];
  const L = msg => { log.append(h('div', {}, msg)); log.scrollTop = log.scrollHeight; };
  const delay = () => sleep(520);
  function height(n) { return n ? 1 + Math.max(height(n.l), height(n.r)) : 0; }
  function count(n) { return n ? 1 + count(n.l) + count(n.r) : 0; }
  function render() {
    let i = 0, maxd = 0; const pos = new Map();
    (function go(n, d) { if (!n) return; go(n.l, d + 1); pos.set(n.id, { x: i++, y: d, n }); maxd = Math.max(maxd, d); go(n.r, d + 1); })(root, 0);
    const W = Math.max(i * 46 + 30, 320), H = (maxd + 1) * 62 + 24;
    const s = sv('svg', { viewBox: `0 0 ${W} ${H}`, style: `min-width:${W}px`, role: 'img', 'aria-label': 'Binary search tree drawing' });
    const P = id => ({ x: 24 + pos.get(id).x * 46, y: 26 + pos.get(id).y * 62 });
    pos.forEach(({ n }) => { [n.l, n.r].forEach(c => { if (c) { const a = P(n.id), d = P(c.id); s.append(sv('line', { class: 'ed', x1: a.x, y1: a.y, x2: d.x, y2: d.y })); } }); });
    pos.forEach(({ n }) => { const p = P(n.id); s.append(sv('g', { class: 'gn ' + (hl[n.id] || '') }, sv('circle', { cx: p.x, cy: p.y, r: 17 }), sv('text', { x: p.x, y: p.y }, n.v))); });
    if (!root) s.append(sv('text', { x: W / 2, y: 40, 'text-anchor': 'middle', 'font-size': 13, fill: 'var(--muted)' }, 'Empty tree: insert a key or load a preset'));
    viz.innerHTML = ''; viz.append(s);
    const n = count(root), ht = height(root) - 1, ideal = n ? Math.ceil(Math.log2(n + 1)) - 1 : -1;
    st.innerHTML = ''; st.append(h('div', { class: 'stat' }, 'Nodes ', h('b', {}, n)), h('div', { class: 'stat' }, 'Height ', h('b', {}, n ? ht : '-')), h('div', { class: 'stat' }, 'Best possible height ', h('b', {}, n ? ideal : '-')), h('div', { class: 'stat' }, n && ht > ideal + 1 ? 'Unbalanced: operations are slower than log n' : 'Reasonably balanced'));
  }
  const lock = v => { busy = v; ctl.forEach(c => c.disabled = v); };
  async function flash(n, cls, ms) { hl = {}; hl[n.id] = cls; render(); await sleep(ms || 520); }
  async function walk(v) { // returns {node, parent, path}
    let n = root, par = null; const path = [];
    while (n) {
      hl = {}; path.forEach(p => hl[p.id] = 'vis'); hl[n.id] = 'hl'; render(); await delay();
      path.push(n);
      if (v === n.v) return { node: n, parent: par, side: null, path };
      par = n; if (v < n.v) { L(`${v} < ${n.v}: go left`); n = n.l; } else { L(`${v} > ${n.v}: go right`); n = n.r; }
    }
    return { node: null, parent: par, path };
  }
  async function insert(v, quiet) {
    if (!Number.isFinite(v)) return;
    if (!root) { root = mk(v); L(`Tree is empty: ${v} becomes the root.`); hl = {}; hl[root.id] = 'hg'; render(); return; }
    if (!quiet) L(`INSERT ${v}: walk down exactly like a search until an empty spot is found.`);
    const r = await walk(v);
    if (r.node) { L(`${v} already exists. Duplicates are not stored in this lab.`); hl = {}; hl[r.node.id] = 'hb'; render(); return; }
    const nn = mk(v); if (v < r.parent.v) r.parent.l = nn; else r.parent.r = nn;
    L(`Empty spot found under ${r.parent.v}. New node ${v} attached as a leaf.`); hl = {}; hl[nn.id] = 'hg'; render();
  }
  async function search(v) {
    L(`SEARCH ${v}:`);
    const r = await walk(v);
    if (r.node) { L(`Found ${v} after ${r.path.length} comparison(s).`); hl = {}; hl[r.node.id] = 'hg'; } else { L(`Fell off the tree: ${v} is not present (${r.path.length} comparisons).`); hl = {}; }
    render();
  }
  async function del(v) {
    L(`DELETE ${v}: first find it.`);
    const r = await walk(v);
    if (!r.node) { L(`${v} is not in the tree, nothing to delete.`); hl = {}; render(); return; }
    const z = r.node, par = r.parent;
    hl = {}; hl[z.id] = 'hr'; render(); await delay();
    const replaceInParent = (child) => { if (!par) root = child; else if (par.l === z) par.l = child; else par.r = child; };
    if (!z.l && !z.r) { L(`Case 1: ${v} is a leaf. Remove it.`); replaceInParent(null); }
    else if (!z.l) { L(`Case 2: ${v} has only a right child (${z.r.v}). Replace ${v} with it.`); replaceInParent(z.r); }
    else if (!z.r) { L(`Case 2: ${v} has only a left child (${z.l.v}). Replace ${v} with it.`); replaceInParent(z.l); }
    else {
      L(`Case 3: ${v} has two children. Find the inorder successor: go right once, then left as far as possible.`);
      let sp = z, s = z.r; hl = {}; hl[z.id] = 'hr'; hl[s.id] = 'hb'; render(); await delay();
      while (s.l) { sp = s; s = s.l; hl[s.id] = 'hb'; render(); await delay(); }
      L(`Successor is ${s.v}. Copy ${s.v} into the node, then delete the original ${s.v} (it has no left child).`);
      z.v = s.v; if (sp === z) z.r = s.r; else sp.l = s.r;
    }
    hl = {}; render(); L('Done. The BST rule still holds.');
  }
  async function trav(kind) {
    const seq = [];
    (function go(n) { if (!n) return; if (kind === 'pre') seq.push(n); go(n.l); if (kind === 'in') seq.push(n); go(n.r); if (kind === 'post') seq.push(n); })(root);
    if (kind === 'level') { const q = root ? [root] : []; while (q.length) { const n = q.shift(); seq.push(n); if (n.l) q.push(n.l); if (n.r) q.push(n.r); } }
    const names = { pre: 'Preorder (node, left, right)', in: 'Inorder (left, node, right)', post: 'Postorder (left, right, node)', level: 'Level order (BFS)' };
    L(`${names[kind]}:`); outp.innerHTML = ''; hl = {};
    for (const n of seq) { hl[n.id] = 'hg'; render(); outp.append(h('div', { class: 'ac g' }, n.v)); await sleep(380); }
    L('Output: ' + seq.map(n => n.v).join(' ')); hl = {}; render();
  }
  async function extreme(isMin) { let n = root; if (!n) return; L(isMin ? 'MINIMUM: keep going left.' : 'MAXIMUM: keep going right.'); hl = {}; while (n) { hl = {}; hl[n.id] = 'hb'; render(); await delay(); const nx = isMin ? n.l : n.r; if (!nx) break; n = nx; } L(`Result: ${n.v}`); hl[n.id] = 'hg'; render(); }
  const act = fn => async () => { if (busy) return; lock(true); try { await fn(); } finally { lock(false); } };
  const val = () => parseInt(inp.value, 10);
  async function preset(arr, label) { root = null; idc = 0; hl = {}; log.innerHTML = ''; outp.innerHTML = ''; L(label); for (const x of arr) await insertQuick(x); render(); }
  async function insertQuick(v) { if (!root) { root = mk(v); return; } let n = root; while (true) { if (v === n.v) return; if (v < n.v) { if (!n.l) { n.l = mk(v); return; } n = n.l; } else { if (!n.r) { n.r = mk(v); return; } n = n.r; } } }
  const mkb = (label, fn, cls) => { const x = btn(label, act(fn), cls); ctl.push(x); return x; };
  b.append(
    h('div', { class: 'row' }, h('label', {}, 'Key: ', inp), mkb('Insert', () => insert(val()), 'pri'), mkb('Search', () => search(val())), mkb('Delete', () => del(val())), mkb('Min', () => extreme(true)), mkb('Max', () => extreme(false))),
    h('div', { class: 'row' }, mkb('Preorder', () => trav('pre')), mkb('Inorder', () => trav('in')), mkb('Postorder', () => trav('post')), mkb('Level order', () => trav('level'))),
    h('div', { class: 'row' }, h('span', { class: 'mini' }, 'Presets: '),
      mkb('Balanced (50,30,70,20,40,60,80)', () => preset([50, 30, 70, 20, 40, 60, 80], 'Loaded a perfectly balanced tree.')),
      mkb('Skewed (1..7 in order)', () => preset([1, 2, 3, 4, 5, 6, 7], 'Sorted insertion order: the tree degenerates into a chain.')),
      mkb('Random 9', () => preset(Array.from({ length: 9 }, () => 1 + Math.floor(Math.random() * 99)), 'Random keys.')),
      mkb('Clear', () => preset([], 'Cleared.'))),
    st, viz, h('div', { class: 'mini' }, 'Traversal output:'), outp, log);
  preset([50, 30, 70, 20, 40, 60, 80], 'Loaded a balanced tree. Try: insert 65, search 40, delete 50 (two children), then load the skewed preset.');
}

/* ===== Lab: Heap ===== */
function wHeap(b) {
  let a = [15, 8, 10, 6, 3, 5, 7, 2, 1], isMax = true, busy = false, hlA = [], hlB = [], hlD = [], removed = [], swaps = 0, cmps = 0;
  const better = (x, y) => isMax ? x > y : x < y;
  const inp = h('input', { type: 'number', value: 9, id: 'hp-v', 'aria-label': 'Value' }), arrIn = h('input', { type: 'text', value: '4, 10, 3, 5, 1', id: 'hp-arr', 'aria-label': 'Array to heapify' });
  const viz = h('div', { class: 'viz' }), arrEl = h('div', { class: 'arr' }), log = h('div', { class: 'log' }), st = h('div', { class: 'stats' }), remEl = h('div', { class: 'arr' });
  const ctl = [];
  const L = m => { log.append(h('div', {}, m)); log.scrollTop = log.scrollHeight; };
  function render() {
    const n = a.length, depth = n ? Math.floor(Math.log2(n)) : 0, W = 640, H = (depth + 1) * 58 + 20;
    const pos = i => { const d = Math.floor(Math.log2(i + 1)), p = i - (Math.pow(2, d) - 1); return { x: (p + .5) / Math.pow(2, d) * W, y: 28 + d * 58 }; };
    const s = sv('svg', { viewBox: `0 0 ${W} ${H}`, style: 'min-width:520px;width:100%', role: 'img', 'aria-label': 'Heap drawn as a complete binary tree' });
    for (let i = 1; i < n; i++) { const p = pos((i - 1) >> 1), c = pos(i); s.append(sv('line', { class: 'ed', x1: p.x, y1: p.y, x2: c.x, y2: c.y })); }
    for (let i = 0; i < n; i++) { const p = pos(i); const cl = hlB.includes(i) ? 'hb' : hlA.includes(i) ? 'hl' : hlD.includes(i) ? 'hg' : ''; s.append(sv('g', { class: 'gn ' + cl }, sv('circle', { cx: p.x, cy: p.y, r: 17 }), sv('text', { x: p.x, y: p.y }, a[i]))); }
    if (!n) s.append(sv('text', { x: W / 2, y: 40, 'text-anchor': 'middle', 'font-size': 13, fill: 'var(--muted)' }, 'Empty heap'));
    viz.innerHTML = ''; viz.append(s);
    arrEl.innerHTML = ''; a.forEach((v, i) => arrEl.append(h('div', { class: 'ac ' + (hlB.includes(i) ? 'b' : hlA.includes(i) ? 'a' : hlD.includes(i) ? 'g' : '') }, h('small', {}, i), v)));
    st.innerHTML = ''; st.append(h('div', { class: 'stat' }, 'Size ', h('b', {}, n)), h('div', { class: 'stat' }, 'Comparisons (last op) ', h('b', {}, cmps)), h('div', { class: 'stat' }, 'Swaps (last op) ', h('b', {}, swaps)), h('div', { class: 'stat' }, isMax ? 'Max-heap: root is the largest' : 'Min-heap: root is the smallest'));
    remEl.innerHTML = ''; removed.forEach(v => remEl.append(h('div', { class: 'ac g' }, v)));
  }
  const wait = (ms = 600) => sleep(ms);
  async function siftUp(i) {
    while (i > 0) {
      const p = (i - 1) >> 1; hlA = [i, p]; hlB = []; cmps++; render(); await wait();
      if (better(a[i], a[p])) { L(`${a[i]} ${isMax ? '>' : '<'} parent ${a[p]} (index ${p}): swap.`); [a[i], a[p]] = [a[p], a[i]]; swaps++; hlA = []; hlB = [p]; render(); await wait(450); i = p; }
      else { L(`${a[i]} vs parent ${a[p]}: order is fine. Stop.`); break; }
    }
    hlA = []; hlB = []; hlD = [i]; render();
  }
  async function siftDown(i, n, quiet) {
    while (true) {
      const l = 2 * i + 1, r = 2 * i + 2; let best = i;
      hlA = [i, l, r].filter(x => x < n); hlB = []; render(); if (!quiet) await wait();
      if (l < n) { cmps++; if (better(a[l], a[best])) best = l; }
      if (r < n) { cmps++; if (better(a[r], a[best])) best = r; }
      if (best === i) { if (!quiet) L(`${a[i]} is ${isMax ? '≥' : '≤'} its children: stop.`); break; }
      if (!quiet) L(`Swap ${a[i]} with its ${isMax ? 'larger' : 'smaller'} child ${a[best]} (index ${best}).`);
      [a[i], a[best]] = [a[best], a[i]]; swaps++; hlA = []; hlB = [best]; render(); if (!quiet) await wait(450); i = best;
    }
    hlA = []; hlB = []; render();
  }
  async function insert(v) {
    if (!Number.isFinite(v)) return; if (a.length >= 31) { L('This lab limits the heap to 31 nodes.'); return; }
    swaps = 0; cmps = 0; L(`INSERT ${v}: place at the next free slot (index ${a.length}), then bubble up.`); a.push(v); hlD = []; hlB = [a.length - 1]; render(); await wait(); await siftUp(a.length - 1);
  }
  async function extract() {
    if (!a.length) { L('Heap is empty.'); return; }
    swaps = 0; cmps = 0; const top = a[0]; L(`EXTRACT ${isMax ? 'MAX' : 'MIN'}: root is ${top}. Swap the root with the last node, remove the last node, then sift down.`);
    hlB = [0, a.length - 1]; hlD = []; render(); await wait();
    const last = a.pop(); removed.push(top);
    if (a.length) { a[0] = last; swaps++; }
    hlB = []; render(); await wait(300); if (a.length) await siftDown(0, a.length);
    hlD = []; hlA = []; render(); L(`Returned ${top}.`);
  }
  async function peek() { if (!a.length) return; hlD = [0]; render(); L(`PEEK: the ${isMax ? 'maximum' : 'minimum'} is ${a[0]}, read in O(1).`); await wait(800); hlD = []; render(); }
  async function build() {
    const arr = parseNums(arrIn.value, 31); if (!arr.length) return; a = arr; removed = []; swaps = 0; cmps = 0; hlA = []; hlB = []; hlD = [];
    L(`BUILD HEAP from [${a.join(', ')}]: sift down every parent, from index ${Math.floor(a.length / 2) - 1} back to 0. Leaves are already heaps.`); render(); await wait(800);
    for (let i = Math.floor(a.length / 2) - 1; i >= 0; i--) { L(`Fix node at index ${i} (value ${a[i]}).`); await siftDown(i, a.length); }
    L(`Heap built with ${swaps} swaps and ${cmps} comparisons.`); hlD = [0]; render();
  }
  async function drain() {
    L(`Extracting everything: each pop returns the ${isMax ? 'largest' : 'smallest'} remaining item, so the output is sorted ${isMax ? 'descending' : 'ascending'}.`);
    removed = []; while (a.length) { const top = a[0], last = a.pop(); removed.push(top); if (a.length) { a[0] = last; await siftDown(0, a.length, true); } render(); await wait(280); }
    L('Output (in extraction order): ' + removed.join(' '));
  }
  function setMode(m) { isMax = m; const old = a.slice(); for (let i = Math.floor(a.length / 2) - 1; i >= 0; i--) { /* silent rebuild */ let j = i; while (true) { const l = 2 * j + 1, r = 2 * j + 2; let best = j; if (l < a.length && better(a[l], a[best])) best = l; if (r < a.length && better(a[r], a[best])) best = r; if (best === j) break;[a[j], a[best]] = [a[best], a[j]]; j = best; } } hlA = hlB = hlD = []; L(`Switched to a ${m ? 'max' : 'min'}-heap and re-heapified [${old.join(', ')}] → [${a.join(', ')}].`); render(); }
  const act = fn => async () => { if (busy) return; busy = true; ctl.forEach(c => c.disabled = true); try { await fn(); } finally { busy = false; ctl.forEach(c => c.disabled = false); } };
  const mkb = (label, fn, cls) => { const x = btn(label, act(fn), cls); ctl.push(x); return x; };
  b.append(
    h('div', { class: 'row' }, h('label', {}, 'Value: ', inp), mkb('Insert', () => insert(parseInt(inp.value, 10)), 'pri'), mkb('Extract root', extract), mkb('Peek', peek), mkb('Extract all', drain), mkb('Max-heap', async () => setMode(true)), mkb('Min-heap', async () => setMode(false))),
    h('div', { class: 'row' }, h('label', {}, 'Heapify this array: '), arrIn, mkb('Build heap', build), mkb('Notes heap', async () => { a = [15, 8, 10, 6, 3, 5, 7, 2, 1]; isMax = true; removed = []; hlA = hlB = hlD = []; log.innerHTML = ''; L('Loaded the heap from your notes. Insert 9 and watch it climb two levels.'); render(); })),
    st, viz, h('div', { class: 'mini' }, 'Array form (index above each value). Children of i are 2i+1 and 2i+2:'), arrEl, h('div', { class: 'mini' }, 'Removed values, in order:'), remEl, log);
  L('Max-heap from your notes loaded. Insert 9, then extract the root, then build a heap from a messy array.'); render();
}
/* ===== extra labs added in revision 2 ===== */

/* --- stack and queue --- */
function wStackQ(b) {
  const stack = [], queue = []; let nxt = 11;
  const val = h('input', { type: 'number', value: 7, id: 'sq-v', 'aria-label': 'Value' });
  const sEl = h('div', { class: 'stk' }), qEl = h('div', { class: 'qq' });
  const cap = h('p', { class: 'cap' }, 'Push the same values on the stack and into the queue, then remove them and compare the order. Stack: last in, first out. Queue: first in, first out.');
  function render() {
    sEl.innerHTML = ''; stack.forEach((v, i) => sEl.append(h('div', { class: 'blk' + (i === stack.length - 1 ? ' tp' : '') }, v)));
    qEl.innerHTML = ''; queue.forEach((v, i) => qEl.append(h('div', { class: 'blk' + (i === 0 ? ' front' : '') }, v)));
    if (!stack.length) sEl.append(h('span', { class: 'mini' }, 'empty'));
    if (!queue.length) qEl.append(h('span', { class: 'mini' }, 'empty'));
  }
  const say = (m, c) => { cap.textContent = m; cap.className = 'cap' + (c ? ' ' + c : ''); };
  const v = () => { const x = parseInt(val.value, 10); return Number.isFinite(x) ? x : 0; };
  const both = btn('Add to both', () => { const x = v(); stack.push(x); queue.push(x); val.value = ++nxt; say(`Pushed ${x} on the stack (it is on top) and enqueued ${x} at the back of the queue.`); render(); });
  b.append(h('div', { class: 'row' }, h('label', {}, 'Value: ', val), both),
    h('div', { class: 'two' },
      h('div', { class: 'card' }, h('h4', {}, 'Stack (LIFO)'), h('div', { class: 'row' }, btn('Push', () => { const x = v(); stack.push(x); val.value = ++nxt; say(`push(${x}): placed on top. O(1).`); render(); }), btn('Pop', () => { if (!stack.length) return say('Cannot pop an empty stack.', 'bad'); const x = stack.pop(); say(`pop() returned ${x}: the LAST value added is the first to leave. O(1).`, 'good'); render(); }), btn('Peek', () => { if (!stack.length) return say('Stack is empty.', 'bad'); say(`peek() shows ${stack[stack.length - 1]} without removing it.`); })), h('p', { class: 'mini' }, 'top is the highlighted block'), sEl),
      h('div', { class: 'card' }, h('h4', {}, 'Queue (FIFO)'), h('div', { class: 'row' }, btn('Enqueue', () => { const x = v(); queue.push(x); val.value = ++nxt; say(`enqueue(${x}): joined at the back. O(1).`); render(); }), btn('Dequeue', () => { if (!queue.length) return say('Cannot dequeue from an empty queue.', 'bad'); const x = queue.shift(); say(`dequeue() returned ${x}: the FIRST value added is the first to leave. O(1) with a deque.`, 'good'); render(); })), h('p', { class: 'mini' }, 'front (highlighted) is on the left, back on the right'), qEl)),
    cap, h('div', { class: 'row' }, btn('Clear both', () => { stack.length = 0; queue.length = 0; say('Cleared.'); render(); })));
  [5, 12, 3].forEach(x => { stack.push(x); queue.push(x); }); render();
}

/* --- halving / logarithm --- */
function wHalve(b) {
  const inp = h('input', { type: 'number', value: 100, min: 1, id: 'hv-n' });
  const seq = h('div', { class: 'stack' }), cap = h('p', { class: 'cap' });
  function upd() {
    const n = clamp(Math.floor(+inp.value) || 1, 1, 1e12);
    const s = [n]; let x = n; while (x > 1) { x = Math.floor(x / 2); s.push(x); }
    seq.innerHTML = ''; s.forEach((v, i) => { seq.append(h('span', { class: 'chip' }, v.toLocaleString('en-US'))); if (i < s.length - 1) seq.append(h('span', { class: 'mini' }, '÷2')); });
    cap.textContent = `Starting from ${n.toLocaleString('en-US')}, you can halve it ${s.length - 1} times before reaching 1. log₂(${n.toLocaleString('en-US')}) = ${Math.log2(n).toFixed(2)}, and the whole number part is the number of halvings. A linear scan would need up to ${n.toLocaleString('en-US')} steps; halving needs ${s.length - 1}.`;
  }
  inp.addEventListener('input', upd);
  const P = x => btn(x.toLocaleString('en-US'), () => { inp.value = x; upd(); });
  b.append(h('div', { class: 'row' }, h('label', {}, 'n = ', inp), P(8), P(16), P(100), P(1000), P(1e6), P(1e9)), seq, cap);
  upd();
}

/* --- loop counter --- */
function wLoops(b) {
  const S = [
    { n: 'Single loop', code: 'for i in range(n):\n    work()', f: n => { let c = 0; for (let i = 0; i < n; i++) c++; return c; } },
    { n: 'Two loops in a row', code: 'for i in range(n): work()\nfor j in range(n): work()', f: n => { let c = 0; for (let i = 0; i < n; i++) c++; for (let j = 0; j < n; j++) c++; return c; } },
    { n: 'Nested loops', code: 'for i in range(n):\n    for j in range(n):\n        work()', f: n => { let c = 0; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) c++; return c; } },
    { n: 'Triangular nested loops', code: 'for i in range(n):\n    for j in range(i):\n        work()', f: n => { let c = 0; for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) c++; return c; } },
    { n: 'Doubling while loop', code: 'i = 1\nwhile i < n:\n    work()\n    i *= 2', f: n => { let c = 0, i = 1; while (i < n) { c++; i *= 2; } return c; } },
    { n: 'Loop containing a doubling loop', code: 'for i in range(n):\n    j = 1\n    while j < n:\n        work()\n        j *= 2', f: n => { let c = 0; for (let i = 0; i < n; i++) { let j = 1; while (j < n) { c++; j *= 2; } } return c; } },
    { n: 'Square-root loop', code: 'i = 1\nwhile i * i <= n:\n    work()\n    i += 1', f: n => { let c = 0, i = 1; while (i * i <= n) { c++; i++; } return c; } },
    { n: 'Triple nested loops', code: 'for i in range(n):\n    for j in range(n):\n        for k in range(n):\n            work()', f: n => { let c = 0; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) for (let k = 0; k < n; k++) c++; return c; } },
    { n: 'Recursion: f(n) calls f(n-1)', code: 'def f(n):\n    if n == 0: return\n    f(n - 1)', f: n => n + 1 },
    { n: 'Recursion: f(n) calls f(n/2)', code: 'def f(n):\n    if n <= 1: return\n    f(n // 2)', f: n => { let c = 1, x = n; while (x > 1) { x = Math.floor(x / 2); c++; } return c; } }
  ];
  const sel = h('select', { id: 'lp-s' }, ...S.map((s, i) => h('option', { value: i, text: s.n })));
  const code = h('pre', { class: 'code', style: 'margin:0' }), out = h('div'), cap = h('p', { class: 'cap' });
  function upd() {
    const s = S[+sel.value]; code.innerHTML = highlight(s.code);
    const ns = [8, 16, 32, 64, 128], cs = ns.map(n => s.f(n));
    const t = h('table', {}, h('tr', {}, h('th', {}, 'n'), h('th', {}, 'work() runs'), h('th', {}, 'compared with n/2')));
    cs.forEach((c, i) => t.append(h('tr', {}, h('td', { class: 'n' }, ns[i]), h('td', { class: 'n' }, c.toLocaleString('en-US')), h('td', { class: 'n' }, i ? '× ' + (c / cs[i - 1]).toFixed(2) : '-'))));
    out.innerHTML = ''; out.append(h('div', { class: 'tw' }, t));
    const r = cs[4] / cs[3], d = cs[4] - cs[3]; let g;
    if (d <= 1.01) g = 'O(log n): doubling n adds only about 1 step';
    else if (r < 1.6) g = 'O(√n): doubling n multiplies work by about 1.4';
    else if (r < 2.1) g = 'O(n): doubling n doubles the work';
    else if (r < 3) g = 'O(n log n): a bit more than double';
    else if (r < 6) g = 'O(n²): doubling n quadruples the work';
    else g = 'O(n³): doubling n multiplies the work by 8';
    cap.textContent = 'Reading the last doubling (64 → 128): ' + g + '.';
  }
  sel.addEventListener('input', upd);
  b.append(h('div', { class: 'row' }, sel), code, out, cap);
  upd();
}

/* --- binary tree traversals --- */
function parseLevel(str) {
  const toks = str.split(/[\s,;]+/).filter(Boolean).slice(0, 31);
  const vals = toks.map(t => /^(#|null|none|-)$/i.test(t) ? null : Number(t)).map(v => (v !== null && Number.isNaN(v)) ? null : v);
  if (!vals.length || vals[0] === null) return null;
  let id = 0; const mk = v => ({ id: id++, v, l: null, r: null });
  const root = mk(vals[0]), q = [root]; let i = 1;
  while (q.length && i < vals.length) {
    const n = q.shift();
    if (i < vals.length) { const v = vals[i++]; if (v !== null) { n.l = mk(v); q.push(n.l); } }
    if (i < vals.length) { const v = vals[i++]; if (v !== null) { n.r = mk(v); q.push(n.r); } }
  }
  return root;
}
function treeProps(root) {
  let nodes = 0, leaves = 0, full = true, depths = new Set(), ht = 0;
  (function go(n, d) { if (!n) return; nodes++; ht = Math.max(ht, d); if (!n.l && !n.r) { leaves++; depths.add(d); } if (!!n.l !== !!n.r) full = false; go(n.l, d + 1); go(n.r, d + 1); })(root, 0);
  let complete = true, seenNull = false; const q = [root];
  while (q.length) { const n = q.shift(); if (!n) { seenNull = true; continue; } if (seenNull) { complete = false; break; } q.push(n.l, n.r); }
  return { nodes, leaves, full, complete, perfect: full && depths.size === 1, height: ht };
}
function wBTree(b) {
  const inp = h('input', { type: 'text', value: '1, 2, 3, 4, 7, #, 6', id: 'bt-in', 'aria-label': 'Tree in level order' });
  const kind = h('select', { id: 'bt-k' }, h('option', { value: 'pre', text: 'Preorder (node, left, right)' }), h('option', { value: 'in', text: 'Inorder (left, node, right)', selected: true }), h('option', { value: 'post', text: 'Postorder (left, right, node)' }), h('option', { value: 'level', text: 'Level order (queue)' }));
  const viz = h('div', { class: 'viz' }), cap = h('p', { class: 'cap' }), stackEl = h('div', { class: 'stack' }), outEl = h('div', { class: 'stack' }), props = h('div', { class: 'stats' }), sp = h('div');
  let root = null, vals = {}, pos = null;
  function layout() {
    let i = 0, maxd = 0; pos = new Map();
    (function go(n, d) { if (!n) return; go(n.l, d + 1); pos.set(n.id, { x: i++, y: d, n }); maxd = Math.max(maxd, d); go(n.r, d + 1); })(root, 0);
    pos.W = Math.max(i * 46 + 30, 300); pos.H = (maxd + 1) * 58 + 24;
  }
  function draw(f) {
    const s = sv('svg', { viewBox: `0 0 ${pos.W} ${pos.H}`, style: `min-width:${pos.W}px`, role: 'img', 'aria-label': 'Binary tree' });
    const P = id => ({ x: 24 + pos.get(id).x * 46, y: 26 + pos.get(id).y * 58 });
    pos.forEach(({ n }) => [n.l, n.r].forEach(c => { if (c) { const a = P(n.id), d = P(c.id); s.append(sv('line', { class: 'ed', x1: a.x, y1: a.y, x2: d.x, y2: d.y })); } }));
    pos.forEach(({ n }) => { const p = P(n.id); let c = 'gn'; if (f.done.includes(n.id)) c += ' dn'; else if (f.stack.includes(n.id)) c += ' hl'; if (f.cur === n.id) c += ' cur'; s.append(sv('g', { class: c }, sv('circle', { cx: p.x, cy: p.y, r: 17 }), sv('text', { x: p.x, y: p.y }, n.v))); });
    viz.innerHTML = ''; viz.append(s);
  }
  function dfsFrames(kd) {
    const fr = [], stack = [], out = [], done = new Set(), nm = { pre: 'preorder', in: 'inorder', post: 'postorder' }[kd];
    const snap = (cur, msg) => fr.push({ cur, msg, stack: stack.slice(), out: out.slice(), done: [...done], label: 'Call stack (top at right):' });
    const visit = (n, why) => { out.push(n.v); done.add(n.id); snap(n.id, `VISIT ${n.v} ${why}. Output so far: ${out.join(' ')}`); };
    function go(n, parent) {
      if (!n) { snap(parent, `${nm}(None): there is no subtree here, so return at once. This is the base case.`); return; }
      stack.push(n.id); snap(n.id, `Call ${nm}(${n.v}): push it on the call stack.`);
      if (kd === 'pre') visit(n, 'now, before either subtree (preorder)');
      go(n.l, n.id);
      if (kd === 'in') visit(n, 'now: its left subtree is finished and the right has not begun (inorder)');
      go(n.r, n.id);
      if (kd === 'post') visit(n, 'now: both subtrees are finished (postorder)');
      stack.pop(); snap(n.id, `Return from ${nm}(${n.v}): pop it and go back to its parent.`);
    }
    go(root, null);
    fr.push({ cur: null, msg: `Done. ${nm} order: ${out.join(' ')}.`, stack: [], out: out.slice(), done: [...done], label: 'Call stack (top at right):', end: true });
    return fr;
  }
  function levelFrames() {
    const fr = [], q = [root], out = [], done = new Set();
    const snap = (cur, msg) => fr.push({ cur, msg, stack: q.map(n => n.id), out: out.slice(), done: [...done], label: 'Queue (front at left):' });
    snap(root.id, 'Level order uses a QUEUE. Start with the root in it.');
    while (q.length) {
      const n = q.shift(); out.push(n.v); done.add(n.id); snap(n.id, `Dequeue ${n.v} and visit it. Output so far: ${out.join(' ')}`);
      [n.l, n.r].forEach(c => { if (c) { q.push(c); snap(n.id, `Enqueue child ${c.v} at the back, so it is visited after everything already waiting (the rest of this level).`); } });
    }
    fr.push({ cur: null, msg: `Done. Level order: ${out.join(' ')}.`, stack: [], out: out.slice(), done: [...done], label: 'Queue (front at left):', end: true });
    return fr;
  }
  const stp = Stepper(sp, f => {
    draw(f); cap.textContent = f.msg; cap.className = 'cap' + (f.end ? ' good' : '');
    stackEl.innerHTML = ''; stackEl.append(h('span', { class: 'mini' }, f.label), ...(f.stack.length ? f.stack.map(id => h('span', { class: 'chip' }, vals[id])) : [h('span', { class: 'chip z' }, 'empty')]));
    outEl.innerHTML = ''; outEl.append(h('span', { class: 'mini' }, 'Output:'), ...f.out.map(x => h('span', { class: 'chip', style: 'background:var(--good-soft);border-color:var(--good)' }, x)));
  });
  function run() {
    root = parseLevel(inp.value);
    if (!root) { cap.textContent = 'The first value must be a number (the root). Use # for a missing child.'; cap.className = 'cap bad'; return; }
    vals = {}; (function go(n) { if (!n) return; vals[n.id] = n.v; go(n.l); go(n.r); })(root);
    layout();
    const p = treeProps(root);
    props.innerHTML = ''; props.append(h('div', { class: 'stat' }, 'Nodes ', h('b', {}, p.nodes)), h('div', { class: 'stat' }, 'Leaves ', h('b', {}, p.leaves)), h('div', { class: 'stat' }, 'Height (edges) ', h('b', {}, p.height)), h('div', { class: 'stat' }, 'Full? ', h('b', {}, p.full ? 'yes' : 'no')), h('div', { class: 'stat' }, 'Complete? ', h('b', {}, p.complete ? 'yes' : 'no')), h('div', { class: 'stat' }, 'Perfect? ', h('b', {}, p.perfect ? 'yes' : 'no')), h('div', { class: 'stat' }, 'Edges = n − 1 = ', h('b', {}, p.nodes - 1)));
    stp.set(kind.value === 'level' ? levelFrames() : dfsFrames(kind.value));
  }
  const P = (l, s) => btn(l, () => { inp.value = s; run(); });
  [kind].forEach(e => e.addEventListener('change', run));
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') run(); });
  b.append(h('div', { class: 'row' }, h('label', {}, 'Tree (level order, # = none): '), inp, btn('Build', run, 'pri'), kind),
    h('div', { class: 'row' }, h('span', { class: 'mini' }, 'Presets: '), P('Notes tree', '1, 2, 3, 4, 7, #, 6'), P('Perfect (7 nodes)', '1, 2, 3, 4, 5, 6, 7'), P('Complete (6)', '1, 2, 3, 4, 5, 6'), P('Not complete', '1, 2, 3, #, 5'), P('Skewed', '1, #, 2, #, 3, #, 4'), P('A BST', '50, 30, 70, 20, 40, 60, 80')),
    h('div', { class: 'mini' }, 'Green nodes: already visited. Blue: waiting on the call stack. Orange ring: the call being executed.'), props, viz, cap, stackEl, outEl, sp);
  run();
}

/* --- is this array a heap? --- */
function heapifyCount(arr, max) {
  const a = arr.slice(); let sw = 0; const better = (x, y) => max ? x > y : x < y;
  for (let i = (a.length >> 1) - 1; i >= 0; i--) { let j = i; while (true) { const l = 2 * j + 1, r = 2 * j + 2; let best = j; if (l < a.length && better(a[l], a[best])) best = l; if (r < a.length && better(a[r], a[best])) best = r; if (best === j) break;[a[j], a[best]] = [a[best], a[j]]; sw++; j = best; } }
  return { a, sw };
}
function wHeapCheck(b) {
  const inp = h('input', { type: 'text', value: '50, 30, 40, 10, 45, 35', id: 'hc-in', 'aria-label': 'Array' });
  const mode = h('select', { id: 'hc-m' }, h('option', { value: 'max', text: 'Test as max-heap (parent ≥ child)' }), h('option', { value: 'min', text: 'Test as min-heap (parent ≤ child)' }));
  const viz = h('div', { class: 'viz' }), cap = h('p', { class: 'cap' }), lv = h('div'), fix = h('p', { class: 'mini' });
  function run() {
    const a = parseNums(inp.value, 31), max = mode.value === 'max';
    if (!a.length) { cap.textContent = 'Enter some numbers.'; cap.className = 'cap bad'; viz.innerHTML = ''; lv.innerHTML = ''; fix.textContent = ''; return; }
    const bad = [], badNodes = new Set(), ok = (p, c) => max ? p >= c : p <= c;
    for (let i = 1; i < a.length; i++) { const p = (i - 1) >> 1; if (!ok(a[p], a[i])) { bad.push([p, i]); badNodes.add(p); badNodes.add(i); } }
    const n = a.length, depth = Math.floor(Math.log2(n)), W = 640, Hh = (depth + 1) * 58 + 20;
    const pos = i => { const d = Math.floor(Math.log2(i + 1)), p = i - (Math.pow(2, d) - 1); return { x: (p + .5) / Math.pow(2, d) * W, y: 28 + d * 58 }; };
    const s = sv('svg', { viewBox: `0 0 ${W} ${Hh}`, style: 'min-width:520px;width:100%', role: 'img', 'aria-label': 'Array drawn as a complete binary tree' });
    for (let i = 1; i < n; i++) { const p = pos((i - 1) >> 1), c = pos(i); const isBad = bad.some(x => x[1] === i); s.append(sv('line', { class: 'ed' + (isBad ? ' back' : ''), x1: p.x, y1: p.y, x2: c.x, y2: c.y })); }
    for (let i = 0; i < n; i++) { const p = pos(i); s.append(sv('g', { class: 'gn ' + (badNodes.has(i) ? 'hr' : 'hg') }, sv('circle', { cx: p.x, cy: p.y, r: 17 }), sv('text', { x: p.x, y: p.y }, a[i])), sv('text', { class: 'sub', x: i % 2 === 1 ? p.x - 21 : p.x + 21, y: p.y - 15, 'text-anchor': i % 2 === 1 ? 'end' : 'start' }, i)); }
    viz.innerHTML = ''; viz.append(s);
    lv.innerHTML = ''; for (let L = 0, st = 0; st < n; L++, st = 2 * st + 1) { const row = h('div', { class: 'stack' }, h('span', { class: 'mini', style: 'min-width:5.5em' }, 'Level ' + L + ':')); for (let i = st; i < Math.min(n, 2 * st + 1); i++) row.append(h('span', { class: 'chip' + (badNodes.has(i) ? '' : ''), style: badNodes.has(i) ? 'background:var(--bad-soft);border-color:var(--bad)' : '' }, `[${i}] ${a[i]}`)); lv.append(row); }
    if (!bad.length) { cap.className = 'cap good'; cap.textContent = `Valid ${max ? 'max' : 'min'}-heap. The shape rule holds automatically (an array fills level by level with no gaps), and every parent is ${max ? '≥' : '≤'} its children. The ${max ? 'maximum' : 'minimum'} is the root: ${a[0]}.`; fix.textContent = ''; }
    else {
      cap.className = 'cap bad'; cap.textContent = `Not a ${max ? 'max' : 'min'}-heap. Violations (parent index → child index): ` + bad.map(([p, c]) => `[${p}]=${a[p]} vs [${c}]=${a[c]}`).join('; ') + '. Red nodes break the order rule; red dashed edges are the offending parent-child links.';
      const r = heapifyCount(a, max); fix.textContent = `Running build-heap on this array fixes it with ${r.sw} swap(s): [${r.a.join(', ')}].`;
    }
  }
  [inp, mode].forEach(e => e.addEventListener('input', run));
  const P = (l, s, m) => btn(l, () => { inp.value = s; mode.value = m; run(); });
  b.append(h('div', { class: 'row' }, inp, mode), h('div', { class: 'row' }, h('span', { class: 'mini' }, 'Try: '), P('Valid max-heap', '50, 30, 40, 10, 20, 35, 25', 'max'), P('Child bigger than parent', '50, 30, 40, 10, 45, 35', 'max'), P('Valid min-heap', '5, 10, 8, 12, 15, 9', 'min'), P('Sorted ascending as max-heap', '1, 2, 3, 4, 5, 6, 7', 'max'), P('Sorted ascending as min-heap', '1, 2, 3, 4, 5, 6, 7', 'min'), P('Duplicates allowed', '9, 9, 9, 4, 9', 'max')), viz, cap, fix, h('div', { class: 'mini' }, 'Array grouped by tree level:'), lv);
  run();
}

/* --- flashcards and glossary --- */
const CARDS = [
  ['Algorithm', 'A finite, unambiguous sequence of steps that turns an input into the required output.', 1],
  ['Base case', 'The smallest instance of a recursive problem, answered directly so the recursion stops.', 1],
  ['Call stack', 'The memory that holds one frame per active function call. Deep recursion means a deep stack (O(depth) space).', 1],
  ['Divide and conquer', 'Split the problem into fractions of itself, solve each recursively, combine the answers. (Merge sort, Quick Sort.)', 1],
  ['Stack', 'Last in, first out. push / pop / peek in O(1). Used by recursion and DFS.', 0],
  ['Queue', 'First in, first out. enqueue / dequeue in O(1) (use a deque). Used by BFS.', 0],
  ['Logarithm (log₂ n)', 'How many times n can be halved before reaching 1. Grows very slowly: log₂ of a billion is about 30.', 0],
  ['Time complexity', 'How the number of basic operations grows as the input size n grows.', 2],
  ['Space complexity', 'How the extra memory used grows with n, including the recursion stack.', 2],
  ['Big-O, O(g)', 'Upper bound: f(n) ≤ c·g(n) for all n ≥ n₀ (some constants c, n₀).', 2],
  ['Big-Omega, Ω(g)', 'Lower bound: f(n) ≥ c·g(n) for all n ≥ n₀.', 2],
  ['Big-Theta, Θ(g)', 'Tight bound: f is both O(g) and Ω(g).', 2],
  ['Worst / best / average case', 'The running time on the slowest input, the fastest input, and the expectation over inputs of size n.', 2],
  ['Recurrence relation', 'An equation expressing a recursive running time, e.g. T(n) = 2T(n/2) + n.', 2],
  ['Master theorem', 'For T(n) = aT(n/b) + f(n), compare f(n) with n^(log_b a): smaller → Θ(n^c); equal → Θ(n^c log n); larger (with regularity) → Θ(f(n)).', 2],
  ['Watershed function', 'n^(log_b a): the total work of the leaves in the recursion tree, which the Master theorem compares with f(n).', 2],
  ['Pivot', 'The element Quick Sort partitions around. Here, the last element of the range.', 3],
  ['Partition', 'Rearrange so that elements ≤ pivot come first, then the pivot, then elements > pivot. Returns the pivot\'s final index. O(n), in place.', 3],
  ['Quick Sort complexity', 'Best and average O(n log n); worst O(n²) (e.g. sorted input with last-element pivot). Space O(log n) average.', 3],
  ['In-place sort', 'A sort using O(1) extra memory beyond the array.', 3],
  ['Stable sort', 'Equal keys keep their original relative order. Merge sort: yes. Quick Sort: no.', 3],
  ['Randomized Quick Sort', 'Choose the pivot at random (or shuffle first): expected O(n log n) on every input.', 3],
  ['Binary tree', 'Empty, or a root with a left and a right subtree (each a binary tree). Each node has at most two children.', 4],
  ['Root / leaf / parent / child', 'Root: the top node. Leaf: a node with no children. Parent: node directly above. Child: node directly below.', 4],
  ['Height of a tree', 'Number of edges on the longest root-to-leaf path. Balanced: about log n. Skewed: n − 1.', 4],
  ['Binary tree facts', 'n nodes have n − 1 edges. Level i has at most 2^i nodes. Height h holds at most 2^(h+1) − 1 nodes.', 4],
  ['Full / complete / perfect', 'Full: every node has 0 or 2 children. Complete: all levels full except the last, which fills from the left. Perfect: all levels completely full.', 4],
  ['Preorder, inorder, postorder', 'Node-left-right, left-node-right, left-right-node. Inorder of a BST is sorted.', 4],
  ['Binary search tree (BST)', 'Binary tree where every node is greater than everything in its left subtree and smaller than everything in its right subtree.', 4],
  ['BST operations cost', 'Search, insert, delete, min, max: O(h). h = log n if balanced, n if skewed.', 4],
  ['BST delete cases', 'Leaf: remove. One child: replace by it. Two children: copy the inorder successor (min of right subtree) up, then delete that successor.', 4],
  ['Inorder successor', 'The next larger key: minimum of the right subtree, or the first ancestor reached by going up from a left child.', 4],
  ['Self-balancing tree', 'A BST (AVL, Red-Black) that rotates after updates to keep height O(log n).', 4],
  ['Complete binary tree (heap shape)', 'Every level full except possibly the last, which is filled left to right with no gaps.', 5],
  ['Max-heap', 'Complete binary tree where every parent ≥ its children. The maximum is the root.', 5],
  ['Min-heap', 'Complete binary tree where every parent ≤ its children. The minimum is the root.', 5],
  ['Heap array indices (0-based)', 'Left child 2i+1, right child 2i+2, parent (i−1)//2. Leaves are indices n//2 … n−1.', 5],
  ['Bubble up (sift up)', 'After inserting at the end, swap the node with its parent while it breaks the order. O(log n).', 5],
  ['Sift down (heapify)', 'Swap a node with its larger child (max-heap) until the order holds. Used in delete-max and build-heap. O(log n).', 5],
  ['Build heap', 'Sift down every non-leaf from index n//2 − 1 down to 0. Total O(n), not O(n log n).', 5],
  ['Priority queue', 'An abstract structure: insert items, repeatedly remove the one with highest priority. Implemented with a heap.', 5],
  ['Heap sort', 'Build a max-heap, repeatedly swap the root to the end and sift down. O(n log n) always, O(1) space, not stable.', 5],
  ['Backtracking', 'Organised complete search: choose, explore, undo. Abandon a branch as soon as it cannot lead to a solution.', 6],
  ['Pruning', 'Skipping a branch of the search tree early because it already violates a rule.', 6],
  ['State space tree', 'The tree of all partial solutions; each node is a partial solution, each edge a choice.', 6],
  ['N-Queens', 'Place N queens, one per row, so no two share a column or diagonal. Backtrack row by row.', 6],
  ['Graph', 'A set of vertices V and edges E connecting pairs of vertices.', 7],
  ['Directed vs undirected', 'Directed edges are one-way (u → v). Undirected edges are two-way.', 7],
  ['Degree', 'Number of edges at a vertex. Undirected: sum of degrees = 2E. Directed: sum of in-degrees = sum of out-degrees = E.', 7],
  ['Path / cycle', 'Path: sequence of vertices joined by edges. Cycle: a path that returns to its start.', 7],
  ['Connected component', 'A maximal set of vertices that are all reachable from each other.', 7],
  ['DAG', 'Directed acyclic graph: directed, no cycles. Models dependencies.', 7],
  ['Adjacency list', 'Each vertex stores a list of its neighbours. Space O(V+E). Best for sparse graphs and traversals.', 7],
  ['Adjacency matrix', 'V × V table of 0/1 (or weights). Space O(V²). O(1) edge lookup. Symmetric if undirected.', 7],
  ['Edge list', 'A plain list of the edges. Space O(E). Edge lookup O(E).', 7],
  ['DFS', 'Go as deep as possible, then backtrack. Stack/recursion + visited array. O(V+E).', 8],
  ['BFS', 'Visit level by level using a queue. Mark visited when enqueuing. Shortest paths in unweighted graphs. O(V+E).', 8],
  ['Back edge', 'In DFS, an edge to an ancestor still on the stack. In a directed graph it means a cycle exists.', 8],
  ['Topological sort', 'Linear order of a DAG\'s vertices so every edge goes forward. Put each vertex at the front of a list as DFS finishes it.', 8],
  ['Multi-source BFS', 'Start BFS from many vertices at once (e.g. all rotten oranges). Each level is one time step.', 8],
  ['Dynamic programming', 'Recursion plus remembering answers. Needs overlapping subproblems and optimal substructure.', 9],
  ['Overlapping subproblems', 'The same subproblem is needed many times by the recursion, so caching its answer saves work.', 9],
  ['Optimal substructure', 'An optimal solution to the problem contains optimal solutions to its subproblems.', 9],
  ['Memoization (top-down)', 'Recursive solution that stores each result in a cache the first time it is computed.', 9],
  ['Tabulation (bottom-up)', 'Fill a table from the smallest subproblem upward with loops.', 9],
  ['Climbing stairs recurrence', 'dp[i] = dp[i−1] + dp[i−2], with dp[0] = dp[1] = 1. The last move was 1 step or 2 steps.', 9],
  ['House Robber recurrence', 'dp[i] = max(dp[i−1], dp[i−2] + nums[i]): skip house i, or rob it.', 9],
  ['2D dynamic programming', 'DP whose state is a pair (i, j), so the table is a rectangle. Time = number of cells × work per cell.', 10],
  ['Grid min-cost path recurrence', 'dp[i][j] = grid[i][j] + min(dp[i−1][j], dp[i][j−1]). First row only from the left, first column only from above.', 10],
  ['Subsequence vs substring', 'A subsequence keeps order but may skip letters. A substring must be contiguous.', 10],
  ['LCS recurrence', 'Match: c[i][j] = c[i−1][j−1] + 1. Mismatch: max(c[i−1][j], c[i][j−1]). Row 0 and column 0 are 0. O(mn).', 10],
  ['LCS traceback', 'From (m, n): on a match take the letter and go diagonally; otherwise move to the larger of above and left. Reverse the collected letters.', 10],
  ['0/1 Knapsack recurrence', 'dp[i][c] = max(dp[i−1][c], dp[i−1][c−w[i]] + v[i]) when w[i] ≤ c. Each item taken whole or not at all. O(nW).', 10],
  ['Pseudo-polynomial time', 'Polynomial in the numeric value of an input (like W) but exponential in its bit length. Knapsack O(nW) is the standard example.', 10],
  ['Rolling array', 'Keep only the previous row (or one array) since each row depends on the one before. Space drops to O(n), but the traceback is lost.', 10],
  ['Edit distance', 'Fewest insert/delete/replace operations to turn X into Y. Equal letters: d[i−1][j−1]; else 1 + min(delete, insert, replace). O(mn).', 10]
];
function wFlash(b) {
  let deck = [], idx = 0, flipped = false, known = 0, total = 0;
  const chs = h('select', { id: 'fl-ch' }, h('option', { value: -1, text: 'All chapters' }), ...[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(i => h('option', { value: i, text: 'Chapter ' + i })));
  const card = h('div', { class: 'fc', tabindex: 0, role: 'button', 'aria-label': 'Flip card' }), cnt = h('div', { class: 'stats' });
  function build() { const c = +chs.value; deck = CARDS.filter(x => c < 0 || x[2] === c).sort(() => Math.random() - .5); idx = 0; flipped = false; known = 0; total = deck.length; draw(); }
  function draw() {
    cnt.innerHTML = ''; cnt.append(h('div', { class: 'stat' }, 'Cards left ', h('b', {}, deck.length)), h('div', { class: 'stat' }, 'Got it ', h('b', {}, known + ' / ' + total)));
    card.innerHTML = '';
    if (!deck.length) { card.append(h('div', { class: 't' }, 'Deck finished'), h('div', { class: 'd' }, total ? `You marked all ${total} cards. Change the chapter filter or press Shuffle to go again.` : 'No cards for this filter.')); return; }
    const c = deck[idx % deck.length];
    card.append(h('div', { class: 'k' }, flipped ? 'definition' : 'term (click to flip) · chapter ' + c[2]), flipped ? h('div', { class: 'd' }, c[1]) : h('div', { class: 't' }, c[0]));
  }
  const flip = () => { if (!deck.length) return; flipped = !flipped; draw(); };
  card.addEventListener('click', flip); card.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(); } });
  chs.addEventListener('change', build);
  b.append(h('div', { class: 'row' }, chs, btn('Shuffle / restart', build)), cnt, card,
    h('div', { class: 'row' }, btn('Again (send to back)', () => { if (!deck.length) return; idx = (idx + 1) % deck.length; flipped = false; draw(); }), btn('Got it', () => { if (!deck.length) return; deck.splice(idx % deck.length, 1); known++; if (idx >= deck.length) idx = 0; flipped = false; draw(); }, 'pri')));
  build();
}
function wGloss(b) {
  const q = h('input', { type: 'text', value: '', placeholder: 'Search terms, e.g. heap, stable, cycle', id: 'gl-q', 'aria-label': 'Search glossary' });
  const out = h('div', { class: 'tw' });
  function upd() {
    const s = q.value.trim().toLowerCase(); const rows = CARDS.filter(c => !s || c[0].toLowerCase().includes(s) || c[1].toLowerCase().includes(s));
    const t = h('table', {}, h('tr', {}, h('th', {}, 'Term'), h('th', {}, 'Meaning'), h('th', {}, 'Ch.')));
    rows.forEach(c => t.append(h('tr', {}, h('td', {}, h('b', {}, c[0])), h('td', {}, c[1]), h('td', { class: 'n' }, c[2]))));
    out.innerHTML = ''; out.append(rows.length ? t : h('p', { class: 'cap' }, 'No match.'));
  }
  q.addEventListener('input', upd); b.append(h('div', { class: 'row' }, q), out); upd();
}

/* --- extra quiz questions --- */
QUIZ.s0 = [
  { q: 'A stack is used to ...', o: ['Serve items in the order they arrived', 'Remove the most recently added item first', 'Keep items sorted', 'Look up items by key'], a: 1, why: 'LIFO: last in, first out, like a pile of plates.' },
  { q: 'Which structure should BFS use for its to-do list?', o: ['Stack', 'Queue', 'Heap', 'Array of sorted values'], a: 1, why: 'A queue serves vertices in the order they were discovered, giving level-by-level order.' },
  { q: 'About how many times can 1,000,000 be halved before reaching 1?', o: ['10', '20', '1,000', '500,000'], a: 1, why: '2²⁰ ≈ 10⁶, so log₂(10⁶) ≈ 20.' },
  { q: 'What is 1 + 2 + 3 + … + 100?', o: ['5,050', '10,000', '500', '5,000'], a: 0, why: 'n(n+1)/2 = 100 × 101 / 2 = 5,050.' },
  { q: 'Why use collections.deque instead of a list for a queue?', o: ['Lists cannot hold numbers', 'list.pop(0) is O(n) but deque.popleft() is O(1)', 'Deque is sorted', 'No difference'], a: 1, why: 'Removing from the front of a list shifts every other element.' },
  { q: 'In a linked list, reaching the i-th item costs:', o: ['O(1)', 'O(log n)', 'O(i), following pointers one at a time', 'O(n²)'], a: 2, why: 'There is no index arithmetic; you must follow next pointers.' }
];
QUIZ.s2.push({ q: 'You loop over array a (n items) and, inside, over array b (m items). The cost is:', o: ['O(n)', 'O(n + m)', 'O(n·m)', 'O(n²)'], a: 2, why: 'Two different inputs stay as two variables: n × m iterations.' });
QUIZ.s3.push({ q: 'Which sorting facts are correct? Merge sort is ___, Quick Sort is ___.', o: ['stable and in-place; unstable and not in-place', 'stable but needs O(n) extra space; unstable but in place', 'unstable; stable', 'both stable'], a: 1, why: 'Merge sort is stable with an O(n) merge buffer. Quick Sort partitions in place but its swaps can reorder equal keys.' });
QUIZ.s3.push({ q: 'No comparison sort can beat what worst-case bound?', o: ['Ω(n)', 'Ω(n log n)', 'Ω(n²)', 'Ω(log n)'], a: 1, why: 'n! orderings need at least log₂(n!) = Θ(n log n) binary comparisons to tell apart.' });
QUIZ.s4.push({ q: 'A binary tree with 15 nodes has how many edges?', o: ['15', '14', '16', '7'], a: 1, why: 'Every node except the root has exactly one edge to its parent: n − 1.' });
QUIZ.s4.push({ q: 'What is the maximum number of nodes on level 3 of a binary tree (root = level 0)?', o: ['3', '6', '8', '16'], a: 2, why: '2³ = 8: each level can at most double.' });
QUIZ.s4.push({ q: 'A full binary tree has 7 internal nodes. How many leaves does it have?', o: ['7', '8', '14', '6'], a: 1, why: 'In a full binary tree, leaves = internal nodes + 1.' });
QUIZ.s4.push({ q: '"Everything in the left subtree is smaller, everything in the right subtree is larger" describes:', o: ['A max-heap', 'A complete binary tree', 'A binary search tree', 'Any binary tree'], a: 2, why: 'That is the BST rule. A max-heap compares only parent with children (parent ≥ child).' });
QUIZ.s5.push({ q: 'Which array is NOT a valid max-heap?', o: ['[9, 5, 8, 1, 2, 7, 6]', '[9, 5, 8, 6, 2, 3, 7]', '[10, 10, 10]', '[7]'], a: 1, why: 'In [9,5,8,6,2,3,7], index 3 (value 6) is a child of index 1 (value 5), and 6 > 5.' });
QUIZ.s5.push({ q: 'A heap has 10 nodes (indices 0 to 9). Which indices are leaves?', o: ['0 to 4', '5 to 9', '1 to 9', 'Only 9'], a: 1, why: 'Leaves start at index n//2 = 5. The last parent is index (9−1)//2 = 4.' });
QUIZ.s5.push({ q: 'Which statement about a max-heap is TRUE?', o: ['The left child is always smaller than the right child', 'Its array is sorted in decreasing order', 'The root is the largest, but siblings are not ordered', 'Searching for any value is O(log n)'], a: 2, why: 'The heap only orders parents against children; siblings and search are unordered.' });
QUIZ.s6.push({ q: 'In the "design recipe" for backtracking, which question defines the base case?', o: ['What are the options?', 'When am I done (answer complete)?', 'How do I undo?', 'What is invalid?'], a: 1, why: 'The base case is the moment the partial solution is a complete solution.' });
QUIZ.s7.push({ q: 'What makes a tree different from a general graph?', o: ['A tree is directed', 'A tree is connected and has no cycles', 'A tree has weights', 'A tree has more edges'], a: 1, why: 'A tree is a connected acyclic graph, with exactly V − 1 edges.' });
/* ===== Lab: backtracking recursion tree ===== */
/* ===== Lab: subsets (include / exclude) ===== */
function btSubsets() {
  const items = ['1', '2', '3'], N = 3;
  const nodes = [], frames = [], out = [];
  let calls = 0;
  const visited = new Set(), doneS = new Set();
  const mkNode = (label, parent) => { const n = { id: nodes.length, label, parent, ch: [] }; nodes.push(n); if (parent) parent.ch.push(n); return n; };
  const set = c => '{' + c.join(',') + '}';
  const snap = (cur, act, msg, curr) => frames.push({ cur, act, msg, curr: curr.slice(), out: out.slice(), calls, pruned: 0, vis: [...visited], pr: [], dn: [...doneS] });
  const root = mkNode('', null);
  function go(node, i, curr) {
    calls++; visited.add(node.id);
    snap(node.id, 'enter', `Call generate(i = ${i}). Chosen so far: ${set(curr)}. ` + (i === N ? 'Every item has been decided: this is one complete subset.' : `Decide item ${items[i]}: include it, or leave it out.`), curr);
    if (i === N) { out.push(set(curr)); doneS.add(node.id); snap(node.id, 'out', `OUTPUT ${set(curr)}. Base case: return to the caller (go back up the tree).`, curr); return; }
    let c = mkNode('+' + items[i], node); curr.push(items[i]);
    snap(c.id, 'choose', `Option 1, INCLUDE ${items[i]}: chosen becomes ${set(curr)}. Now EXPLORE by recursing to item ${i + 1}.`, curr);
    go(c, i + 1, curr);
    curr.pop();
    snap(node.id, 'undo', `UNDO: remove ${items[i]} again, so chosen is back to ${set(curr)}. Now try the other option.`, curr);
    c = mkNode('−' + items[i], node);
    snap(c.id, 'choose', `Option 2, EXCLUDE ${items[i]}: nothing to add and nothing to undo. Chosen stays ${set(curr)}. EXPLORE item ${i + 1}.`, curr);
    go(c, i + 1, curr);
    snap(node.id, 'undo', `Both options for item ${items[i]} are finished. Return to the caller.`, curr);
  }
  go(root, 0, []);
  return { nodes, frames, root };
}
function btBuild(kind) {
  if (kind === 'subsets') return btSubsets();
  const chars = kind === 'perm' ? ['1', '2', '3'] : ['a', 'b', 'c'], N = 3;
  const nodes = [], frames = [], out = [], used = {};
  let calls = 0, pruned = 0;
  const visited = new Set(), prunedS = new Set(), doneS = new Set();
  const mkNode = (label, parent) => { const n = { id: nodes.length, label, parent, ch: [] }; nodes.push(n); if (parent) parent.ch.push(n); return n; };
  const snap = (cur, act, msg, curr) => frames.push({ cur, act, msg, curr: curr.slice(), out: out.slice(), calls, pruned, vis: [...visited], pr: [...prunedS], dn: [...doneS] });
  const root = mkNode('', null);
  function go(node, i, curr) {
    calls++; visited.add(node.id);
    snap(node.id, 'enter', `Call generate(i = ${i}). Current = "${curr.join('')}". ${i === N ? 'All ' + N + ' positions are filled: a complete answer.' : 'Fill position ' + i + ': try each of ' + chars.join(', ') + ' in turn.'}`, curr);
    if (i === N) { out.push(curr.join('')); doneS.add(node.id); snap(node.id, 'out', `OUTPUT "${curr.join('')}". Base case: return to the caller (go back up the tree).`, curr); return; }
    for (const ch of chars) {
      if (kind === 'noadj' && curr.length && curr[curr.length - 1] === ch) {
        const c = mkNode(ch, node); pruned++; prunedS.add(c.id);
        snap(c.id, 'prune', `Try "${ch}" after "${curr[curr.length - 1]}": two equal characters in a row break the rule. PRUNE: reject immediately, and nothing below this branch is ever explored.`, curr);
        continue;
      }
      if (kind === 'perm' && used[ch]) { snap(node.id, 'skip', `"${ch}" is already used in "${curr.join('')}". Skip it (the visited[] check).`, curr); continue; }
      const c = mkNode(ch, node);
      curr.push(ch); if (kind === 'perm') used[ch] = true;
      snap(c.id, 'choose', `CHOOSE "${ch}": current becomes "${curr.join('')}". Now EXPLORE by recursing to position ${i + 1}.`, curr);
      go(c, i + 1, curr);
      curr.pop(); if (kind === 'perm') used[ch] = false;
      snap(node.id, 'undo', `UNDO "${ch}": remove it, so current is back to "${curr.join('')}". Try the next option for position ${i}.`, curr);
    }
  }
  go(root, 0, []);
  return { nodes, frames, root };
}
function wBT1(b) {
  const sel = h('select', { id: 'bt-kind' }, h('option', { value: 'strings', text: 'All length-3 strings over {a,b,c} (3³ = 27)' }), h('option', { value: 'noadj', text: 'Same, but no two equal neighbours (pruning)' }), h('option', { value: 'perm', text: 'Permutations of 1,2,3 (3! = 6)' }), h('option', { value: 'subsets', text: 'All subsets of {1,2,3} (2³ = 8): include or exclude' }));
  const viz = h('div', { class: 'viz' }), cap = h('p', { class: 'cap' }), curEl = h('div', { class: 'stack' }), outEl = h('div', { class: 'arr' }), st = h('div', { class: 'stats' });
  const sp = h('div'); let T = null;
  const stp = Stepper(sp, f => {
    const nodes = T.nodes, W = Math.max(T.leaves * 30 + 30, 300), Hh = (T.maxd + 1) * 54 + 24;
    const s = sv('svg', { viewBox: `0 0 ${W} ${Hh}`, style: `min-width:${W}px`, role: 'img', 'aria-label': 'Recursion tree' });
    nodes.forEach(n => { if (n.parent) s.append(sv('line', { class: 'ed', x1: 20 + n.parent.x * 30, y1: 24 + n.parent.y * 54, x2: 20 + n.x * 30, y2: 24 + n.y * 54, opacity: (f.vis.includes(n.id) || f.pr.includes(n.id)) ? 1 : .2 })); });
    nodes.forEach(n => {
      let c = 'gn ghost';
      if (f.vis.includes(n.id)) c = 'gn vis'; if (f.pr.includes(n.id)) c = 'gn pr'; if (f.dn.includes(n.id)) c = 'gn dn'; if (f.cur === n.id) c += ' cur';
      s.append(sv('g', { class: c }, sv('circle', { cx: 20 + n.x * 30, cy: 24 + n.y * 54, r: 11 }), sv('text', { x: 20 + n.x * 30, y: 24 + n.y * 54, 'font-size': 11 }, n.id === 0 ? '∅' : n.label)));
      if (f.pr.includes(n.id)) s.append(sv('text', { x: 20 + n.x * 30, y: 24 + n.y * 54 + 22, 'text-anchor': 'middle', 'font-size': 10, fill: 'var(--bad)' }, '✕'));
    });
    viz.innerHTML = ''; viz.append(s);
    cap.textContent = f.msg; cap.className = 'cap' + (f.act === 'prune' ? ' bad' : f.act === 'out' ? ' good' : '');
    curEl.innerHTML = ''; curEl.append(h('span', { class: 'mini' }, 'current ='), ...(f.curr.length ? f.curr.map(c => h('span', { class: 'chip' }, c)) : [h('span', { class: 'chip z' }, 'empty')]));
    outEl.innerHTML = ''; f.out.forEach(o => outEl.append(h('div', { class: 'ac g' }, o)));
    st.innerHTML = ''; st.append(h('div', { class: 'stat' }, 'Calls so far ', h('b', {}, f.calls)), h('div', { class: 'stat' }, 'Branches pruned ', h('b', {}, f.pruned)), h('div', { class: 'stat' }, 'Answers found ', h('b', {}, f.out.length)));
  });
  function run() {
    T = btBuild(sel.value);
    let leaf = 0, maxd = 0;
    (function lay(n, d) { n.y = d; maxd = Math.max(maxd, d); if (!n.ch.length) n.x = leaf++; else { n.ch.forEach(c => lay(c, d + 1)); n.x = (n.ch[0].x + n.ch[n.ch.length - 1].x) / 2; } })(T.root, 0);
    T.leaves = leaf; T.maxd = maxd; stp.set(T.frames);
  }
  sel.addEventListener('change', run);
  b.append(h('div', { class: 'row' }, h('label', {}, 'Problem: '), sel), h('div', { class: 'mini' }, 'Faded circles: not visited yet. Outlined: visited. Orange ring: where the code is now. Green: complete answer. Red ✕: pruned.'), viz, cap, curEl, st, sp, h('div', { class: 'mini' }, 'Answers, in the order the program prints them:'), outEl);
  run();
}

/* ===== Lab: N-Queens ===== */
function nqFrames(N) {
  const frames = [], q = Array(N).fill(-1); let sol = 0;
  const snap = o => frames.push(Object.assign({ q: q.slice(), sol }, o));
  function attacker(row, col) {
    for (let r = 0; r < row; r++) { if (q[r] === col) return { r, c: col, why: 'same column' }; if (Math.abs(q[r] - col) === row - r) return { r, c: q[r], why: 'same diagonal' }; }
    return null;
  }
  function solve(row) {
    if (row === N) { sol++; snap({ row: N, found: true, msg: `All ${N} rows have a queen: solution #${sol} found! Now backtrack to look for more.` }); return; }
    let placed = false;
    for (let col = 0; col < N; col++) {
      const at = attacker(row, col);
      if (at) { snap({ row, col, bad: at, msg: `Row ${row}, column ${col}: attacked by the queen at (${at.r}, ${at.c}) (${at.why}). Not safe, try the next column.` }); continue; }
      placed = true; q[row] = col;
      snap({ row, col, place: true, msg: `Row ${row}, column ${col} is safe. CHOOSE: place a queen, then EXPLORE row ${row + 1}.` });
      solve(row + 1);
      q[row] = -1;
      snap({ row, col, undo: true, msg: `Back in row ${row}: UNDO the queen at (${row}, ${col}) and try the next column.` });
    }
    if (!placed) snap({ row, dead: true, msg: `Row ${row}: no column is safe, a dead end. Return to row ${row - 1} (that is the backtrack).` });
  }
  solve(0);
  snap({ row: N, end: true, msg: `Search finished. ${N}-Queens has ${sol} solution(s).` });
  return frames;
}
function wNQ(b) {
  const nsel = h('select', { id: 'nq-n' }, ...[4, 5, 6].map(x => h('option', { value: x, text: `N = ${x}`, selected: x === 4 })));
  const viz = h('div', { class: 'viz' }), cap = h('p', { class: 'cap' }), st = h('div', { class: 'stats' }), sp = h('div');
  let N = 4;
  const stp = Stepper(sp, f => {
    const C = 52, W = N * C + 30, Hh = N * C + 26;
    const s = sv('svg', { viewBox: `0 0 ${W} ${Hh}`, style: `min-width:${W}px;max-width:${W}px`, role: 'img', 'aria-label': 'Chess board with queens' });
    for (let r = 0; r < N; r++) {
      s.append(sv('text', { x: 10, y: 20 + r * C + C / 2, 'font-size': 11, 'text-anchor': 'middle', fill: 'var(--muted)' }, r));
      for (let c = 0; c < N; c++) s.append(sv('rect', { x: 22 + c * C, y: 20 + r * C, width: C, height: C, fill: (r + c) % 2 ? 'var(--surface2)' : 'var(--bg)', stroke: 'var(--line)' }));
    }
    for (let c = 0; c < N; c++) s.append(sv('text', { x: 22 + c * C + C / 2, y: 14, 'font-size': 11, 'text-anchor': 'middle', fill: 'var(--muted)' }, c));
    const box = (r, c, col, w) => s.append(sv('rect', { x: 22 + c * C + 2, y: 20 + r * C + 2, width: C - 4, height: C - 4, fill: 'none', stroke: col, 'stroke-width': w, rx: 4 }));
    if (f.bad) { box(f.bad.r, f.bad.c, 'var(--bad)', 3); s.append(sv('line', { x1: 22 + f.bad.c * C + C / 2, y1: 20 + f.bad.r * C + C / 2, x2: 22 + f.col * C + C / 2, y2: 20 + f.row * C + C / 2, stroke: 'var(--bad)', 'stroke-width': 2.5, 'stroke-dasharray': '5 4' })); }
    if (f.col !== undefined && f.row < N) box(f.row, f.col, f.bad ? 'var(--bad)' : f.undo ? 'var(--warn)' : 'var(--good)', 3);
    f.q.forEach((c, r) => { if (c >= 0) s.append(sv('text', { x: 22 + c * C + C / 2, y: 20 + r * C + C / 2 + 2, 'text-anchor': 'middle', 'dominant-baseline': 'central', 'font-size': 34, fill: f.found ? 'var(--good)' : 'var(--fg)' }, '♛')); });
    viz.innerHTML = ''; viz.append(s);
    cap.textContent = f.msg; cap.className = 'cap' + (f.found ? ' good' : f.bad || f.dead ? ' bad' : '');
    st.innerHTML = ''; st.append(h('div', { class: 'stat' }, 'Queens placed ', h('b', {}, f.q.filter(x => x >= 0).length)), h('div', { class: 'stat' }, 'Solutions so far ', h('b', {}, f.sol)));
  }, { extra: [{ label: 'Next solution ⏭', fn: (fr, i) => { for (let j = i + 1; j < fr.length; j++) if (fr[j].found) return j; return fr.length - 1; } }] });
  function run() { N = +nsel.value; stp.set(nqFrames(N)); }
  nsel.addEventListener('change', run);
  b.append(h('div', { class: 'row' }, nsel, h('span', { class: 'mini' }, 'Known counts: N=4 → 2, N=5 → 10, N=6 → 4, N=8 → 92')), h('div', { class: 'mini' }, 'Green box: safe square being tried. Red box and dashed line: the queen that attacks it. Amber box: undoing a placement.'), viz, cap, st, sp);
  run();
}

/* ===== Lab: graph (representation + DFS/BFS) ===== */
let _gid = 0;
function wGraph(b, mode) {
  const trav = mode === 'trav', uid = 'g' + (++_gid);
  let n = 4, directed = false, edges = [[0, 1], [0, 2], [1, 2], [0, 3]], sel = -1;
  const key = (u, v) => directed ? u + '>' + v : Math.min(u, v) + '-' + Math.max(u, v);
  function buildAdj() { const adj = Array.from({ length: n }, () => []); edges.forEach(([u, v]) => { adj[u].push(v); if (!directed) adj[v].push(u); }); adj.forEach(l => l.sort((x, y) => x - y)); return adj; }
  const nSel = h('select', { id: uid + '-n' }, ...[3, 4, 5, 6, 7, 8].map(x => h('option', { value: x, text: x + ' vertices' })));
  const dirCb = h('input', { type: 'checkbox', id: uid + '-d' });
  const viz = h('div', { class: 'viz' }), hint = h('p', { class: 'mini' }, 'Click a vertex, then another vertex, to add or remove the edge between them.');
  const repEl = h('div', { class: 'two' });
  const alg = h('select', { id: uid + '-a' }, h('option', { value: 'dfs', text: 'DFS (stack / recursion)' }), h('option', { value: 'bfs', text: 'BFS (queue)' }));
  const startSel = h('select', { id: uid + '-s' });
  const allCb = h('input', { type: 'checkbox', id: uid + '-all', checked: true });
  const cap = h('p', { class: 'cap' }), ds = h('div', { class: 'stack' }), ord = h('div', { class: 'stack' }), st = h('div', { class: 'stats' });
  const sp = h('div');
  const pos = i => { const a = -Math.PI / 2 + i * 2 * Math.PI / n; return { x: 170 + 112 * Math.cos(a), y: 150 + 112 * Math.sin(a) }; };
  function draw(f) {
    const W = 340, Hh = 300;
    const s = sv('svg', { viewBox: `0 0 ${W} ${Hh}`, style: 'max-width:380px;width:100%', role: 'img', 'aria-label': 'Graph' });
    const defs = sv('defs'); ['def', 'tree', 'back', 'forward', 'cross', 'look'].forEach(t => defs.append(sv('marker', { id: `${uid}-${t}`, viewBox: '0 0 10 8', refX: 9, refY: 4, markerWidth: 8, markerHeight: 7, orient: 'auto' }, sv('path', { d: 'M0,0 L10,4 L0,8 z', fill: { def: 'var(--muted)', tree: 'var(--accent)', back: 'var(--bad)', forward: 'var(--warn)', cross: 'var(--c4)', look: 'var(--cur)' }[t] })))); s.append(defs);
    edges.forEach(([u, v]) => {
      const a = pos(u), c = pos(v), dx = c.x - a.x, dy = c.y - a.y, len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len;
      let type = f && f.et ? f.et[key(u, v)] : null;
      const lk = f && f.look && ((f.look[0] === u && f.look[1] === v) || (!directed && f.look[0] === v && f.look[1] === u));
      const cls = 'ed ' + (lk ? 'look' : type || ''), mk = lk ? 'look' : type || 'def';
      const R = 19;
      if (directed) {
        const x1 = a.x + ux * R, y1 = a.y + uy * R, x2 = c.x - ux * (R + 3), y2 = c.y - uy * (R + 3), mx = (x1 + x2) / 2 - uy * 20, my = (y1 + y2) / 2 + ux * 20;
        s.append(sv('path', { class: cls, d: `M${x1},${y1} Q${mx},${my} ${x2},${y2}`, 'marker-end': `url(#${uid}-${mk})` }));
      } else s.append(sv('line', { class: cls, x1: a.x, y1: a.y, x2: c.x, y2: c.y }));
    });
    for (let i = 0; i < n; i++) {
      const p = pos(i); let cl = 'gn';
      if (f && f.color) { cl += f.color[i] === 1 ? ' gray' : f.color[i] === 2 ? ' black' : ''; if (f.cur === i) cl += ' cur'; }
      if (sel === i) cl += ' sel';
      const g = sv('g', { class: cl }, sv('circle', { cx: p.x, cy: p.y, r: 18 }), sv('text', { x: p.x, y: p.y }, i));
      g.addEventListener('click', () => clickNode(i));
      s.append(g);
      if (f && f.lbl && f.lbl[i]) s.append(sv('text', { class: 'sub', x: p.x, y: p.y + 31, 'text-anchor': 'middle' }, f.lbl[i]));
    }
    viz.innerHTML = ''; viz.append(s);
  }
  function clickNode(i) {
    if (sel < 0) { sel = i; hint.textContent = `Vertex ${i} selected. Click another vertex to toggle the edge ${directed ? i + ' → ?' : i + ' — ?'} (click ${i} again to cancel).`; }
    else if (sel === i) { sel = -1; hint.textContent = 'Selection cleared.'; }
    else {
      const u = sel, v = i; sel = -1; const k = key(u, v), idx = edges.findIndex(e => key(e[0], e[1]) === k);
      if (idx >= 0) { edges.splice(idx, 1); hint.textContent = `Removed edge ${directed ? u + ' → ' + v : u + ' — ' + v}.`; }
      else { edges.push(directed ? [u, v] : [Math.min(u, v), Math.max(u, v)]); hint.textContent = `Added edge ${directed ? u + ' → ' + v : u + ' — ' + v}.`; }
    }
    refresh();
  }
  function reps() {
    const adj = buildAdj();
    const el = h('div', { class: 'card' }, h('h4', {}, 'Edge list'), h('pre', { class: 'code', style: 'margin:0;white-space:pre-wrap' }, '[' + edges.map(e => '[' + e.join(', ') + ']').join(', ') + ']'), h('p', { class: 'mini' }, `Space O(E) = ${edges.length} entries`));
    const al = h('div', { class: 'card' }, h('h4', {}, 'Adjacency list'), h('pre', { class: 'code', style: 'margin:0' }, adj.map((l, i) => `${i}: [${l.join(', ')}]`).join('\n')), h('p', { class: 'mini' }, `Space O(V + E) = ${n} + ${directed ? edges.length : 2 * edges.length} entries`));
    if (trav) { repEl.innerHTML = ''; repEl.append(el, al); return; }
    const M = Array.from({ length: n }, () => Array(n).fill(0)); edges.forEach(([u, v]) => { M[u][v] = 1; if (!directed) M[v][u] = 1; });
    const tbl = h('table', { class: 'mat' }, h('tr', {}, h('th', {}, ''), ...M.map((_, i) => h('th', {}, i))), ...M.map((r, i) => h('tr', {}, h('th', {}, i), ...r.map(x => h('td', { class: x ? 'one' : '' }, x)))));
    const mt = h('div', { class: 'card' }, h('h4', {}, 'Adjacency matrix'), h('div', { class: 'tw', style: 'margin:0' }, tbl), h('p', { class: 'mini' }, `Space O(V²) = ${n * n} cells. ${directed ? 'Not necessarily symmetric.' : 'Symmetric.'}`));
    let dg;
    if (directed) { const ind = Array(n).fill(0), out = Array(n).fill(0); edges.forEach(([u, v]) => { out[u]++; ind[v]++; }); dg = h('div', { class: 'card' }, h('h4', {}, 'Degrees'), h('p', { class: 'mini' }, ind.map((x, i) => `${i}: in ${x}, out ${out[i]}`).join('  |  ')), h('p', {}, `Sum of in-degrees = ${ind.reduce((a, c) => a + c, 0)}, sum of out-degrees = ${out.reduce((a, c) => a + c, 0)}, E = ${edges.length}.`)); }
    else { const d = adj.map(l => l.length); dg = h('div', { class: 'card' }, h('h4', {}, 'Degrees'), h('p', { class: 'mini' }, d.map((x, i) => `deg(${i}) = ${x}`).join('  |  ')), h('p', {}, `Sum of degrees = ${d.reduce((a, c) => a + c, 0)} = 2 × E = 2 × ${edges.length}.`)); }
    repEl.innerHTML = ''; repEl.append(el, mt, al, dg);
  }
  /* traversal frames */
  function dfsFrames(adj, start, all) {
    const color = Array(n).fill(0), d = Array(n).fill(null), f = Array(n).fill(null), par = Array(n).fill(-1), et = {}, stack = [], order = [], frames = []; let time = 0, comps = 0;
    const lbl = () => d.map((x, i) => x === null ? '' : `${x}/${f[i] === null ? '?' : f[i]}`);
    const snap = o => frames.push(Object.assign({ color: color.slice(), lbl: lbl(), stack: stack.slice(), order: order.slice(), et: Object.assign({}, et), comps }, o));
    function visit(u) {
      time++; d[u] = time; color[u] = 1; stack.push(u); order.push(u);
      snap({ cur: u, msg: `Visit ${u}: mark it visited (amber), discovery time d = ${time}, push on the call stack.` });
      for (const v of adj[u]) {
        const k = key(u, v);
        if (color[v] === 0) { et[k] = 'tree'; par[v] = u; snap({ cur: u, look: [u, v], msg: `Edge ${u}→${v}: ${v} is unvisited, so this is a TREE edge. Recurse into ${v}.` }); visit(v); snap({ cur: u, msg: `Back at ${u} (returned from ${v}). Look at the next neighbour of ${u}.` }); }
        else {
          if (et[k] === undefined) et[k] = color[v] === 1 ? 'back' : (d[u] < d[v] ? 'forward' : 'cross');
          const why = !directed && v === par[u] ? `${v} is the parent we just came from (the same edge seen from the other end).` : color[v] === 1 ? `${v} is amber: it is still on the stack, so this is a BACK edge. A back edge means a CYCLE.` : `${v} is already finished (black), classified as ${et[k]}.`;
          snap({ cur: u, look: [u, v], msg: `Edge ${u}→${v}: already visited. ${why} Skip it.` });
        }
      }
      time++; f[u] = time; color[u] = 2; stack.pop();
      snap({ cur: u, msg: `${u} has no more unvisited neighbours: finish time f = ${time}, colour it black, pop it (backtrack).` });
    }
    const starts = all ? [start, ...Array.from({ length: n }, (_, i) => i).filter(i => i !== start)] : [start];
    for (const s of starts) if (color[s] === 0) { comps++; if (comps > 1) snap({ msg: `Vertex ${s} was not reached by any earlier DFS: it starts a NEW component (#${comps}).` }); visit(s); }
    const back = Object.values(et).includes('back');
    frames.push({ color: color.slice(), lbl: lbl(), stack: [], order: order.slice(), et: Object.assign({}, et), comps, done: true, msg: `DFS finished. Visit order: ${order.join(', ')}. ${comps} DFS start(s) (${comps} component${comps > 1 ? 's' : ''}${directed ? ' of reachability' : ''}). ${back ? 'A back edge was found, so the graph contains a cycle.' : 'No back edge: no cycle.'}` });
    return frames;
  }
  function bfsFrames(adj, start, all) {
    const color = Array(n).fill(0), dist = Array(n).fill(null), et = {}, queue = [], order = [], frames = []; let comps = 0;
    const snap = o => frames.push(Object.assign({ color: color.slice(), lbl: dist.map(x => x === null ? '' : 'd=' + x), stack: queue.slice(), order: order.slice(), et: Object.assign({}, et), comps }, o));
    function run(s) {
      color[s] = 1; dist[s] = 0; queue.push(s);
      snap({ cur: s, msg: `Start: mark ${s} visited NOW (when enqueued), distance 0, put it in the queue.` });
      while (queue.length) {
        const u = queue.shift(); order.push(u);
        snap({ cur: u, msg: `Dequeue ${u} (the oldest item). Process it: look at all its neighbours.` });
        for (const v of adj[u]) {
          if (color[v] === 0) { color[v] = 1; dist[v] = dist[u] + 1; et[key(u, v)] = 'tree'; queue.push(v); snap({ cur: u, look: [u, v], msg: `${v} is unvisited: mark it visited now, distance = ${dist[u]} + 1 = ${dist[v]}, enqueue it.` }); }
          else snap({ cur: u, look: [u, v], msg: `${v} is already visited (in the queue or done). Skip it so it is never queued twice.` });
        }
        color[u] = 2; snap({ cur: u, msg: `All neighbours of ${u} handled: colour ${u} black.` });
      }
    }
    const starts = all ? [start, ...Array.from({ length: n }, (_, i) => i).filter(i => i !== start)] : [start];
    for (const s of starts) if (color[s] === 0) { comps++; if (comps > 1) snap({ msg: `Queue is empty but vertex ${s} is unreached: start a new BFS from it (component #${comps}).` }); run(s); }
    frames.push({ color: color.slice(), lbl: dist.map(x => x === null ? '' : 'd=' + x), stack: [], order: order.slice(), et: Object.assign({}, et), comps, done: true, msg: `BFS finished. Visit order: ${order.join(', ')}. Distances (fewest edges from the start) are shown under each vertex. Unreached vertices have no label.` });
    return frames;
  }
  const stp = trav ? Stepper(sp, f => {
    draw(f); cap.textContent = f.msg; cap.className = 'cap' + (f.done ? ' good' : '');
    ds.innerHTML = ''; ds.append(h('span', { class: 'mini' }, alg.value === 'dfs' ? 'Call stack (top at right):' : 'Queue (front at left):'), ...(f.stack.length ? f.stack.map(x => h('span', { class: 'chip' }, x)) : [h('span', { class: 'chip z' }, 'empty')]));
    ord.innerHTML = ''; ord.append(h('span', { class: 'mini' }, alg.value === 'dfs' ? 'Visit order:' : 'Processing order:'), ...f.order.map(x => h('span', { class: 'chip' }, x)));
    st.innerHTML = ''; st.append(h('div', { class: 'stat' }, 'Visited ', h('b', {}, f.color.filter(c => c > 0).length + ' / ' + n)), h('div', { class: 'stat' }, 'Components started ', h('b', {}, f.comps)));
  }) : null;
  function run() { if (!trav) return; const adj = buildAdj(); const s = Math.min(+startSel.value || 0, n - 1); stp.set(alg.value === 'dfs' ? dfsFrames(adj, s, allCb.checked) : bfsFrames(adj, s, allCb.checked)); }
  function refresh() { dirCb.checked = directed; if (trav) run(); else draw(null); reps(); }
  function fillStart() { const cur = startSel.value; startSel.innerHTML = ''; for (let i = 0; i < n; i++) startSel.append(h('option', { value: i, text: 'start at ' + i })); startSel.value = Math.min(+cur || 0, n - 1); }
  function load(nn, dir, es, a) { n = nn; directed = dir; edges = es.map(e => e.slice()); sel = -1; nSel.value = n; fillStart(); if (a) alg.value = a; if (!dir) edges = edges.map(([u, v]) => [Math.min(u, v), Math.max(u, v)]); hint.textContent = 'Click a vertex, then another vertex, to add or remove the edge between them.'; refresh(); }
  nSel.addEventListener('change', () => { n = +nSel.value; edges = edges.filter(([u, v]) => u < n && v < n); sel = -1; fillStart(); refresh(); });
  dirCb.addEventListener('change', () => { directed = dirCb.checked; if (!directed) { const seen = new Set(); edges = edges.map(([u, v]) => [Math.min(u, v), Math.max(u, v)]).filter(e => { const k = e.join('-'); if (seen.has(k)) return false; seen.add(k); return true; }); } sel = -1; refresh(); });
  [alg, startSel, allCb].forEach(e => e.addEventListener('change', run));
  const P = (label, nn, dir, es, a) => btn(label, () => load(nn, dir, es, a));
  const presets = h('div', { class: 'row' }, h('span', { class: 'mini' }, 'Load: '),
    P('Notes graph (undirected)', 4, false, [[0, 1], [0, 2], [1, 2], [0, 3]], 'dfs'),
    P('Notes DFS example', 6, true, [[0, 1], [1, 5], [5, 0], [0, 2], [3, 4], [4, 3]], 'dfs'),
    P('Notes BFS example', 5, true, [[0, 1], [0, 2], [0, 3], [1, 2], [2, 4], [4, 3]], 'bfs'),
    P('Binary tree shape', 7, false, [[0, 1], [0, 2], [1, 3], [1, 4], [2, 5], [2, 6]], 'bfs'),
    P('Three components', 7, false, [[0, 1], [1, 2], [0, 2], [3, 4], [4, 5]], 'dfs'),
    btn('Clear edges', () => { edges = []; sel = -1; refresh(); }));
  b.append(h('div', { class: 'row' }, nSel, h('label', {}, dirCb, 'Directed edges')), presets, hint, viz);
  if (trav) b.append(h('div', { class: 'row' }, alg, startSel, h('label', {}, allCb, 'Also start from unvisited vertices (all components)')), h('div', { class: 'row mini' }, h('span', { class: 'chip z' }, 'white: undiscovered'), h('span', { class: 'chip', style: 'background:var(--warn-soft);border-color:var(--warn)' }, 'amber: discovered / on stack or queue'), h('span', { class: 'chip', style: 'background:var(--accent);color:var(--on-accent)' }, 'filled: finished'), h('span', { class: 'mini' }, 'Edges: blue = tree, red dashed = back (cycle), yellow dotted = forward, purple = cross. DFS labels show d/f times, BFS labels show distance.')), cap, ds, ord, st, sp, repEl);
  else b.append(repEl);
  fillStart();
  if (trav) load(6, true, [[0, 1], [1, 5], [5, 0], [0, 2], [3, 4], [4, 3]], 'dfs'); else load(4, false, [[0, 1], [0, 2], [1, 2], [0, 3]]);
}

/* ===== Lab: climbing stairs recursion tree ===== */
function wClimbTree(b) {
  const sl = h('input', { type: 'range', min: 2, max: 7, value: 5, id: 'ct-n', 'aria-label': 'n' }), nl = h('b', {}, '5');
  const memo = h('input', { type: 'checkbox', id: 'ct-m' });
  const viz = h('div', { class: 'viz' }), st = h('div', { class: 'stats' }), cap = h('p', { class: 'cap' }), big = h('div');
  const bigSl = h('input', { type: 'range', min: 1, max: 45, value: 30, id: 'ct-big', 'aria-label': 'n for call counts' }), bigL = h('b', {}, '30');
  function build(n, useMemo) {
    let id = 0, calls = 0, hits = 0; const seen = new Set();
    function go(k) {
      const nd = { id: id++, k, ch: [], hit: false }; calls++;
      if (useMemo && seen.has(k)) { nd.hit = true; hits++; return nd; }
      if (k <= 1) { seen.add(k); return nd; }
      nd.ch = [go(k - 1), go(k - 2)]; seen.add(k); return nd;
    }
    const root = go(n); return { root, calls, hits };
  }
  function upd() {
    const n = +sl.value; nl.textContent = n; const T = build(n, memo.checked), nv = build(n, false);
    let leaf = 0, maxd = 0; const all = [];
    (function lay(nd, d) { nd.y = d; maxd = Math.max(maxd, d); all.push(nd); if (!nd.ch.length) nd.x = leaf++; else { nd.ch.forEach(c => lay(c, d + 1)); nd.x = (nd.ch[0].x + nd.ch[1].x) / 2; } })(T.root, 0);
    const W = Math.max(leaf * 34 + 30, 300), Hh = (maxd + 1) * 52 + 20;
    const s = sv('svg', { viewBox: `0 0 ${W} ${Hh}`, style: `min-width:${W}px`, role: 'img', 'aria-label': 'Recursion tree of climbing stairs' });
    all.forEach(nd => nd.ch.forEach(c => s.append(sv('line', { class: 'ed', x1: 20 + nd.x * 34, y1: 24 + nd.y * 52, x2: 20 + c.x * 34, y2: 24 + c.y * 52 }))));
    const groups = [];
    all.forEach(nd => { const g = sv('g', { class: 'gn' + (nd.hit ? ' dn' : ''), 'data-k': nd.k }, sv('circle', { cx: 20 + nd.x * 34, cy: 24 + nd.y * 52, r: 13 }), sv('text', { x: 20 + nd.x * 34, y: 24 + nd.y * 52, 'font-size': 12 }, nd.k)); groups.push(g); s.append(g); if (nd.hit) s.append(sv('text', { class: 'sub', x: 20 + nd.x * 34, y: 24 + nd.y * 52 + 25, 'text-anchor': 'middle' }, 'cache')); });
    groups.forEach(g => { g.addEventListener('mouseenter', () => { const k = g.getAttribute('data-k'); groups.forEach(o => { if (o.getAttribute('data-k') === k) o.classList.add('rep'); }); }); g.addEventListener('mouseleave', () => groups.forEach(o => o.classList.remove('rep'))); });
    viz.innerHTML = ''; viz.append(s);
    st.innerHTML = ''; st.append(h('div', { class: 'stat' }, 'Calls (plain recursion) ', h('b', {}, nv.calls)), h('div', { class: 'stat' }, 'Calls (with memo) ', h('b', {}, build(n, true).calls)), h('div', { class: 'stat' }, 'Shown: ', h('b', {}, memo.checked ? 'memoized tree' : 'plain tree')));
    const dup = {}; build(n, false).root && (function c(nd) { dup[nd.k] = (dup[nd.k] || 0) + 1; nd.ch.forEach(c); })(nv.root);
    cap.textContent = memo.checked ? 'With memoization, a node whose value was already computed (green, "cache") returns instantly and grows no children. The tree collapses to a single spine of about 2n nodes.' : `Hover over a node to light up every other node with the same k. In this tree ways(${Math.max(0, n - 2)}) is computed ${dup[Math.max(0, n - 2)] || 1} time(s) and ways(1) ${dup[1]} times. That duplicated work is exactly what DP removes.`;
  }
  function bigUpd() {
    const n = +bigSl.value; bigL.textContent = n;
    const c = [1, 1]; for (let i = 2; i <= n; i++) c[i] = 1 + c[i - 1] + c[i - 2];
    big.innerHTML = ''; big.append(h('div', { class: 'tw' }, h('table', {}, h('tr', {}, h('th', {}, `n = ${n}`), h('th', {}, 'Function calls / steps'), h('th', {}, 'Time at 10⁹ per second')),
      h('tr', {}, h('td', {}, 'Plain recursion'), h('td', { class: 'n' }, fmtBig(c[n])), h('td', {}, fmtTime(c[n]))),
      h('tr', { class: 'hl' }, h('td', {}, 'Memoized'), h('td', { class: 'n' }, 2 * n - 1), h('td', {}, fmtTime(2 * n - 1))),
      h('tr', { class: 'hl' }, h('td', {}, 'Bottom-up table'), h('td', { class: 'n' }, n), h('td', {}, fmtTime(n))))));
  }
  [sl, memo].forEach(e => e.addEventListener('input', upd)); bigSl.addEventListener('input', bigUpd);
  b.append(h('div', { class: 'row' }, h('label', {}, 'ways(n) with n = ', nl, sl), h('label', {}, memo, 'Use memoization')), viz, st, cap, h('div', { class: 'row' }, h('label', {}, 'How bad does it get? n = ', bigL, bigSl)), big);
  upd(); bigUpd();
}

/* ===== Lab: climbing stairs table ===== */
function wClimbDP(b) {
  const inp = h('input', { type: 'number', value: 6, min: 1, max: 12, id: 'cd-n' });
  const row = h('div', { class: 'arr' }), cap = h('p', { class: 'cap' }), ways = h('div', { class: 'arr' }), wcap = h('p', { class: 'mini' }), sp = h('div');
  const stp = Stepper(sp, f => {
    row.innerHTML = ''; f.dp.forEach((v, i) => row.append(h('div', { class: 'ac ' + (i === f.i ? 'g' : f.src && f.src.includes(i) ? 'a' : v === null ? 'd' : ''), style: 'min-width:48px' }, h('small', {}, 'dp[' + i + ']'), v === null ? '?' : v)));
    cap.textContent = f.msg; cap.className = 'cap' + (f.done ? ' good' : '');
  });
  function run() {
    const n = clamp(parseInt(inp.value, 10) || 1, 1, 12), dp = Array(n + 1).fill(null), fr = [];
    dp[0] = 1; dp[1] = 1;
    fr.push({ dp: dp.slice(), i: -1, src: [0, 1], msg: 'Base cases: dp[0] = 1 (one way to stand at the start: do nothing) and dp[1] = 1 (a single 1-step).' });
    for (let i = 2; i <= n; i++) { dp[i] = dp[i - 1] + dp[i - 2]; fr.push({ dp: dp.slice(), i, src: [i - 1, i - 2], msg: `dp[${i}] = dp[${i - 1}] + dp[${i - 2}] = ${dp[i - 1]} + ${dp[i - 2]} = ${dp[i]}. The last move was a 1-step from ${i - 1} or a 2-step from ${i - 2}.` }); }
    fr.push({ dp: dp.slice(), i: n, src: [], done: true, msg: `Answer: ${dp[n]} distinct ways to climb ${n} steps. This is the Fibonacci sequence (shifted).` });
    stp.set(fr);
    ways.innerHTML = '';
    if (n <= 7) { const all = []; (function g(rem, cur) { if (rem === 0) { all.push(cur.join('+')); return; } if (rem >= 1) g(rem - 1, [...cur, 1]); if (rem >= 2) g(rem - 2, [...cur, 2]); })(n, []); all.forEach(w => ways.append(h('div', { class: 'ac' }, w))); wcap.textContent = `All ${all.length} sequences of 1-steps and 2-steps that add up to ${n}. It matches dp[${n}].`; }
    else wcap.textContent = 'Too many sequences to list. Choose n ≤ 7 to see every way.';
  }
  inp.addEventListener('input', run);
  b.append(h('div', { class: 'row' }, h('label', {}, 'Stairs n (1 to 12): ', inp)), row, cap, sp, h('div', { class: 'mini' }, 'Every way, written out:'), ways, wcap);
  run();
}

/* ===== Lab: House Robber ===== */
function wRob(b) {
  const inp = h('input', { type: 'text', value: '2, 7, 9, 3, 1', id: 'rb-in', 'aria-label': 'House values' });
  const houses = h('div', { class: 'arr' }), dpRow = h('div', { class: 'arr' }), cap = h('p', { class: 'cap' }), sp = h('div'), st = h('div', { class: 'stats' });
  const stp = Stepper(sp, f => {
    houses.innerHTML = ''; f.nums.forEach((v, i) => houses.append(h('div', { class: 'ac ' + (f.chosen.includes(i) ? 'g' : i === f.i && f.phase === 'fill' ? 'a' : i === f.rb ? 'b' : ''), style: 'min-width:52px' }, h('small', {}, 'house ' + i), v)));
    dpRow.innerHTML = ''; f.dp.forEach((v, i) => dpRow.append(h('div', { class: 'ac ' + (i === f.i && f.phase === 'fill' ? 'a' : v === null ? 'd' : ''), style: 'min-width:52px' }, h('small', {}, 'dp[' + i + ']'), v === null ? '?' : v)));
    cap.textContent = f.msg; cap.className = 'cap' + (f.phase === 'done' ? ' good' : '');
    st.innerHTML = ''; if (f.skip !== undefined) st.append(h('div', { class: 'stat' }, 'skip = dp[i−1] = ', h('b', {}, f.skip)), h('div', { class: 'stat' }, 'rob = dp[i−2] + nums[i] = ', h('b', {}, f.rob)), h('div', { class: 'stat' }, 'choose ', h('b', {}, f.rob > f.skip ? 'rob' : 'skip')));
    st.append(h('div', { class: 'stat' }, 'Robbed so far: ', h('b', {}, f.chosen.length ? f.chosen.map(i => f.nums[i]).join(' + ') + ' = ' + f.chosen.reduce((s, i) => s + f.nums[i], 0) : '-')));
  });
  function run() {
    let nums = parseNums(inp.value, 12).map(x => Math.max(0, Math.round(x))); if (!nums.length) nums = [0];
    const n = nums.length, dp = Array(n).fill(null), fr = [], g = i => i < 0 ? 0 : dp[i];
    const mk = o => fr.push(Object.assign({ nums, dp: dp.slice(), chosen: [], i: -1, phase: 'fill' }, o));
    mk({ msg: `${n} houses. dp[i] = the most money obtainable using houses 0..i. Treat dp[−1] = dp[−2] = 0. For each house we choose: skip it, or rob it.` });
    for (let i = 0; i < n; i++) {
      const skip = g(i - 1), rob = g(i - 2) + nums[i]; dp[i] = Math.max(skip, rob);
      mk({ i, skip, rob, msg: `House ${i} (value ${nums[i]}): skip → dp[${i - 1}] = ${skip}. Rob → dp[${i - 2}] + ${nums[i]} = ${g(i - 2)} + ${nums[i]} = ${rob}. Take the larger: dp[${i}] = ${dp[i]}${rob > skip ? ' (robbing is better)' : rob === skip ? ' (tie)' : ' (skipping is better)'}.` });
    }
    const chosen = []; let i = n - 1;
    mk({ i: n - 1, phase: 'rebuild', msg: `Table complete: best total = dp[${n - 1}] = ${dp[n - 1]}. Now reconstruct WHICH houses: walk back from the end. If dp[i] equals dp[i−1], house i was skipped; otherwise it was robbed and we jump to i−2.` });
    while (i >= 0) {
      if (g(i) === g(i - 1)) { mk({ phase: 'rebuild', chosen: chosen.slice(), rb: i, msg: `i = ${i}: dp[${i}] = ${g(i)} equals dp[${i - 1}] = ${g(i - 1)}, so house ${i} was SKIPPED. Move to i−1.` }); i -= 1; }
      else { chosen.push(i); mk({ phase: 'rebuild', chosen: chosen.slice(), rb: i, msg: `i = ${i}: dp[${i}] = ${g(i)} differs from dp[${i - 1}] = ${g(i - 1)}, so house ${i} (value ${nums[i]}) was ROBBED. Jump to i−2 = ${i - 2}.` }); i -= 2; }
    }
    chosen.reverse(); fr.push({ nums, dp: dp.slice(), chosen, i: -1, phase: 'done', msg: `Done. Rob houses ${chosen.join(', ')} for a total of ${dp[n - 1]}. No two are adjacent.` });
    stp.set(fr);
  }
  const P = (l, a) => btn(l, () => { inp.value = a; run(); });
  b.append(h('div', { class: 'row' }, h('label', {}, 'House values: '), inp, btn('Run', run, 'pri')), h('div', { class: 'row' }, P('Notes example', '2, 7, 9, 3, 1'), P('Greedy trap', '2, 1, 1, 2'), P('Another', '1, 2, 3, 1'), P('Single house', '5'), P('Big middle', '5, 10, 5, 5, 10, 5')), h('div', { class: 'mini' }, 'Houses (blue = being decided, amber = visited during reconstruction, green = robbed):'), houses, h('div', { class: 'mini' }, 'dp table:'), dpRow, cap, st, sp);
  run();
}

/* ===== 2D DP helpers and labs (chapter 10) ===== */
function dpTable(top, left, vals, cls, corner) {
  const t = h('table', { class: 'mat dpt' });
  t.append(h('tr', {}, h('th', {}, corner || ''), ...top.map(x => h('th', {}, x))));
  vals.forEach((row, i) => t.append(h('tr', {}, h('th', {}, left[i]), ...row.map((v, j) => h('td', { class: cls[i][j] || '' }, v)))));
  return h('div', { class: 'tw' }, t);
}

/* ===== Lab: grid min-cost path ===== */
function wGridDP(b) {
  const inp = h('input', { type: 'text', value: '1,3,1; 1,5,1; 4,2,1', id: 'gp-in', 'aria-label': 'Grid costs, rows separated by semicolons' });
  const host = h('div'), cap = h('p', { class: 'cap' }), sp = h('div');
  const stp = Stepper(sp, f => {
    const m = f.g.length, n = f.g[0].length;
    const on = (list, i, j) => list.some(p => p[0] === i && p[1] === j);
    const cls = f.g.map((r, i) => r.map((_, j) => on(f.path, i, j) ? 'pth' : (i === f.i && j === f.j) ? 'cur' : on(f.src, i, j) ? 'src' : f.dp[i][j] === null ? 'dim' : ''));
    const vals = f.g.map((r, i) => r.map((c, j) => [h('small', {}, 'cost ' + c), f.dp[i][j] === null ? '?' : f.dp[i][j]]));
    host.innerHTML = ''; host.append(dpTable(Array.from({ length: n }, (_, j) => 'j=' + j), Array.from({ length: m }, (_, i) => 'i=' + i), vals, cls));
    cap.textContent = f.msg; cap.className = 'cap' + (f.done ? ' good' : '');
  });
  function run() {
    const rows = inp.value.split(/;|\n/).map(s => parseNums(s, 7).map(Math.round)).filter(r => r.length).slice(0, 7);
    if (!rows.length) rows.push([0]);
    const n = rows[0].length, g = rows.map(r => Array.from({ length: n }, (_, j) => r[j] === undefined ? 0 : r[j])), m = g.length;
    const dp = Array.from({ length: m }, () => Array(n).fill(null)), fr = [];
    const mk = o => fr.push(Object.assign({ g, dp: dp.map(r => r.slice()), i: -1, j: -1, src: [], path: [] }, o));
    mk({ msg: `${m} × ${n} grid. dp[i][j] = cheapest cost to reach cell (i, j) moving only right or down. Each cell is reached from above or from the left, so we take the cheaper of those two and add this cell's own cost.` });
    for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) {
      let msg, src = [];
      if (i === 0 && j === 0) { dp[0][0] = g[0][0]; msg = `Base: dp[0][0] = grid[0][0] = ${g[0][0]}. The start costs its own value.`; }
      else if (i === 0) { dp[i][j] = dp[i][j - 1] + g[i][j]; src = [[i, j - 1]]; msg = `First row: only reachable from the left. dp[${i}][${j}] = dp[${i}][${j - 1}] + ${g[i][j]} = ${dp[i][j - 1]} + ${g[i][j]} = ${dp[i][j]}.`; }
      else if (j === 0) { dp[i][j] = dp[i - 1][j] + g[i][j]; src = [[i - 1, j]]; msg = `First column: only reachable from above. dp[${i}][${j}] = dp[${i - 1}][${j}] + ${g[i][j]} = ${dp[i - 1][j]} + ${g[i][j]} = ${dp[i][j]}.`; }
      else { const up = dp[i - 1][j], left = dp[i][j - 1]; dp[i][j] = g[i][j] + Math.min(up, left); src = [[i - 1, j], [i, j - 1]]; msg = `dp[${i}][${j}] = ${g[i][j]} + min(above ${up}, left ${left}) = ${g[i][j]} + ${Math.min(up, left)} = ${dp[i][j]}. Came from the ${up <= left ? 'cell above' : 'cell on the left'}.`; }
      mk({ i, j, src, msg });
    }
    let i = m - 1, j = n - 1; const path = [[i, j]];
    mk({ path: path.slice(), msg: `Table complete: cheapest route costs dp[${m - 1}][${n - 1}] = ${dp[m - 1][n - 1]}. Now trace back from the bottom-right: at each cell step to whichever neighbour (above or left) has the smaller dp value.` });
    while (i > 0 || j > 0) {
      if (i === 0) j--; else if (j === 0) i--; else if (dp[i - 1][j] <= dp[i][j - 1]) i--; else j--;
      path.push([i, j]); mk({ path: path.slice(), msg: `Step back to (${i}, ${j}), dp = ${dp[i][j]}.` });
    }
    const route = path.slice().reverse();
    fr.push({ g, dp: dp.map(r => r.slice()), i: -1, j: -1, src: [], path, done: true, msg: `Route (start to finish): ${route.map(p => g[p[0]][p[1]]).join(' + ')} = ${dp[m - 1][n - 1]}. Green cells are the route.` });
    stp.set(fr);
  }
  const P = (l, a) => btn(l, () => { inp.value = a; run(); });
  b.append(h('div', { class: 'row' }, h('label', {}, 'Grid (rows split by ;): '), inp, btn('Run', run, 'pri')),
    h('div', { class: 'row' }, P('Notes example', '1,3,1; 1,5,1; 4,2,1'), P('Greedy trap', '1,1,50; 2,9,1; 3,3,1'), P('Bigger', '1,3,1,2; 2,1,5,1; 4,2,1,3; 1,6,2,1'), P('Single row', '4,2,7,1'), P('Single cell', '5')),
    h('div', { class: 'mini' }, 'Blue = cells being read, amber = cell being filled, green = final route. "?" = not computed yet.'), host, cap, sp);
  run();
}

/* ===== Lab: LCS ===== */
function wLCS(b) {
  const ix = h('input', { type: 'text', value: 'ABCBDAB', id: 'lcs-x', 'aria-label': 'String X' });
  const iy = h('input', { type: 'text', value: 'BDCABA', id: 'lcs-y', 'aria-label': 'String Y' });
  const host = h('div'), cap = h('p', { class: 'cap' }), sp = h('div'), st = h('div', { class: 'stats' });
  const stp = Stepper(sp, f => {
    const m = f.x.length, n = f.y.length;
    const on = (list, i, j) => list.some(p => p[0] === i && p[1] === j);
    const cls = f.c.map((r, i) => r.map((v, j) => on(f.path, i, j) ? 'pth' : (i === f.i && j === f.j) ? 'cur' : on(f.diag, i, j) ? 'mt' : on(f.src, i, j) ? 'src' : v === null ? 'dim' : (i === 0 || j === 0) ? 'base' : ''));
    const vals = f.c.map(r => r.map(v => v === null ? '?' : v));
    host.innerHTML = ''; host.append(dpTable(['∅', ...f.y.split('')], ['∅', ...f.x.split('')], vals, cls, 'c[i][j]'));
    cap.textContent = f.msg; cap.className = 'cap' + (f.done ? ' good' : '');
    st.innerHTML = ''; st.append(h('div', { class: 'stat' }, 'Letters collected (traceback): ', h('b', {}, f.got.length ? f.got.slice().reverse().join('') : '-')));
  });
  function run() {
    const x = ix.value.replace(/\s+/g, '').slice(0, 9), y = iy.value.replace(/\s+/g, '').slice(0, 9);
    const m = x.length, n = y.length;
    const c = Array.from({ length: m + 1 }, (_, i) => Array.from({ length: n + 1 }, (_, j) => (i === 0 || j === 0) ? 0 : null)), fr = [];
    const mk = o => fr.push(Object.assign({ x, y, c: c.map(r => r.slice()), i: -1, j: -1, src: [], diag: [], path: [], got: [] }, o));
    if (!m || !n) { mk({ done: true, msg: 'Enter two non-empty strings (up to 9 letters each). LCS of anything with the empty string is 0.' }); stp.set(fr); return; }
    mk({ msg: `X = "${x}" (rows), Y = "${y}" (columns). c[i][j] = LCS length of the first i letters of X and the first j letters of Y. Row 0 and column 0 are the empty prefix: always 0.` });
    for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) {
      if (x[i - 1] === y[j - 1]) { c[i][j] = c[i - 1][j - 1] + 1; mk({ i, j, diag: [[i - 1, j - 1]], msg: `X[${i}] = ${x[i - 1]} and Y[${j}] = ${y[j - 1]} MATCH. c[${i}][${j}] = c[${i - 1}][${j - 1}] + 1 = ${c[i - 1][j - 1]} + 1 = ${c[i][j]}.` }); }
      else { c[i][j] = Math.max(c[i - 1][j], c[i][j - 1]); mk({ i, j, src: [[i - 1, j], [i, j - 1]], msg: `X[${i}] = ${x[i - 1]} and Y[${j}] = ${y[j - 1]} differ. c[${i}][${j}] = max(above ${c[i - 1][j]}, left ${c[i][j - 1]}) = ${c[i][j]}.` }); }
    }
    let i = m, j = n; const path = [[i, j]], got = [];
    mk({ path: path.slice(), msg: `Table complete: LCS length = c[${m}][${n}] = ${c[m][n]}. Trace back from the bottom-right corner: on a match take the letter and go diagonally; otherwise go to the larger of above and left (ties go up).` });
    while (i > 0 && j > 0) {
      if (x[i - 1] === y[j - 1]) { got.push(x[i - 1]); i--; j--; path.push([i, j]); mk({ path: path.slice(), got: got.slice(), msg: `Letters ${x[i]} match: record "${x[i]}" and move diagonally to (${i}, ${j}).` }); }
      else if (c[i - 1][j] >= c[i][j - 1]) { i--; path.push([i, j]); mk({ path: path.slice(), got: got.slice(), msg: `No match. Above (${c[i][j]}) is at least as large as left, so move up to (${i}, ${j}).` }); }
      else { j--; path.push([i, j]); mk({ path: path.slice(), got: got.slice(), msg: `No match. Left is larger than above, so move left to (${i}, ${j}).` }); }
    }
    const s = got.slice().reverse().join('');
    fr.push({ x, y, c: c.map(r => r.slice()), i: -1, j: -1, src: [], diag: [], path, got, done: true, msg: `Done. LCS length = ${c[m][n]}, one LCS is "${s}". Other LCSs of the same length may exist.` });
    stp.set(fr);
  }
  const P = (l, a, bb) => btn(l, () => { ix.value = a; iy.value = bb; run(); });
  b.append(h('div', { class: 'row' }, h('label', {}, 'X: '), ix, h('label', {}, 'Y: '), iy, btn('Run', run, 'pri')),
    h('div', { class: 'row' }, P('CLRS example', 'ABCBDAB', 'BDCABA'), P('GTAB', 'AGGTAB', 'GXTXAYB'), P('Identical', 'DYNAMIC', 'DYNAMIC'), P('Nothing common', 'ABC', 'XYZ'), P('Substring is not subsequence', 'ABCDE', 'ACE')),
    h('div', { class: 'mini' }, 'Strings up to 9 letters. Green-bordered = diagonal source on a match, blue = above/left sources, amber = cell being filled, solid green = traceback.'), host, st, cap, sp);
  run();
}

/* ===== Lab: 0/1 knapsack ===== */
function wKnap(b) {
  const iw = h('input', { type: 'text', value: '1, 3, 4, 5', id: 'kn-w', 'aria-label': 'Weights' });
  const iv = h('input', { type: 'text', value: '1, 4, 5, 7', id: 'kn-v', 'aria-label': 'Values' });
  const ic = h('input', { type: 'number', value: 7, min: 1, max: 12, id: 'kn-c' });
  const host = h('div'), cap = h('p', { class: 'cap' }), sp = h('div'), st = h('div', { class: 'stats' });
  const stp = Stepper(sp, f => {
    const on = (list, i, j) => list.some(p => p[0] === i && p[1] === j);
    const cls = f.dp.map((r, i) => r.map((v, j) => on(f.path, i, j) ? 'pth' : (i === f.i && j === f.j) ? 'cur' : on(f.src, i, j) ? 'src' : v === null ? 'dim' : i === 0 ? 'base' : ''));
    const vals = f.dp.map(r => r.map(v => v === null ? '?' : v));
    const left = ['i=0 (no items)', ...f.w.map((w, k) => `i=${k + 1} (w=${w}, v=${f.v[k]})`)];
    host.innerHTML = ''; host.append(dpTable(Array.from({ length: f.W + 1 }, (_, c) => 'c=' + c), left, vals, cls, 'dp[i][c]'));
    cap.textContent = f.msg; cap.className = 'cap' + (f.done ? ' good' : '');
    st.innerHTML = ''; if (f.skip !== undefined) st.append(h('div', { class: 'stat' }, 'skip = ', h('b', {}, f.skip)), h('div', { class: 'stat' }, 'take = ', h('b', {}, f.take === null ? 'does not fit' : f.take)));
    if (f.chosen.length) st.append(h('div', { class: 'stat' }, 'Items taken: ', h('b', {}, f.chosen.slice().sort((a, b2) => a - b2).join(', '))));
  });
  function run() {
    let w = parseNums(iw.value, 6).map(x => Math.max(1, Math.round(x))), v = parseNums(iv.value, 6).map(x => Math.max(0, Math.round(x)));
    const n = Math.min(w.length, v.length), W = clamp(parseInt(ic.value, 10) || 1, 1, 12);
    w = w.slice(0, n); v = v.slice(0, n);
    const dp = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: W + 1 }, () => i === 0 ? 0 : null)), fr = [];
    const mk = o => fr.push(Object.assign({ w, v, W, dp: dp.map(r => r.slice()), i: -1, j: -1, src: [], path: [], chosen: [] }, o));
    if (!n) { mk({ done: true, msg: 'Enter at least one weight and one value (same count, up to 6 items).' }); stp.set(fr); return; }
    mk({ msg: `${n} item(s), capacity W = ${W}. dp[i][c] = best value using the first i items with capacity c. Row 0 (no items) is all zeros. For each item we choose: skip it, or take it if it fits.` });
    for (let i = 1; i <= n; i++) for (let c = 0; c <= W; c++) {
      const wi = w[i - 1], vi = v[i - 1], skip = dp[i - 1][c], take = wi <= c ? dp[i - 1][c - wi] + vi : null;
      dp[i][c] = take !== null && take > skip ? take : skip;
      const src = [[i - 1, c]]; if (take !== null) src.push([i - 1, c - wi]);
      mk({ i, j: c, src, skip, take, msg: take === null ? `Item ${i} (w=${wi}) does not fit in capacity ${c}. dp[${i}][${c}] = dp[${i - 1}][${c}] = ${skip}.` : `Capacity ${c}, item ${i} (w=${wi}, v=${vi}): skip → dp[${i - 1}][${c}] = ${skip}. Take → dp[${i - 1}][${c - wi}] + ${vi} = ${dp[i - 1][c - wi]} + ${vi} = ${take}. dp[${i}][${c}] = ${dp[i][c]}${take > skip ? ' (taking is better)' : take === skip ? ' (tie)' : ' (skipping is better)'}.` });
    }
    let c = W; const path = [[n, c]], chosen = [];
    mk({ path: path.slice(), msg: `Table complete: best value = dp[${n}][${W}] = ${dp[n][W]}. Walk back from the bottom-right: if dp[i][c] equals dp[i−1][c] the item was skipped; otherwise it was taken and the capacity drops by its weight.` });
    for (let i = n; i >= 1; i--) {
      if (dp[i][c] === dp[i - 1][c]) { path.push([i - 1, c]); mk({ path: path.slice(), chosen: chosen.slice(), msg: `i = ${i}: dp[${i}][${c}] = ${dp[i][c]} equals dp[${i - 1}][${c}], so item ${i} was SKIPPED.` }); }
      else { chosen.push(i); c -= w[i - 1]; path.push([i - 1, c]); mk({ path: path.slice(), chosen: chosen.slice(), msg: `i = ${i}: dp[${i}] differs from the row above, so item ${i} (w=${w[i - 1]}, v=${v[i - 1]}) was TAKEN. Capacity left: ${c}.` }); }
    }
    let gw = 0, gv = 0; w.map((x, k) => k).sort((p, q) => v[q] / w[q] - v[p] / w[p]).forEach(k => { if (gw + w[k] <= W) { gw += w[k]; gv += v[k]; } });
    const tw = chosen.reduce((s, k) => s + w[k - 1], 0);
    fr.push({ w, v, W, dp: dp.map(r => r.slice()), i: -1, j: -1, src: [], path, chosen, done: true, msg: `Done. Take items ${chosen.slice().sort((a, b2) => a - b2).join(', ') || '(none)'}: total weight ${tw} ≤ ${W}, total value ${dp[n][W]}. For comparison, greedy by value/weight ratio would get ${gv}${gv < dp[n][W] ? ', which is worse: greedy fails for 0/1 knapsack.' : '.'}` });
    stp.set(fr);
  }
  const P = (l, a, bv, cc) => btn(l, () => { iw.value = a; iv.value = bv; ic.value = cc; run(); });
  b.append(h('div', { class: 'row' }, h('label', {}, 'Weights: '), iw, h('label', {}, 'Values: '), iv, h('label', {}, 'Capacity W: '), ic, btn('Run', run, 'pri')),
    h('div', { class: 'row' }, P('Notes example (greedy fails)', '1, 3, 4, 5', '1, 4, 5, 7', 7), P('Small', '2, 3, 4', '3, 4, 6', 5), P('Everything fits', '1, 2, 3', '6, 10, 12', 6), P('Nothing fits', '5, 6', '10, 12', 4)),
    h('div', { class: 'mini' }, 'Up to 6 items, W up to 12. Blue = cells being read (skip and take), amber = cell being filled, green = traceback.'), host, st, cap, sp);
  run();
}

/* --- chapter 10 quiz --- */
QUIZ.s10 = [
  { q: 'LCS of strings of length m and n: how big is the DP table?', o: ['m × n', '(m + 1) × (n + 1)', 'm + n', '2^m × 2^n'], a: 1, why: 'There is an extra row and column for the empty prefix, which is the base case (all zeros).' },
  { q: 'In LCS, when the last letters xᵢ and yⱼ are different, c[i][j] equals:', o: ['c[i−1][j−1] + 1', 'max(c[i−1][j], c[i][j−1])', 'min(c[i−1][j], c[i][j−1])', '0'], a: 1, why: 'They cannot both end the common subsequence, so drop one of them and keep the better result.' },
  { q: 'Running time of the LCS dynamic program:', o: ['O(m + n)', 'O(mn)', 'O(2^(m+n))', 'O(m log n)'], a: 1, why: '(m+1)(n+1) cells, each filled in O(1).' },
  { q: 'Which recurrence is the 0/1 knapsack?', o: ['dp[i][c] = dp[i−1][c] + v[i]', 'dp[i][c] = max(dp[i−1][c], dp[i−1][c − w[i]] + v[i]) when w[i] ≤ c', 'dp[i][c] = min(dp[i−1][c], dp[i][c−1])', 'dp[i][c] = dp[i−1][c−1] + 1'], a: 1, why: 'Skip item i, or take it: earn v[i] and use up w[i] of the capacity (only if it fits).' },
  { q: 'Why is O(nW) for knapsack called pseudo-polynomial?', o: ['It is exponential in n', 'W is a numeric value; the input only needs about log W bits to write it', 'It uses recursion', 'It only gives approximate answers'], a: 1, why: 'The running time grows with the value of W, which can be exponential in the number of bits in the input.' },
  { q: 'In the O(W)-space 1D knapsack, the capacity loop must go:', o: ['Upward from 0 to W', 'Downward from W to w[i]', 'In random order', 'Either direction works'], a: 1, why: 'Downward means dp[c − w] still holds the previous item\'s row, so each item is used at most once. Upward would allow repeats (unbounded knapsack).' },
  { q: 'Min-cost grid path (right/down moves). The first column cell dp[i][0] is computed from:', o: ['Only the cell above, dp[i−1][0]', 'min(above, left)', 'Only the cell on the left', 'It is always 0'], a: 0, why: 'There is no column −1, so the only way to arrive is from above.' },
  { q: 'In Python, dp[i-1][j] when i = 0 will:', o: ['Raise IndexError', 'Silently read the last row (index −1)', 'Return 0', 'Return None'], a: 1, why: 'Negative indices wrap around. That is why border cells need separate handling.' },
  { q: 'Which of these is NOT naturally a 2D DP?', o: ['Edit distance', 'Longest common subsequence', 'Climbing stairs with steps of 1 or 2', '0/1 knapsack'], a: 2, why: 'Climbing stairs needs only one index, the step number.' },
  { q: 'Longest common SUBSTRING differs from LCS because:', o: ['On a mismatch the cell resets to 0, and the answer is the largest cell in the table', 'It needs a heap', 'It runs in exponential time', 'There is no difference'], a: 0, why: 'A substring must be contiguous, so a mismatch breaks the run. The best run can end anywhere.' }
];

/* ===== init ===== */
const WIDGETS = { feasible: wFeasible, growth: wGrowth, bigo: wBigO, search: wSearch, master: wMaster, qs: wQS, qsexp: wQSExp, bst: wBST, heap: wHeap, bt1: wBT1, nq: wNQ, graph: (b, ds) => wGraph(b, ds.mode), climbtree: wClimbTree, climbdp: wClimbDP, rob: wRob, gridpath: wGridDP, lcs: wLCS, knap: wKnap, stackq: wStackQ, halve: wHalve, loops: wLoops, btree: wBTree, heapcheck: wHeapCheck, flash: wFlash, gloss: wGloss };

/* ===== bridge labs (n.5 stops) ===== */
function codePanel(lines) {
  const pre = h('pre', { class: 'code trace-code', style: 'margin:0' });
  const rows = lines.map(l => h('span', { class: 'ln-row', html: highlight(l) || ' ' }));
  const code = h('code'); rows.forEach(r => code.append(r)); pre.append(code);
  return { el: pre, mark(i) { rows.forEach((r, k) => r.classList.toggle('on', k === i)); } };
}

/* --- 0.5 trace stepper --- */
function wTrace(b) {
  const P = {
    max: {
      name: 'find_max([3, 8, 2, 9, 4])', cols: ['i', 'a[i]', 'best'],
      code: ['def find_max(a):', '    best = a[0]', '    for i in range(1, len(a)):', '        if a[i] > best:', '            best = a[i]', '    return best'],
      run() {
        const a = [3, 8, 2, 9, 4], F = []; let best = a[0];
        const v = (i) => ({ i: i ?? '–', 'a[i]': i == null ? '–' : a[i], best });
        F.push({ line: 1, vals: v(null), msg: 'best starts as the first element, 3.' });
        for (let i = 1; i < a.length; i++) {
          F.push({ line: 2, vals: v(i), msg: `Loop: i = ${i}.` });
          const ok = a[i] > best;
          F.push({ line: 3, vals: v(i), msg: `Is a[${i}] = ${a[i]} > best = ${best}? ${ok ? 'Yes.' : 'No, skip.'}` });
          if (ok) { best = a[i]; F.push({ line: 4, vals: v(i), msg: `best = ${best}. Invariant: best is the largest of a[0..${i}].` }); }
        }
        F.push({ line: 5, vals: v(null), msg: `Loop over. Return ${best}.`, done: true });
        return F;
      }
    },
    total: {
      name: 'total([4, 1, 5], 0)', cols: ['i', 'a[i]', 'rest', 'returns'],
      code: ['def total(a, i):', '    if i == len(a):', '        return 0', '    rest = total(a, i + 1)', '    return a[i] + rest'],
      run() {
        const a = [4, 1, 5], F = [], stack = [];
        const snap = (line, msg, extra) => {
          const top = stack[stack.length - 1] || {};
          F.push(Object.assign({ line, msg, stack: stack.map(f => `i=${f.i}${f.rest === '?' ? '' : ', rest=' + f.rest}`), vals: { i: top.i ?? '–', 'a[i]': top.i != null && top.i < a.length ? a[top.i] : '–', rest: top.rest ?? '–', returns: top.ret ?? '–' } }, extra || {}));
        };
        function rec(i) {
          stack.push({ i, rest: '?', ret: '–' });
          snap(1, `New frame for i = ${i}. Is i == len(a) = 3? ${i === 3 ? 'Yes.' : 'No.'}`);
          if (i === a.length) { stack[stack.length - 1].ret = 0; snap(2, 'Base case: return 0.'); stack.pop(); return 0; }
          snap(3, `Call total(a, ${i + 1}). This frame PAUSES here until that call returns.`);
          const r = rec(i + 1);
          stack[stack.length - 1].rest = r;
          snap(3, `Back in the frame for i = ${i} (the way back): rest = ${r}.`);
          const out = a[i] + r; stack[stack.length - 1].ret = out;
          snap(4, `Return a[${i}] + rest = ${a[i]} + ${r} = ${out}.`, i === 0 ? { done: true } : null);
          stack.pop(); return out;
        }
        rec(0); return F;
      }
    },
    cd: {
      name: 'countdown(3)', cols: ['n'],
      code: ['def countdown(n):', '    if n == 0:', '        return', '    print("down", n)', '    countdown(n - 1)', '    print("up", n)'],
      run() {
        const F = [], stack = [], out = [];
        const snap = (line, msg, extra) => F.push(Object.assign({ line, msg, out: out.slice(), stack: stack.map(n => 'n=' + n), vals: { n: stack[stack.length - 1] ?? '–' } }, extra || {}));
        function rec(n) {
          stack.push(n);
          snap(1, `New frame, n = ${n}. ${n === 0 ? 'Base case.' : 'Not the base case.'}`);
          if (n === 0) { snap(2, 'Return: this frame is finished and is popped.'); stack.pop(); return; }
          out.push('down ' + n); snap(3, `Print "down ${n}" on the way in.`);
          snap(4, `Call countdown(${n - 1}); this frame pauses.`);
          rec(n - 1);
          out.push('up ' + n); snap(5, `Back in the frame n = ${n}. Print "up ${n}" on the way back.`, n === 3 ? { done: true } : null);
          stack.pop();
        }
        rec(3); return F;
      }
    }
  };
  const sel = h('select', { 'aria-label': 'Program' }, ...Object.entries(P).map(([k, p]) => h('option', { value: k, text: p.name })));
  const codeHost = h('div'), varsHost = h('div'), stackEl = h('div', { class: 'stack' }), outEl = h('div', { class: 'stack' }), cap = h('p', { class: 'cap' }), sp = h('div');
  let cp, prog, frames = [];
  const stp = Stepper(sp, (f, idx) => {
    cp.mark(f.line);
    cap.textContent = f.msg; cap.className = 'cap' + (f.done ? ' good' : '');
    const t = h('table', {}, h('tr', {}, h('th', {}, 'Step'), h('th', {}, 'Line'), ...prog.cols.map(c => h('th', {}, c))));
    frames.slice(0, idx + 1).forEach((g, k) => t.append(h('tr', { class: k === idx ? 'hl' : '' }, h('td', { class: 'n' }, k + 1), h('td', { class: 'n' }, g.line + 1), ...prog.cols.map(c => h('td', { class: 'n' }, String(g.vals[c]))))));
    varsHost.innerHTML = ''; varsHost.append(h('div', { class: 'tw', style: 'max-height:220px;overflow:auto' }, t));
    const tw = varsHost.querySelector('.tw'); tw.scrollTop = tw.scrollHeight;
    stackEl.innerHTML = ''; outEl.innerHTML = ''; stackEl.hidden = !f.stack; outEl.hidden = !f.out;
    if (f.stack) { stackEl.append(h('span', { class: 'mini' }, 'Call stack (top on the right):'), ...(f.stack.length ? f.stack.map((s, k) => h('span', { class: 'chip' + (k === f.stack.length - 1 ? '' : ' z') }, s)) : [h('span', { class: 'chip z' }, 'empty')])); }
    if (f.out) { outEl.append(h('span', { class: 'mini' }, 'Printed so far:'), ...(f.out.length ? f.out.map(s => h('span', { class: 'chip' }, s)) : [h('span', { class: 'chip z' }, 'nothing yet')])); }
  });
  function run() { prog = P[sel.value]; cp = codePanel(prog.code); codeHost.innerHTML = ''; codeHost.append(cp.el); frames = prog.run(); stp.set(frames); }
  sel.addEventListener('change', run);
  b.append(h('div', { class: 'row' }, h('label', {}, 'Program: ', sel)), h('p', { class: 'mini' }, 'Predict the next row of the trace table before you press Next. The highlighted line is the one that just ran.'), codeHost, cap, stackEl, outEl, varsHost, sp);
  run();
}

/* --- 1.5 ratio test --- */
function wRatio(b) {
  const L10 = Math.log10, lg = x => Math.log2(x);
  const lfact = n => n <= 170 ? (() => { let s = 0; for (let i = 2; i <= n; i++) s += L10(i); return s; })() : n * L10(n / Math.E) + 0.5 * L10(2 * Math.PI * n);
  const FN = [['1', () => 0], ['log n', n => L10(lg(n))], ['√n', n => 0.5 * L10(n)], ['n', n => L10(n)], ['n log n', n => L10(n) + L10(lg(n))], ['n²', n => 2 * L10(n)], ['n³', n => 3 * L10(n)], ['2ⁿ', n => n * L10(2)], ['3ⁿ', n => n * L10(3)], ['n!', n => lfact(n)]];
  const mk = (id, def) => h('select', { 'aria-label': id }, ...FN.map(([nm], i) => h('option', { value: i, text: nm, selected: i === def })));
  const fs = mk('f', 3), gs = mk('g', 5);
  const cs = h('select', { 'aria-label': 'constant' }, ...[['1', 0], ['100', 2], ['1,000,000', 6]].map(([t, v], i) => h('option', { value: v, text: t, selected: i === 1 })));
  const out = h('div'), cap = h('p', { class: 'cap' });
  const fmt = L => {
    if (!Number.isFinite(L)) return '∞';
    if (L > -4 && L < 7) { const v = Math.pow(10, L); return v >= 100 ? Math.round(v).toLocaleString('en-US') : String(+v.toPrecision(3)); }
    const e = Math.floor(L), m = Math.pow(10, L - e);
    return `${m.toFixed(1)} × 10^${e.toLocaleString('en-US')}`;
  };
  function upd() {
    const f = FN[+fs.value], g = FN[+gs.value], c = +cs.value;
    const lf = n => c + f[1](n), lgv = n => g[1](n);
    const ns = [10, 100, 1e3, 1e4, 1e6, 1e9];
    const t = h('table', {}, h('tr', {}, h('th', {}, 'n'), h('th', {}, `f(n) = ${cs.options[cs.selectedIndex].text} · ${f[0]}`), h('th', {}, `g(n) = ${g[0]}`), h('th', {}, 'f / g')));
    ns.forEach(n => t.append(h('tr', {}, h('td', { class: 'n' }, n.toLocaleString('en-US')), h('td', { class: 'n' }, fmt(lf(n))), h('td', { class: 'n' }, fmt(lgv(n))), h('td', { class: 'n' }, fmt(lf(n) - lgv(n))))));
    out.innerHTML = ''; out.append(h('div', { class: 'tw' }, t));
    const d = (lf(1e9) - lgv(1e9)) - (lf(1e6) - lgv(1e6));
    let msg, cls = '';
    if (Math.abs(d) < 0.01) { msg = `The ratio settles at about ${fmt(lf(1e9) - lgv(1e9))}: same growth rate, so f = Θ(g). The constant changes the ratio, not the verdict.`; cls = ' good'; }
    else if (d < 0) {
      let cross = null;
      for (let n = 2; n < 1e12; n = Math.ceil(n * 1.02)) { if (lf(n) <= lgv(n)) { if (cross === null) cross = n; } else cross = null; }
      msg = `The ratio heads to 0: f grows strictly slower, so f = O(g) but not Θ(g).` + (cross && cross > 2 ? ` Even with the constant, g overtakes f from about n = ${cross.toLocaleString('en-US')}.` : '');
    } else msg = 'The ratio heads to infinity: f grows strictly faster, so f = Ω(g) and f is not O(g), whatever the constant.';
    cap.textContent = msg; cap.className = 'cap' + cls;
  }
  [fs, gs, cs].forEach(e => e.addEventListener('change', upd));
  const P = (l, a, bb, c) => btn(l, () => { fs.value = a; gs.value = bb; cs.value = c; upd(); });
  b.append(h('div', { class: 'row' }, h('label', {}, 'f(n) = ', cs, ' × ', fs), h('label', {}, 'g(n) = ', gs)),
    h('div', { class: 'row' }, h('span', { class: 'mini' }, 'Try: '), P('100n vs n²', 3, 5, 2), P('n log n vs n', 4, 3, 0), P('log n vs √n', 1, 2, 0), P('n³ vs 2ⁿ', 6, 7, 0), P('3ⁿ vs 2ⁿ', 8, 7, 0), P('2ⁿ vs n!', 7, 9, 0)),
    out, cap, h('p', { class: 'mini' }, 'Huge values are shown as powers of 10. Computed with logarithms, so even n! at n = 10⁹ fits.'));
  upd();
}

/* --- 2.5 partition stepper --- */
function wPart(b) {
  const inp = h('input', { type: 'text', value: '7, 2, 9, 4, 3, 8, 5', 'aria-label': 'Array' });
  const xin = h('input', { type: 'number', value: 5, 'aria-label': 'x' });
  const rule = h('select', { 'aria-label': 'Rule' }, h('option', { value: 'even', text: 'Evens first' }), h('option', { value: 'lt', text: 'Values < x first' }), h('option', { value: 'lomuto', text: 'Lomuto: ≤ last element (pivot)' }), h('option', { value: 'three', text: 'Three-way around x' }));
  const CODE = {
    even: ['k = -1', 'for pos in range(len(a)):', '    if a[pos] % 2 == 0:', '        k += 1', '        a[k], a[pos] = a[pos], a[k]'],
    lt: ['k = -1', 'for pos in range(len(a)):', '    if a[pos] < x:', '        k += 1', '        a[k], a[pos] = a[pos], a[k]'],
    lomuto: ['pivot, k = a[hi], lo - 1', 'for pos in range(lo, hi):', '    if a[pos] <= pivot:', '        k += 1', '        a[k], a[pos] = a[pos], a[k]', 'a[k + 1], a[hi] = a[hi], a[k + 1]'],
    three: ['lo, mid, hi = 0, 0, len(a) - 1', 'while mid <= hi:', '    if a[mid] < x:  swap a[lo], a[mid]; lo += 1; mid += 1', '    elif a[mid] > x:  swap a[mid], a[hi]; hi -= 1', '    else:  mid += 1']
  };
  const codeHost = h('div'), arr = h('div', { class: 'arr' }), cap = h('p', { class: 'cap' }), st = h('div', { class: 'stats' }), sp = h('div');
  let cp;
  const stp = Stepper(sp, f => {
    cp.mark(f.line);
    arr.innerHTML = '';
    f.a.forEach((v, i) => arr.append(h('div', { class: 'ac ' + (f.cls[i] || ''), style: 'min-width:48px' + (f.sw && f.sw.includes(i) ? ';outline:2px solid var(--cur)' : '') }, h('small', {}, i), String(v), h('small', {}, f.tag[i] || ' '))));
    cap.textContent = f.msg; cap.className = 'cap' + (f.done ? ' good' : '');
    st.innerHTML = ''; st.append(h('div', { class: 'stat' }, 'Reads ', h('b', {}, f.reads)), h('div', { class: 'stat' }, 'Swaps ', h('b', {}, f.swaps)));
  });
  function run() {
    const a = parseNums(inp.value, 12); if (!a.length) { cap.textContent = 'Enter some numbers.'; return; }
    const x = +xin.value, r = rule.value, n = a.length, F = [];
    cp = codePanel(CODE[r]); codeHost.innerHTML = ''; codeHost.append(cp.el);
    let reads = 0, swaps = 0;
    if (r !== 'three') {
      const end = r === 'lomuto' ? n - 1 : n, piv = a[n - 1];
      const test = v => r === 'even' ? v % 2 === 0 : r === 'lt' ? v < x : v <= piv;
      const tname = v => r === 'even' ? `${v} is ${v % 2 === 0 ? 'even' : 'odd'}` : r === 'lt' ? `${v} ${v < x ? '<' : '≥'} ${x}` : `${v} ${v <= piv ? '≤' : '>'} pivot ${piv}`;
      let k = -1;
      const fr = (pos, line, msg, sw, done) => {
        const cls = a.map((_, i) => (r === 'lomuto' && i === n - 1 && !done) ? 'b' : i <= k ? 'g' : i < pos ? 'r' : i === pos ? 'a' : '');
        const tag = a.map((_, i) => [i === k ? 'k' : '', i === pos && pos < end ? 'pos' : ''].filter(Boolean).join(' '));
        F.push({ a: a.slice(), cls, tag, msg, line, sw, reads, swaps, done });
      };
      fr(0, 0, `Kept zone is empty: k = −1.${r === 'lomuto' ? ` The pivot is the last element, ${piv} (amber).` : ''} Green = passed, red = failed, plain = not read yet.`);
      for (let pos = 0; pos < end; pos++) {
        reads++;
        if (test(a[pos])) {
          k++; [a[k], a[pos]] = [a[pos], a[k]]; swaps++;
          fr(pos + 1, 4, `${tname(a[k])}: passes. k becomes ${k}, swap a[${k}] and a[${pos}].${k === pos ? ' (Same slot: a swap with itself.)' : ''}`, [k, pos]);
        } else fr(pos + 1, 2, `${tname(a[pos])}: fails. Leave it; it joins the red zone between k and pos.`);
      }
      if (r === 'lomuto') { [a[k + 1], a[n - 1]] = [a[n - 1], a[k + 1]]; swaps++; fr(n, 5, `Scan done. Swap the pivot into k + 1 = ${k + 1}. Everything left of it is ≤ ${piv}, everything right is bigger. This is exactly Quick Sort's partition.`, [k + 1, n - 1], true); F[F.length - 1].cls = a.map((_, i) => i < k + 1 ? 'g' : i === k + 1 ? 'b' : 'r'); }
      else fr(n, 1, `Scan done: ${k + 1} value${k === 0 ? '' : 's'} passed and sit in a[0..${k}]. One read per element: O(n). Not stable: compare the order inside each zone with the input.`, null, true);
    } else {
      let lo = 0, mid = 0, hi = n - 1;
      const fr = (line, msg, sw, done) => {
        const cls = a.map((_, i) => i < lo ? 'g' : i < mid ? 'b' : i > hi ? 'r' : i === mid ? 'a' : '');
        const tag = a.map((_, i) => [i === lo ? 'lo' : '', i === mid ? 'mid' : '', i === hi ? 'hi' : ''].filter(Boolean).join(' '));
        F.push({ a: a.slice(), cls, tag, msg, line, sw, reads, swaps, done });
      };
      fr(0, `Three zones around x = ${x}: green < x, amber = x, red > x. lo, mid start at 0, hi at the end.`);
      while (mid <= hi) {
        reads++;
        const v = a[mid];
        if (v < x) { [a[lo], a[mid]] = [a[mid], a[lo]]; swaps++; lo++; mid++; fr(2, `${v} < ${x}: swap it to the end of the green zone; lo and mid both move on.`, [lo - 1, mid - 1]); }
        else if (v > x) { [a[mid], a[hi]] = [a[hi], a[mid]]; swaps++; hi--; fr(3, `${v} > ${x}: swap it to the end; hi moves left. mid stays put: the value swapped in (${a[mid]}) has not been read yet.`, [mid, hi + 1]); }
        else { mid++; fr(4, `${v} equals ${x}: it already belongs in the amber zone; mid moves on.`); }
      }
      fr(1, `mid passed hi: done in one pass. Every value equal to ${x} is finished, which is why three-way partition fixes Quick Sort's all-equal worst case.`, null, true);
    }
    stp.set(F);
  }
  [rule].forEach(e => e.addEventListener('change', run));
  const P = (l, v, rr, xx) => btn(l, () => { inp.value = v; rule.value = rr; if (xx !== undefined) xin.value = xx; run(); });
  b.append(h('div', { class: 'row' }, h('label', {}, 'Array: ', inp), h('label', {}, 'x = ', xin), btn('Run', run, 'pri')),
    h('div', { class: 'row' }, h('label', {}, 'Rule: ', rule)),
    h('div', { class: 'row' }, h('span', { class: 'mini' }, 'Try: '), P('Not stable', '1, 3, 2', 'even'), P('Lomuto (stop 3 example)', '7, 4, 10, 1, 9, 6, 3, 8, 2, 5', 'lomuto'), P('Dutch flag', '2, 0, 1, 2, 1, 0, 1', 'three', 1), P('All equal', '4, 4, 4, 4, 4', 'three', 4)),
    codeHost, arr, cap, st, sp);
  run();
}

/* --- 3.5 linked list workbench --- */
function wLinked(b) {
  let uid = 0, nodes = {}, head = null;
  const make = vals => { nodes = {}; let prev = null; head = null; vals.forEach(v => { const id = ++uid; nodes[id] = { v, next: null }; if (prev === null) head = id; else nodes[prev].next = id; prev = id; }); };
  const order = () => { const o = []; let c = head, g = 0; while (c != null && g++ < 50) { o.push(c); c = nodes[c].next; } return o; };
  const val = h('input', { type: 'number', value: 7, 'aria-label': 'Value' });
  const viz = h('div', { class: 'viz' }), cap = h('p', { class: 'cap' }), codeHost = h('div'), sp = h('div');
  const RCODE = ['def reverse(head):', '    prev, cur = None, head', '    while cur:', '        nxt = cur.next', '        cur.next = prev', '        prev = cur', '        cur = nxt', '    return prev'];
  const cp = codePanel(RCODE); codeHost.append(cp.el);
  function draw(f) {
    const ids = f.layout, W = Math.max(360, 40 + ids.length * 90), H = 150, X = i => 30 + i * 90, Y = 70;
    const s = sv('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'img', 'aria-label': 'Linked list diagram' });
    const mid = 'ah' + Math.random().toString(36).slice(2, 7);
    s.append(sv('defs', {}, sv('marker', { id: mid, viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse' }, sv('path', { d: 'M0,0 L10,5 L0,10 z', style: 'fill:var(--ink)' }))));
    ids.forEach((id, i) => {
      const nx = f.next[id];
      if (nx == null) { s.append(sv('line', { x1: X(i) + 28, y1: Y + 17, x2: X(i) + 28, y2: Y + 36, class: 'ed' }), sv('text', { x: X(i) + 28, y: Y + 50, 'text-anchor': 'middle', class: 'sub' }, 'None')); return; }
      const j = ids.indexOf(nx);
      if (j === i + 1) s.append(sv('line', { x1: X(i) + 56, y1: Y, x2: X(j) - 2, y2: Y, class: 'ed', 'marker-end': `url(#${mid})`, style: 'stroke:var(--ink)' }));
      else { const x1 = X(i) + 28, x2 = X(j) + 28, dy = 34 + Math.abs(j - i) * 8; s.append(sv('path', { d: `M${x1},${Y - 17} C${x1},${Y - 17 - dy} ${x2},${Y - 17 - dy} ${x2},${Y - 19}`, class: 'ed', 'marker-end': `url(#${mid})`, style: 'stroke:var(--ink)' })); }
    });
    ids.forEach((id, i) => {
      const g = sv('g', { class: 'gn ' + (f.hl && f.hl[id] ? f.hl[id] : '') });
      g.append(sv('rect', { x: X(i), y: Y - 17, width: 56, height: 34, rx: 7, style: 'fill:var(--surface);stroke:var(--ink);stroke-width:1.6' + (f.hl && f.hl[id] === 'hl' ? ';fill:var(--accent-soft);stroke:var(--accent)' : f.hl && f.hl[id] === 'hg' ? ';fill:var(--good-bg);stroke:var(--good)' : f.hl && f.hl[id] === 'hb' ? ';fill:var(--warn-bg);stroke:var(--warn)' : '') }));
      g.append(sv('text', { x: X(i) + 28, y: Y, 'text-anchor': 'middle', 'dominant-baseline': 'central' }, String(nodes[id].v)));
      s.append(g);
      const labs = Object.entries(f.ptr || {}).filter(([, v]) => v === id).map(([k]) => k);
      if (labs.length) s.append(sv('text', { x: X(i) + 28, y: Y + 34 + (f.next[id] == null ? 34 : 0), 'text-anchor': 'middle', style: 'fill:var(--cur);font-size:12px;font-weight:700' }, labs.join(', ')));
    });
    viz.innerHTML = ''; viz.append(s);
    cap.textContent = f.msg; cap.className = 'cap' + (f.done ? ' good' : f.bad ? ' bad' : '');
    cp.mark(f.line ?? -1);
  }
  const snapNext = () => { const m = {}; Object.keys(nodes).forEach(k => m[k] = nodes[k].next); return m; };
  const stp = Stepper(sp, draw);
  const still = (msg, extra) => { const lay = order(); stp.set([Object.assign({ layout: lay, next: snapNext(), ptr: { head }, msg }, extra || {})]); };
  function pushFront() { const v = +val.value; const id = ++uid; nodes[id] = { v, next: head }; head = id; still(`push_front(${v}): new node points at the old head, and it becomes the head. O(1): nothing else moves.`, { hl: { [id]: 'hg' } }); val.value = v + 1; }
  function del() {
    const v = +val.value, lay = order(), F = [];
    const pos = lay.findIndex(id => nodes[id].v === v);
    lay.forEach((id, i) => { if (pos !== -1 && i > pos) return; F.push({ layout: lay, next: snapNext(), ptr: { head, 'this call': id }, hl: { [id]: 'hl' }, msg: i === pos ? `delete(${v}) reaches the node holding ${v}: return its next, which skips it.` : `delete looks at ${nodes[id].v} ≠ ${v}: recurse on the rest, then re-attach with head.next = delete(head.next, ${v}).` }); });
    if (pos === -1) { F.push({ layout: lay, next: snapNext(), ptr: { head }, msg: `${v} is not in the list: the calls reach None and everything is re-attached unchanged.`, bad: true }); stp.set(F); return; }
    const id = lay[pos];
    if (pos === 0) head = nodes[id].next; else nodes[lay[pos - 1]].next = nodes[id].next;
    delete nodes[id];
    F.push({ layout: order(), next: snapNext(), ptr: { head }, done: true, msg: `Each paused call re-attached what came back, so ${v} is gone.${pos === 0 ? ' It was the head, which is why delete returns the new head.' : ''}` });
    stp.set(F);
  }
  function rev() {
    const lay = order(), F = [], nx = snapNext();
    let prev = null, cur = head, nxt = null;
    const fr = (line, msg, done) => F.push({ layout: lay, next: Object.assign({}, nx), ptr: Object.fromEntries([['prev', prev], ['cur', cur], ['nxt', nxt]].filter(([, v]) => v != null)), line, msg, done, hl: Object.assign({}, cur != null ? { [cur]: 'hl' } : {}, prev != null ? { [prev]: 'hg' } : {}) });
    fr(1, 'prev = None, cur = head. Green will be the reversed part, blue the node being worked on.');
    while (cur != null) {
      nxt = nx[cur]; fr(3, `nxt = cur.next: remember the rest of the list${nxt == null ? ' (None: this is the last node)' : ` (${nodes[nxt].v} onwards)`}.`);
      nx[cur] = prev; fr(4, `cur.next = prev: the arrow from ${nodes[cur].v} now points ${prev == null ? 'to None' : 'back to ' + nodes[prev].v}. Without nxt we'd have lost the rest.`);
      prev = cur; fr(5, `prev = cur: the reversed part now starts at ${nodes[prev].v}.`);
      cur = nxt; fr(6, cur == null ? 'cur = nxt = None: the loop stops.' : `cur = nxt: move on to ${nodes[cur].v}.`);
    }
    Object.keys(nx).forEach(k => nodes[k].next = nx[k]); head = prev;
    F.push({ layout: lay, next: Object.assign({}, nx), ptr: { head: prev, prev }, line: 7, done: true, msg: 'return prev: the old tail is the new head. Every arrow was turned once: O(n) time, O(1) extra space.' });
    stp.set(F);
  }
  b.append(h('div', { class: 'row' }, h('label', {}, 'Value: ', val), btn('Push front', pushFront), btn('Delete value', del), btn('Reverse step by step', rev, 'pri'), btn('Reset', () => { make([1, 2, 3, 4]); still('Reset to 1 → 2 → 3 → 4.'); })),
    viz, cap, sp, h('p', { class: 'mini' }, 'Code for reverse (the highlighted line just ran):'), codeHost);
  make([1, 2, 3, 4]); still('A list 1 → 2 → 3 → 4. Each box is a node; each arrow is its next pointer. Try "Reverse step by step".');
}

/* --- 4.5 complete tree explorer --- */
function wCTree(b) {
  const nIn = h('input', { type: 'range', min: 1, max: 31, value: 12, 'aria-label': 'Number of nodes' }), nL = h('b', {}, '12');
  const base = h('select', { 'aria-label': 'Numbering' }, h('option', { value: 0, text: '0-based (Python)' }), h('option', { value: 1, text: '1-based (CLRS)' }));
  const viz = h('div', { class: 'viz' }), cap = h('p', { class: 'cap' }), st = h('div', { class: 'stats' }), arr = h('div', { class: 'arr' });
  let sel = 4;
  function draw() {
    const n = +nIn.value, o = +base.value; nL.textContent = n; if (sel >= n) sel = n - 1;
    const W = 640, depth = Math.floor(Math.log2(n)), H = 50 + depth * 62;
    const pos = k => { const d = Math.floor(Math.log2(k + 1)), j = k - (2 ** d - 1); return { x: (j + 0.5) * W / 2 ** d, y: 28 + d * 62 }; };
    const par = sel > 0 ? (sel - 1) >> 1 : -1, kids = [2 * sel + 1, 2 * sel + 2].filter(c => c < n);
    const s = sv('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'img', 'aria-label': 'Complete binary tree' });
    for (let k = 1; k < n; k++) { const a = pos((k - 1) >> 1), c = pos(k); s.append(sv('line', { x1: a.x, y1: a.y, x2: c.x, y2: c.y, class: 'ed' + ((k === sel && par >= 0) || kids.includes(k) ? ' tree' : '') })); }
    for (let k = 0; k < n; k++) {
      const p = pos(k), cl = k === sel ? 'sel hl' : k === par ? 'hb' : kids.includes(k) ? 'hg' : '';
      const g = sv('g', { class: 'gn ' + cl, tabindex: 0, role: 'button', 'aria-label': 'Index ' + (k + o) });
      g.append(sv('circle', { cx: p.x, cy: p.y, r: 16 }), sv('text', { x: p.x, y: p.y }, k + o));
      const pick = () => { sel = k; draw(); };
      g.addEventListener('click', pick); g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } });
      s.append(g);
    }
    viz.innerHTML = ''; viz.append(s);
    const i = sel + o, fP = o ? `⌊${i}/2⌋ = ${Math.floor(i / 2)}` : `(${i} − 1) // 2 = ${Math.floor((i - 1) / 2)}`;
    const fL = o ? `2·${i} = ${2 * i}` : `2·${i} + 1 = ${2 * i + 1}`, fR = o ? `2·${i} + 1 = ${2 * i + 1}` : `2·${i} + 2 = ${2 * i + 2}`;
    const ex = (k, f) => k < n ? f : f + ' (beyond the last node, so no child)';
    cap.textContent = `Index ${i} (level ${Math.floor(Math.log2(sel + 1))}). Parent: ${sel === 0 ? 'none, it is the root' : fP} (amber). Left child: ${ex(2 * sel + 1, fL)}. Right child: ${ex(2 * sel + 2, fR)}. Children are green. ${kids.length ? 'Internal node.' : 'Leaf.'}`;
    st.innerHTML = ''; st.append(h('div', { class: 'stat' }, 'Height ⌊log₂ n⌋ = ', h('b', {}, depth)), h('div', { class: 'stat' }, 'Leaves ⌈n/2⌉ = ', h('b', {}, Math.ceil(n / 2))), h('div', { class: 'stat' }, 'First leaf ', h('b', {}, Math.floor(n / 2) + o)), h('div', { class: 'stat' }, 'Last internal ', h('b', {}, n > 1 ? Math.floor(n / 2) - 1 + o : '–')));
    arr.innerHTML = '';
    for (let k = 0; k < n; k++) arr.append(h('div', { class: 'ac ' + (k === sel ? 'a' : k === par ? 'b' : kids.includes(k) ? 'g' : k >= Math.floor(n / 2) ? 'd' : '') }, h('small', {}, 'idx'), String(k + o)));
  }
  nIn.addEventListener('input', draw); base.addEventListener('change', draw);
  b.append(h('div', { class: 'row' }, h('label', {}, 'n = ', nL, nIn), h('label', {}, 'Numbering: ', base)), h('p', { class: 'mini' }, 'Click any node. Below the tree is the same tree as an array, level by level; faded cells are leaves.'), viz, cap, st, arr);
  draw();
}

/* --- 5.5 search tree size --- */
function wCount(b) {
  const kind = h('select', { 'aria-label': 'What to generate' }, h('option', { value: 'str', text: 'Strings of length n over k symbols' }), h('option', { value: 'sub', text: 'Subsets of n items', selected: true }), h('option', { value: 'perm', text: 'Permutations of n items' }), h('option', { value: 'kperm', text: 'Ordered picks of k from n' }), h('option', { value: 'comb', text: 'Combinations: k from n' }));
  const nIn = h('input', { type: 'range', min: 1, max: 20, value: 10, 'aria-label': 'n' }), kIn = h('input', { type: 'range', min: 1, max: 10, value: 3, 'aria-label': 'k' });
  const nL = h('b', {}, '10'), kL = h('b', {}, '3'), kWrap = h('label', {}, 'k = ', kL, kIn);
  const out = h('div'), cap = h('p', { class: 'cap' }), st = h('div', { class: 'stats' });
  const fall = (n, d) => { let p = 1; for (let i = 0; i < d; i++) p *= (n - i); return p; };
  const C = (n, d) => fall(n, d) / fall(d, d);
  function upd() {
    const t = kind.value; let n = +nIn.value, k = +kIn.value;
    if (t === 'str') { kIn.max = 10; } else { kIn.max = n; if (k > n) { k = n; kIn.value = n; } }
    nL.textContent = n; kL.textContent = k; kWrap.hidden = (t === 'sub' || t === 'perm');
    const depth = (t === 'kperm' || t === 'comb') ? k : n;
    const lvl = d => t === 'str' ? Math.pow(k, d) : t === 'sub' ? Math.pow(2, d) : t === 'comb' ? C(n, d) : fall(n, d);
    const rows = []; let total = 0;
    for (let d = 0; d <= depth; d++) { const c = lvl(d); total += c; rows.push([d, c]); }
    const leaves = rows[rows.length - 1][1];
    const tb = h('table', {}, h('tr', {}, h('th', {}, 'Level (choices made)'), h('th', {}, 'Nodes on this level')));
    const show = rows.length > 12 ? [...rows.slice(0, 6), null, ...rows.slice(-4)] : rows;
    show.forEach(r => tb.append(r ? h('tr', {}, h('td', { class: 'n' }, r[0]), h('td', { class: 'n' }, fmtBig(r[1]))) : h('tr', {}, h('td', { colspan: 2, class: 'n' }, '…'))));
    out.innerHTML = ''; out.append(h('div', { class: 'tw' }, tb));
    const work = total * Math.max(1, depth), secs = work / 1e8;
    st.innerHTML = ''; st.append(h('div', { class: 'stat' }, 'Answers (leaves) ', h('b', {}, fmtBig(leaves))), h('div', { class: 'stat' }, 'Nodes visited ', h('b', {}, fmtBig(total))), h('div', { class: 'stat' }, 'Nodes / leaves ', h('b', {}, (total / leaves).toFixed(2))));
    const formula = { str: `kⁿ = ${k}^${n}`, sub: `2ⁿ = 2^${n}`, perm: `n! = ${n}!`, kperm: `n!/(n−k)! = ${n}!/${n - k}!`, comb: `C(n, k) = C(${n}, ${k})${t === 'comb' ? '. Levels count partial picks in increasing order (no dead-end pruning)' : ''}` }[t];
    cap.textContent = `${formula} = ${fmtBig(leaves)} answers. With about ${depth} steps of work per node at 10⁸ steps per second: ${fmtTime(work * 10)}.` + (secs <= 1 ? ' Fine for brute force.' : secs <= 100 ? ' Slow: pruning matters.' : ' Hopeless without heavy pruning or a better idea.');
    cap.className = 'cap' + (secs <= 1 ? ' good' : secs > 100 ? ' bad' : '');
  }
  [kind, nIn, kIn].forEach(e => e.addEventListener('input', upd)); kind.addEventListener('change', upd);
  b.append(h('div', { class: 'row' }, h('label', {}, 'Generate: ', kind)), h('div', { class: 'row' }, h('label', {}, 'n = ', nL, nIn), kWrap), cap, st, out);
  upd();
}

/* --- 6.5 shared rows and grid neighbours --- */
function wGridTrap(b) {
  const nIn = h('input', { type: 'range', min: 2, max: 5, value: 3, 'aria-label': 'Size' }), nL = h('b', {}, '3');
  const left = h('div'), right = h('div'), cap = h('p', { class: 'cap' });
  let good, bad;
  function reset() { const n = +nIn.value; nL.textContent = n; good = Array.from({ length: n }, () => Array(n).fill(0)); const row = Array(n).fill(0); bad = Array(n).fill(row); paint(); cap.textContent = 'Click any cell in either grid. Both programs run grid[r][c] = 1.'; cap.className = 'cap'; }
  const table = (g, label, code) => {
    const t = h('table', { class: 'mat' });
    g.forEach((row, r) => t.append(h('tr', {}, ...row.map((v, c) => h('td', { class: v ? 'one' : '', style: 'cursor:pointer', tabindex: 0, onclick: () => set(r, c), onkeydown: e => { if (e.key === 'Enter') set(r, c); } }, v)))));
    return h('div', { class: 'card' }, h('h4', {}, label), h('p', { class: 'mini' }, h('code', {}, code)), h('div', { class: 'tw', style: 'margin:0' }, t));
  };
  function paint() { left.innerHTML = ''; right.innerHTML = ''; left.append(table(good, 'Separate rows', '[[0] * n for _ in range(n)]')); right.append(table(bad, 'Shared row', '[[0] * n] * n')); }
  function set(r, c) { good[r][c] = 1; bad[r][c] = 1; paint(); cap.textContent = `grid[${r}][${c}] = 1. In the shared version every "row" is the same list (grid[0] is grid[1] → True), so the whole column ${c} changed.`; cap.className = 'cap bad'; }
  nIn.addEventListener('input', reset);
  /* grid as a graph */
  const R = 4, Cc = 6, gEl = h('div'), gcap = h('p', { class: 'cap' });
  function grid(sr, sc) {
    const t = h('table', { class: 'mat' });
    for (let r = 0; r < R; r++) { const tr = h('tr'); for (let c = 0; c < Cc; c++) { const nb = Math.abs(r - sr) + Math.abs(c - sc) === 1; tr.append(h('td', { class: r === sr && c === sc ? 'one' : '', style: 'cursor:pointer;min-width:42px' + (nb ? ';background:var(--good-bg);box-shadow:inset 0 0 0 2px var(--good)' : ''), tabindex: 0, onclick: () => grid(r, c), onkeydown: e => { if (e.key === 'Enter') grid(r, c); } }, `${r},${c}`)); } t.append(tr); }
    gEl.innerHTML = ''; gEl.append(h('div', { class: 'tw', style: 'margin:0' }, t));
    const deg = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dr, dc]) => sr + dr >= 0 && sr + dr < R && sc + dc >= 0 && sc + dc < Cc).length;
    gcap.textContent = `Cell (${sr}, ${sc}) is a vertex with degree ${deg}: ${deg === 4 ? 'an inside cell' : deg === 3 ? 'on an edge, one neighbour is out of bounds' : 'a corner, two neighbours are out of bounds'}. Green cells passed the bounds check.`;
  }
  b.append(h('div', { class: 'row' }, h('label', {}, 'n = ', nL, nIn), btn('Reset', reset)), h('div', { class: 'two' }, left, right), cap,
    h('h4', { style: 'margin:8px 0 0' }, 'A grid is a graph'), h('p', { class: 'mini' }, 'Click a cell to see its neighbours (up, down, left, right, inside the grid).'), gEl, gcap);
  reset(); grid(1, 2);
}

/* --- 7.5 swap the bag --- */
function wBag(b) {
  const P = [[300, 30], [180, 100], [420, 100], [100, 180], [300, 180], [500, 180], [300, 260]];
  const E = [[0, 1], [0, 2], [1, 3], [1, 4], [2, 4], [2, 5], [4, 6], [5, 6]];
  const adj = P.map(() => []); E.forEach(([u, v]) => { adj[u].push(v); adj[v].push(u); }); adj.forEach(l => l.sort((a, c) => a - c));
  const kind = h('select', { 'aria-label': 'Bag' }, h('option', { value: 'q', text: 'Queue (popleft)' }), h('option', { value: 's', text: 'Stack (pop)' }));
  const vis = h('input', { type: 'checkbox', checked: true, id: 'bag-vis' });
  const viz = h('div', { class: 'viz' }), cap = h('p', { class: 'cap' }), bagEl = h('div', { class: 'stack' }), ordEl = h('div', { class: 'stack' }), sp = h('div');
  const stp = Stepper(sp, f => {
    const s = sv('svg', { viewBox: '0 0 600 290', width: 600, height: 290, role: 'img', 'aria-label': 'Graph' });
    E.forEach(([u, v]) => s.append(sv('line', { x1: P[u][0], y1: P[u][1], x2: P[v][0], y2: P[v][1], class: 'ed' + (f.look && ((f.look[0] === u && f.look[1] === v) || (f.look[0] === v && f.look[1] === u)) ? ' look' : '') })));
    P.forEach(([x, y], i) => { const cl = i === f.cur ? 'cur hl' : f.done.includes(i) ? 'dn' : f.seen.includes(i) ? 'hl' : ''; s.append(sv('g', { class: 'gn ' + cl }, sv('circle', { cx: x, cy: y, r: 18 }), sv('text', { x, y }, i))); });
    viz.innerHTML = ''; viz.append(s);
    cap.textContent = f.msg; cap.className = 'cap' + (f.end === 'ok' ? ' good' : f.end === 'bad' ? ' bad' : '');
    bagEl.innerHTML = ''; bagEl.append(h('span', { class: 'mini' }, kind.value === 'q' ? 'Queue (front on the left):' : 'Stack (top on the right):'), ...(f.bag.length ? f.bag.map(x => h('span', { class: 'chip' }, x)) : [h('span', { class: 'chip z' }, 'empty')]));
    ordEl.innerHTML = ''; ordEl.append(h('span', { class: 'mini' }, 'Visit order:'), ...f.order.map(x => h('span', { class: 'chip', style: 'background:var(--good-bg);border-color:var(--good)' }, x)));
  });
  function run() {
    const q = kind.value === 'q', useVis = vis.checked, F = [], bag = [0], seen = new Set([0]), order = [], done = [];
    const fr = (msg, cur, look, end) => F.push({ msg, cur, look, end, bag: bag.slice(), seen: [...seen], order: order.slice(), done: done.slice() });
    fr(`Put the start vertex 0 in the ${q ? 'queue' : 'stack'}${useVis ? ' and mark it seen' : ''}.`, -1);
    let steps = 0;
    while (bag.length) {
      if (++steps > 22) { fr(`Stopped after 22 takes: the bag never empties. Without a visited set the search walks round the cycle 0–1–4–2–0 forever, and visits vertices again and again.`, -1, null, 'bad'); break; }
      const u = q ? bag.shift() : bag.pop(); order.push(u); if (!done.includes(u)) done.push(u);
      fr(`Take ${u} from the ${q ? 'front of the queue' : 'top of the stack'} and visit it.`, u);
      for (const v of adj[u]) {
        if (useVis && seen.has(v)) { fr(`Neighbour ${v} already seen: skip it.`, u, [u, v]); continue; }
        seen.add(v); bag.push(v); fr(`Neighbour ${v}: ${useVis ? 'mark it seen and ' : ''}put it in the bag.`, u, [u, v]);
      }
    }
    if (bag.length === 0) fr(q ? `Done. Order ${order.join(' ')}: ring by ring (0; then 1, 2; then 3, 4, 5; then 6), so this is BFS. Each vertex entered the queue once: O(V + E).` : `Done. Order ${order.join(' ')}: it plunged 0 → 2 → 5 → 6 before coming back. Recursive DFS (stop 8) gives 0 1 3 4 2 5 6, a different but equally depth-first order, because this version marks on push.`, -1, null, 'ok');
    stp.set(F);
  }
  [kind, vis].forEach(e => e.addEventListener('change', run));
  b.append(h('div', { class: 'row' }, h('label', {}, 'Bag: ', kind), h('label', { for: 'bag-vis' }, vis, 'Use a visited (seen) set')), h('p', { class: 'mini' }, 'Blue: in the bag (seen). Green: visited. Orange ring: the vertex being processed. Orange edge: the neighbour being checked.'), viz, cap, bagEl, ordEl, sp);
  run();
}

/* --- 8.5 greedy vs DP coins --- */
function wCoins(b) {
  const cIn = h('input', { type: 'text', value: '1, 3, 4', 'aria-label': 'Coins' }), aIn = h('input', { type: 'number', value: 6, min: 1, max: 200, 'aria-label': 'Amount' });
  const out = h('div', { style: 'display:flex;flex-direction:column;gap:10px' }), cap = h('p', { class: 'cap' });
  const greedy = (cs, A) => { const o = []; for (const c of cs.slice().sort((x, y) => y - x)) while (A >= c) { A -= c; o.push(c); } return A === 0 ? o : null; };
  const dp = (cs, A) => { const d = Array(A + 1).fill(Infinity), ch = Array(A + 1).fill(0); d[0] = 0; for (let a = 1; a <= A; a++) for (const c of cs) if (c <= a && d[a - c] + 1 < d[a]) { d[a] = d[a - c] + 1; ch[a] = c; } const o = []; if (d[A] < Infinity) { let a = A; while (a > 0) { o.push(ch[a]); a -= ch[a]; } } return { d, o }; };
  const chips = (lab, list, cls) => h('div', { class: 'stack' }, h('span', { class: 'mini', style: 'min-width:6em' }, lab), ...(list ? list.map(c => h('span', { class: 'chip', style: cls }, c)) : [h('span', { class: 'chip z' }, 'stuck: cannot finish')]), h('span', { class: 'mini' }, list ? `${list.length} coin${list.length === 1 ? '' : 's'}` : ''));
  function run() {
    const cs = [...new Set(parseNums(cIn.value, 8).filter(c => c > 0 && Number.isInteger(c)))], A = clamp(parseInt(aIn.value, 10) || 1, 1, 200);
    if (!cs.length) { cap.textContent = 'Enter some positive whole-number coins.'; return; }
    const g = greedy(cs, A), { d, o } = dp(cs, A);
    out.innerHTML = '';
    out.append(chips('Greedy:', g, ''), chips('DP (best):', d[A] < Infinity ? o.sort((x, y) => y - x) : null, 'background:var(--good-bg);border-color:var(--good)'));
    if (A <= 40) { const row = h('div', { class: 'arr' }); d.forEach((v, a) => row.append(h('div', { class: 'ac ' + (a === A ? 'g' : ''), style: 'min-width:42px' }, h('small', {}, 'dp[' + a + ']'), v === Infinity ? '∞' : String(v)))); out.append(h('div', { class: 'mini' }, 'dp[a] = fewest coins for amount a = 1 + min over coins c of dp[a − c]:'), row); }
    if (d[A] === Infinity) { cap.textContent = `No combination of these coins makes ${A}.`; cap.className = 'cap bad'; }
    else if (!g) { cap.textContent = `Greedy got stuck with change left over, but ${d[A]} coins do it. Greedy never backs up.`; cap.className = 'cap bad'; }
    else if (g.length === d[A]) { cap.textContent = `Greedy matches the best answer here (${d[A]} coins). That proves nothing in general: try "Find a counterexample".`; cap.className = 'cap good'; }
    else { cap.textContent = `Greedy uses ${g.length} coins; the best is ${d[A]}. Taking the biggest coin first ruled out the better combination.`; cap.className = 'cap bad'; }
  }
  function find() {
    const cs = [...new Set(parseNums(cIn.value, 8).filter(c => c > 0 && Number.isInteger(c)))];
    for (let A = 1; A <= 200; A++) { const g = greedy(cs, A), { d } = dp(cs, A); if (d[A] < Infinity && (!g || g.length !== d[A])) { aIn.value = A; run(); cap.textContent = `Smallest amount where greedy fails: ${A}. ` + cap.textContent; return; } }
    run(); cap.textContent = `Greedy was optimal for every amount from 1 to 200 with these coins (the system looks canonical).`; cap.className = 'cap good';
  }
  const P = (l, c, a) => btn(l, () => { cIn.value = c; aIn.value = a; run(); });
  b.append(h('div', { class: 'row' }, h('label', {}, 'Coins: ', cIn), h('label', {}, 'Amount: ', aIn), btn('Compare', run, 'pri'), btn('Find a counterexample', find)),
    h('div', { class: 'row' }, h('span', { class: 'mini' }, 'Try: '), P('1, 3, 4 → 6', '1, 3, 4', 6), P('1, 5, 6, 9 → 11', '1, 5, 6, 9', 11), P('1, 7, 10 → 14', '1, 7, 10', 14), P('US coins → 63', '1, 5, 10, 25', 63), P('No 1 coin', '3, 5', 7)),
    out, cap);
  run();
}

/* --- 9.5 read a 2D table --- */
function wPrefix(b) {
  const xIn = h('input', { type: 'text', value: 'ABCB', 'aria-label': 'x' }), yIn = h('input', { type: 'text', value: 'BDCAB', 'aria-label': 'y' });
  const host = h('div'), cap = h('p', { class: 'cap' });
  let si = -1, sj = -1;
  function run(keep) {
    const x = xIn.value.trim().toUpperCase().slice(0, 8), y = yIn.value.trim().toUpperCase().slice(0, 8), m = x.length, n = y.length;
    const c = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
    for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) c[i][j] = x[i - 1] === y[j - 1] ? c[i - 1][j - 1] + 1 : Math.max(c[i - 1][j], c[i][j - 1]);
    if (!keep || si > m || sj > n || si < 0) { si = m; sj = n; }
    const match = si > 0 && sj > 0 && x[si - 1] === y[sj - 1];
    const src = si === 0 || sj === 0 ? [] : match ? [[si - 1, sj - 1]] : [[si - 1, sj], [si, sj - 1]];
    const t = h('table', { class: 'mat dpt' });
    t.append(h('tr', {}, h('th', {}, 'x \\ y'), h('th', {}, 'j=0', h('br'), 'ε'), ...[...y].map((ch, j) => h('th', { style: si > 0 && sj === j + 1 ? 'background:var(--warn-bg);color:var(--ink)' : '' }, `j=${j + 1}`, h('br'), ch))));
    for (let i = 0; i <= m; i++) {
      const tr = h('tr', {}, h('th', { style: sj > 0 && si === i && i > 0 ? 'background:var(--warn-bg);color:var(--ink)' : '' }, `i=${i} `, i ? x[i - 1] : 'ε'));
      for (let j = 0; j <= n; j++) {
        const cl = i === si && j === sj ? 'cur' : src.some(([a, bb]) => a === i && bb === j) ? (match ? 'mt' : 'src') : (i === 0 || j === 0) ? 'base' : '';
        tr.append(h('td', { class: cl, style: 'cursor:pointer', tabindex: 0, onclick: () => { si = i; sj = j; run(true); }, onkeydown: e => { if (e.key === 'Enter') { si = i; sj = j; run(true); } } }, c[i][j]));
      }
      t.append(tr);
    }
    host.innerHTML = ''; host.append(h('div', { class: 'tw' }, t));
    const px = `x[:${si}] = "${x.slice(0, si)}"`, py = `y[:${sj}] = "${y.slice(0, sj)}"`;
    let msg = `dp[${si}][${sj}] = ${c[si][sj]} is the LCS length of ${px} and ${py}. `;
    if (si === 0 || sj === 0) msg += 'One prefix is empty, so nothing can be common: a base case, 0.';
    else if (match) msg += `The newest letters x[${si - 1}] = '${x[si - 1]}' and y[${sj - 1}] = '${y[sj - 1]}' match (amber headers), so the rule reads the diagonal: dp[${si - 1}][${sj - 1}] + 1 = ${c[si - 1][sj - 1]} + 1.`;
    else msg += `x[${si - 1}] = '${x[si - 1]}' and y[${sj - 1}] = '${y[sj - 1]}' differ, so drop one of them: max(dp[${si - 1}][${sj}], dp[${si}][${sj - 1}]) = max(${c[si - 1][sj]}, ${c[si][sj - 1]}). Both blue cells are earlier in row-by-row order.`;
    if (si === m && sj === n) msg += ' This bottom-right cell covers the full strings: it is the answer.';
    cap.textContent = msg; cap.className = 'cap';
  }
  [xIn, yIn].forEach(e => e.addEventListener('input', () => run(false)));
  b.append(h('div', { class: 'row' }, h('label', {}, 'x = ', xIn), h('label', {}, 'y = ', yIn)), h('p', { class: 'mini' }, 'Click any cell. Table index i means "the first i letters"; the letter compared is x[i − 1]. Green-bordered: diagonal source on a match. Blue: up and left sources. Grey: base cases.'), host, cap);
  run(false);
}

Object.assign(WIDGETS, { trace: wTrace, ratio: wRatio, part: wPart, linked: wLinked, ctree: wCTree, count: wCount, gridtrap: wGridTrap, bag: wBag, coins: wCoins, prefix: wPrefix });

