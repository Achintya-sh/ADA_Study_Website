#!/usr/bin/env python3
"""Checks src/data/solved/graph.json: schema, coverage of the input titles,
and runs every entry's code against its worked example and random brute-force tests.
Run from the project root:  python3 tests/chk_solved_graph.py
"""
import json, os, random, re, sys, itertools

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
JSON_PATH = os.path.join(ROOT, 'src', 'data', 'solved', 'graph.json')
INPUT_PATH = '/private/tmp/claude-502/s/009228887964/scratchpad/grp_graph.json'
INF = float('inf')
random.seed(12345)
FAILS = []


def fail(msg):
    FAILS.append(msg)
    print('FAIL:', msg)


def check(cond, msg):
    if not cond:
        fail(msg)
    return cond

# ------------------------------------------------------------------ helpers
def fw(n, dist_edges, directed=False):
    """Floyd-Warshall. dist_edges: (u, v, w). Returns matrix (INF = no path, d[i][i] = 0)."""
    d = [[INF] * n for _ in range(n)]
    for i in range(n):
        d[i][i] = 0
    for u, v, w in dist_edges:
        d[u][v] = min(d[u][v], w)
        if not directed:
            d[v][u] = min(d[v][u], w)
    for k in range(n):
        for i in range(n):
            for j in range(n):
                if d[i][k] + d[k][j] < d[i][j]:
                    d[i][j] = d[i][k] + d[k][j]
    return d


def hops(n, edges, directed=False):
    return fw(n, [(u, v, 1) for u, v in edges], directed)


def rand_edges(n, p, directed=False):
    es = []
    for u in range(n):
        for v in range(n):
            if u == v:
                continue
            if not directed and u > v:
                continue
            if random.random() < p:
                es.append((u, v) if (directed or random.random() < .5) else (v, u))
    random.shuffle(es)
    return es


def components(n, edges):
    d = hops(n, edges)
    seen, comps = set(), []
    for s in range(n):
        if s in seen:
            continue
        c = [v for v in range(n) if d[s][v] < INF]
        seen |= set(c)
        comps.append(c)
    return comps


def rand_dag(n, p, weighted=False):
    perm = list(range(n))
    random.shuffle(perm)
    es = []
    for i in range(n):
        for j in range(i + 1, n):
            if random.random() < p:
                es.append((perm[i], perm[j], random.randint(0, 9)) if weighted else (perm[i], perm[j]))
    random.shuffle(es)
    return es


def relax_grid(A, cost_start=True):
    """Brute force min cost to every cell (4-neighbour, cost of entered cell) by repeated relaxation."""
    N, M = len(A), len(A[0])
    d = [[INF] * M for _ in range(N)]
    d[0][0] = A[0][0]
    changed = True
    while changed:
        changed = False
        for r in range(N):
            for c in range(M):
                for nr, nc in ((r+1, c), (r-1, c), (r, c+1), (r, c-1)):
                    if 0 <= nr < N and 0 <= nc < M and d[r][c] + A[nr][nc] < d[nr][nc]:
                        d[nr][nc] = d[r][c] + A[nr][nc]
                        changed = True
    return d

# ------------------------------------------------------------------ per-entry tests
# each takes ns (namespace with the exec'd code)
T = {}


def test(title):
    def deco(f):
        T[title] = f
        return f
    return deco


@test('BFS (single source)')
def _(ns):
    f = ns['bfsOfGraph']
    check(f(5, [(0, 2), (0, 3), (0, 1), (2, 4)], 2) == [2, 0, 4, 3, 1], 'BFS example')
    for _ in range(100):
        n = random.randint(1, 8)
        es = rand_edges(n, .3)
        src = random.randrange(n)
        adj = [[] for _ in range(n)]
        for u, v in es:
            adj[u].append(v); adj[v].append(u)
        seen, q, ref = {src}, [src], []
        while q:
            u = q.pop(0); ref.append(u)
            for v in adj[u]:
                if v not in seen:
                    seen.add(v); q.append(v)
        check(f(n, es, src) == ref, 'BFS random %r %r %r' % (n, es, src))


