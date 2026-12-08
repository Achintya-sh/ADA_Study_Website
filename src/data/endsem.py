"""Mock End Sem papers for the Ladder, shaped like the real ADA Mock End Sem (8 Dec 2026).

The real paper had two sections in one 3-hour window:
  Section 1 (Quiz):   15 MCQs, 2 marks each = 30, easy recall first, cost/tracing questions last.
  Section 2 (Coding): 10 "complete the function" questions, 7 marks each = 70, Newton levels 1,1,2,2,3,3,3,3,4,5.

Every paper here keeps that shape. The slots come from what the three graded quizzes (Contest 1, Mid Sem,
Mock End Sem: 40 MCQs) and the coding papers actually asked; each paper puts a different question in each slot.

Every MCQ whose answer can be computed IS computed here, by running the code (traces, heaps, partitions,
BST operations, DP values, graph runs, call counts, Master Theorem). tests/chk_endsem.py checks the rest.
build.py turns DATA into JSON for the Ladder page, so the page and the checks cannot drift apart.
"""
import contextlib
import heapq
import io
import json
import math
import os
import re
from collections import deque

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
N_PAPERS = 6


# ---------------------------------------------------------------- helpers that compute answers
def run_print(code, call):
    """Run `code`, then `call`, and return what it printed (stripped)."""
    ns = {}
    exec(code, ns)
    buf = io.StringIO()
    with contextlib.redirect_stdout(buf):
        exec(call, ns)
    return buf.getvalue().strip()


def run_value(code, expr):
    ns = {}
    exec(code, ns)
    return eval(expr, ns)


def _siftdown(a, i, n, better):
    while True:
        l, r, b = 2 * i + 1, 2 * i + 2, i
        if l < n and better(a[l], a[b]):
            b = l
        if r < n and better(a[r], a[b]):
            b = r
        if b == i:
            return
        a[i], a[b] = a[b], a[i]
        i = b


