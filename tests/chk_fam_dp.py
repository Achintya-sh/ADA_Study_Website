#!/usr/bin/env python3
"""Checks src/data/solved/fam_dp.json: schema, member coverage, and each template against brute force."""
import itertools
import json
import os
import random
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
FAM = os.path.join(ROOT, "src", "data", "solved", "fam_dp.json")
GRP = "/private/tmp/claude-502/s/009228887964/scratchpad/grp_dp.json"

fails = []
def check(cond, msg):
    if not cond:
        fails.append(msg)
        print("FAIL:", msg)

random.seed(7)

# ------------------------------------------------------------------ (a) schema
data = json.load(open(FAM, encoding="utf-8"))
fams = data["families"]
check(5 <= len(fams) <= 8, "5-8 families, got %d" % len(fams))
KEYS = ["id", "title", "spot", "definition", "approach", "code", "code_note", "example", "members", "variations", "trap"]
TAG = re.compile(r"</?[a-zA-Z][^>]*>")
seen_ids = set()
for f in fams:
    fid = f.get("id", "?")
    check(list(f.keys()) == KEYS, "%s: keys/order %s" % (fid, list(f.keys())))
    check(fid not in seen_ids, "duplicate id " + fid)
    seen_ids.add(fid)
    for k in ["title", "spot", "definition", "code", "code_note", "example", "trap"]:
        check(isinstance(f[k], str) and f[k].strip(), "%s: %s must be a non-empty string" % (fid, k))
    check(3 <= len(f["approach"]) <= 7 and all(isinstance(x, str) and x for x in f["approach"]), "%s: approach needs 3-7 steps" % fid)
    check(4 <= len(f["variations"]) <= 6, "%s: 4-6 variations" % fid)
    for v in f["variations"]:
        check(set(v) == {"if", "then"} and v["if"] and v["then"], "%s: bad variation" % fid)
    check(len(f["members"]) >= 1, "%s: no members" % fid)
    for m in f["members"]:
        check(set(m) == {"title", "level", "change"} and isinstance(m["level"], int) and m["change"], "%s: bad member %s" % (fid, m))
    check(len(f["code"].splitlines()) <= 35, "%s: code is %d lines (max 35)" % (fid, len(f["code"].splitlines())))
    check("```" not in f["code"], "%s: code has fences" % fid)
    check(f["example"].rstrip().endswith("**") and f["example"].count("**") >= 2, "%s: example must end with a **bold** answer" % fid)
    for k in ["title", "spot", "definition", "code_note", "example", "trap"]:
        check(not TAG.search(f[k]), "%s: HTML tag in %s" % (fid, k))
    for s in f["approach"] + [v["if"] + " " + v["then"] for v in f["variations"]]:
        check(not TAG.search(s), "%s: HTML tag in list text" % fid)

# ------------------------------------------------------------------ (b) coverage
if os.path.exists(GRP):
    want = [q["title"] for q in json.load(open(GRP, encoding="utf-8"))]
    got = [m["title"] for f in fams for m in f["members"]]
    check(len(got) == len(set(got)), "a title appears in two families: %s" % sorted({t for t in got if got.count(t) > 1}))
    check(set(got) == set(want), "member titles differ from grp_dp.json: missing %s extra %s" % (sorted(set(want) - set(got)), sorted(set(got) - set(want))))
    lv = {q["title"]: q["level"] for q in json.load(open(GRP, encoding="utf-8"))}
    for f in fams:
        for m in f["members"]:
            check(lv.get(m["title"]) == m["level"], "level mismatch for " + m["title"])
else:
    print("NOTE: %s not found, skipping the title coverage check" % GRP)

# ------------------------------------------------------------------ (c) templates
def load(fid):
    f = next(x for x in fams if x["id"] == fid)
    ns = {}
    exec(compile(f["code"], fid, "exec"), ns)
    return f, ns