@test('Shortest Path in Unweighted Graph')
def _(ns):
    f = ns['shortest_dist']
    check(f(5, [(1, 2), (1, 3), (2, 4), (3, 4), (4, 5)], 1, 5) == 3, 'sp ex1')
    check(f(5, [], 1, 5) == -1, 'sp ex2')
    check(f(4, [(1, 2), (3, 4)], 1, 4) == -1, 'sp ex3')
    for _ in range(100):
        n = random.randint(2, 8)
        es = [(u + 1, v + 1) for u, v in rand_edges(n, .25)]
        S, E = random.randint(1, n), random.randint(1, n)
        d = hops(n, [(u - 1, v - 1) for u, v in es])[S - 1][E - 1]
        check(f(n, es, S, E) == (-1 if d == INF else d), 'sp random %r' % ((n, es, S, E),))


@test('Node at Distance K')
def _(ns):
    f = ns['nodes_at_distance']
    check(f(1, [], 0, 1) == [1], 'nk ex1')
    check(f(6, [(1, 2), (1, 3), (2, 4), (2, 5), (3, 6), (5, 6)], 2, 1) == [4, 5, 6], 'nk ex2')
    check(f(4, [(1, 2), (2, 3), (1, 3)], 2, 1) == [-1], 'nk ex3')
    for _ in range(100):
        n = random.randint(1, 8)
        es = [(u + 1, v + 1) for u, v in rand_edges(n, .25)]
        K, S = random.randint(0, n), random.randint(1, n)
        d = hops(n, [(u - 1, v - 1) for u, v in es])
        exp = [v + 1 for v in range(n) if d[S - 1][v] == K] or [-1]
        check(f(n, es, K, S) == exp, 'nk random %r' % ((n, es, K, S),))


@test('Equidistant Nodes in Graph')
def _(ns):
    f = ns['equidistant']
    check(f(5, [(1, 2), (1, 3), (2, 3), (3, 4), (4, 5)], 1, 2) == [3, 4, 5], 'eq ex')
    for _ in range(100):
        n = random.randint(1, 8)
        es = [(u + 1, v + 1) for u, v in rand_edges(n, .2)]
        A, B = random.randint(1, n), random.randint(1, n)
        d = hops(n, [(u - 1, v - 1) for u, v in es])
        exp = [v + 1 for v in range(n) if d[A-1][v] < INF and d[A-1][v] == d[B-1][v]] or [-1]
        check(f(n, es, A, B) == exp, 'eq random %r' % ((n, es, A, B),))


@test('Shortest Path In Binary Matrix')
def _(ns):
    f = ns['shortestPathBinaryMatrix']
    check(f([[0, 1], [1, 0]]) == 2, 'bm ex1')
    check(f([[1, 0, 0], [1, 1, 0], [1, 1, 0]]) == -1, 'bm ex2')
    check(f([[0]]) == 1, 'bm 1x1')
    for _ in range(100):
        n = random.randint(1, 5)
        g = [[1 if random.random() < .3 else 0 for _ in range(n)] for _ in range(n)]
        es = []
        for r in range(n):
            for c in range(n):
                if g[r][c]:
                    continue
                for dr in (-1, 0, 1):
                    for dc in (-1, 0, 1):
                        nr, nc = r + dr, c + dc
                        if (dr or dc) and 0 <= nr < n and 0 <= nc < n and not g[nr][nc]:
                            es.append((r * n + c, nr * n + nc, 1))
        d = fw(n * n, es, True)[0][n * n - 1]
        exp = -1 if (g[0][0] or g[-1][-1] or d == INF) else d + 1
        check(f([row[:] for row in g]) == exp, 'bm random %r' % (g,))


@test('Spread of Infection')
def _(ns):
    f = ns['spread_time']
    check(f(5, [(1, 2), (1, 3), (4, 5)], [1, 2]) == -1, 'inf ex1')
    check(f(6, [(1, 6), (1, 2), (2, 3), (3, 4), (4, 5), (5, 6)], [1, 6]) == 2, 'inf ex2')
    for _ in range(100):
        n = random.randint(1, 8)
        es = [(u + 1, v + 1) for u, v in rand_edges(n, .3)]
        K = random.randint(1, n)
        src = random.sample(range(1, n + 1), K)
        d = hops(n, [(u - 1, v - 1) for u, v in es])
        best = [min(d[s - 1][v] for s in src) for v in range(n)]
        exp = -1 if INF in best else max(best)
        check(f(n, es, src) == exp, 'inf random %r' % ((n, es, src),))


