#!/usr/bin/env python3
"""Checks src/data/solved/fam_graph.json: schema, coverage, and the templates against brute force.
Run from the project root:  python3 tests/chk_fam_graph.py"""
import json, os, random, re, sys, itertools

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FAM = os.path.join(ROOT, 'src', 'data', 'solved', 'fam_graph.json')
GRP = '/private/tmp/claude-502/s/009228887964/scratchpad/grp_graph.json'
fails = []

def check(cond, msg):
    if not cond:
        fails.append(msg)
        print('FAIL:', msg)

# ---------------------------------------------------------------- (a) schema
data = json.load(open(FAM, encoding='utf-8'))
fams = data.get('families')
check(isinstance(fams, list) and 6 <= len(fams) <= 9, 'family count must be 6-9')
KEYS = ['id', 'title', 'spot', 'definition', 'approach', 'code', 'code_note', 'example', 'members', 'variations', 'trap']
HTML = re.compile(r'</?[a-zA-Z][^>]*>')
for f in fams:
    fid = f.get('id', '?')
    check(list(f.keys()) == KEYS or set(f.keys()) == set(KEYS), f'{fid}: keys')
    check(re.fullmatch(r'fam-graph-\d+', str(f.get('id'))) is not None, f'{fid}: id format')
    for k in ['title', 'spot', 'definition', 'code', 'code_note', 'example', 'trap']:
        check(isinstance(f.get(k), str) and f[k].strip(), f'{fid}: {k} must be non-empty string')
    check(isinstance(f['approach'], list) and 3 <= len(f['approach']) <= 7 and all(isinstance(s, str) and s for s in f['approach']), f'{fid}: approach 3-7 steps')
    check(len(f['code'].splitlines()) <= 35, f'{fid}: code longer than 35 lines')
    check('```' not in f['code'], f'{fid}: code has fences')
    check(re.search(r'\*\*[^*]+\*\*\s*$', f['example']) is not None, f'{fid}: example must end with a bold answer')
    check(4 <= len(f['variations']) <= 6, f'{fid}: variations 4-6')
    for v in f['variations']:
        check(set(v.keys()) == {'if', 'then'} and v['if'] and v['then'], f'{fid}: bad variation')
    check(len(f['members']) >= 1, f'{fid}: no members')
    for m in f['members']:
        check(set(m.keys()) == {'title', 'level', 'change'} and isinstance(m['level'], int) and m['title'] and m['change'], f'{fid}: bad member {m}')
    for k, val in f.items():
        blob = json.dumps(val, ensure_ascii=False) if not isinstance(val, str) else val
        if k != 'code':
            check(HTML.search(blob) is None, f'{fid}: HTML tag in {k}')
            check(not re.search(r'^\s*#{1,6}\s', blob if isinstance(val, str) else '', re.M), f'{fid}: markdown heading in {k}')

# ---------------------------------------------------------------- (b) coverage
if os.path.exists(GRP):
    grp = json.load(open(GRP, encoding='utf-8'))
    want = {x['title']: x['level'] for x in grp}
    seen = {}
    for f in fams:
        for m in f['members']:
            check(m['title'] not in seen, f"title in two families: {m['title']} ({seen.get(m['title'])}, {f['id']})")
            seen[m['title']] = f['id']
            if m['title'] in want:
                check(want[m['title']] == m['level'], f"level mismatch for {m['title']}")
    check(set(seen) == set(want), f'coverage mismatch: missing {sorted(set(want) - set(seen))} extra {sorted(set(seen) - set(want))}')
else:
    print('NOTE: grp_graph.json not found, skipping coverage check')

# ---------------------------------------------------------------- helpers
INF = float('inf')
rnd = random.Random(12345)

def ns(f):
    g = {}
    exec(f['code'], g)
    return g

def rand_edges(n, m, directed, simple=True):
    es = set()
    tries = 0
    while len(es) < m and tries < 200:
        tries += 1
        u, v = rnd.randrange(n), rnd.randrange(n)
        if u == v:
            continue
        if not directed and (v, u) in es:
            continue
        es.add((u, v))
    return sorted(es)

def adj_of(n, edges, directed=False):
    adj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
        if not directed:
            adj[v].append(u)
    return adj

