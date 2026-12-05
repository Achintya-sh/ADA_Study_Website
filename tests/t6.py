# Checks the v6 labs (src/js/g_widgets.js): every lab's algorithm, run in Node, against an
# independent Python brute force, on the lab's preset data and on random inputs.
import os, json, random, subprocess, itertools, heapq
from collections import deque

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
JS = open(os.path.join(ROOT, 'src', 'js', 'g_widgets.js'), encoding='utf-8').read()
INF = float('inf')


def node(calls):
    """calls: list of [fnName, argsList]; returns list of results with frames stripped."""
    prog = 'global.window = global; global.WIDGETS = {};\n' + JS + r'''
const calls = JSON.parse(process.argv[1]);
const fix = v => v === Infinity ? 'inf' : v === -Infinity ? '-inf' : v;
const out = calls.map(([fn, args]) => {
  const r = window.ADA_LAB_ALGOS[fn](...args);
  const o = {};
  for (const k in r) if (k !== 'frames') o[k] = JSON.parse(JSON.stringify(r[k], (_, v) => fix(v)));
  o.nframes = r.frames.length;
  o.last = r.frames[r.frames.length - 1].msg;
  return o;
});
console.log(JSON.stringify(out));
'''
    res = subprocess.run(['node', '-e', prog, json.dumps(calls)], capture_output=True, text=True)
    if res.returncode:
        raise SystemExit(res.stderr)
    return json.loads(res.stdout)


def data():
    prog = 'global.window = global; global.WIDGETS = {};\n' + JS + '\nconsole.log(JSON.stringify(window.ADA_LAB_ALGOS.data));'
    return json.loads(subprocess.run(['node', '-e', prog], capture_output=True, text=True, check=True).stdout)


def unf(x):
    return INF if x == 'inf' else x


def brute_paths(n, E, s):
    """Exhaustive simple-path search; returns dist list (inf if unreachable)."""
    adj = [[] for _ in range(n)]
    for u, v, w in E:
        adj[u].append((v, w))
    best = [INF] * n
    best[s] = 0
    def go(u, d, seen):
        for v, w in adj[u]:
            if v not in seen:
                best[v] = min(best[v], d + w)
                go(v, d + w, seen | {v})
    go(s, 0, {s})
    return best


def has_neg_cycle(n, E):
    d = [0] * n
    for _ in range(n):
        ch = False
        for u, v, w in E:
            if d[u] + w < d[v]:
                d[v] = d[u] + w; ch = True
        if not ch:
            return False
    return True


def mst_brute(n, E):
    best = INF
    for comb in itertools.combinations(E, n - 1):
        p = list(range(n))
        def f(x):
            while p[x] != x: x = p[x]
            return x
        ok = True
        for u, v, w in comb:
            a, b = f(u), f(v)
            if a == b: ok = False; break
            p[a] = b
        if ok:
            best = min(best, sum(e[2] for e in comb))
    return best