@test('DFS of Graph')
def _(ns):
    f = ns['dfsOfGraph']
    check(f(5, [(0, 2), (0, 3), (0, 1), (2, 4)]) == [0, 2, 4, 3, 1], 'dfs ex')
    sys.setrecursionlimit(10000)
    for _ in range(100):
        n = random.randint(1, 9)
        es = rand_edges(n, .3)
        adj = [[] for _ in range(n)]
        for u, v in es:
            adj[u].append(v); adj[v].append(u)
        seen, ref = set(), []

        def rec(u):
            seen.add(u); ref.append(u)
            for v in adj[u]:
                if v not in seen:
                    rec(v)
        rec(0)
        check(f(n, es) == ref, 'dfs random %r' % ((n, es),))
    # long path: must not hit recursion limits
    n = 50000
    path = [(i, i + 1) for i in range(n - 1)]
    check(f(n, path) == list(range(n)), 'dfs long path')


@test('Count connected components')
def _(ns):
    f = ns['count_components']
    check(f(5, [(0, 1), (2, 1), (3, 4)]) == 2, 'cc ex1')
    check(f(7, [(0, 1), (6, 0), (2, 4), (2, 3), (3, 4)]) == 3, 'cc ex2')
    check(f(7, [(0, 1), (2, 3), (3, 4), (5, 6)]) == 3, 'cc ex3')
    check(f(6, [(1, 2), (2, 3), (1, 3), (4, 5)], 1) == 3, 'cc partial ex1')
    check(f(4, [], 1) == 4, 'cc partial ex2')
    check(f(6, [(1, 4), (4, 2), (2, 6), (6, 3), (3, 5)], 1) == 1, 'cc partial ex3')
    for _ in range(100):
        n = random.randint(1, 9)
        es = rand_edges(n, .2)
        exp = len(components(n, es))
        check(f(n, es) == exp, 'cc random %r' % ((n, es),))
        check(f(n, [(u + 1, v + 1) for u, v in es], 1) == exp, 'cc random 1-indexed')


@test('All connected components')
def _(ns):
    f = ns['connectedComponents']
    check(f(7, [(0, 1), (2, 3), (3, 4), (5, 6)]) == [[0, 1], [2, 3, 4], [5, 6]], 'acc ex')
    for _ in range(100):
        n = random.randint(1, 9)
        es = rand_edges(n, .2)
        got = f(n, es)
        norm = sorted(sorted(c) for c in got)
        exp = sorted(sorted(c) for c in components(n, es))
        check(norm == exp, 'acc random %r' % ((n, es),))


@test('Largest Size of Connected Component')
def _(ns):
    f = ns['largest_component']
    check(f(5, [(1, 2), (2, 3), (3, 4), (4, 1)]) == 4, 'lc ex1a')
    check(f(3, [(1, 2)]) == 2, 'lc ex1b')
    check(f(6, [(1, 2), (3, 4), (5, 6)]) == 2, 'lc ex2')
    check(f(4, []) == 1, 'lc no edges')
    for _ in range(100):
        n = random.randint(1, 9)
        es = rand_edges(n, .2)
        exp = max(len(c) for c in components(n, es))
        check(f(n, [(u + 1, v + 1) for u, v in es]) == exp, 'lc random %r' % ((n, es),))


@test('Mike the Traveller')
def _(ns):
    f = ns['can_reach']
    check(f(5, [(1, 2), (2, 3), (3, 4), (4, 5)], 1, 5) == 'YES', 'mike ex1')
    check(f(5, [(1, 2), (2, 3), (4, 5)], 1, 5) == 'NO', 'mike ex2')
    check(f(3, [], 2, 2) == 'YES', 'mike A==B')
    for _ in range(100):
        n = random.randint(1, 8)
        es = [(u + 1, v + 1) for u, v in rand_edges(n, .2)]
        A, B = random.randint(1, n), random.randint(1, n)
        d = hops(n, [(u - 1, v - 1) for u, v in es])
        check(f(n, es, A, B) == ('YES' if d[A-1][B-1] < INF else 'NO'), 'mike random')


def island_labels(g):
    n, m = len(g), len(g[0])
    lab = [[r * m + c if g[r][c] else None for c in range(m)] for r in range(n)]
    ch = True
    while ch:
        ch = False
        for r in range(n):
            for c in range(m):
                if lab[r][c] is None:
                    continue
                for nr, nc in ((r+1, c), (r-1, c), (r, c+1), (r, c-1)):
                    if 0 <= nr < n and 0 <= nc < m and lab[nr][nc] is not None and lab[nr][nc] < lab[r][c]:
                        lab[r][c] = lab[nr][nc]; ch = True
    return lab