def bold_has(f, text):
    last = re.findall(r"\*\*(.+?)\*\*", f["example"])[-1]
    check(text in last, "%s: example's bold answer %r does not contain %r" % (f["id"], last, text))

# ---- family 1: grids
f, ns = load("fam-dp-1")
grid_dp = ns["grid_dp"]
MIN = lambda c, p: c + (min(p) if p else 0)
MAX = lambda c, p: c + (max(p) if p else 0)
def paths_rd(g):
    n, m = len(g), len(g[0])
    out = []
    def go(i, j, tot):
        tot += g[i][j]
        if i == n - 1 and j == m - 1:
            out.append(tot); return
        if i + 1 < n: go(i + 1, j, tot)
        if j + 1 < m: go(i, j + 1, tot)
    go(0, 0, 0)
    return out
def count_ways(g):
    n, m = len(g), len(g[0])
    def go(i, j):
        if g[i][j] == 1: return 0
        if i == n - 1 and j == m - 1: return 1
        return (go(i + 1, j) if i + 1 < n else 0) + (go(i, j + 1) if j + 1 < m else 0)
    return go(0, 0)
def falling(g):
    n = len(g)
    best = []
    def go(i, j, tot):
        tot += g[i][j]
        if i == n - 1: best.append(tot); return
        for d in (-1, 0, 1):
            if 0 <= j + d < n: go(i + 1, j + d, tot)
    for j in range(n): go(0, j, 0)
    return min(best)
def triangle(t):
    best = []
    def go(i, j, tot):
        tot += t[i][j]
        if i == len(t) - 1: best.append(tot); return
        go(i + 1, j, tot); go(i + 1, j + 1, tot)
    go(0, 0, 0)
    return min(best)
for _ in range(60):
    n, m = random.randint(1, 5), random.randint(1, 5)
    g = [[random.randint(0, 9) for _ in range(m)] for _ in range(n)]
    check(grid_dp(g, MIN) == min(paths_rd(g)), "grid min path " + str(g))
    check(grid_dp(g, MAX) == max(paths_rd(g)), "grid max path " + str(g))
    zeros = [[0] * m for _ in range(n)]
    cnt = lambda c, p: 0 if c == 1 else (sum(p) if p else 1)
    check(grid_dp(zeros, cnt) == count_ways(zeros), "unique paths %dx%d" % (n, m))
    ob = [[1 if random.random() < 0.25 else 0 for _ in range(m)] for _ in range(n)]
    check(grid_dp(ob, cnt) == count_ways(ob), "obstacle paths " + str(ob))
    sq = [[random.randint(-5, 9) for _ in range(n)] for _ in range(n)]
    check(grid_dp(sq, MIN, moves=((-1, -1), (-1, 0), (-1, 1)), end=min) == falling(sq), "falling " + str(sq))
    tr = [[random.randint(-5, 9) for _ in range(i + 1)] for i in range(n)]
    check(grid_dp(tr, MIN, moves=((-1, -1), (-1, 0)), end=min) == triangle(tr), "triangle " + str(tr))
check(ns["min_path"]([[1, 3, 1], [1, 5, 1], [4, 2, 1]]) == 7, "family 1 worked example")
bold_has(f, "7")

# ---- family 2: LCS
f, ns = load("fam-dp-2")
lcs = ns["lcs"]
def subseqs(s):
    return {"".join(c) for r in range(len(s) + 1) for c in itertools.combinations(s, r)}
def is_subseq(x, s):
    it = iter(s)
    return all(ch in it for ch in x)
def substrs(s):
    return {s[i:j] for i in range(len(s) + 1) for j in range(i, len(s) + 1)}