def main():
    D = data()
    calls, checks = [], []
    rnd = random.Random(6)

    # --- topological sort: preset, preset + cycle, random DAGs and random graphs
    def topo_case(n, E):
        calls.append(['topoFrames', [n, E]])
        def chk(r):
            order, ok = r['order'], r['ok']
            cyc = has_cycle(n, E)
            assert ok == (not cyc), ('topo ok', E)
            if ok:
                pos = {v: i for i, v in enumerate(order)}
                assert sorted(order) == list(range(n)) and all(pos[u] < pos[v] for u, v in E)
        checks.append(chk)
    def has_cycle(n, E):
        indeg = [0] * n; adj = [[] for _ in range(n)]
        for u, v in E: adj[u].append(v); indeg[v] += 1
        q = [v for v in range(n) if indeg[v] == 0]; c = 0
        while q:
            u = q.pop(); c += 1
            for v in adj[u]:
                indeg[v] -= 1
                if indeg[v] == 0: q.append(v)
        return c < n
    topo_case(6, D['TOPO']['base'])
    topo_case(6, D['TOPO']['base'] + [D['TOPO']['cyc']])
    for _ in range(60):
        n = rnd.randint(1, 7)
        E = list({(u, v) for _ in range(rnd.randint(0, 12)) for u, v in [(rnd.randrange(n), rnd.randrange(n))] if u != v})
        topo_case(n, [list(e) for e in E])

    # --- Bellman-Ford: preset (both modes), preset with negative cycle, random graphs
    def bf_case(n, E, mode_copy, rounds=0):
        calls.append(['bfFrames', [n, E, 0, mode_copy, rounds]])
        def chk(r):
            dist = [unf(x) for x in r['dist']]
            if rounds:
                # best cost using at most `rounds` edges (walks allowed), by DP
                d = [INF] * n; d[0] = 0
                for _ in range(rounds):
                    nd = d[:]
                    for u, v, w in E:
                        if d[u] + w < nd[v]: nd[v] = d[u] + w
                    d = nd
                assert dist == d, ('bf k', E, dist, d)
                return
            reach_neg = neg_reachable(n, E)
            assert r['cycle'] == reach_neg, ('bf cycle', E)
            if not reach_neg:
                assert dist == brute_paths(n, E, 0), ('bf dist', E, dist)
        checks.append(chk)
    def neg_reachable(n, E):
        d = [INF] * n; d[0] = 0
        for _ in range(n - 1):
            for u, v, w in E:
                if d[u] != INF and d[u] + w < d[v]: d[v] = d[u] + w
        return any(d[u] != INF and d[u] + w < d[v] for u, v, w in E)
    BF = D['BF']['edges']
    bf_case(5, BF, False); bf_case(5, BF, True); bf_case(5, BF, True, 2)
    neg = [e[:] for e in BF]; neg[7][2] = -8
    bf_case(5, neg, False)
    for _ in range(80):
        n = rnd.randint(2, 6)
        E = [[rnd.randrange(n), rnd.randrange(n), rnd.randint(-3, 9)] for _ in range(rnd.randint(1, 10))]
        E = [e for e in E if e[0] != e[1]]
        if E:
            bf_case(n, E, rnd.random() < .5)
            bf_case(n, E, True, rnd.randint(1, 3))

    # --- Floyd-Warshall: preset and random non-negative graphs
    def fw_case(n, E):
        calls.append(['fwFrames', [n, E]])
        def chk(r):
            d = [[unf(x) for x in row] for row in r['d']]
            for s in range(n):
                b = brute_paths(n, E, s)
                assert d[s] == b, ('fw', E, s, d[s], b)
        checks.append(chk)
    fw_case(4, D['FW']['edges'])
    for _ in range(40):
        n = rnd.randint(2, 5)
        E = [[rnd.randrange(n), rnd.randrange(n), rnd.randint(0, 9)] for _ in range(rnd.randint(1, 9))]
        fw_case(n, [e for e in E if e[0] != e[1]])

    # --- MST: Kruskal and Prim totals vs every spanning tree
    def mst_case(n, E):
        calls.append(['kruskalFrames', [n, E]]); calls.append(['primFrames', [n, E, 0]])
        b = mst_brute(n, E)
        def chk_k(r):
            if b == INF: assert 'disconnected' in r['last'], E
            else: assert r['total'] == b, ('kruskal', E, r['total'], b)
        def chk_p(r):
            if b == INF: assert 'disconnected' in r['last'], E
            else: assert r['total'] == b, ('prim', E, r['total'], b)
        checks.append(chk_k); checks.append(chk_p)
    mst_case(6, D['MST']['edges'])
    for _ in range(40):
        n = rnd.randint(2, 6)
        E = list({(min(u, v), max(u, v)): rnd.randint(1, 9) for _ in range(rnd.randint(1, 10)) for u, v in [(rnd.randrange(n), rnd.randrange(n))] if u != v}.items())
        mst_case(n, [[u, v, w] for (u, v), w in E])

    # --- union-find: same partition as a naive reference, for all four option combinations
    for name, ops in D['DSU_OPS'].items():
        for bs in (True, False):
            for cp in (True, False):
                calls.append(['dsuFrames', [8, ops, bs, cp]])
                def chk(r, ops=ops):
                    par = r['par']
                    def f(x):
                        while par[x] != x: x = par[x]
                        return x
                    comp = list(range(8))
                    for op in ops:
                        if op[0] == 'u':
                            a, b = comp[op[1]], comp[op[2]]
                            comp = [a if c == b else c for c in comp]
                    for x in range(8):
                        for y in range(8):
                            assert (f(x) == f(y)) == (comp[x] == comp[y]), ('dsu', ops)
                checks.append(chk)

    # --- 0-1 BFS vs Dijkstra (undirected)
    def zo_case(n, E):
        calls.append(['zeroOneFrames', [n, E, 0]])
        adj = [[] for _ in range(n)]
        for u, v, w in E: adj[u].append((v, w)); adj[v].append((u, w))
        d = [INF] * n; d[0] = 0; pq = [(0, 0)]
        while pq:
            du, u = heapq.heappop(pq)
            if du > d[u]: continue
            for v, w in adj[u]:
                if du + w < d[v]: d[v] = du + w; heapq.heappush(pq, (d[v], v))
        checks.append(lambda r, d=d: (_ for _ in ()).throw(AssertionError(('01bfs', E))) if [unf(x) for x in r['dist']] != d else None)
    zo_case(6, D['ZO']['edges'])
    for _ in range(60):
        n = rnd.randint(2, 7)
        zo_case(n, [[rnd.randrange(n), rnd.randrange(n), rnd.randint(0, 1)] for _ in range(rnd.randint(1, 12))])

    # --- monotonic stack / deque
    def nge_b(a): return [next((a[j] for j in range(i + 1, len(a)) if a[j] > a[i]), -1) for i in range(len(a))]
    def hist_b(a): return max([min(a[i:j + 1]) * (j - i + 1) for i in range(len(a)) for j in range(i, len(a))] + [0])
    def sw_b(a, k): return [max(a[i:i + k]) for i in range(len(a) - k + 1)]
    arrays = [[2, 7, 3, 5, 4, 6, 8, 1], [2, 1, 5, 6, 2, 3], [1, 3, -1, -3, 5, 3, 6, 7]] + [[rnd.randint(0, 6) for _ in range(rnd.randint(1, 10))] for _ in range(80)]
    for a in arrays:
        calls.append(['ngeFrames', [a]]); checks.append(lambda r, a=a: None if r['ans'] == nge_b(a) else (_ for _ in ()).throw(AssertionError(('nge', a))))
        if min(a) >= 0:
            calls.append(['histFrames', [a]]); checks.append(lambda r, a=a: None if r['best'] == hist_b(a) else (_ for _ in ()).throw(AssertionError(('hist', a, r['best']))))
        k = rnd.randint(1, len(a)) if a != [1, 3, -1, -3, 5, 3, 6, 7] else 3
        calls.append(['swFrames', [a, k]]); checks.append(lambda r, a=a, k=k: None if r['out'] == sw_b(a, k) else (_ for _ in ()).throw(AssertionError(('sw', a, k))))

    results = node(calls)
    assert len(results) == len(checks)
    for r, c in zip(results, checks):
        c(r)

    # preset answers quoted in the page text
    r = node([['bfFrames', [5, BF, 0, False, 0]], ['kruskalFrames', [6, D['MST']['edges']]], ['histFrames', [[2, 1, 5, 6, 2, 3]]], ['ngeFrames', [[2, 7, 3, 5, 4, 6, 8, 1]]], ['swFrames', [[1, 3, -1, -3, 5, 3, 6, 7], 3]], ['fwFrames', [4, D['FW']['edges']]], ['zeroOneFrames', [6, D['ZO']['edges'], 0]]])
    assert r[0]['dist'] == [0, 2, 7, 4, -2], r[0]
    assert r[1]['total'] == 14
    assert r[2]['best'] == 10
    assert r[3]['ans'] == [7, 8, 5, 6, 6, 8, -1, -1]
    assert r[4]['out'] == [3, 3, 5, 5, 6, 7]
    print('presets ok:', 'FW', r[5]['d'], '| 0-1 BFS', r[6]['dist'])
    print(f'{len(checks)} lab runs checked against brute force')
    print('V6 LAB TESTS PASSED')


if __name__ == '__main__':
    main()
