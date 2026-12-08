#!/usr/bin/env python3
"""Checks src/data/solved/fam_dp2.json: schema, title coverage, and every
template / member solution (run against brute force on random small inputs).
Run from the project root:  python3 tests/chk_fam_dp2.py
"""
import contextlib
import io
import itertools
import json
import math
import os
import random
import re
import sys
from collections import Counter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
JSON_PATH = os.path.join(ROOT, "src", "data", "solved", "fam_dp2.json")
GRP_PATH = "/private/tmp/claude-502/s/009228887964/scratchpad/grp_dp2.json"

FAILS = []


def fail(msg):
    FAILS.append(msg)
    print("FAIL:", msg)


def check(cond, msg):
    if not cond:
        fail(msg)
    return cond


def load_ns(code, name="ns"):
    ns = {"__name__": name}
    exec(compile(code, name, "exec"), ns)
    return ns


# ------------------------------------------------------------------ schema
FAM_KEYS = ["id", "title", "spot", "definition", "approach", "code", "code_note",
            "example", "members", "variations", "trap"]
MEM_KEYS = ["title", "level", "change", "approach", "code"]
HTML_RE = re.compile(r"</?[a-zA-Z][^>]*>")


def nlines(code):
    return len(code.rstrip("\n").split("\n"))


def check_schema(data, levels):
    if not check(isinstance(data, dict) and list(data.keys()) == ["families"], "top level must be {'families': [...]}"):
        return
    fams = data["families"]
    check(7 <= len(fams) <= 10, "need 7-10 families, got %d" % len(fams))
    ids = set()
    for f in fams:
        fid = f.get("id", "?")
        check(list(f.keys()) == FAM_KEYS, "%s: keys must be exactly %s" % (fid, FAM_KEYS))
        check(re.fullmatch(r"fam-dp2-\d+", str(fid)) is not None and fid not in ids, "%s: bad or duplicate id" % fid)
        ids.add(fid)
        for k in ("title", "spot", "definition", "code", "code_note", "example", "trap"):
            check(isinstance(f.get(k), str) and f[k].strip(), "%s: %s must be a non-empty string" % (fid, k))
        ap = f.get("approach")
        check(isinstance(ap, list) and 3 <= len(ap) <= 7 and all(isinstance(x, str) and x.strip() for x in ap),
              "%s: approach needs 3-7 non-empty steps" % fid)
        check(nlines(f["code"]) <= 35, "%s: template longer than 35 lines" % fid)
        check("</script>" not in f["code"] and "```" not in f["code"], "%s: bad template content" % fid)
        check(re.search(r"\*\*[^*]+\*\*\s*$", f["example"]) is not None, "%s: example must end with a **bold** answer" % fid)
        texts = [f["title"], f["spot"], f["definition"], f["code_note"], f["example"], f["trap"]] + list(ap)
        vs = f.get("variations")
        check(isinstance(vs, list) and 4 <= len(vs) <= 6, "%s: need 4-6 variations" % fid)
        for v in vs or []:
            check(isinstance(v, dict) and list(v.keys()) == ["if", "then"] and v["if"].strip() and v["then"].strip(),
                  "%s: bad variation entry" % fid)
            texts += [v.get("if", ""), v.get("then", "")]
        ms = f.get("members")
        check(isinstance(ms, list) and len(ms) >= 1, "%s: no members" % fid)
        for m in ms or []:
            mt = m.get("title", "?")
            check(list(m.keys()) == MEM_KEYS, "%s/%s: member keys must be %s" % (fid, mt, MEM_KEYS))
            check(isinstance(m.get("level"), int) and not isinstance(m.get("level"), bool), "%s: level must be int" % mt)
            if levels is not None and mt in levels:
                check(m.get("level") == levels[mt], "%s: level %r != input level %r" % (mt, m.get("level"), levels[mt]))
            for k in ("change", "approach", "code"):
                check(isinstance(m.get(k), str) and m[k].strip(), "%s: %s must be a non-empty string" % (mt, k))
            check(len(m.get("approach", "").split()) <= 25, "%s: approach longer than 25 words" % mt)
            check(nlines(m.get("code", "")) <= 25, "%s: code longer than 25 lines" % mt)
            check("</script>" not in m.get("code", "") and "```" not in m.get("code", ""), "%s: bad code content" % mt)
            texts += [m.get("change", ""), m.get("approach", "")]
        for t in texts:
            check(not HTML_RE.search(t), "%s: HTML-like text found: %r" % (fid, t[:60]))
            check(not re.search(r"^\s*#{1,6}\s", t, re.M), "%s: markdown heading found" % fid)