def _siftup(a, i, better):
    while i > 0 and better(a[i], a[(i - 1) // 2]):
        a[i], a[(i - 1) // 2] = a[(i - 1) // 2], a[i]
        i = (i - 1) // 2


GT, LT = (lambda x, y: x > y), (lambda x, y: x < y)


def heap_delete_root(a, better):
    a = a[:]
    a[0] = a.pop()
    _siftdown(a, 0, len(a), better)
    return a


def heap_insert(a, x, better):
    a = a[:] + [x]
    _siftup(a, len(a) - 1, better)
    return a


def heap_build(a, better):
    a = a[:]
    for i in range(len(a) // 2 - 1, -1, -1):
        _siftdown(a, i, len(a), better)
    return a


def is_heap(a, better):
    return all(not better(a[i], a[(i - 1) // 2]) for i in range(1, len(a)))


def lomuto(a):
    """CLRS partition: pivot = last element, i starts at -1, a[j] <= pivot is swapped forward."""
    a = a[:]
    p, i = a[-1], -1
    for j in range(len(a) - 1):
        if a[j] <= p:
            i += 1
            a[i], a[j] = a[j], a[i]
    a[i + 1], a[-1] = a[-1], a[i + 1]
    return a, i + 1


class Node:
    def __init__(self, k):
        self.k, self.l, self.r = k, None, None


def bst_build(keys):
    root = None
    for k in keys:
        root = bst_insert(root, k)
    return root


def bst_insert(t, k):
    if t is None:
        return Node(k)
    if k < t.k:
        t.l = bst_insert(t.l, k)
    else:
        t.r = bst_insert(t.r, k)
    return t


def bst_delete(t, k):
    """Two-children case: copy the inorder successor (smallest key in the right subtree), then delete it."""
    if t is None:
        return None
    if k < t.k:
        t.l = bst_delete(t.l, k)
    elif k > t.k:
        t.r = bst_delete(t.r, k)
    else:
        if t.l is None:
            return t.r
        if t.r is None:
            return t.l
        s = t.r
        while s.l:
            s = s.l
        t.k = s.k
        t.r = bst_delete(t.r, s.k)
    return t


def level_tree(vals):
    """Tree from a level-order list where None is a missing child."""
    if not vals:
        return None
    it = iter(vals)
    root = Node(next(it))
    q = deque([root])
    while q:
        n = q.popleft()
        for side in ('l', 'r'):
            try:
                v = next(it)
            except StopIteration:
                return root
            if v is not None:
                c = Node(v)
                setattr(n, side, c)
                q.append(c)
    return root


def pre(t):
    return [] if t is None else [t.k] + pre(t.l) + pre(t.r)


def ino(t):
    return [] if t is None else ino(t.l) + [t.k] + ino(t.r)


def post(t):
    return [] if t is None else post(t.l) + post(t.r) + [t.k]


def height(t):
    return -1 if t is None else 1 + max(height(t.l), height(t.r))


def leaves(t):
    if t is None:
        return 0
    if t.l is None and t.r is None:
        return 1
    return leaves(t.l) + leaves(t.r)


def lca_bst(t, p, q):
    while t:
        if p < t.k and q < t.k:
            t = t.l
        elif p > t.k and q > t.k:
            t = t.r
        else:
            return t.k


def succ_bst(t, k):
    best = None
    while t:
        if t.k > k:
            best, t = t.k, t.l
        else:
            t = t.r
    return best


def floor_bst(t, k):
    best = None
    while t:
        if t.k <= k:
            best, t = t.k, t.r
        else:
            t = t.l
    return best


def dijkstra(edges, src, directed=False):
    g = {}
    for u, v, w in edges:
        g.setdefault(u, []).append((v, w))
        g.setdefault(v, [])
        if not directed:
            g[v].append((u, w))
    dist = {u: math.inf for u in g}
    dist[src] = 0
    pq = [(0, src)]
    while pq:
        d, u = heapq.heappop(pq)
        if d > dist[u]:
            continue
        for v, w in g[u]:
            if d + w < dist[v]:
                dist[v] = d + w
                heapq.heappush(pq, (dist[v], v))
    return dist


def bfs_order(adj, s):
    seen, out, q = {s}, [], deque([s])
    while q:
        u = q.popleft()
        out.append(u)
        for v in sorted(adj[u]):
            if v not in seen:
                seen.add(v)
                q.append(v)
    return out


def dfs_order(adj, s):
    seen, out = set(), []

    def go(u):
        seen.add(u)
        out.append(u)
        for v in sorted(adj[u]):
            if v not in seen:
                go(v)
    go(s)
    return out


def is_topo(order, edges):
    pos = {v: i for i, v in enumerate(order)}
    return all(pos[u] < pos[v] for u, v in edges)


def components(n, edges):
    par = list(range(n))

    def f(x):
        while par[x] != x:
            par[x] = par[par[x]]
            x = par[x]
        return x
    for u, v in edges:
        par[f(u)] = f(v)
    return len({f(x) for x in range(n)})


def master(a, b, k, p=0):
    """Theorem for T(n) = a T(n/b) + n^k log^p n (p >= 0). Returns the Θ(...) text."""
    c = math.log(a, b)
    if abs(c - round(c)) < 1e-12:
        c = round(c)
    sup = {2: '²', 3: '³', 4: '⁴'}

    def nk(e):
        return 'n' if e == 1 else 'n' + sup[e]

    def lg(q):
        return '' if q == 0 else (' log n' if q == 1 else ' log%s n' % sup[q])
    if isinstance(c, int) and c == k:
        return 'Θ(%s%s)' % (nk(k), lg(p + 1))
    if k > c:
        return 'Θ(%s%s)' % (nk(k), lg(p))
    return 'Θ(n^(log_%d %d))' % (b, a) if not isinstance(c, int) else 'Θ(%s)' % nk(c)


def nqueens(n):
    cnt = 0
    cols, d1, d2 = set(), set(), set()

    def go(r):
        nonlocal cnt
        if r == n:
            cnt += 1
            return
        for c in range(n):
            if c in cols or r - c in d1 or r + c in d2:
                continue
            cols.add(c); d1.add(r - c); d2.add(r + c)
            go(r + 1)
            cols.discard(c); d1.discard(r - c); d2.discard(r + c)
    go(0)
    return cnt


def lst(a):
    return '[' + ', '.join(str(x) for x in a) + ']'


def seq(a):
    return ' '.join(str(x) for x in a)


# ---------------------------------------------------------------- question builders
def Q(q, correct, wrongs, why, code=None):
    """correct may be a value or a zero-argument function that computes it; why may use {ans}."""
    ans = correct() if callable(correct) else correct
    ans = str(ans)
    wrongs = [str(w) for w in wrongs]
    assert len(wrongs) == 3, q
    assert ans not in wrongs, (q, ans, wrongs)
    assert len(set(wrongs)) == 3, (q, wrongs)
    return {'q': q, 'code': code, 'ans': ans, 'wrongs': wrongs, 'why': why.replace('{ans}', ans)}


# ---------------------------------------------------------------- Section 1: 15 MCQ slots, 6 variants each
# slot titles, in the order the real quiz put them (easy recall first, cost and tracing last)
MCQ_SLOTS = [
    'Graph basics', 'Heap basics', 'Recursion trace', 'Quick Sort facts', 'BST basics',
    'Tree traversal', 'DP value', 'BST operation', 'Heap operation', 'Partition result',
    'Graph run', 'Backtracking and greedy', 'Calls and memo order', 'Master Theorem', 'Algorithm cost'
]


def s_graph_basics():
    return [
        Q('Which data structure does BFS use to decide which vertex to visit next?', 'Queue', ['Stack', 'Min-heap', 'Hash set'],
          'BFS visits vertices in the order they were discovered: first in, first out. DFS uses a stack (or recursion).'),
        Q('What is the space used by an adjacency list for a graph with V vertices and E edges?', 'O(V + E)', ['O(V)', 'O(E)', 'O(V²)'],
          'One list per vertex (V) plus one entry per edge (E, or 2E if undirected).'),
        Q('In an undirected graph with E edges, the sum of the degrees of all vertices is', '2E', ['E', 'V + E', 'V · E'],
          'Every edge adds 1 to the degree of each of its two ends (handshake lemma).'),
        Q('What is the space used by an adjacency matrix for a graph with V vertices?', 'O(V²)', ['O(V)', 'O(V + E)', 'O(E log V)'],
          'A V × V table, whatever the number of edges.'),
        Q('In a directed graph, the indegree of a vertex v is', 'The number of edges that end at v',
          ['The number of edges that start at v', 'The number of vertices reachable from v', 'The length of the longest path into v'],
          'In-degree counts arrows pointing in; out-degree counts arrows leaving. Kahn’s algorithm starts from in-degree 0.'),
        Q('During DFS on an undirected graph, a cycle is found when the current vertex has a neighbour that is',
          'Already visited and not the parent of the current vertex',
          ['Already visited and is the parent of the current vertex', 'Not yet visited', 'A leaf of the DFS tree'],
          'The parent is always visited (it is the edge we came along), so it does not prove a cycle. Any other visited neighbour does.'),
    ]


def s_heap_basics():
    good = [90, 70, 80, 50, 60, 40, 30]
    opts = [[90, 95, 80, 70, 60, 40, 30], [90, 70, 85, 50, 60, 95, 30], [90, 70, 80, 75, 60, 40, 30]]
    assert is_heap(good, GT) and not any(is_heap(o, GT) for o in opts)
    mgood = [2, 5, 3, 9, 6, 4, 8]
    mopts = [[2, 5, 3, 1, 6, 4, 8], [2, 5, 3, 9, 6, 1, 8], [5, 2, 3, 9, 6, 4, 8]]
    assert is_heap(mgood, LT) and not any(is_heap(o, LT) for o in mopts)
    return [
        Q('A binary heap is stored in a 0-indexed array. For the node at index i, which formulas give its left child, right child and parent?',
          'Left 2i + 1, right 2i + 2, parent (i − 1) // 2', ['Left 2i, right 2i + 1, parent i // 2', 'Left i + 1, right i + 2, parent i − 1', 'Left 2i − 1, right 2i, parent (i + 1) // 2'],
          'With 0-based indexing the root is at 0, its children at 1 and 2. The 2i / 2i + 1 / i // 2 rule is for 1-based arrays.'),
        Q('Which array is a valid max-heap (0-indexed)?', lst(good), [lst(o) for o in opts],
          'Check every parent against its children: a[i] ≥ a[2i + 1] and a[i] ≥ a[2i + 2]. Only {ans} passes.'),
        Q('Which array is a valid min-heap (0-indexed)?', lst(mgood), [lst(o) for o in mopts],
          'Every parent must be ≤ its children. Only {ans} passes.'),
        Q('What is the height of a binary heap with n elements?', 'Θ(log n)', ['Θ(1)', 'Θ(√n)', 'Θ(n)'],
          'A heap is a complete binary tree, so each level is full before the next starts: about log₂ n levels.'),
        Q('Building a heap from an unordered array of n elements with bottom-up heapify takes', 'O(n)', ['O(log n)', 'O(n log n)', 'O(n²)'],
          'Most nodes are near the bottom and sift down only a little; the sum of the heights is O(n). Inserting one by one is O(n log n).'),
        Q('In a max-heap, where can the smallest element be?', 'At one of the leaves', ['At the root', 'At index 1 or 2 only', 'Exactly at the last index'],
          'Every internal node is larger than its children, so the minimum cannot have children: it is a leaf, but not necessarily the last one.'),
    ]


def s_trace():
    out = []
    c1 = 'def f(n):\n    if n == 0:\n        return\n    print(n, end=" ")\n    f(n - 1)'
    out.append(Q('What does f(4) print?', lambda: run_print(c1, 'f(4)'), ['1 2 3 4', '4 3 2 1 0', '1 2 3 4 0'],
                 'The print runs before the recursive call, so the numbers come out on the way down: {ans}.', c1))
    c2 = 'def f(n):\n    if n == 0:\n        return\n    f(n - 1)\n    print(n, end=" ")\n    f(n - 1)'
    out.append(Q('What does f(3) print?', lambda: run_print(c2, 'f(3)'), ['3 2 1 1 2 1 3', '1 2 3', '1 1 2 1 1 2 3'],
                 'f(n) prints f(n−1), then n, then f(n−1) again: f(1) = "1", f(2) = "1 2 1", f(3) = {ans}.', c2))
    c3 = 'def f(n):\n    if n <= 0:\n        return\n    print(n, end=" ")\n    f(n - 2)\n    print(n, end=" ")'
    out.append(Q('What does f(5) print?', lambda: run_print(c3, 'f(5)'), ['5 3 1', '5 3 1 5 3 1', '1 3 5 5 3 1'],
                 'Each call prints n on the way down and again on the way back up: {ans}.', c3))
    c4 = 'def f(n):\n    if n == 0:\n        return 0\n    return n % 10 + f(n // 10)'
    out.append(Q('What is f(4729)?', lambda: run_value(c4, 'f(4729)'), ['4729', '9274', '21'],
                 'f adds the last digit and recurses on the rest: 9 + 2 + 7 + 4 = {ans}.', c4))
    c5 = 'def f(s):\n    if len(s) <= 1:\n        return s\n    return f(s[1:]) + s[0]'
    out.append(Q('What is f("graph")?', lambda: run_value(c5, 'f("graph")'), ['graph', 'rapgh', 'hgrap'],
                 'Each call moves the first letter to the end of the reversed rest, so the string comes back reversed: {ans}.', c5))
    c6 = 'def f(x, n):\n    if n == 0:\n        return 1\n    h = f(x, n // 2)\n    return h * h if n % 2 == 0 else h * h * x'
    out.append(Q('What is f(3, 5)?', lambda: run_value(c6, 'f(3, 5)'), ['15', '125', '81'],
                 'This is fast power: f(x, n) = xⁿ, computed by squaring. 3⁵ = {ans}.', c6))
    return out


def s_quick_facts():
    return [
        Q('What is the worst-case time complexity of Quick Sort?', 'O(n²)', ['O(n)', 'O(log n)', 'O(n log n)'],
          'If every pivot is the smallest or largest element, each partition removes only one element: n + (n−1) + … = O(n²).'),
        Q('After one partition step of Quick Sort, the pivot', 'Is in its final sorted position', ['Is at the start of the array', 'Is removed from the array', 'Is swapped with a random element'],
          'Everything smaller is on its left and everything larger on its right, so it never moves again.'),
        Q('Quick Sort always uses the last element as the pivot. Which input gives its worst case?', 'An array that is already sorted',
          ['An array of distinct random values', 'An array where the median is last', 'An array of length 2'],
          'On a sorted array the last element is always the maximum, so each partition is as unbalanced as possible.'),
        Q('What is the average-case time complexity of Quick Sort?', 'O(n log n)', ['O(n)', 'O(n²)', 'O(log n)'],
          'With reasonably balanced splits there are about log n levels, and each level does O(n) partition work.'),
        Q('Is the usual in-place Quick Sort a stable sort?', 'No: equal elements can change their relative order',
          ['Yes, always', 'Only when the pivot is the first element', 'Only on arrays of distinct values'],
          'Partition swaps elements across long distances, so two equal keys can be reordered.'),
        Q('What is the main purpose of the partition step in Quick Sort?', 'To place the pivot at its correct position, smaller on one side and larger on the other',
          ['To sort the whole array at once', 'To find the smallest element', 'To merge two sorted halves'],
          'Partition is the only work Quick Sort does; the two sides are then sorted recursively. Merging is Merge Sort.'),
    ]


def s_bst_basics():
    good = [2, 5, 7, 10, 15]
    return [
        Q('An inorder traversal of a Binary Search Tree visits the keys in', 'Ascending (sorted) order', ['Descending order', 'Level order', 'Insertion order'],
          'Left subtree (smaller), then the node, then the right subtree (larger).'),
        Q('Which of these can be the inorder traversal of a Binary Search Tree?', lst(good), ['[10, 5, 15, 2, 7]', '[2, 7, 5, 10, 15]', '[15, 10, 7, 5, 2]'],
          'Inorder of a BST is always sorted ascending; only {ans} is.'),
        Q('What is the worst-case time to search for a key in a Binary Search Tree with n nodes (no balancing)?', 'O(n)', ['O(1)', 'O(log n)', 'O(n log n)'],
          'If keys were inserted in sorted order the tree is a chain, and a search may walk all n nodes.'),
        Q('How do you find the minimum key in a Binary Search Tree?', 'Start at the root and keep going to the left child until there is none',
          ['Look at the root', 'Go to the rightmost node', 'Check every leaf'],
          'Every key smaller than a node lies in its left subtree, so the leftmost node is the minimum.'),
        Q('Which property is always true for every node of a Binary Search Tree?', 'All keys in its left subtree are smaller and all keys in its right subtree are larger',
          ['Its left child is larger than it', 'It has exactly two children', 'Both subtrees have the same height'],
          'The rule is about whole subtrees, not just the direct children; that is why validation carries a (low, high) range.'),
        Q('The keys 1, 2, 3, …, n are inserted in this order into an empty Binary Search Tree. What is its height (in edges)?', 'n − 1',
          ['log₂ n', '1', 'n / 2'],
          'Each new key is larger than all before it, so it becomes the right child of the previous one: a chain of n nodes.'),
    ]


def s_traversal():
    t1 = [1, 2, 3, 4, 5, None, 6]
    t2 = [8, 3, 10, 1, 6, None, 14, None, None, 4, 7]
    t3 = [5, 3, 8, 2, 4, 7, 9, 1]
    return [
        Q('A binary tree is given in level order (None means no child): %s. What is its preorder traversal?' % lst(t1).replace('None', 'None'),
          lambda: seq(pre(level_tree(t1))), ['1 2 3 4 5 6', '4 2 5 1 3 6', '4 5 2 6 3 1'],
          'Preorder is node, left, right: {ans}.'),
        Q('A binary tree is given in level order (None means no child): %s. What is its postorder traversal?' % lst(t1),
          lambda: seq(post(level_tree(t1))), ['1 2 4 5 3 6', '4 2 5 1 3 6', '6 3 5 4 2 1'],
          'Postorder is left, right, node, so the root comes last: {ans}.'),
        Q('A binary tree is given in level order (None means no child): %s. What is its inorder traversal?' % lst(t2),
          lambda: seq(ino(level_tree(t2))), ['8 3 1 6 4 7 10 14', '1 4 7 6 3 14 10 8', '8 3 10 1 6 14 4 7'],
          'It is a BST, so inorder gives the keys sorted: {ans}.'),
        Q('Which of the following best describes a complete binary tree?',
          'Every level is full except possibly the last, and the last level is filled from the left',
          ['Every internal node has exactly two children', 'All leaves are at the same depth', 'It is both full and perfect'],
          'That is exactly the shape a heap uses, which is why a heap fits in an array with no gaps.'),
        Q('How many nodes does a perfect binary tree of height h have (height counted in edges, so a single node has height 0)?', '2^(h+1) − 1',
          ['2^h', '2^h − 1', 'h + 1'],
          'Level i has 2^i nodes; 1 + 2 + … + 2^h = 2^(h+1) − 1.'),
        Q('A binary tree is given in level order: %s. How many leaves does it have?' % lst(t3),
          lambda: leaves(level_tree(t3)), ['3', '5', '8'],
          'The leaves are the nodes with no children: 1, 4, 7 and 9, so {ans}.'),
    ]


def s_dp_value():
    def stairs(n, steps):
        w = [1] + [0] * n
        for i in range(1, n + 1):
            w[i] = sum(w[i - s] for s in steps if i - s >= 0)
        return w[n]

    def lcs(a, b):
        d = [[0] * (len(b) + 1) for _ in range(len(a) + 1)]
        for i in range(len(a)):
            for j in range(len(b)):
                d[i + 1][j + 1] = d[i][j] + 1 if a[i] == b[j] else max(d[i][j + 1], d[i + 1][j])
        return d[-1][-1]

    def coins(cs, t):
        INF = 10 ** 9
        d = [0] + [INF] * t
        for x in range(1, t + 1):
            d[x] = min([d[x - c] + 1 for c in cs if c <= x] + [INF])
        return d[t]

    def rob(a):
        p, q = 0, 0
        for x in a:
            p, q = q, max(q, p + x)
        return q

    def paths(r, c):
        d = [[1] * c for _ in range(r)]
        for i in range(1, r):
            for j in range(1, c):
                d[i][j] = d[i - 1][j] + d[i][j - 1]
        return d[-1][-1]

    def fibish(n):
        d = [1, 1]
        for i in range(2, n + 1):
            d.append(d[-1] + d[-2])
        return d[n]
    return [
        Q('dp[i] = dp[i − 1] + dp[i − 2], with dp[0] = 1 and dp[1] = 1. What is dp[6]?', lambda: fibish(6), ['8', '21', '11'],
          '1, 1, 2, 3, 5, 8, 13: dp[6] = {ans}.'),
        Q('You climb a staircase taking 1, 2 or 3 steps at a time. In how many ways can you climb exactly 5 steps?', lambda: stairs(5, (1, 2, 3)), ['8', '7', '15'],
          'ways[n] = ways[n−1] + ways[n−2] + ways[n−3]: 1, 1, 2, 4, 7, {ans}.'),
        Q('What is the length of the longest common subsequence of "ABCBDAB" and "BDCABA"?', lambda: lcs('ABCBDAB', 'BDCABA'), ['3', '5', '6'],
          'Fill the LCS table: equal letters extend the diagonal, otherwise take the larger of up and left. One answer is "BCBA", length {ans}.'),
        Q('Coins [1, 5, 6, 9] (unlimited supply). What is the fewest number of coins that make 11?', lambda: coins((1, 5, 6, 9), 11), ['3', '1', '4'],
          'Greedy takes 9 + 1 + 1 = 3 coins, but 5 + 6 uses {ans}. That is why coin change needs DP.'),
        Q('House Robber: no two adjacent houses can be robbed. What is the maximum for [2, 7, 9, 3, 1]?', lambda: rob([2, 7, 9, 3, 1]), ['10', '11', '22'],
          'best[i] = max(best[i−1], best[i−2] + a[i]): rob 2, 9 and 1 for {ans}.'),
        Q('A robot starts at the top-left of a 3 × 4 grid and moves only right or down. How many paths reach the bottom-right?', lambda: paths(3, 4), ['7', '12', '20'],
          'paths[i][j] = paths[i−1][j] + paths[i][j−1], with 1 along the first row and column: {ans}. Also C(5, 2) = 10.'),
    ]


def s_bst_op():
    k1 = [50, 30, 70, 20, 40, 60, 80]
    k2 = [15, 10, 20, 8, 12, 17, 25]
    k3 = [40, 20, 60, 10, 30, 50, 70]
    k4 = [8, 3, 10, 1, 6, 14, 4, 7, 13]
    k5 = [30, 20, 40, 10, 25, 35, 50]
    k6 = [9, 4, 15, 2, 6, 12, 20]
    return [
        Q('The keys %s are inserted in this order into an empty BST. What is the lowest common ancestor of 20 and 40?' % ', '.join(map(str, k1)),
          lambda: lca_bst(bst_build(k1), 20, 40), ['50', '20', '40'],
          'Walk down from the root: both are below 50, so go left to 30; 20 < 30 < 40, so they split at {ans}.'),
        Q('The keys %s are inserted in this order into an empty BST. What is its preorder traversal?' % ', '.join(map(str, k2)),
          lambda: seq(pre(bst_build(k2))), ['8 10 12 15 17 20 25', '15 10 20 8 12 17 25', '8 12 10 17 25 20 15'],
          'Preorder visits the root, then the whole left subtree, then the right: {ans}. (The other options are inorder, level order and postorder.)'),
        Q('The keys %s are inserted into an empty BST, then 40 is deleted (a node with two children is replaced by its inorder successor). What is the preorder traversal now?' % ', '.join(map(str, k3)),
          lambda: seq(pre(bst_delete(bst_build(k3), 40))), ['30 20 10 60 50 70', '60 20 10 30 50 70', '50 20 10 30 70 60'],
          'The inorder successor of 40 is 50, the smallest key in its right subtree. 50 moves to the root and is removed from below: {ans}.'),
        Q('The keys %s are inserted in this order into an empty BST. What is its height (in edges)?' % ', '.join(map(str, k4)),
          lambda: height(bst_build(k4)), ['2', '4', '8'],
          'The deepest paths are 8 → 3 → 6 → 4 (or 7) and 8 → 10 → 14 → 13: {ans} edges.'),
        Q('The keys %s are inserted in this order into an empty BST. What is the inorder successor of 25?' % ', '.join(map(str, k5)),
          lambda: succ_bst(bst_build(k5), 25), ['20', '35', '40'],
          '25 has no right subtree, so its successor is the nearest ancestor for which 25 is in the left subtree: {ans}.'),
        Q('The keys %s are inserted in this order into an empty BST. What is the floor of 14 (the largest key ≤ 14)?' % ', '.join(map(str, k6)),
          lambda: floor_bst(bst_build(k6), 14), ['15', '9', '6'],
          'Walk down: 9 ≤ 14 (keep 9, go right), 15 > 14 (go left), 12 ≤ 14 (keep 12, go right, empty). Floor is {ans}.'),
    ]


def s_heap_op():
    h1 = [90, 70, 80, 50, 60, 40, 30]
    h2 = [10, 20, 15, 30, 40]
    h3 = [3, 9, 2, 1, 4, 5]
    h4 = [1, 3, 6, 5, 9, 8]
    h5 = [50, 30, 40, 10, 20, 35]

    def pushes():
        h = []
        for x in [5, 3, 8, 1, 9, 2]:
            heapq.heappush(h, x)
        return lst(h)
    return [
        Q('Max-heap %s. After one delete-max, the array is' % lst(h1), lambda: lst(heap_delete_root(h1, GT)),
          ['[70, 80, 40, 50, 60, 30]', '[80, 70, 30, 50, 60, 40]', '[80, 60, 40, 50, 70, 30]'],
          'Move the last element (30) to the root, then sift it down, always swapping with the larger child: {ans}.'),
        Q('Min-heap %s. After inserting 5, the array is' % lst(h2), lambda: lst(heap_insert(h2, 5, LT)),
          ['[5, 10, 15, 30, 40, 20]', '[10, 20, 15, 30, 40, 5]', '[5, 20, 15, 30, 40, 10]'],
          'Put 5 at the end (index 5, parent index 2 holding 15), then sift up: swap with 15, then with 10: {ans}.'),
        Q('Bottom-up heapify turns %s into a max-heap. The result is' % lst(h3), lambda: lst(heap_build(h3, GT)),
          ['[9, 4, 5, 3, 1, 2]', '[9, 3, 5, 1, 4, 2]', '[1, 2, 3, 4, 5, 9]'],
          'Sift down from the last parent (index 2) back to the root: index 2 swaps 2 with 5, index 1 is fine (9 > 1, 4), the root 3 swaps with 9 and then with 4: {ans}.'),
        Q('Min-heap %s. After one delete-min, the array is' % lst(h4), lambda: lst(heap_delete_root(h4, LT)),
          ['[3, 6, 5, 9, 8]', '[3, 8, 6, 5, 9]', '[3, 5, 8, 6, 9]'],
          'Move the last element (8) to the root and sift down, swapping with the smaller child each time: {ans}.'),
        Q('Max-heap %s. After inserting 45, the array is' % lst(h5), lambda: lst(heap_insert(h5, 45, GT)),
          ['[50, 45, 40, 10, 20, 35, 30]', '[50, 30, 40, 10, 20, 35, 45]', '[50, 30, 45, 10, 20, 40, 35]'],
          '45 goes to index 6 (parent index 2 holding 40); 45 > 40 so they swap; 45 < 50 so it stops: {ans}.'),
        Q('Python’s heapq starts empty, then heappush is called with 5, 3, 8, 1, 9, 2 in that order. What is the list afterwards?', pushes,
          ['[1, 2, 3, 5, 8, 9]', '[1, 3, 2, 8, 9, 5]', '[9, 8, 5, 3, 2, 1]'],
          'heapq is a min-heap, not a sorted list. Each push sifts up from the end: {ans}.'),
    ]


def s_partition():
    a1 = [7, 2, 9, 4, 1, 8, 3]
    a2 = [8, 3, 7, 2, 5, 1, 6]
    a3 = [4, 9, 2, 7, 5]
    a4 = [10, 80, 30, 90, 40, 50, 70]
    a5 = [3, 8, 2, 5, 1, 4, 7, 6]
    a6 = [5, 2, 8, 1, 7, 3]
    L = 'Lomuto partition (pivot = last element; i starts at −1; for each j, if a[j] ≤ pivot then i += 1 and swap a[i], a[j]; finally swap the pivot into i + 1)'
    return [
        Q('Quick Sort takes the first element, 7, as the pivot of %s. After one partition, at which index (0-based) is 7?' % lst(a1),
          lambda: sorted(a1).index(7), ['3', '5', '6'],
          'Whatever partition scheme is used, the pivot ends at the index equal to the number of smaller elements: 2, 4, 1, 3 → {ans}.'),
        Q('Apply one %s to %s. The array becomes' % (L, lst(a2)), lambda: lst(lomuto(a2)[0]),
          ['[3, 2, 5, 1, 6, 7, 8]', '[1, 2, 3, 5, 6, 7, 8]', '[3, 2, 5, 1, 7, 8, 6]'],
          'Elements ≤ 6 (3, 2, 5, 1) are swapped forward in order, then 6 swaps with the element at i + 1 (8): {ans}. The right side is NOT sorted.'),
        Q('Apply one %s to %s. The array becomes' % (L, lst(a3)), lambda: lst(lomuto(a3)[0]),
          ['[2, 4, 5, 7, 9]', '[4, 2, 7, 9, 5]', '[2, 4, 5, 9, 7]'],
          '4 and 2 are ≤ 5 and move to the front in their original order; then 5 swaps with 7 at index 2: {ans}.'),
        Q('Apply one %s to %s. At which index (0-based) does the pivot 70 end?' % (L, lst(a4)), lambda: lomuto(a4)[1],
          ['3', '5', '6'],
          'Four elements (10, 30, 40, 50) are ≤ 70, so the pivot lands at index {ans}.'),
        Q('Apply one %s to %s. The array becomes' % (L, lst(a5)), lambda: lst(lomuto(a5)[0]),
          ['[1, 2, 3, 4, 5, 6, 7, 8]', '[3, 2, 5, 1, 4, 6, 8, 7]', '[3, 8, 2, 5, 1, 4, 6, 7]'],
          'Elements ≤ 6 move forward in order: 3, 2, 5, 1, 4. Then 6 swaps with the element at index 5: {ans}.'),
        Q('Quick Sort takes the first element, 5, as the pivot of %s. After one partition, at which index (0-based) is 5?' % lst(a6),
          lambda: sorted(a6).index(5), ['1', '2', '4'],
          'Three elements (2, 1, 3) are smaller than 5, so it ends at index {ans}.'),
    ]


def s_graph_run():
    e1 = [('A', 'B', 4), ('A', 'C', 1), ('C', 'B', 2), ('B', 'D', 5), ('C', 'D', 8), ('D', 'E', 3), ('C', 'E', 12)]
    adj2 = {0: [1, 2], 1: [0, 3, 4], 2: [0, 5], 3: [1], 4: [1, 5], 5: [2, 4]}
    edges3 = [(5, 2), (5, 0), (4, 0), (4, 1), (2, 3), (3, 1)]
    good3 = [5, 4, 2, 3, 1, 0]
    bad3 = [[4, 5, 0, 2, 1, 3], [5, 2, 4, 1, 3, 0], [5, 4, 3, 2, 1, 0]]
    assert is_topo(good3, edges3) and not any(is_topo(b, edges3) for b in bad3)
    adj4 = {'A': ['B', 'C'], 'B': ['A', 'D', 'E'], 'C': ['A', 'F'], 'D': ['B'], 'E': ['B', 'F'], 'F': ['C', 'E']}
    e5 = [(0, 1), (1, 2), (3, 4), (5, 6), (6, 7), (7, 5)]
    e6 = [('S', 'A', 2), ('S', 'B', 6), ('A', 'B', 3), ('A', 'C', 7), ('B', 'C', 1), ('C', 'T', 2), ('B', 'T', 9)]
    def ew(es):
        return ', '.join('%s–%s (%d)' % e for e in es)
    return [
        Q('Undirected weighted graph with edges %s. What is the shortest distance from A to E?' % ew(e1), lambda: dijkstra(e1, 'A')['E'],
          ['13', '8', '12'],
          'Dijkstra: C = 1, B = 1 + 2 = 3 (not 4), D = 3 + 5 = 8, E = min(8 + 3, 1 + 12) = {ans}.'),
        Q('BFS from vertex 0 on the undirected graph with adjacency lists %s, visiting neighbours in increasing order. In what order are the vertices visited?'
          % '; '.join('%d: %s' % (k, v) for k, v in adj2.items()),
          lambda: seq(bfs_order(adj2, 0)), ['0 1 3 4 2 5', '0 1 2 3 5 4', '0 2 5 4 1 3'],
          'BFS finishes each level before the next: 0, then 1 and 2, then 3, 4 (from 1) and 5 (from 2): {ans}.'),
        Q('A directed graph has edges %s (u → v means u must come before v). Which order is a valid topological order?' % ', '.join('%d → %d' % e for e in edges3),
          lambda: seq(good3), [seq(b) for b in bad3],
          'Check every edge: in {ans} each u appears before its v. Each other option breaks at least one edge (for example 2 → 3 or 3 → 1).'),
        Q('DFS from A on the undirected graph with adjacency lists %s, visiting neighbours in alphabetical order. In what order are the vertices first visited?'
          % '; '.join('%s: %s' % (k, ', '.join(v)) for k, v in adj4.items()),
          lambda: seq(dfs_order(adj4, 'A')), ['A B C D E F', 'A B D E C F', 'A C F E B D'],
          'DFS goes as deep as it can before backing up: A, B, D (dead end), E, F, then C from F: {ans}.'),
        Q('An undirected graph has 9 vertices, 0 to 8, and edges %s. How many connected components does it have?' % ', '.join('%d–%d' % e for e in e5),
          lambda: components(9, e5), ['3', '5', '6'],
          'The groups are {0, 1, 2}, {3, 4}, {5, 6, 7}, {8}: {ans}. A vertex with no edges is a component of its own.'),
        Q('Undirected weighted graph with edges %s. What is the shortest distance from S to T?' % ew(e6), lambda: dijkstra(e6, 'S')['T'],
          ['9', '11', '6'],
          'S → A (2) → B (5) → C (6) → T: {ans}. Taking S → B directly (6) is worse.'),
    ]


def s_bt_greedy():
    return [
        Q('A backtracking search picks a subset of distinct positive integers that sums to T. When can the current path be safely abandoned?',
          'When the sum chosen so far plus all the remaining numbers is still less than T',
          ['When the number of items chosen so far is odd', 'When the next number is prime', 'When the sum chosen so far is exactly T / 2'],
          'If even taking everything left cannot reach T, no extension of this path can. (Sum so far > T is the other safe cut.)'),
        Q('How many solutions does the 4-Queens problem have?', lambda: nqueens(4), ['1', '4', '0'],
          'Backtracking row by row finds exactly {ans}: the queen columns 2, 4, 1, 3 and its mirror 3, 1, 4, 2.'),
        Q('Activity selection: pick the most non-overlapping intervals. Which greedy rule is always optimal?', 'Sort by finish time and take each interval that starts after the last one taken ends',
          ['Sort by start time and take the earliest', 'Take the shortest intervals first', 'Take the interval with the fewest overlaps first'],
          'Finishing earliest leaves the most room for the rest; an exchange argument shows it is never worse.'),
        Q('Which statement about knapsack is true?', 'Greedy by value/weight ratio is optimal for fractional knapsack but not for 0/1 knapsack',
          ['Greedy by value/weight is optimal for both', 'Greedy by value is optimal for 0/1 knapsack', 'Neither can be solved exactly in polynomial time'],
          'When items can be split, filling with the best ratio first is optimal. In 0/1 an item is all or nothing, so you need DP.'),
        Q('Coins [1, 3, 4], amount 6. How many coins does the greedy "largest coin first" use, and what is the optimum?', 'Greedy uses 3 coins, the optimum is 2',
          ['Both use 2 coins', 'Greedy uses 2 coins, the optimum is 2', 'Greedy uses 4 coins, the optimum is 3'],
          'Greedy: 4 + 1 + 1 = 3 coins. Best: 3 + 3 = 2 coins. Greedy is safe only for special coin systems.'),
        Q('A backtracking routine generates every subset of 5 distinct items by choosing include or exclude for each item. How many complete subsets (leaves) does it produce?',
          lambda: 2 ** 5, ['5', '120', '25'],
          'Two choices per item, five items: 2⁵ = {ans}. Permutations would be 5! = 120.'),
    ]


def s_calls():
    plain = 'calls = 0\ndef fib(n):\n    global calls\n    calls += 1\n    if n <= 1:\n        return n\n    return fib(n - 1) + fib(n - 2)'
    memo = ('calls = 0\nmemo = {}\ndef fib(n):\n    global calls\n    calls += 1\n    if n <= 1:\n        return n\n'
            '    if n in memo:\n        return memo[n]\n    memo[n] = fib(n - 1) + fib(n - 2)\n    return memo[n]')
    funA = 'calls = 0\ndef fun(n):\n    global calls\n    calls += 1\n    if n <= 1:\n        return 1\n    return fun(n // 2) + fun(n - 1)'
    funB = ('calls = 0\ndp = {}\ndef fun(n):\n    global calls\n    calls += 1\n    if n <= 1:\n        return 1\n'
            '    if n in dp:\n        return dp[n]\n    dp[n] = fun(n // 2) + fun(n - 1)\n    return dp[n]')
    rob = ('order = []\ndef rob(nums):\n    n = len(nums)\n    memo = [-1] * n\n    def dp(i):\n        if i >= n:\n            return 0\n'
           '        if memo[i] != -1:\n            return memo[i]\n        memo[i] = max(nums[i] + dp(i + 2), dp(i + 1))\n        order.append(i)\n        return memo[i]\n    return dp(0)')
    dbl = 'calls = 0\ndef f(n):\n    global calls\n    calls += 1\n    if n == 0:\n        return\n    f(n - 1)\n    f(n - 1)'

    def count(code, call):
        ns = {}
        exec(code, ns)
        exec(call, ns)
        return ns['calls']

    def diff5():
        return count(funA, 'fun(5)') - count(funB, 'fun(5)')

    def order():
        ns = {}
        exec(rob, ns)
        ns['rob']([1, 2, 3, 1, 5])
        return ' → '.join(map(str, ns['order']))
    return [
        Q('How many times is fib called in total (including the first call) when fib(5) runs?', lambda: count(plain, 'fib(5)'), ['5', '8', '9'],
          'calls(n) = 1 + calls(n−1) + calls(n−2), with calls(0) = calls(1) = 1: 1, 1, 3, 5, 9, {ans}.', plain.replace('calls = 0\n', '').replace('    global calls\n    calls += 1\n', '')),
        Q('With the memo, how many times is fib called in total (including calls answered from the memo) when fib(6) runs?', lambda: count(memo, 'fib(6)'), ['6', '7', '25'],
          'Each n from 6 down to 2 is computed once and makes two calls; the second call is a memo hit or a base case. Total {ans}, instead of 25 without the memo.',
          memo.replace('calls = 0\n', '').replace('    global calls\n    calls += 1\n', '')),
        Q('Code A is fun without a memo; Code B is the same function with a memo dictionary (calls answered from the memo still count). What is the difference in the total number of calls for fun(5)?',
          diff5, ['0', '7', '13'],
          'Count every call, including base cases and memo hits: A makes %d, B makes %d, a difference of {ans}.' % (count(funA, 'fun(5)'), count(funB, 'fun(5)')),
          funA.replace('calls = 0\n', '').replace('    global calls\n    calls += 1\n', '')),
        Q('For nums = [1, 2, 3, 1, 5], in what order are the memo entries filled (the order in which memo[i] is set)?', order,
          ['0 → 1 → 2 → 3 → 4', '0 → 2 → 4 → 1 → 3', '4 → 2 → 0 → 3 → 1'],
          'dp(0) first needs dp(2), which needs dp(4); dp(4) finishes first. Results are stored on the way back up: {ans}.',
          rob.replace('order = []\n', '').replace('        order.append(i)\n', '')),
        Q('How many times is f called in total when f(4) runs?', lambda: count(dbl, 'f(4)'), ['8', '16', '15'],
          'Each call makes two more until n = 0: 1 + 2 + 4 + 8 + 16 = {ans}. That is O(2ⁿ).', dbl.replace('calls = 0\n', '').replace('    global calls\n    calls += 1\n', '')),
        Q('With a memo, what is the time complexity of computing fib(n)?', 'O(n)', ['O(n²)', 'O(2ⁿ)', 'O(log n)'],
          'Each of the n values is computed once, and every computation does O(1) work besides its two calls.',
          memo.replace('calls = 0\n', '').replace('    global calls\n    calls += 1\n', '')),
    ]


def s_master():
    items = [(3, 4, 1, 1), (4, 2, 2, 0), (8, 2, 2, 0), (2, 2, 1, 1), (9, 3, 1, 0), (7, 2, 2, 0)]
    texts = ['T(n) = 3T(n/4) + n log n', 'T(n) = 4T(n/2) + n²', 'T(n) = 8T(n/2) + n²', 'T(n) = 2T(n/2) + n log n', 'T(n) = 9T(n/3) + n', 'T(n) = 7T(n/2) + n²']
    wrongs = [
        ['Θ(n)', 'Θ(n^(log_4 3))', 'Θ(n log² n)'],
        ['Θ(n²)', 'Θ(n³)', 'Θ(n log n)'],
        ['Θ(n²)', 'Θ(n² log n)', 'Θ(n³ log n)'],
        ['Θ(n log n)', 'Θ(n²)', 'Θ(n)'],
        ['Θ(n)', 'Θ(n log n)', 'Θ(n³)'],
        ['Θ(n²)', 'Θ(n² log n)', 'Θ(n³)'],
    ]
    whys = [
        'n^(log_4 3) ≈ n^0.79 grows slower than n log n, so the f(n) term wins: {ans}.',
        'n^(log_2 4) = n² matches f(n) = n², so every level costs the same and there are log n levels: {ans}.',
        'n^(log_2 8) = n³ grows faster than n², so the leaves win: {ans}.',
        'n^(log_2 2) = n matches f(n) up to a log factor, so one more log is added: {ans}.',
        'n^(log_3 9) = n² grows faster than n, so the leaves win: {ans}.',
        'n^(log_2 7) ≈ n^2.81 grows faster than n², so the leaves win: {ans} (Strassen).',
    ]
    return [Q('Using the Master Theorem, solve %s.' % t, (lambda a=a, b=b, k=k, p=p: master(a, b, k, p)), w, y)
            for (a, b, k, p), t, w, y in zip(items, texts, wrongs, whys)]


def s_cost():
    loop = 'def solve(n):\n    count = 0\n    for i in range(n):\n        j = 1\n        while j < n:\n            j *= 2\n            count += 1\n    return count'
    return [
        Q('Dijkstra’s algorithm picks the closest unvisited vertex by scanning a plain array instead of using a min-heap. With V vertices and E edges, its time complexity is',
          'O(V²)', ['O(E log V)', 'O(V + E)', 'O(V³)'],
          'Each of the V rounds scans all V vertices to find the minimum (V²); relaxing all edges adds only E.'),
        Q('What is the time complexity of Dijkstra’s algorithm with a binary min-heap (adjacency lists)?', 'O((V + E) log V)', ['O(V²)', 'O(V + E)', 'O(V · E)'],
          'Every edge can push one entry into the heap, and each push or pop costs O(log V).'),
        Q('What is the time complexity of BFS on a graph stored as adjacency lists?', 'O(V + E)', ['O(V²)', 'O(E log V)', 'O(V · E)'],
          'Each vertex is dequeued once and each adjacency list is scanned once.'),
        Q('What is the time complexity of Kahn’s algorithm for topological sort?', 'O(V + E)', ['O(V²)', 'O(V log V)', 'O(E log E)'],
          'Computing in-degrees reads every edge once; each vertex is dequeued once and each edge decremented once.'),
        Q('What is the time complexity of the bottom-up DP for the longest common subsequence of strings of lengths n and m?', 'O(n · m)',
          ['O(n + m)', 'O(2^(n + m))', 'O(n log m)'],
          'The table has (n + 1)(m + 1) cells and each cell is filled in O(1).'),
        Q('What is the time complexity of solve(n)?', 'O(n log n)', ['O(n)', 'O(n²)', 'O(log n)'],
          'The outer loop runs n times; the inner loop doubles j, so it runs about log₂ n times.', loop),
    ]


SLOT_FNS = [s_graph_basics, s_heap_basics, s_trace, s_quick_facts, s_bst_basics, s_traversal, s_dp_value, s_bst_op,
            s_heap_op, s_partition, s_graph_run, s_bt_greedy, s_calls, s_master, s_cost]

# ---------------------------------------------------------------- Section 2: 10 coding slots, 6 problems each (LeetCode, judge-checkable)
# (slot name, Newton level, [LeetCode ids for papers 1..6])
CODING_SLOTS = [
    ('Warm-up: one pass over an array', 1, [414, 121, 485, 26, 53, 268]),
    ('BST basics', 1, [700, 701, 938, 530, 98, 108]),
    ('Graph representation and degrees', 2, [1557, 997, 1791, 1971, 2374, 841]),
    ('Heaps', 2, [703, 1046, 215, 2558, 347, 1962]),
    ('BST and tree operations', 3, [235, 230, 450, 1382, 105, 538]),
    ('Topological sort and BFS', 3, [210, 207, 802, 1462, 994, 200]),
    ('2D DP on strings and grids', 3, [1143, 718, 72, 516, 583, 64]),
    ('Backtracking', 3, [46, 78, 39, 22, 131, 79]),
    ('Shortest paths', 4, [743, 1631, 1514, 787, 1976, 3123]),
    ('Hard DP', 5, [354, 673, 115, 1312, 123, 368]),
]
# verified against the LeetCode problem index (number, title, slug, difficulty)
LC = {
    414: ('Third Maximum Number', 'third-maximum-number', 'Easy'), 121: ('Best Time to Buy and Sell Stock', 'best-time-to-buy-and-sell-stock', 'Easy'),
    485: ('Max Consecutive Ones', 'max-consecutive-ones', 'Easy'), 26: ('Remove Duplicates from Sorted Array', 'remove-duplicates-from-sorted-array', 'Easy'),
    53: ('Maximum Subarray', 'maximum-subarray', 'Medium'), 268: ('Missing Number', 'missing-number', 'Easy'),
    700: ('Search in a Binary Search Tree', 'search-in-a-binary-search-tree', 'Easy'), 701: ('Insert into a Binary Search Tree', 'insert-into-a-binary-search-tree', 'Medium'),
    938: ('Range Sum of BST', 'range-sum-of-bst', 'Easy'), 530: ('Minimum Absolute Difference in BST', 'minimum-absolute-difference-in-bst', 'Easy'),
    98: ('Validate Binary Search Tree', 'validate-binary-search-tree', 'Medium'), 108: ('Convert Sorted Array to Binary Search Tree', 'convert-sorted-array-to-binary-search-tree', 'Easy'),
    1557: ('Minimum Number of Vertices to Reach All Nodes', 'minimum-number-of-vertices-to-reach-all-nodes', 'Medium'), 997: ('Find the Town Judge', 'find-the-town-judge', 'Easy'),
    1791: ('Find Center of Star Graph', 'find-center-of-star-graph', 'Easy'), 1971: ('Find if Path Exists in Graph', 'find-if-path-exists-in-graph', 'Easy'),
    2374: ('Node With Highest Edge Score', 'node-with-highest-edge-score', 'Medium'), 841: ('Keys and Rooms', 'keys-and-rooms', 'Medium'),
    703: ('Kth Largest Element in a Stream', 'kth-largest-element-in-a-stream', 'Easy'), 1046: ('Last Stone Weight', 'last-stone-weight', 'Easy'),
    215: ('Kth Largest Element in an Array', 'kth-largest-element-in-an-array', 'Medium'), 2558: ('Take Gifts From the Richest Pile', 'take-gifts-from-the-richest-pile', 'Easy'),
    347: ('Top K Frequent Elements', 'top-k-frequent-elements', 'Medium'), 1962: ('Remove Stones to Minimize the Total', 'remove-stones-to-minimize-the-total', 'Medium'),
    235: ('Lowest Common Ancestor of a Binary Search Tree', 'lowest-common-ancestor-of-a-binary-search-tree', 'Medium'), 230: ('Kth Smallest Element in a BST', 'kth-smallest-element-in-a-bst', 'Medium'),
    450: ('Delete Node in a BST', 'delete-node-in-a-bst', 'Medium'), 1382: ('Balance a Binary Search Tree', 'balance-a-binary-search-tree', 'Medium'),
    105: ('Construct Binary Tree from Preorder and Inorder Traversal', 'construct-binary-tree-from-preorder-and-inorder-traversal', 'Medium'),
    538: ('Convert BST to Greater Tree', 'convert-bst-to-greater-tree', 'Medium'),
    210: ('Course Schedule II', 'course-schedule-ii', 'Medium'), 207: ('Course Schedule', 'course-schedule', 'Medium'),
    802: ('Find Eventual Safe States', 'find-eventual-safe-states', 'Medium'), 1462: ('Course Schedule IV', 'course-schedule-iv', 'Medium'),
    994: ('Rotting Oranges', 'rotting-oranges', 'Medium'), 200: ('Number of Islands', 'number-of-islands', 'Medium'),
    1143: ('Longest Common Subsequence', 'longest-common-subsequence', 'Medium'), 718: ('Maximum Length of Repeated Subarray', 'maximum-length-of-repeated-subarray', 'Medium'),
    72: ('Edit Distance', 'edit-distance', 'Medium'), 516: ('Longest Palindromic Subsequence', 'longest-palindromic-subsequence', 'Medium'),
    583: ('Delete Operation for Two Strings', 'delete-operation-for-two-strings', 'Medium'), 64: ('Minimum Path Sum', 'minimum-path-sum', 'Medium'),
    46: ('Permutations', 'permutations', 'Medium'), 78: ('Subsets', 'subsets', 'Medium'), 39: ('Combination Sum', 'combination-sum', 'Medium'),
    22: ('Generate Parentheses', 'generate-parentheses', 'Medium'), 131: ('Palindrome Partitioning', 'palindrome-partitioning', 'Medium'), 79: ('Word Search', 'word-search', 'Medium'),
    743: ('Network Delay Time', 'network-delay-time', 'Medium'), 1631: ('Path With Minimum Effort', 'path-with-minimum-effort', 'Medium'),
    1514: ('Path with Maximum Probability', 'path-with-maximum-probability', 'Medium'), 787: ('Cheapest Flights Within K Stops', 'cheapest-flights-within-k-stops', 'Medium'),
    1976: ('Number of Ways to Arrive at Destination', 'number-of-ways-to-arrive-at-destination', 'Medium'), 3123: ('Find Edges in Shortest Paths', 'find-edges-in-shortest-paths', 'Hard'),
    354: ('Russian Doll Envelopes', 'russian-doll-envelopes', 'Hard'), 673: ('Number of Longest Increasing Subsequence', 'number-of-longest-increasing-subsequence', 'Medium'),
    115: ('Distinct Subsequences', 'distinct-subsequences', 'Hard'), 1312: ('Minimum Insertion Steps to Make a String Palindrome', 'minimum-insertion-steps-to-make-a-string-palindrome', 'Hard'),
    123: ('Best Time to Buy and Sell Stock III', 'best-time-to-buy-and-sell-stock-iii', 'Hard'), 368: ('Largest Divisible Subset', 'largest-divisible-subset', 'Medium'),
}
# family to read when the LeetCode problem is not itself one of the Newton questions on stops 20–25
FAMILY_FALLBACK = {
    414: None, 485: None, 26: None, 53: 'fam-greedy-6', 268: None, 530: 'fam-trees-3', 2374: 'fam-graph-7', 841: 'fam-graph-2',
    215: 'fam-trees-11', 2558: 'fam-trees-9', 347: 'fam-trees-10', 1962: 'fam-trees-9', 207: 'fam-graph-4', 200: 'fam-graph-3',
    1557: 'fam-graph-7', 997: 'fam-graph-7', 1791: 'fam-graph-7', 1971: 'fam-graph-2', 718: 'fam-dp-2', 39: 'fam-bt-2',
    743: 'fam-graph-6', 1514: 'fam-graph-6', 787: 'fam-graph-6', 1976: 'fam-graph-6', 3123: 'fam-graph-6',
}
STOP_OF = {'trees': 'ch20', 'bt': 'ch21', 'graph': 'ch22', 'dp': 'ch23', 'greedy': 'ch24', 'dp2': 'ch25'}


def _slug(t):
    return re.sub(r'[^a-z0-9]+', '-', t.lower()).strip('-')


def _families():
    fam, member = {}, {}
    for key, sid in STOP_OF.items():
        data = json.load(open(os.path.join(HERE, 'solved', 'fam_%s.json' % key), encoding='utf-8'))
        for f in data['families']:
            fam[f['id']] = (sid, f['title'])
            for m in f['members']:
                member[m['title']] = (sid, f['id'])
    return fam, member


def _coding():
    fam, member = _families()
    lcm = json.load(open(os.path.join(HERE, 'solved', 'lc_map.json'), encoding='utf-8'))
    links = json.load(open(os.path.join(HERE, 'solved', 'newton_links.json'), encoding='utf-8'))
    by_lc = {}
    for t, v in lcm['by_title'].items():
        if v['k'] == 's' and t in member:
            by_lc.setdefault(v['lc'], []).append(t)
    papers = [[] for _ in range(N_PAPERS)]
    for slot, lvl, ids in CODING_SLOTS:
        assert len(ids) == N_PAPERS and len(set(ids)) == N_PAPERS, slot
        for p, i in enumerate(ids):
            n, s, d = LC[i]
            item = {'slot': slot, 'lvl': lvl, 'lc': i, 'n': n, 'u': 'https://leetcode.com/problems/%s/' % s, 'd': d, 'newton': None, 'how': None}
            twins = by_lc.get(i, [])
            if twins:
                t = twins[0]
                sid, fid = member[t]
                item['newton'] = {'t': t, 'u': links[t]['url']}
                item['how'] = {'u': 'stops/%s.html#sol-%s' % (sid, _slug(t)), 't': fam[fid][1]}
            else:
                assert i in FAMILY_FALLBACK, ('no family for LeetCode', i)
                fid = FAMILY_FALLBACK[i]
                if fid:
                    item['how'] = {'u': 'stops/%s.html#%s' % (fam[fid][0], fid), 't': fam[fid][1]}
            papers[p].append(item)
    return papers


def _mcq():
    slots = [fn() for fn in SLOT_FNS]
    assert len(slots) == 15 and all(len(s) == N_PAPERS for s in slots), [len(s) for s in slots]
    papers = []
    for p in range(N_PAPERS):
        qs = []
        for i, s in enumerate(slots):
            q = dict(s[p])
            pos = (p * 3 + i * 5) % 4          # spread the correct letter over A–D
            o = list(q['wrongs'])
            o.insert(pos, q['ans'])
            qs.append({'slot': MCQ_SLOTS[i], 'q': q['q'], 'code': q['code'], 'o': o, 'a': pos, 'why': q['why']})
        papers.append(qs)
    return papers


def build():
    mcq, coding = _mcq(), _coding()
    return {
        'papers': [{'name': 'Mock End Sem %d' % (p + 1), 'mcq': mcq[p], 'coding': coding[p]} for p in range(N_PAPERS)],
        'marks': {'mcq': 2, 'coding': 7, 'minutes': 180},
        'real': {'mcq': 20, 'coding': 49},
    }


DATA = build()

if __name__ == '__main__':
    for P in DATA['papers']:
        print('=====', P['name'])
        for i, q in enumerate(P['mcq'], 1):
            print('Q%d [%s] %s -> %s' % (i, q['slot'], q['q'][:90], q['o'][q['a']]))
        for i, c in enumerate(P['coding'], 1):
            print('C%d L%d %s: %d %s | newton=%s | how=%s' % (i, c['lvl'], c['slot'], c['lc'], c['n'], c['newton'] and c['newton']['t'], c['how'] and c['how']['u']))