for _ in range(120):
    a = "".join(random.choice("abc") for _ in range(random.randint(0, 6)))
    b = "".join(random.choice("abc") for _ in range(random.randint(0, 6)))
    common = subseqs(a) & subseqs(b)
    ln, st = lcs(a, b)
    check(ln == max(len(x) for x in common), "lcs length %r %r" % (a, b))
    check(len(st) == ln and is_subseq(st, a) and is_subseq(st, b), "lcs string %r %r -> %r" % (a, b, st))
    cs = substrs(a) & substrs(b)
    ln2, st2 = lcs(a, b, substring=True)
    check(ln2 == max(len(x) for x in cs), "substring length %r %r" % (a, b))
    check(len(st2) == ln2 and st2 in a and st2 in b, "substring string %r %r" % (a, b))
    check(len(a) + len(b) - 2 * ln == min(len(a) + len(b) - 2 * len(x) for x in common), "delete formula")
check(lcs("abcde", "ace") == (3, "ace"), "family 2 worked example")
bold_has(f, "3")

# ---- family 3: two-string cost/count
f, ns = load("fam-dp-3")
two_string, edit_distance = ns["two_string"], ns["edit_distance"]
def edit_brute(a, b):
    from functools import lru_cache
    @lru_cache(None)
    def go(i, j):
        if i == len(a): return len(b) - j
        if j == len(b): return len(a) - i
        if a[i] == b[j]: return go(i + 1, j + 1)
        return 1 + min(go(i + 1, j), go(i, j + 1), go(i + 1, j + 1))
    return go(0, 0)
def ascii_brute(a, b):
    common = subseqs(a) & subseqs(b)
    return sum(map(ord, a)) + sum(map(ord, b)) - 2 * max(sum(map(ord, x)) for x in common)
def distinct_brute(s, t):
    return sum(1 for c in itertools.combinations(range(len(s)), len(t)) if "".join(s[i] for i in c) == t)
for _ in range(120):
    a = "".join(random.choice("abc") for _ in range(random.randint(0, 6)))
    b = "".join(random.choice("abc") for _ in range(random.randint(0, 6)))
    check(edit_distance(a, b) == edit_brute(a, b), "edit distance %r %r" % (a, b))
    asc = two_string(a, b, lambda i: sum(map(ord, a[:i])), lambda j: sum(map(ord, b[:j])),
                     lambda d, i, j: d[i - 1][j - 1],
                     lambda d, i, j: min(d[i - 1][j] + ord(a[i - 1]), d[i][j - 1] + ord(b[j - 1])))
    check(asc == ascii_brute(a, b), "ascii delete sum %r %r" % (a, b))
    dis = two_string(a, b, lambda i: 1, lambda j: 0,
                     lambda d, i, j: d[i - 1][j] + d[i - 1][j - 1],
                     lambda d, i, j: d[i - 1][j])
    check(dis == distinct_brute(a, b), "distinct subsequences %r %r" % (a, b))
check(edit_distance("ab", "b") == 1, "family 3 worked example")
bold_has(f, "1")

# ---- family 4: palindromic subsequence
f, ns = load("fam-dp-4")
lps, min_ins = ns["lps"], ns["min_insertions"]
def lps_brute(s):
    return max((len(x) for x in subseqs(s) if x == x[::-1]), default=0)
def ins_brute(s):
    # fewest letter insertions that give a palindrome, by BFS over strings
    alpha = sorted(set(s)) or ["a"]
    level, seen, d = {s}, {s}, 0
    while True:
        if any(x == x[::-1] for x in level):
            return d
        nxt = set()
        for x in level:
            for p in range(len(x) + 1):
                for ch in alpha:
                    y = x[:p] + ch + x[p:]
                    if y not in seen:
                        seen.add(y); nxt.add(y)
        level, d = nxt, d + 1
for _ in range(100):
    s = "".join(random.choice("abc") for _ in range(random.randint(0, 7)))
    check(lps(s) == lps_brute(s), "lps " + repr(s))
for _ in range(25):
    s = "".join(random.choice("abc") for _ in range(random.randint(0, 5)))
    check(min_ins(s) == ins_brute(s), "min insertions " + repr(s))
check(lps("bbab") == 3 and min_ins("bbab") == 1, "family 4 worked example")
bold_has(f, "LPS = 3, insertions = 1")