@test('Number of Islands (DFS)')
def _(ns):
    f = ns['numIslands']
    g = [[1, 1, 0, 0, 0], [1, 1, 0, 0, 0], [0, 0, 1, 0, 0], [0, 0, 0, 1, 1]]
    check(f([r[:] for r in g], 4, 5) == 3, 'isl ex')
    for _ in range(100):
        n, m = random.randint(1, 5), random.randint(1, 5)
        g = [[1 if random.random() < .5 else 0 for _ in range(m)] for _ in range(n)]
        lab = island_labels(g)
        exp = len({x for row in lab for x in row if x is not None})
        check(f([r[:] for r in g], n, m) == exp, 'isl random %r' % (g,))
    big = [[1] * 100 for _ in range(100)]
    check(f(big, 100, 100) == 1, 'isl big')


@test('Region Fill')
def _(ns):
    f = ns['floodFill']
    img = [[1, 1, 1], [1, 1, 0], [1, 0, 1]]
    check(f([r[:] for r in img], 1, 1, 2) == [[2, 2, 2], [2, 2, 0], [2, 0, 1]], 'ff ex')
    check(f([[1, 1], [1, 1]], 0, 0, 1) == [[1, 1], [1, 1]], 'ff same colour')
    for _ in range(100):
        M, N = random.randint(1, 5), random.randint(1, 5)
        g = [[random.randint(0, 2) for _ in range(N)] for _ in range(M)]
        sr, sc, col = random.randrange(M), random.randrange(N), random.randint(0, 3)
        C = g[sr][sc]
        ref = [r[:] for r in g]
        if C != col:
            def rec(r, c):
                if 0 <= r < M and 0 <= c < N and ref[r][c] == C:
                    ref[r][c] = col
                    rec(r+1, c); rec(r-1, c); rec(r, c+1); rec(r, c-1)
            rec(sr, sc)
        check(f([r[:] for r in g], sr, sc, col) == ref, 'ff random %r' % ((g, sr, sc, col),))


@test('Surrounded Regions')
def _(ns):
    f = ns['capture']
    check(f(['XXXX', 'XOOX', 'XXOX', 'XOXX']) == ['XXXX', 'XXXX', 'XXXX', 'XOXX'], 'sr ex')
    for _ in range(100):
        M, N = random.randint(1, 6), random.randint(1, 6)
        b = [''.join(random.choice('XO') for _ in range(N)) for _ in range(M)]
        safe = {(r, c) for r in range(M) for c in range(N)
                if b[r][c] == 'O' and (r in (0, M-1) or c in (0, N-1))}
        ch = True
        while ch:
            ch = False
            for r in range(M):
                for c in range(N):
                    if b[r][c] == 'O' and (r, c) not in safe and any(
                            (nr, nc) in safe for nr, nc in ((r+1, c), (r-1, c), (r, c+1), (r, c-1))):
                        safe.add((r, c)); ch = True
        exp = [''.join('O' if (r, c) in safe else 'X' for c in range(N)) for r in range(M)]
        check(f(b) == exp, 'sr random %r' % (b,))


@test('Detect cycle in an undirected graph')
def _(ns):
    f = ns['isCyclic']
    check(f(4, [(0, 1), (1, 2), (2, 3), (3, 0), (0, 2)]) is True, 'uc ex1')
    check(f(4, [(0, 1), (1, 2), (2, 3)]) is False, 'uc ex2')
    for _ in range(100):
        n = random.randint(1, 8)
        es = rand_edges(n, .2)
        exp = len(es) > n - len(components(n, es))
        check(f(n, es) == exp, 'uc random %r' % ((n, es),))


@test('Detect cycle in a directed graph')
def _(ns):
    f = ns['isCyclic']
    check(f(4, [(0, 1), (1, 2), (2, 3), (3, 0), (0, 2)]) is True, 'dc ex1')
    check(f(4, [(0, 1), (1, 2), (2, 3), (0, 3)]) is False, 'dc ex2')
    check(f(2, [(1, 1)]) is True, 'dc self loop')
    for _ in range(100):
        n = random.randint(1, 7)
        es = rand_edges(n, .2, True)
        if random.random() < .2:
            es.append((random.randrange(n), random.randrange(n)))
        d = hops(n, es, True)
        # d[i][i] is 0 for the trivial path; detect real cycles through an edge
        cyc = any(d[v][u] < INF for u, v in es)
        check(f(n, es) == cyc, 'dc random %r' % ((n, es),))