# ------------------------------------------------------------------ templates
TEMPLATE_EXPECT = {
    "fam-dp2-1": ("20", "20"),
    "fam-dp2-2": ("13", "13"),
    "fam-dp2-3": ("3", "3"),
    "fam-dp2-4": ("90 120 100", "90"),
    "fam-dp2-5": ("2 4", "2"),
    "fam-dp2-6": ("[0, 1, 2, 1, 0]", "2"),
    "fam-dp2-7": ("7 10", "7"),
    "fam-dp2-8": ("['(())', '()()']", "(()) and ()()"),
    "fam-dp2-9": ("[1, 2, 3]", "[1, 2, 3]"),
    "fam-dp2-10": ("[[0, 1]] [1, 2, 3, 5, 4]", "[1, 2, 3, 5, 4]"),
}


def check_templates(data):
    for f in data["families"]:
        fid = f["id"]
        buf = io.StringIO()
        try:
            with contextlib.redirect_stdout(buf):
                load_ns(f["code"], "tmpl_" + fid)
        except Exception as e:  # noqa: BLE001
            fail("%s: template raised %r" % (fid, e))
            continue
        out = buf.getvalue().strip()
        exp = TEMPLATE_EXPECT.get(fid)
        if exp is None:
            fail("%s: no expected output registered in the checker" % fid)
            continue
        check(out == exp[0], "%s: template printed %r, expected %r" % (fid, out, exp[0]))
        bold = re.findall(r"\*\*([^*]+)\*\*", f["example"])
        check(bool(bold) and bold[-1] == exp[1], "%s: example bold %r != expected %r" % (fid, bold[-1:] , exp[1]))


# ------------------------------------------------------------------ brute forces
R = random.Random(20240607)


def b_frog(h):
    n = len(h)

    def f(i):
        if i == n - 1:
            return 0
        return min(abs(h[i] - h[j]) + f(j) for j in (i + 1, i + 2) if j < n)
    return f(0)


def b_frog_k(h, K):
    n = len(h)

    def f(i):
        if i == n - 1:
            return 0
        return min(abs(h[i] - h[j]) + f(j) for j in range(i + 1, min(n - 1, i + K) + 1))
    return f(0)


def b_stairs(cost):
    n = len(cost)

    def f(i):
        if i >= n:
            return 0
        return cost[i] + min(f(i + 1), f(i + 2))
    return min(f(0), f(1))


def b_fib(n):
    return n if n < 2 else b_fib(n - 1) + b_fib(n - 2)


def b_tri(n):
    return [0, 1, 1][n] if n < 3 else b_tri(n - 1) + b_tri(n - 2) + b_tri(n - 3)


def b_rob(nums, circular=False):
    n = len(nums)
    best = 0
    for mask in range(1 << n):
        ok = True
        for i in range(n):
            if mask >> i & 1:
                j = (i + 1) % n if circular else i + 1
                if j < n and j != i and mask >> j & 1:
                    ok = False
                    break
        if ok:
            best = max(best, sum(nums[i] for i in range(n) if mask >> i & 1))
    return best


def b_equal(arr):
    t = sum(arr)
    if t % 2:
        return False
    return any(sum(c) * 2 == t for r in range(len(arr) + 1) for c in itertools.combinations(arr, r))