# ---- family 5: chains
f, ns = load("fam-dp-5")
chain_dp = ns["chain_dp"]
def chains(nums, ok):
    out = []
    for r in range(1, len(nums) + 1):
        for idx in itertools.combinations(range(len(nums)), r):
            if all(ok(nums[idx[k]], nums[idx[k + 1]]) for k in range(r - 1)):
                out.append(idx)
    return out
for _ in range(100):
    nums = [random.randint(-4, 8) for _ in range(random.randint(1, 8))]
    ch = chains(nums, lambda x, y: x < y)
    mx = max(len(c) for c in ch)
    best, ways, one, table = chain_dp(nums)
    check(best == mx, "LIS length " + str(nums))
    check(ways == sum(1 for c in ch if len(c) == mx), "LIS count " + str(nums))
    check(len(one) == best and all(one[k] < one[k + 1] for k in range(len(one) - 1)) and is_subseq(one, nums), "LIS print " + str(nums))
    # non-decreasing rule
    ch2 = chains(nums, lambda x, y: x <= y)
    check(chain_dp(nums, lambda x, y: x <= y)[0] == max(len(c) for c in ch2), "non-decreasing " + str(nums))
    # bitonic
    inc = chain_dp(nums)[3]
    dec = chain_dp(nums[::-1])[3][::-1]
    got = max([inc[i] + dec[i] - 1 for i in range(len(nums)) if inc[i] > 1 and dec[i] > 1], default=0)
    bb = 0
    for r in range(3, len(nums) + 1):
        for idx in itertools.combinations(range(len(nums)), r):
            v = [nums[i] for i in idx]
            for p in range(1, r - 1):
                if all(v[k] < v[k + 1] for k in range(p)) and all(v[k] > v[k + 1] for k in range(p, r - 1)):
                    bb = max(bb, r)
    check(got == bb, "bitonic %s got %d want %d" % (nums, got, bb))
    # divisible subset
    pos = [random.randint(1, 30) for _ in range(random.randint(1, 7))]
    pos = sorted(set(pos))
    dv = chain_dp(pos, lambda x, y: y % x == 0)
    mxd = max(r for r in range(1, len(pos) + 1) for c in itertools.combinations(pos, r)
              if all(x % y == 0 or y % x == 0 for x, y in itertools.combinations(c, 2)))
    check(dv[0] == mxd and all(x % y == 0 or y % x == 0 for x, y in itertools.combinations(dv[2], 2)), "divisible " + str(pos))
    # envelopes
    env = [[random.randint(1, 5), random.randint(1, 5)] for _ in range(random.randint(1, 7))]
    e2 = sorted(env, key=lambda e: (e[0], -e[1]))
    got = chain_dp([h for _, h in e2])[0]
    se = sorted(env)
    mxe = max(r for r in range(1, len(se) + 1) for c in itertools.combinations(se, r)
              if all(c[k][0] < c[k + 1][0] and c[k][1] < c[k + 1][1] for k in range(r - 1)))
    check(got == mxe, "envelopes " + str(env))
check(chain_dp([1, 3, 5, 4, 7])[:2] == (4, 2), "family 5 worked example")
bold_has(f, "length 4, count 2")

# ---- family 6: stock
f, ns = load("fam-dp-6")
stock = ns["stock"]
def stock_brute(prices, k, fee, cool):
    from functools import lru_cache
    n = len(prices)
    INF = 10 ** 9
    @lru_cache(None)
    def go(i, holding, free_from, left):
        # free_from: first day a buy is allowed; left: buys left
        if i == n: return 0
        best = go(i + 1, holding, free_from, left)
        if holding:
            best = max(best, prices[i] - fee + go(i + 1, 0, i + 1 + cool, left))
        elif i >= free_from and left > 0:
            best = max(best, -prices[i] + go(i + 1, 1, 0, left - 1))
        return best
    return go(0, 0, 0, INF if k is None else k)