@test('Course Schedule II')
def _(ns):
    f = ns['findOrder']
    check(f(2, [[1, 0]]) == [0, 1], 'cs2 ex1')
    check(f(4, [[1, 0], [2, 0], [3, 1], [3, 2]]) == [0, 1, 2, 3], 'cs2 ex2')
    check(f(2, [[0, 1], [1, 0]]) == [], 'cs2 cycle')
    for _ in range(100):
        n = random.randint(1, 7)
        es = rand_edges(n, .25, True)
        es = [(a, b) for a, b in es if not (b, a) in es or a < b]
        pairs = [[a, b] for a, b in es]           # take b before a
        d = hops(n, [(b, a) for a, b in pairs], True)
        cyc = any(d[a][b] < INF for a, b in pairs)
        got = f(n, [p[:] for p in pairs])
        if cyc:
            check(got == [], 'cs2 cycle random %r' % ((n, pairs),))
        else:
            ok = sorted(got) == list(range(n)) and all(got.index(b) < got.index(a) for a, b in pairs)
            check(ok, 'cs2 random %r -> %r' % ((n, pairs), got))


@test('Find Eventual Safe States')
def _(ns):
    f = ns['eventualSafeNodes']

    def build(n, es):
        g = [[] for _ in range(n)]
        for u, v in es:
            g[u].append(v)
        return g
    es1 = [(0, 1), (0, 2), (1, 2), (1, 3), (2, 5), (3, 0), (4, 5)]
    check(f(7, build(7, es1)) == [2, 4, 5, 6], 'safe ex1')
    es2 = [(0, 1), (0, 2), (0, 3), (0, 4), (1, 1), (1, 2), (2, 3), (2, 4), (3, 0), (3, 4)]
    check(f(5, build(5, es2)) == [4], 'safe ex2')
    for _ in range(100):
        n = random.randint(1, 7)
        es = rand_edges(n, .2, True)
        for _ in range(random.randint(0, 2)):
            es.append((random.randrange(n), random.randrange(n)))   # maybe self loops / duplicates
        d = hops(n, es, True)
        oncycle = [any(d[v][u] < INF for u, v in es if u == x) for x in range(n)]
        exp = [v for v in range(n) if not any(d[v][x] < INF and oncycle[x] for x in range(n))]
        check(f(n, build(n, es)) == exp, 'safe random %r' % ((n, es),))


@test('Course Schedule IV')
def _(ns):
    f = ns['checkIfPrerequisite']
    check(f(2, [[1, 0]], [[0, 1], [1, 0]]) == [False, True], 'cs4 ex1')
    check(f(2, [], [[1, 0], [0, 1]]) == [False, False], 'cs4 ex2')
    check(f(3, [[1, 2], [1, 0], [2, 0]], [[1, 0], [1, 2]]) == [True, True], 'cs4 ex3')
    for _ in range(100):
        n = random.randint(2, 8)
        es = rand_dag(n, .25)
        qs = [[a, b] for a in range(n) for b in range(n) if a != b]
        adj = [[] for _ in range(n)]
        for a, b in es:
            adj[a].append(b)
        def reach(a, b):
            st, seen = [a], {a}
            while st:
                u = st.pop()
                if u == b:
                    return True
                for v in adj[u]:
                    if v not in seen:
                        seen.add(v); st.append(v)
            return False
        check(f(n, [list(e) for e in es], qs) == [reach(a, b) for a, b in qs], 'cs4 random %r' % ((n, es),))


@test('Shortest path in Directed Acyclic Graph')
def _(ns):
    f = ns['shortestPath']
    check(f(4, 2, [[0, 1, 2], [0, 2, 1]]) == [0, 2, 1, -1], 'dag ex1')
    e2 = [[0, 1, 2], [0, 4, 1], [4, 5, 4], [4, 2, 2], [1, 2, 3], [2, 3, 6], [5, 3, 1]]
    check(f(6, 7, e2) == [0, 2, 3, 6, 1, 5], 'dag ex2')
    for _ in range(100):
        n = random.randint(1, 8)
        es = [list(e) for e in rand_dag(n, .3, True)]
        # Bellman-Ford brute force
        dist = [INF] * n
        dist[0] = 0
        for _ in range(n):
            for u, v, w in es:
                if dist[u] + w < dist[v]:
                    dist[v] = dist[u] + w
        exp = [-1 if x == INF else x for x in dist]
        check(f(n, len(es), [e[:] for e in es]) == exp, 'dag random %r' % ((n, es),))