def b_count_subsets(nums, k):
    n = len(nums)
    return sum(1 for m in range(1 << n) if sum(nums[i] for i in range(n) if m >> i & 1) == k)


def b_partdiff(nums, d):
    n, t = len(nums), sum(nums)
    c = 0
    for m in range(1 << n):
        s1 = sum(nums[i] for i in range(n) if m >> i & 1)
        s2 = t - s1
        if s1 >= s2 and s1 - s2 == d:
            c += 1
    return c


def b_knap(ws, vs, W, maxc):
    best = 0
    for cnt in itertools.product(*[range(maxc + 1) for _ in ws]):
        w = sum(c * x for c, x in zip(cnt, ws))
        if w <= W:
            best = max(best, sum(c * x for c, x in zip(cnt, vs)))
    return best


def b_unbounded(ws, vs, cap):
    def f(i, c):
        if i == len(ws):
            return 0
        best = 0
        k = 0
        while k * ws[i] <= c:
            best = max(best, k * vs[i] + f(i + 1, c - k * ws[i]))
            k += 1
        return best
    return f(0, cap)


def b_mincoins(value, coins):
    best = None
    for cnt in itertools.product(*[range(value // c + 1) for c in coins]):
        if sum(a * c for a, c in zip(cnt, coins)) == value:
            t = sum(cnt)
            if best is None or t < best:
                best = t
    return -1 if best is None else best


def b_countcoins(coins, total):
    return sum(1 for cnt in itertools.product(*[range(total // c + 1) for c in coins])
               if sum(a * c for a, c in zip(cnt, coins)) == total)


def b_signal(n, edges, sources, k):
    INF = 10 ** 9
    d = [[INF] * n for _ in range(n)]
    for i in range(n):
        d[i][i] = 0
    for u, v in edges:
        d[u][v] = min(d[u][v], 1)
        d[v][u] = min(d[v][u], 1)
    for m in range(n):
        for i in range(n):
            for j in range(n):
                if d[i][m] + d[m][j] < d[i][j]:
                    d[i][j] = d[i][m] + d[m][j]
    return sum(1 for v in range(n) if min(d[s][v] for s in sources) == k)


def b_rot(grid):
    g = [row[:] for row in grid]
    R_, C_ = len(g), len(g[0])
    minutes = 0
    while any(1 in row for row in g):
        new = set()
        for r in range(R_):
            for c in range(C_):
                if g[r][c] == 1 and any(0 <= r + a < R_ and 0 <= c + b < C_ and g[r + a][c + b] == 2
                                        for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                    new.add((r, c))
        if not new:
            return -1
        for r, c in new:
            g[r][c] = 2
        minutes += 1
    return minutes


def b_enclaves(grid):
    R_, C_ = len(grid), len(grid[0])

    def escapes(sr, sc):
        seen, st = {(sr, sc)}, [(sr, sc)]
        while st:
            r, c = st.pop()
            if r in (0, R_ - 1) or c in (0, C_ - 1):
                return True
            for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                nr, nc = r + a, c + b
                if grid[nr][nc] == 1 and (nr, nc) not in seen:
                    seen.add((nr, nc))
                    st.append((nr, nc))
        return False
    return sum(1 for r in range(R_) for c in range(C_) if grid[r][c] == 1 and not escapes(r, c))


def b_effort(h):
    R_, C_ = len(h), len(h[0])
    N = R_ * C_
    INF = 10 ** 9
    d = [[INF] * N for _ in range(N)]
    for i in range(N):
        d[i][i] = 0
    for r in range(R_):
        for c in range(C_):
            for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                nr, nc = r + a, c + b
                if 0 <= nr < R_ and 0 <= nc < C_:
                    d[r * C_ + c][nr * C_ + nc] = abs(h[r][c] - h[nr][nc])
    for m in range(N):
        for i in range(N):
            for j in range(N):
                v = max(d[i][m], d[m][j])
                if v < d[i][j]:
                    d[i][j] = v
    return d[0][N - 1]


def b_paren(n):
    out = []
    for t in itertools.product("()", repeat=2 * n):
        bal = 0
        ok = True
        for ch in t:
            bal += 1 if ch == "(" else -1
            if bal < 0:
                ok = False
                break
        if ok and bal == 0:
            out.append("".join(t))
    return out


def b_pal(s):
    n = len(s)
    out = []
    for mask in range(1 << (n - 1)):
        cuts = [0] + [i + 1 for i in range(n - 1) if mask >> i & 1] + [n]
        parts = [s[cuts[i]:cuts[i + 1]] for i in range(len(cuts) - 1)]
        if all(p == p[::-1] for p in parts):
            out.append(parts)
    return out


class Node:
    def __init__(self, val, left=None, right=None):
        self.val, self.left, self.right = val, left, right


def tree_from_level(tokens):
    if not tokens or tokens[0] == -1:
        return None
    root = Node(tokens[0])
    q = [root]
    i = 1
    qi = 0
    while qi < len(q) and i < len(tokens):
        node = q[qi]
        qi += 1
        if i < len(tokens):
            if tokens[i] != -1:
                node.left = Node(tokens[i])
                q.append(node.left)
            i += 1
        if i < len(tokens):
            if tokens[i] != -1:
                node.right = Node(tokens[i])
                q.append(node.right)
            i += 1
    return root


def bst_insert(root, v):
    if root is None:
        return Node(v)
    cur = root
    while True:
        if v < cur.val:
            if cur.left is None:
                cur.left = Node(v)
                return root
            cur = cur.left
        else:
            if cur.right is None:
                cur.right = Node(v)
                return root
            cur = cur.right


def rec_inorder(node):
    return [] if node is None else rec_inorder(node.left) + [node.val] + rec_inorder(node.right)


def is_min_heap(a):
    return all(a[(i - 1) // 2] <= a[i] for i in range(1, len(a)))


# ------------------------------------------------------------------ member tests
def rl(lo, hi, n):
    return [R.randint(lo, hi) for _ in range(n)]


def test_frog(fn):
    for h, exp in (([10, 20, 30, 10], 20), ([10, 50, 10], 0), ([7, 4, 4, 2, 6, 6, 3, 4], 7), ([4, 8, 3, 10, 4, 4], 2)):
        check(fn(h) == exp, "Frog Jump example %r" % h)
    for _ in range(120):
        h = rl(1, 30, R.randint(1, 11))
        check(fn(h) == b_frog(h), "Frog Jump %r" % h)
    check(fn(list(range(1, 100001))) == 99999, "Frog Jump n = 1e5")


def test_frog_k(fn):
    check(fn(6, [30, 10, 60, 10, 60, 50], 2) == 40, "Frog k example")
    for _ in range(120):
        n = R.randint(1, 9)
        h = rl(1, 30, n)
        K = R.randint(1, 6)
        check(fn(n, h, K) == b_frog_k(h, K), "Frog k %r %d" % (h, K))


def test_stairs(fn):
    check(fn([10, 15, 20]) == 15, "stairs example 1")
    check(fn([1, 100, 1, 1, 1, 100, 1, 1, 100, 1]) == 6, "stairs example 2")
    for _ in range(120):
        c = rl(0, 20, R.randint(1, 10))
        check(fn(c) == b_stairs(c), "stairs %r" % c)


def test_fib(fn):
    check(fn(7) == 13 and fn(0) == 0 and fn(1) == 1 and fn(30) == 832040, "fib examples")
    for n in range(0, 16):
        check(fn(n) == b_fib(n), "fib %d" % n)


def test_tri(fn):
    check(fn(7) == 24 and fn(5) == 7 and fn(0) == 0 and fn(1) == 1 and fn(2) == 1, "tri examples")
    for n in range(0, 16):
        check(fn(n) == b_tri(n), "tri %d" % n)
    t = [0, 1, 1]
    for i in range(3, 38):
        t.append(t[-1] + t[-2] + t[-3])
    check(fn(37) == t[37], "tri 37")


def test_rob(fn):
    check(fn([1, 2, 10, 4, 0]) == 11 and fn([2, 7, 9, 3, 1]) == 12, "rob examples")
    for _ in range(120):
        a = rl(0, 30, R.randint(1, 11))
        check(fn(a) == b_rob(a), "rob %r" % a)


def test_rob_circ(fn):
    check(fn([2, 3, 2]) == 3 and fn([1, 2, 3, 1]) == 4, "circular rob examples")
    for _ in range(150):
        a = rl(0, 30, R.randint(1, 11))
        check(fn(a) == b_rob(a, True), "circular rob %r" % a)
    check(fn([10 ** 9] * 7) == 3 * 10 ** 9, "circular rob big values")


def test_equal(fn):
    check(fn([1, 12, 5, 6]) is True and fn([1, 12, 5, 7]) is False and fn([1, 3, 6]) is False, "equal-sum examples")
    for _ in range(150):
        a = rl(1, 14, R.randint(2, 10))
        r = fn(a)
        check(isinstance(r, bool) and r == b_equal(a), "equal sum %r" % a)


def test_count_subsets(fn):
    check(fn([1, 4, 4, 5], 5) == 3, "count subsets example")
    for _ in range(150):
        a = rl(0, 6, R.randint(1, 10))
        k = R.randint(1, 20)
        check(fn(a, k) == b_count_subsets(a, k), "count subsets %r %d" % (a, k))
    check(fn([1] * 200, 100) == math.comb(200, 100) % (10 ** 9 + 7), "count subsets modulus")


def test_partdiff(fn):
    check(fn([5, 2, 6, 4], 3) == 1, "partition diff example")
    for _ in range(150):
        a = rl(1, 8, R.randint(2, 10))
        d = R.randint(0, sum(a) + 2)
        check(fn(a, d) == b_partdiff(a, d), "partition diff %r %d" % (a, d))
        d2 = sum(a) % 2 + 2 * R.randint(0, sum(a) // 2)
        check(fn(a, d2) == b_partdiff(a, d2), "partition diff (parity ok) %r %d" % (a, d2))
    check(fn([1] * 500, 0) == math.comb(500, 250) % (10 ** 9 + 7), "partition diff modulus")


def test_knap01(fn):
    check(fn([5, 2, 6, 3], [10, 40, 30, 50], 5) == 90, "0/1 knapsack example")
    for _ in range(120):
        n = R.randint(1, 8)
        ws, vs = rl(1, 10, n), rl(1, 20, n)
        W = R.randint(1, 25)
        check(fn(ws, vs, W) == b_knap(ws, vs, W, 1), "0/1 knapsack %r %r %d" % (ws, vs, W))


def test_unbounded(fn):
    check(fn([15, 5, 10], [25, 30, 15], 3, 60) == 360, "unbounded example 1")
    check(fn([5, 4, 6, 8], [10, 40, 50, 70], 4, 20) == 200, "unbounded example 2")
    for _ in range(120):
        n = R.randint(1, 4)
        ws, vs = rl(1, 8, n), rl(2, 20, n)
        W = R.randint(1, 30)
        check(fn(ws, vs, n, W) == b_unbounded(ws, vs, W), "unbounded %r %r %d" % (ws, vs, W))


def test_knap012(fn):
    check(fn(3, 7, [2, 3, 5], [6, 10, 16]) == 22, "0/1/2 example 1")
    check(fn(2, 6, [3, 4], [8, 10]) == 16, "0/1/2 example 2")
    check(fn(3, 8, [2, 4, 5], [5, 10, 12]) == 20, "0/1/2 example 3")
    for _ in range(120):
        n = R.randint(1, 5)
        ws, vs = rl(1, 9, n), rl(0, 20, n)
        W = R.randint(0, 20)
        check(fn(n, W, ws, vs) == b_knap(ws, vs, W, 2), "0/1/2 knapsack %r %r %d" % (ws, vs, W))


def test_mincoins(fn):
    check(fn(10, [2, 5, 3, 6]) == 2, "min coins example")
    check(fn(6, [1, 3, 4]) == 2 and fn(3, [2]) == -1, "min coins extra")
    for _ in range(150):
        coins = R.sample(range(1, 9), R.randint(1, 4))
        v = R.randint(1, 16)
        check(fn(v, coins) == b_mincoins(v, coins), "min coins %d %r" % (v, coins))


def test_countcoins(fn):
    check(fn([1, 2, 3], 3, 4) == 4, "count coins example")
    for _ in range(150):
        coins = R.sample(range(1, 9), R.randint(1, 4))
        s = R.randint(1, 16)
        check(fn(coins, len(coins), s) == b_countcoins(coins, s), "count coins %r %d" % (coins, s))
    check(fn([1, 2, 5], 3, 11) == 11, "count coins [1,2,5] 11")


def test_signal(fn):
    E1 = [[0, 1], [0, 2], [1, 3], [1, 4], [2, 5], [4, 6], [5, 6]]
    P5 = [[0, 1], [1, 2], [2, 3], [3, 4]]
    check(fn(7, E1, [0, 2], 2) == 3, "signal example 1")
    check(fn(5, P5, [0], 3) == 1, "signal example 2")
    check(fn(5, P5, [1, 3], 0) == 2, "signal example 3")
    check(fn(4, [[0, 1], [1, 2], [2, 3]], [0], 10) == 0, "signal example 4")
    for _ in range(150):
        n = R.randint(1, 9)
        edges = [[R.randrange(n), R.randrange(n)] for _ in range(R.randint(0, 12))]
        sources = R.sample(range(n), R.randint(1, n))
        k = R.randint(0, 6)
        check(fn(n, [e[:] for e in edges], list(sources), k) == b_signal(n, edges, sources, k),
              "signal %d %r %r %d" % (n, edges, sources, k))


def test_rot(fn):
    check(fn([[2, 1, 1], [1, 1, 0], [0, 1, 1]]) == 4, "rot example 1")
    check(fn([[2, 1, 1], [0, 1, 1], [1, 0, 1]]) == -1, "rot example 2")
    check(fn([[0]]) == 0 and fn([[1]]) == -1 and fn([[2]]) == 0, "rot tiny")
    for _ in range(200):
        r, c = R.randint(1, 5), R.randint(1, 5)
        g = [[R.choice([0, 1, 1, 2]) for _ in range(c)] for _ in range(r)]
        g2 = [row[:] for row in g]
        check(fn(g2) == b_rot(g), "rotting %r" % g)


def test_enclaves(fn):
    check(fn([[0, 0, 0, 0], [1, 0, 1, 0], [0, 1, 1, 0], [0, 0, 0, 0]]) == 3, "enclaves example 1")
    check(fn([[0, 1, 1, 0], [0, 0, 1, 0], [0, 0, 1, 0], [0, 0, 0, 0]]) == 0, "enclaves example 2")
    for _ in range(200):
        r, c = R.randint(1, 7), R.randint(1, 7)
        g = [[R.choice([0, 1, 1]) for _ in range(c)] for _ in range(r)]
        check(fn([row[:] for row in g]) == b_enclaves(g), "enclaves %r" % g)


def test_effort(fn):
    check(fn([[5, 10], [8, 1]]) == 7 and fn([[3]]) == 0, "effort examples")
    check(fn([[1, 2, 2], [3, 8, 2], [5, 3, 5]]) == 2, "effort known 3x3")
    for _ in range(150):
        r, c = R.randint(1, 4), R.randint(1, 4)
        h = [[R.randint(1, 20) for _ in range(c)] for _ in range(r)]
        check(fn([row[:] for row in h]) == b_effort(h), "effort %r" % h)


def test_paren(fn):
    check(sorted(fn(3)) == sorted(["((()))", "(()())", "(())()", "()(())", "()()()"]), "paren n=3")
    check(fn(1) == ["()"], "paren n=1")
    for n in range(1, 7):
        check(sorted(fn(n)) == sorted(b_paren(n)), "paren n=%d" % n)
    check(len(fn(8)) == 1430 and len(set(fn(8))) == 1430, "paren n=8 count")


def test_pal(fn):
    check(sorted(fn("aab")) == sorted([["a", "a", "b"], ["aa", "b"]]), "partition aab")
    check(sorted(fn("racecar")) == sorted([["r", "a", "c", "e", "c", "a", "r"], ["r", "a", "cec", "a", "r"],
                                           ["r", "aceca", "r"], ["racecar"]]), "partition racecar")
    check(fn("a") == [["a"]], "partition a")
    for _ in range(100):
        s = "".join(R.choice("ab" if R.random() < 0.6 else "abc") for _ in range(R.randint(1, 10)))
        check(sorted(fn(s)) == sorted(b_pal(s)), "partition %r" % s)
    out = fn("aaaaaaaaaaaaaaaa")
    check(len(out) == 2 ** 15, "partition all-a length 16")


def test_inorder(fn):
    check(fn(tree_from_level([4, 2, 6, 1, 3, 5, 7])) == [1, 2, 3, 4, 5, 6, 7], "inorder example 1")
    check(fn(tree_from_level([1, -1, 2, -1, 3])) == [1, 2, 3], "inorder example 2")
    for _ in range(100):
        vals = R.sample(range(0, 200), R.randint(1, 40))
        root = None
        for v in vals:
            root = bst_insert(root, v)
        got = fn(root)
        check(got == rec_inorder(root) == sorted(vals), "inorder random")
    root = Node(0)
    cur = root
    for v in range(1, 5000):          # deep skewed tree: no recursion allowed
        cur.right = Node(v)
        cur = cur.right
    check(fn(root) == list(range(5000)), "inorder deep skewed tree")


def test_edges(fn):
    m1 = [[0, 1, 1, 1], [0, 0, 1, 1], [0, 0, 0, 1], [0, 0, 0, 0]]
    check(fn(4, m1) == [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]], "edge list example 1")
    m2 = [[0, 1, 1], [1, 0, 1], [1, 1, 0]]
    check(fn(3, m2) == [[0, 1], [0, 2], [1, 0], [1, 2], [2, 0], [2, 1]], "edge list example 2")
    for _ in range(100):
        n = R.randint(2, 8)
        m = [[0 if i == j else R.randint(0, 1) for j in range(n)] for i in range(n)]
        exp = [[i, j] for i, j in itertools.product(range(n), repeat=2) if m[i][j] == 1]
        check(fn(n, [row[:] for row in m]) == exp, "edge list %r" % m)


def test_heap(fn):
    check(fn([3, 1, 6, 5, 2, 4]) == [1, 2, 4, 5, 3, 6], "heap example 1")
    check(fn([5, 4, 3, 2, 1]) == [1, 2, 3, 5, 4], "heap example 2")
    for _ in range(150):
        a = rl(1, 30, R.randint(1, 20))
        a2 = list(a)
        got = fn(a2)
        check(is_min_heap(got) and Counter(got) == Counter(a), "heap %r -> %r" % (a, got))
    big = rl(1, 10 ** 6, 100000)
    got = fn(list(big))
    check(is_min_heap(got) and sorted(got) == sorted(big), "heap n=1e5")


TESTS = {
    "Frog Jump (DP)": ("frogJump", test_frog),
    "Frog Jump with k Distances (DP)": ("frogJump", test_frog_k),
    "Min Cost Climbing Stairs (DP)": ("minCost", test_stairs),
    "Min Cost Climbing Stairs - MidSem": ("minCost", test_stairs),
    "House Robber (DP)": ("rob", test_rob),
    "House Robber: Circular Street": ("robCircular", test_rob_circ),
    "Calculate Fibonacci Number": ("fib", test_fib),
    "Tribonacci Series": ("tri", test_tri),
    "0/1 Knapsack": ("maxVal", test_knap01),
    "Unbounded Knapsack Problem": ("getMaximumValue", test_unbounded),
    "Minimum Number of Coins - Coin Change": ("minCoins", test_mincoins),
    "Coin Change Problem II": ("count", test_countcoins),
    "Equal Sum Partition": ("is_partition_possible", test_equal),
    "Count Subsets with Sum K (DP)": ("findWays", test_count_subsets),
    "Partitions with Given Difference": ("countPartitions", test_partdiff),
    "0/1/2 Knapsack (Partial)": ("maxKnapsackValue", test_knap012),
    "Signal Propagation at Time K": ("devicesAtTime", test_signal),
    "Rotting Oranges": ("orangesRotting", test_rot),
    "Number of Enclaves": ("numEnclaves", test_enclaves),
    "Path with Least Effort": ("minimumEffortPath", test_effort),
    "Generate Parentheses": ("generateParenthesis", test_paren),
    "Generate Parentheses - MidSem": ("generateParenthesis", test_paren),
    "Palindrome Partitioning": ("partition", test_pal),
    "Palindrome Partitioning - MidSem": ("partition", test_pal),
    "Inorder Traversal of Binary Search Tree": ("inorderTraversal", test_inorder),
    "Adjacency Matrix to Edge List": ("convertToEdgeList", test_edges),
    "Convert Array to Min Heap": ("convertToMinHeap", test_heap),
}


def run_member(m):
    title = m["title"]
    if title not in TESTS:
        fail("%s: no test registered" % title)
        return
    fname, test = TESTS[title]
    try:
        ns = load_ns(m["code"], "member")
    except Exception as e:  # noqa: BLE001
        fail("%s: code does not load: %r" % (title, e))
        return
    fn = ns.get(fname)
    if not check(callable(fn), "%s: code must define %s" % (title, fname)):
        return
    before = len(FAILS)
    try:
        test(fn)
    except RecursionError:
        fail("%s: RecursionError" % title)
    except Exception as e:  # noqa: BLE001
        fail("%s: raised %r" % (title, e))
    if len(FAILS) == before:
        print("ok  ", title)


def main():
    if not os.path.exists(JSON_PATH):
        print("FAIL: missing", JSON_PATH)
        sys.exit(1)
    with open(JSON_PATH, encoding="utf-8") as fh:
        data = json.load(fh)

    levels = None
    titles = None
    if os.path.exists(GRP_PATH):
        with open(GRP_PATH, encoding="utf-8") as fh:
            grp = json.load(fh)
        titles = [q["title"] for q in grp]
        levels = {q["title"]: q["level"] for q in grp}
    else:
        print("NOTE: %s not found; skipping the title-set comparison" % GRP_PATH)

    check_schema(data, levels)
    if FAILS:
        print("%d FAILURES (schema)" % len(FAILS))
        sys.exit(1)

    seen = [m["title"] for f in data["families"] for m in f["members"]]
    dups = [t for t, c in Counter(seen).items() if c > 1]
    check(not dups, "titles appear twice: %r" % dups)
    if titles is not None:
        check(set(seen) == set(titles), "member titles differ from input: missing %r extra %r" %
              (sorted(set(titles) - set(seen)), sorted(set(seen) - set(titles))))
        check(len(titles) == len(set(titles)), "input has duplicate titles")

    check_templates(data)
    for f in data["families"]:
        for m in f["members"]:
            run_member(m)

    if FAILS:
        print("\n%d FAILURES" % len(FAILS))
        sys.exit(1)
    print("FAMILIES DP2 CHECKS PASSED")


if __name__ == "__main__":
    main()