def closure(n, edges, directed):
    r = [[False] * n for _ in range(n)]
    for u, v in edges:
        r[u][v] = True
        if not directed:
            r[v][u] = True
    for k in range(n):
        for i in range(n):
            if r[i][k]:
                for j in range(n):
                    if r[k][j]:
                        r[i][j] = True
    return r  # r[i][j]: path of length >= 1

def fw_dist(n, wedges, directed):
    d = [[INF] * n for _ in range(n)]
    for i in range(n):
        d[i][i] = 0
    for u, v, w in wedges:
        d[u][v] = min(d[u][v], w)
        if not directed:
            d[v][u] = min(d[v][u], w)
    for k in range(n):
        for i in range(n):
            for j in range(n):
                if d[i][k] + d[k][j] < d[i][j]:
                    d[i][j] = d[i][k] + d[k][j]
    return d

by_id = {f['id']: f for f in fams}

# ---------------------------------------------------------------- (c) templates
# family 1: BFS
f = by_id['fam-graph-1']; g = ns(f); bfs = g['bfs']
n, edges = 5, [(0, 2), (0, 3), (0, 1), (2, 4)]
adj = adj_of(n, edges)
dist, order = bfs(n, lambda u: adj[u], [2])
check(order == [2, 0, 4, 3, 1] and dist == [1, 2, 0, 2, 1], 'fam1 worked example')
check('2 0 4 3 1' in f['example'], 'fam1 example text answer')
for _ in range(200):
    n = rnd.randint(1, 9)
    edges = rand_edges(n, rnd.randint(0, 12), False)
    adj = adj_of(n, edges)
    d = fw_dist(n, [(u, v, 1) for u, v in edges], False)
    src = rnd.sample(range(n), rnd.randint(1, min(3, n)))
    dist, order = bfs(n, lambda u: adj[u], src)
    for v in range(n):
        best = min(d[s][v] for s in src)
        check(dist[v] == (-1 if best == INF else best), 'fam1 dist mismatch')
    check(sorted(order) == sorted(v for v in range(n) if dist[v] != -1), 'fam1 order set')
# 8-direction grid, binary matrix adapter
def binmat(grid):
    n = len(grid)
    if grid[0][0] or grid[n - 1][n - 1]:
        return -1
    def nb(u):
        r, c = divmod(u, n)
        for dr in (-1, 0, 1):
            for dc in (-1, 0, 1):
                if (dr or dc) and 0 <= r + dr < n and 0 <= c + dc < n and grid[r + dr][c + dc] == 0:
                    yield (r + dr) * n + c + dc
    dist, _ = bfs(n * n, nb, [0])
    return -1 if dist[n * n - 1] == -1 else dist[n * n - 1] + 1
check(binmat([[0, 1], [1, 0]]) == 2, 'fam1 binary matrix sample')
def binmat_brute(grid):
    n = len(grid)
    if grid[0][0] or grid[n - 1][n - 1]:
        return -1
    best = {(0, 0): 1}
    changed = True
    while changed:
        changed = False
        for (r, c), d in list(best.items()):
            for dr, dc in itertools.product((-1, 0, 1), repeat=2):
                a, b = r + dr, c + dc
                if (dr or dc) and 0 <= a < n and 0 <= b < n and grid[a][b] == 0 and best.get((a, b), 10**9) > d + 1:
                    best[(a, b)] = d + 1
                    changed = True
    return best.get((n - 1, n - 1), -1)
for _ in range(200):
    n = rnd.randint(1, 5)
    grid = [[1 if rnd.random() < 0.3 else 0 for _ in range(n)] for _ in range(n)]
    check(binmat(grid) == binmat_brute(grid), 'fam1 binary matrix vs brute')

# family 2: components
f = by_id['fam-graph-2']; g = ns(f); components, dfs_order = g['components'], g['dfs_order']
groups, find = components(6, [(0, 1), (1, 2), (3, 4)])
check(groups == [[0, 1, 2], [3, 4], [5]] and len(groups) == 3, 'fam2 worked example DSU')
check(dfs_order([[1, 2], [0, 3], [0], [1]], 0) == [0, 1, 3, 2], 'fam2 worked example DFS')
check(dfs_order(adj_of(5, [(0, 2), (0, 3), (0, 1), (2, 4)]), 0) == [0, 2, 4, 3, 1], 'fam2 DFS sample')
check(f['example'].rstrip().endswith('**3**'), 'fam2 example text answer')
def rec_dfs(adj, s):
    seen, out = set(), []
    def go(u):
        seen.add(u); out.append(u)
        for v in adj[u]:
            if v not in seen:
                go(v)
    go(s)
    return out