@test('Alien Dictionary')
def _(ns):
    f = ns['alienOrder']
    check(f(['wrt', 'wrf', 'er', 'ett', 'rftt']) == 'wertf', 'alien ex')
    check(f(['abc', 'ab']) == '', 'alien prefix')
    check(f(['z', 'x', 'z']) == '', 'alien cycle')
    check(f(['z', 'x']) in ('zx',), 'alien small')

    def sorted_ok(words, order):
        pos = {c: i for i, c in enumerate(order)}
        key = lambda w: [pos[c] for c in w]
        return all(key(a) <= key(b) for a, b in zip(words, words[1:]))
    for _ in range(100):
        alpha = 'abcd'
        if random.random() < .6:        # words truly sorted under a random order
            perm = random.sample(alpha, len(alpha))
            pos = {c: i for i, c in enumerate(perm)}
            ws = [''.join(random.choice(alpha) for _ in range(random.randint(1, 3))) for _ in range(random.randint(1, 5))]
            ws.sort(key=lambda w: [pos[c] for c in w])
        else:
            ws = [''.join(random.choice(alpha) for _ in range(random.randint(1, 3))) for _ in range(random.randint(1, 4))]
        letters = sorted({c for w in ws for c in w})
        possible = any(sorted_ok(ws, p) for p in itertools.permutations(letters))
        got = f(ws[:])
        if possible:
            check(sorted(got) == letters and sorted_ok(ws, got), 'alien random possible %r -> %r' % (ws, got))
        else:
            check(got == '', 'alien random impossible %r -> %r' % (ws, got))


@test("Dijkstra's Algorithm")
def _(ns):
    f = ns['shortestPaths']
    e = [[0, 1, 4], [0, 2, 2], [1, 2, 5], [1, 3, 10], [2, 3, 3]]
    check(f(4, 0, e) == [0, 4, 2, 5], 'dij ex')
    for _ in range(100):
        n = random.randint(1, 8)
        es = [[u, v, random.randint(0, 9)] for u, v in rand_edges(n, .3)]
        src = random.randrange(n)
        d = fw(n, es)[src]
        exp = [-1 if x == INF else x for x in d]
        check(f(n, src, [e[:] for e in es]) == exp, 'dij random %r' % ((n, src, es),))


@test('Min Cost Path')
def _(ns):
    f = ns['min_cost']
    A = [[9, 4, 9, 9], [6, 7, 6, 4], [8, 3, 3, 7], [7, 4, 9, 10]]
    check(f(A) == 43, 'mcp ex')
    check(f([[1, 9], [1, 1]]) == 3, 'mcp worked example')
    check(f([[5]]) == 5, 'mcp 1x1')
    for _ in range(100):
        n = random.randint(1, 5)
        A = [[random.randint(1, 9) for _ in range(n)] for _ in range(n)]
        check(f(A) == relax_grid(A)[n - 1][n - 1], 'mcp random %r' % (A,))


@test('Print Unique Shortest Path Grid')
def _(ns):
    f = ns['unique_path']
    A = [[1, 5, 5], [1, 1, 5], [5, 1, 1]]
    check(f(A) == [(1, 1), (2, 1), (2, 2), (3, 2), (3, 3)], 'upg ex')
    check(f([[7]]) == [(1, 1)], 'upg 1x1')
    for _ in range(100):
        N, M = random.randint(1, 5), random.randint(1, 5)
        A = [[random.randint(0, 9) for _ in range(M)] for _ in range(N)]
        p = f(A)
        best = relax_grid(A)[N - 1][M - 1]
        ok = p[0] == (1, 1) and p[-1] == (N, M) and len(set(p)) == len(p)
        ok = ok and all(abs(a[0] - b[0]) + abs(a[1] - b[1]) == 1 for a, b in zip(p, p[1:]))
        ok = ok and sum(A[r - 1][c - 1] for r, c in p) == best
        check(ok, 'upg random %r -> %r' % (A, p))