for _ in range(150):
    pr = [random.randint(0, 9) for _ in range(random.randint(1, 9))]
    k = random.choice([None, 1, 2, 3])
    fee = random.choice([0, 0, 1, 2])
    cool = random.choice([0, 0, 1, 2])
    check(stock(pr, k=k, fee=fee, cool=cool) == stock_brute(pr, k, fee, cool), "stock %s k=%s fee=%s cool=%s" % (pr, k, fee, cool))
check(stock([3, 3, 5, 0, 0, 3, 1, 4], k=2) == 6, "stock III sample")
check(stock([2, 4, 1], k=2) == 2, "stock IV sample")
check(stock([1, 3, 2, 8, 4, 9], k=None, fee=2) == 8, "stock fee sample")
check(stock([1, 2, 3, 0, 2], k=None, cool=1) == 3, "stock cooldown sample")
check(stock([1, 3, 2, 8], k=None, fee=2) == 5, "family 6 worked example")
bold_has(f, "5")

# ---- family 7: tree
f, ns = load("fam-dp-7")
tree_down, inspectable = ns["tree_down"], ns["inspectable"]
def tree_brute(n, m, safe, edges):
    adj = {i: [] for i in range(1, n + 1)}
    for a, b in edges:
        adj[a].append(b); adj[b].append(a)
    cnt = 0
    def go(v, par, path):
        nonlocal cnt
        path = path + [safe[v]]
        run = mx = 0
        for s in path:
            run = run + 1 if s == 0 else 0
            mx = max(mx, run)
        kids = [u for u in adj[v] if u != par]
        if mx > m: return
        if not kids: cnt += 1
        for u in kids: go(u, v, path)
    go(1, 0, [])
    return cnt
for _ in range(150):
    n = random.randint(2, 11)
    edges = [(random.randint(1, i - 1), i) if random.random() < 0.8 else (i, random.randint(1, i - 1)) for i in range(2, n + 1)]
    safe = [None] + [random.randint(0, 1) for _ in range(n)]
    m = random.randint(1, 3)
    check(inspectable(n, m, safe, edges) == tree_brute(n, m, safe, edges), "tree n=%d m=%d %s %s" % (n, m, safe, edges))
check(inspectable(4, 1, [None, 0, 0, 1, 1], [(1, 2), (1, 3), (1, 4)]) == 2, "family 7 worked example")
bold_has(f, "2")

# ---- family 8: greedy
f, ns = load("fam-dp-8")
spk, by_weight, two_coins, best_baskets = ns["sort_then_pick"], ns["by_weight"], ns["two_coins"], ns["best_baskets"]
for _ in range(100):
    rows = [[random.randint(0, 20), random.randint(1, 9)] for _ in range(random.randint(1, 7))]
    out = by_weight(rows)
    check(sorted(map(tuple, out)) == sorted(map(tuple, rows)) and all(out[i][1] <= out[i + 1][1] for i in range(len(out) - 1)), "sort rows " + str(rows))
    coins = [random.randint(1, 20) for _ in range(random.randint(1, 8))]
    want = max(sum(c) for r in (1, 2) for c in itertools.combinations(coins, r)) if len(coins) >= 1 else 0
    check(two_coins(coins) == want, "two coins " + str(coins))
    n, m = random.randint(1, 5), random.randint(1, 4)
    ap = [[random.randint(0, 9) for _ in range(m)] for _ in range(n)]
    k = random.randint(1, n)
    want = max(sum(sum(ap[i]) for i in c) for c in itertools.combinations(range(n), k))
    check(best_baskets(ap, k) == want, "baskets " + str(ap))
check(best_baskets([[3, 9, 1], [4, 4, 8], [7, 2, 6]], 2) == 31, "family 8 worked example")
bold_has(f, "31")

# ------------------------------------------------------------------ (d)
if fails:
    print("%d FAILURE(S)" % len(fails))
    sys.exit(1)
print("FAMILIES DP CHECKS PASSED")