for _ in range(200):
    n = rnd.randint(1, 10)
    edges = rand_edges(n, rnd.randint(0, 12), False)
    groups, find = components(n, edges)
    r = closure(n, edges, False)
    for i in range(n):
        r[i][i] = True
    brute = sorted(sorted(j for j in range(n) if r[i][j]) for i in range(n))
    brute = sorted(map(list, {tuple(x) for x in brute}))
    check(groups == brute, 'fam2 components vs brute')
    a, b = rnd.randrange(n), rnd.randrange(n)
    check((find(a) == find(b)) == r[a][b], 'fam2 reachability')
    adj = adj_of(n, edges)
    check(dfs_order(adj, 0) == rec_dfs(adj, 0), 'fam2 dfs vs recursive')

# family 3: flood fill
f = by_id['fam-graph-3']; g = ns(f); flood, count_regions = g['flood'], g['count_regions']
ex = [[1, 1, 0, 0], [0, 1, 0, 1], [0, 0, 0, 1], [1, 0, 0, 0]]
check(count_regions(ex, lambda x: x == 1) == 3, 'fam3 worked example')
check(f['example'].rstrip().endswith('**3**'), 'fam3 example text answer')
def brute_labels(grid, ok):
    R, C = len(grid), len(grid[0])
    lab = {}
    k = 0
    for r in range(R):
        for c in range(C):
            if ok(grid[r][c]):
                lab[(r, c)] = k; k += 1
    ch = True
    while ch:
        ch = False
        for (r, c) in lab:
            for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                q = (r + dr, c + dc)
                if q in lab and lab[q] < lab[(r, c)]:
                    lab[(r, c)] = lab[q]; ch = True
    return lab
def surrounded(board):
    R, C = len(board), len(board[0])
    safe = set()
    for r in range(R):
        for c in range(C):
            if (r in (0, R - 1) or c in (0, C - 1)) and board[r][c] == 'O' and (r, c) not in safe:
                safe |= flood(board, r, c, lambda x: x == 'O')
    return [''.join('O' if (board[r][c] == 'O' and (r, c) in safe) else ('X' if board[r][c] == 'O' else board[r][c]) for c in range(C)) for r in range(R)]
check(surrounded(['XXXX', 'XOOX', 'XXOX', 'XOXX']) == ['XXXX', 'XXXX', 'XXXX', 'XOXX'], 'fam3 surrounded sample')
for _ in range(200):
    R, C = rnd.randint(1, 6), rnd.randint(1, 6)
    grid = [[1 if rnd.random() < 0.5 else 0 for _ in range(C)] for _ in range(R)]
    lab = brute_labels(grid, lambda x: x == 1)
    check(count_regions(grid, lambda x: x == 1) == len(set(lab.values())), 'fam3 islands vs brute')
    # region fill
    sr, sc = rnd.randrange(R), rnd.randrange(C)
    col = grid[sr][sc]
    cells = flood(grid, sr, sc, lambda x: x == col)
    lab0 = brute_labels(grid, lambda x: x == col)
    check(cells == {p for p, l in lab0.items() if l == lab0[(sr, sc)]}, 'fam3 region fill vs brute')
    # surrounded
    board = [''.join('O' if rnd.random() < 0.5 else 'X' for _ in range(C)) for _ in range(R)]
    labo = brute_labels(board, lambda x: x == 'O')
    border = {labo[(r, c)] for (r, c) in labo if r in (0, R - 1) or c in (0, C - 1)}
    exp = [''.join(('O' if labo[(r, c)] in border else 'X') if board[r][c] == 'O' else 'X' for c in range(C)) for r in range(R)]
    check(surrounded(board) == exp, 'fam3 surrounded vs brute')