@test('Find the Shortest Route')
def _(ns):
    f = ns['dijkstra']
    e = [[0, 1, 2], [0, 2, 4], [1, 2, 1], [1, 3, 7], [2, 4, 3], [3, 4, 1]]
    check(f(5, [x[:] for x in e]) == [0, 1, 2, 4], 'route ex')
    check(f(1, []) == [0], 'route n=1')
    check(f(3, [[0, 1, 1]]) == [-1], 'route none')
    for _ in range(100):
        n = random.randint(1, 8)
        es = [[u, v, random.randint(1, 9)] for u, v in rand_edges(n, .3)]
        d = fw(n, es)
        p = f(n, [x[:] for x in es])
        if d[0][n - 1] == INF:
            check(p == [-1], 'route random none %r' % ((n, es),))
        else:
            w = {}
            for u, v, c in es:
                w[(u, v)] = c; w[(v, u)] = c
            ok = p[0] == 0 and p[-1] == n - 1 and all((a, b) in w for a, b in zip(p, p[1:]))
            ok = ok and sum(w[(a, b)] for a, b in zip(p, p[1:])) == d[0][n - 1]
            check(ok, 'route random %r -> %r' % ((n, es), p))


@test('Edge List to Adjacency List')
def _(ns):
    L, Mx = ns['convertToAdjList'], ns['convertToAdjMatrix']
    k4 = [(0, 1), (1, 2), (2, 3), (3, 0), (0, 2), (1, 3)]
    check(L(4, k4) == [[1, 2, 3], [0, 2, 3], [0, 1, 3], [0, 1, 2]], 'el->al K4')
    check(Mx(4, k4) == [[0, 1, 1, 1], [1, 0, 1, 1], [1, 1, 0, 1], [1, 1, 1, 0]], 'el->am K4')
    tri = [(0, 1), (0, 2), (1, 2)]
    check(L(3, tri) == [[1, 2], [0, 2], [0, 1]], 'triangle list')
    check(Mx(3, tri) == [[0, 1, 1], [1, 0, 1], [1, 1, 0]], 'triangle matrix')
    for _ in range(100):
        n = random.randint(1, 8)
        es = rand_edges(n, .3)
        exp_m = [[1 if ((i, j) in es or (j, i) in es) else 0 for j in range(n)] for i in range(n)]
        exp_l = [[j for j in range(n) if exp_m[i][j]] for i in range(n)]
        check(Mx(n, es) == exp_m, 'el->am random')
        check(L(n, es) == exp_l, 'el->al random')


@test('Adjacency Matrix to Adjacency List')
def _(ns):
    ML, LM = ns['matrixToList'], ns['listToMatrix']
    m = [[0, 1, 1], [1, 0, 0], [1, 0, 0]]
    check(ML(3, m) == [[1, 2], [0], [0]], 'am->al ex')
    check(LM(3, [[1, 2], [0], [0]]) == m, 'al->am ex')
    for _ in range(100):
        n = random.randint(1, 8)
        es = rand_edges(n, .3)
        mat = [[1 if ((i, j) in es or (j, i) in es) else 0 for j in range(n)] for i in range(n)]
        lst = ML(n, mat)
        check(lst == [[j for j in range(n) if mat[i][j]] for i in range(n)], 'am->al random')
        check(LM(n, lst) == mat, 'round trip')


@test('Absolute degree max')
def _(ns):
    mx, sm = ns['maxAbsoluteDegreeDiff'], ns['sumOfAbsoluteDegreeDiff']
    e = [(0, 1), (0, 2), (1, 2), (2, 3)]
    check(mx(4, e) == 2, 'deg max ex')
    check(sm(4, e) == 4, 'deg sum ex')
    check(mx(3, []) == 0 and sm(3, []) == 0, 'deg empty')
    for _ in range(100):
        n = random.randint(1, 8)
        es = rand_edges(n, .3, True)
        ind = [sum(1 for u, v in es if v == x) for x in range(n)]
        out = [sum(1 for u, v in es if u == x) for x in range(n)]
        diffs = [abs(ind[x] - out[x]) for x in range(n)]
        check(mx(n, es) == max(diffs), 'deg max random')
        check(sm(n, es) == sum(diffs), 'deg sum random')