# family 4: cycles
f = by_id['fam-graph-4']; g = ns(f); cu, cd = g['cycle_undirected'], g['cycle_directed']
check(cd(3, [(0, 1), (1, 2), (0, 2)]) is False and cu(4, [(0, 1), (1, 2), (2, 3), (3, 0)]) is True, 'fam4 worked example')
check('directed **False**' in f['example'] and f['example'].rstrip().endswith('**True**'), 'fam4 example text answer')
check(cu(4, [(0, 1), (1, 2), (2, 3), (3, 0), (0, 2)]) is True and cu(4, [(0, 1), (1, 2), (2, 3)]) is False, 'fam4 undirected samples')
check(cd(4, [(0, 1), (1, 2), (2, 3), (3, 0), (0, 2)]) is True and cd(4, [(0, 1), (1, 2), (2, 3), (0, 3)]) is False, 'fam4 directed samples')
for _ in range(300):
    n = rnd.randint(1, 8)
    ed = rand_edges(n, rnd.randint(0, 10), True)
    r = closure(n, ed, True)
    check(cd(n, ed) == any(r[i][i] for i in range(n)), 'fam4 directed vs brute')
    eu = rand_edges(n, rnd.randint(0, 10), False)
    groups = len(ns(by_id['fam-graph-2'])['components'](n, eu)[0])
    check(cu(n, eu) == (len(eu) > n - groups), 'fam4 undirected vs brute')

# family 5: topological
f = by_id['fam-graph-5']; g = ns(f); topo, dag_dist = g['topo'], g['dag_dist']
def reach(n, edges):  # adapter: the Course Schedule IV change described in the family
    adj = adj_of(n, edges, True)
    mask = [0] * n
    for u in topo(n, edges):
        for v in adj[u]:
            mask[v] |= mask[u] | (1 << u)
    return mask
ex = [(0, 1, 2), (0, 4, 1), (4, 5, 4), (4, 2, 2), (1, 2, 3), (2, 3, 6), (5, 3, 1)]
check(topo(6, [(u, v) for u, v, w in ex]) == [0, 1, 4, 5, 2, 3], 'fam5 worked order')
check(dag_dist(6, ex, 0) == [0, 2, 3, 6, 1, 5], 'fam5 worked example')
check(dag_dist(4, [(0, 1, 2), (0, 2, 1)], 0) == [0, 2, 1, -1], 'fam5 dag sample 1')
check('[0, 2, 3, 6, 1, 5]' in f['example'], 'fam5 example text answer')
def valid_topo(n, edges, order):
    if sorted(order) != list(range(n)):
        return False
    pos = {v: i for i, v in enumerate(order)}
    return all(pos[u] < pos[v] for u, v in edges)
def rand_dag(n, m):
    perm = list(range(n)); rnd.shuffle(perm)
    es = set()
    for _ in range(m):
        i, j = rnd.randrange(n), rnd.randrange(n)
        if i < j:
            es.add((perm[i], perm[j]))
    return sorted(es)
for _ in range(300):
    n = rnd.randint(1, 8)
    dag = rand_dag(n, rnd.randint(0, 14))
    check(valid_topo(n, dag, topo(n, dag)), 'fam5 topo on dag')
    # shortest path in DAG vs Floyd
    w = [(u, v, rnd.randint(0, 9)) for u, v in dag]
    d = fw_dist(n, w, True)
    exp = [-1 if d[0][v] == INF else d[0][v] for v in range(n)]
    check(dag_dist(n, w, 0) == exp, 'fam5 dag_dist vs brute')
    # reach (course schedule IV)
    r = closure(n, dag, True)
    mask = reach(n, dag)
    for u in range(n):
        for v in range(n):
            check(bool(mask[v] >> u & 1) == r[u][v], 'fam5 reach vs brute')
    # cycles: general digraph, eventual safe states and cycle detection by order length
    ed = rand_edges(n, rnd.randint(0, 10), True)
    ed += [(i, i) for i in range(n) if rnd.random() < 0.1]
    r = closure(n, ed, True)
    oncycle = [r[i][i] for i in range(n)]
    safe_brute = [v for v in range(n) if not any(r[v][c] and oncycle[c] or (v == c and oncycle[c]) for c in range(n))]
    order = topo(n, [(v, u) for u, v in ed])
    check(sorted(order) == safe_brute, 'fam5 safe states vs brute')
    check((len(topo(n, ed)) < n) == any(oncycle), 'fam5 cycle via order length')
# alien dictionary adapter
def alien(words):
    letters = sorted({c for w in words for c in w})
    idx = {c: i for i, c in enumerate(letters)}
    edges = set()
    for a, b in zip(words, words[1:]):
        for x, y in zip(a, b):
            if x != y:
                edges.add((idx[x], idx[y])); break
        else:
            if len(a) > len(b):
                return ''
    order = topo(len(letters), sorted(edges))
    return '' if len(order) < len(letters) else ''.join(letters[i] for i in order)
check(alien(['wrt', 'wrf', 'er', 'ett', 'rftt']) == 'wertf', 'fam5 alien sample')
check(alien(['abc', 'ab']) == '' and alien(['z', 'x', 'z']) == '', 'fam5 alien invalid')
for _ in range(200):
    alpha = list('abcde'); rnd.shuffle(alpha)
    rank = {c: i for i, c in enumerate(alpha)}
    words = [''.join(rnd.choice('abcde') for _ in range(rnd.randint(1, 3))) for _ in range(rnd.randint(1, 5))]
    words.sort(key=lambda w: [rank[c] for c in w])
    res = alien(words)
    check(res != '' or len(words) == 0, 'fam5 alien should be valid')
    rk = {c: i for i, c in enumerate(res)}
    check(set(res) == {c for w in words for c in w}, 'fam5 alien letters')
    check(all([rk[c] for c in a] <= [rk[c] for c in b] for a, b in zip(words, words[1:])), 'fam5 alien order consistent')

# family 6: Dijkstra
f = by_id['fam-graph-6']; g = ns(f); dijkstra, path_to = g['dijkstra'], g['path_to']
def graph_nbrs(n, wedges, directed=False):
    adj = [[] for _ in range(n)]
    for u, v, w in wedges:
        adj[u].append((v, w))
        if not directed:
            adj[v].append((u, w))
    return lambda u: adj[u]
ex = [(0, 1, 2), (0, 2, 4), (1, 2, 1), (1, 3, 7), (2, 4, 3), (3, 4, 1)]
dist, par = dijkstra(5, graph_nbrs(5, ex), 0)
check(path_to(par, 4) == [0, 1, 2, 4] and dist[4] == 6, 'fam6 worked example')
check(f['example'].rstrip().endswith('**0 1 2 4**'), 'fam6 example text answer')
dist, _ = dijkstra(4, graph_nbrs(4, [(0, 1, 4), (0, 2, 2), (1, 2, 5), (1, 3, 10), (2, 3, 3)]), 0)
check(dist == [0, 4, 2, 5], 'fam6 dijkstra sample')
def grid_nbrs(A):
    N, M = len(A), len(A[0])
    def nb(u):
        r, c = divmod(u, M)
        for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            a, b = r + dr, c + dc
            if 0 <= a < N and 0 <= b < M:
                yield a * M + b, A[a][b]
    return nb
A = [[9, 4, 9, 9], [6, 7, 6, 4], [8, 3, 3, 7], [7, 4, 9, 10]]
dist, _ = dijkstra(16, grid_nbrs(A), 0, A[0][0])
check(dist[15] == 43, 'fam6 min cost path sample')
for _ in range(200):
    n = rnd.randint(1, 8)
    w = [(u, v, rnd.randint(1, 9)) for u, v in rand_edges(n, rnd.randint(0, 14), False)]
    dist, par = dijkstra(n, graph_nbrs(n, w), 0)
    d = fw_dist(n, w, False)
    check(all(dist[v] == d[0][v] for v in range(n)), 'fam6 dist vs Floyd')
    t = n - 1
    if dist[t] < INF:
        p = path_to(par, t)
        cost = 0
        okp = p[0] == 0 and p[-1] == t
        for a, b in zip(p, p[1:]):
            ws = [x for u, v, x in w if (u, v) in ((a, b), (b, a))]
            okp = okp and bool(ws)
            cost += min(ws) if ws else 0
        check(okp and cost == dist[t], 'fam6 path validity')
    # directed
    wd = [(u, v, rnd.randint(0, 9)) for u, v in rand_edges(n, rnd.randint(0, 14), True)]
    dist, _ = dijkstra(n, graph_nbrs(n, wd, True), 0)
    d = fw_dist(n, wd, True)
    check(all(dist[v] == d[0][v] for v in range(n)), 'fam6 directed vs Floyd')
for _ in range(100):
    N, M = rnd.randint(1, 4), rnd.randint(1, 4)
    A = [[rnd.randint(0, 9) for _ in range(M)] for _ in range(N)]
    dist, _ = dijkstra(N * M, grid_nbrs(A), 0, A[0][0])
    best = {(0, 0): A[0][0]}
    ch = True
    while ch:
        ch = False
        for (r, c), dd in list(best.items()):
            for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                a, b = r + dr, c + dc
                if 0 <= a < N and 0 <= b < M and best.get((a, b), INF) > dd + A[a][b]:
                    best[(a, b)] = dd + A[a][b]; ch = True
    check(dist[N * M - 1] == best[(N - 1, M - 1)], 'fam6 grid vs brute')