@test('Chakravyuh (Partial)')
def _(ns):
    f = ns['chakravyuh']
    check(f([1, 4, 5, 0, 3, 4]) == [4, 4, 6, 4, 4, 5], 'ch ex1')
    check(f([4, 3, -1, 2, 1]) == [5, 3, 1, 2, 4], 'ch ex2')
    check(f([1, 2, 0, 0, -1, 4, 5, 6, 3]) == [3, 3, 3, 4, 1, 2, 3, 4, 5], 'ch ex3')
    check(f([2, 0, 4, 4, 1, 3, 0, 8, 9, 8, 1, 12, -1]) == [4, 4, 4, 5, 4, 6, 5, 3, 2, 2, 5, 2, 1], 'ch ex4')
    for _ in range(100):
        n = random.randint(1, 10)
        a = []
        for i in range(n):
            opts = [-1] + [j for j in range(n) if j != i]
            a.append(random.choice(opts))
        exp = []
        for s in range(n):
            seen, v = set(), s
            while v != -1 and v not in seen:
                seen.add(v); v = a[v]
            exp.append(len(seen))
        check(f(a[:]) == exp, 'ch random %r' % (a,))
    n = 100000
    a = list(range(1, n)) + [-1]
    got = f(a)
    check(got[0] == n and got[-1] == 1, 'ch long chain')
    a = list(range(1, n)) + [0]
    check(f(a) == [n] * n, 'ch long cycle')

# ------------------------------------------------------------------ driver
def main():
    if not os.path.exists(JSON_PATH):
        print('missing', JSON_PATH)
        sys.exit(1)
    data = json.load(open(JSON_PATH, encoding='utf-8'))
    secs = data.get('sections')
    check(isinstance(secs, list) and secs, 'sections must be a non-empty list')
    html_re = re.compile(r'</?[A-Za-z][^>]*>')
    text_fields = ('title', 'src', 'spot', 'idea', 'example', 'trap')
    all_covers, mains = [], []
    for si, s in enumerate(secs, 1):
        check(set(s) == {'id', 'title', 'big_idea', 'questions'}, 'section keys %r' % list(s))
        check(s.get('id') == 'sq-graph-%d' % si, 'section id %r' % s.get('id'))
        check(isinstance(s.get('big_idea'), str) and s['big_idea'].strip(), 'big_idea missing')
        check(not html_re.search(s.get('big_idea', '')) and not html_re.search(s.get('title', '')), 'html in section text')
        for q in s['questions']:
            keys = {'title', 'covers', 'src', 'spot', 'idea', 'code', 'example', 'trap'}
            check(set(q) == keys, 'entry keys %r' % q.get('title'))
            t = q['title']
            mains.append(t)
            check(isinstance(q['covers'], list) and t in q['covers'], 'covers must include main title: ' + t)
            all_covers += q['covers']
            for k in text_fields:
                v = q[k]
                check(isinstance(v, str) and v.strip(), '%s: empty %s' % (t, k))
                check(not html_re.search(v), '%s: html tag in %s' % (t, k))
                check(not re.search(r'&[a-z]+;|&#\d+;', v), '%s: html entity in %s' % (t, k))
                check(not v.lstrip().startswith('#'), '%s: markdown heading in %s' % (t, k))
            code = q['code']
            check('```' not in code, t + ': code fence')
            check(len(code.splitlines()) <= 30, '%s: code has %d lines (>30)' % (t, len(code.splitlines())))
            check(re.search(r'\*\*[^*]+\*\*[^*]*$', q['example']) is not None, t + ': example must end with a bold answer')
            check(q['spot'].lstrip().startswith(('“', '"')), t + ': spot should start with the quoted clue words')
    # coverage vs input
    check(len(all_covers) == len(set(all_covers)), 'a title appears in more than one covers list: %r' %
          [t for t in set(all_covers) if all_covers.count(t) > 1])
    if os.path.exists(INPUT_PATH):
        want = {q['title'] for q in json.load(open(INPUT_PATH, encoding='utf-8'))}
        check(set(all_covers) == want, 'covers mismatch: missing=%r extra=%r' %
              (sorted(want - set(all_covers)), sorted(set(all_covers) - want)))
    else:
        print('NOTE: input file missing; skipped coverage check')
    # code tests
    for s in secs:
        for q in s['questions']:
            t = q['title']
            if t not in T:
                fail('no test registered for entry: ' + t)
                continue
            ns = {}
            try:
                exec(compile(q['code'], '<%s>' % t, 'exec'), ns)
                T[t](ns)
            except Exception as e:      # noqa
                import traceback
                traceback.print_exc()
                fail('%s raised %s: %s' % (t, type(e).__name__, e))
    for t in T:
        if t not in mains:
            fail('test for unknown entry: ' + t)
    if FAILS:
        print('%d failure(s)' % len(FAILS))
        sys.exit(1)
    print('SOLVED GRAPH CHECKS PASSED')


if __name__ == '__main__':
    main()