# family 7: representations
f = by_id['fam-graph-7']; g = ns(f)
e2l, l2m, m2l, dd = g['edges_to_list'], g['list_to_matrix'], g['matrix_to_list'], g['degree_diff']
sq = [(0, 1), (1, 2), (2, 3), (3, 0), (0, 2), (1, 3)]
check(e2l(4, sq) == [[1, 2, 3], [0, 2, 3], [0, 1, 3], [0, 1, 2]], 'fam7 edge list to list sample')
check(l2m(e2l(4, sq)) == [[0, 1, 1, 1], [1, 0, 1, 1], [1, 1, 0, 1], [1, 1, 1, 0]], 'fam7 matrix sample')
check(m2l(l2m(e2l(4, sq))) == e2l(4, sq), 'fam7 matrix back to list')
check(e2l(4, [(0, 1), (1, 2), (2, 0), (2, 3)]) == [[1, 2], [0, 2], [0, 1, 3], [2]], 'fam7 worked list')
check(l2m(e2l(4, [(0, 1), (1, 2), (2, 0), (2, 3)])) == [[0, 1, 1, 0], [1, 0, 1, 0], [1, 1, 0, 1], [0, 0, 1, 0]], 'fam7 worked matrix')
d4 = dd(4, [(0, 1), (0, 2), (1, 2), (2, 3)])
check(max(map(abs, d4)) == 2 and sum(map(abs, d4)) == 4, 'fam7 degree samples')
check(f['example'].rstrip().endswith('**4**'), 'fam7 example text answer')
for _ in range(200):
    n = rnd.randint(1, 8)
    es = rand_edges(n, rnd.randint(0, 12), False)
    adj = e2l(n, es)
    mat = l2m(adj)
    check(all(mat[i][j] == mat[j][i] for i in range(n) for j in range(n)), 'fam7 symmetric')
    check(all((mat[u][v] == 1) for u, v in es) and sum(map(sum, mat)) == 2 * len(es), 'fam7 matrix edges')
    check(m2l(mat) == adj, 'fam7 roundtrip')
    ed = rand_edges(n, rnd.randint(0, 12), True)
    ind = [sum(1 for u, v in ed if v == x) for x in range(n)]
    outd = [sum(1 for u, v in ed if u == x) for x in range(n)]
    check([abs(a) for a in dd(n, ed)] == [abs(i - o) for i, o in zip(ind, outd)], 'fam7 degree brute')

# family 8: functional graph
f = by_id['fam-graph-8']; g = ns(f); rc = g['reach_counts']
samples = [([1, 4, 5, 0, 3, 4], [4, 4, 6, 4, 4, 5]), ([4, 3, -1, 2, 1], [5, 3, 1, 2, 4]),
           ([1, 2, 0, 0, -1, 4, 5, 6, 3], [3, 3, 3, 4, 1, 2, 3, 4, 5]),
           ([2, 0, 4, 4, 1, 3, 0, 8, 9, 8, 1, 12, -1], [4, 4, 4, 5, 4, 6, 5, 3, 2, 2, 5, 2, 1])]
for a, exp in samples:
    check(rc(a) == exp, f'fam8 sample {a}')
check('4 4 6 4 4 5' in f['example'], 'fam8 example text answer')
def brute_fn(a):
    out = []
    for s in range(len(a)):
        seen, v = set(), s
        while v != -1 and v not in seen:
            seen.add(v); v = a[v]
        out.append(len(seen))
    return out
for _ in range(400):
    n = rnd.randint(1, 12)
    a = []
    for i in range(n):
        if rnd.random() < 0.15 or n == 1:
            a.append(-1)
        else:
            j = rnd.randrange(n)
            while j == i:
                j = rnd.randrange(n)
            a.append(j)
    check(rc(a) == brute_fn(a), f'fam8 vs brute {a}')
big = list(range(1, 100000)) + [-1]
check(rc(big)[0] == 100000, 'fam8 long chain speed/recursion')

# ---------------------------------------------------------------- (d) verdict
if fails:
    print(f'{len(fails)} failure(s)')
    sys.exit(1)
print('FAMILIES GRAPH CHECKS PASSED')
