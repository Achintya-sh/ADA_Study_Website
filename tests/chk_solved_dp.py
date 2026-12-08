#!/usr/bin/env python3
"""Checks src/data/solved/dp.json: schema, coverage of the input titles,
and every entry's code against its worked example and brute-force oracles.
Run from the project root:  python3 tests/chk_solved_dp.py
"""
import itertools
import json
import os
import random
import re
import sys
from functools import lru_cache

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
JSON_PATH = os.path.join(ROOT, "src", "data", "solved", "dp.json")
INPUT_PATH = "/private/tmp/claude-502/s/009228887964/scratchpad/grp_dp.json"

random.seed(12345)
fails = []


def fail(msg):
    fails.append(msg)
    print("FAIL:", msg)


# ---------------------------------------------------------------- schema
data = json.load(open(JSON_PATH, encoding="utf-8"))
assert list(data.keys()) == ["sections"], "top-level must be exactly {'sections': [...]}"
Q_KEYS = ["title", "covers", "src", "spot", "idea", "code", "example", "trap"]
S_KEYS = ["id", "title", "big_idea", "questions"]
TEXT_FIELDS = ["title", "src", "spot", "idea", "example", "trap"]
all_covers = []
entries = {}
for si, sec in enumerate(data["sections"], 1):
    if sorted(sec.keys()) != sorted(S_KEYS):
        fail("section %d keys %s" % (si, sorted(sec.keys())))
    if sec["id"] != "sq-dp-%d" % si:
        fail("section id %r should be sq-dp-%d" % (sec["id"], si))
    if not sec["title"] or not sec["big_idea"] or not sec["questions"]:
        fail("section %d has an empty field" % si)
    if re.search(r"</?[a-zA-Z]|&[a-z#0-9]+;", sec["big_idea"] + sec["title"]):
        fail("html in section %d text" % si)
    for q in sec["questions"]:
        t = q.get("title", "?")
        if sorted(q.keys()) != sorted(Q_KEYS):
            fail("%s: keys %s" % (t, sorted(q.keys())))
            continue
        if t not in q["covers"]:
            fail("%s: main title missing from covers" % t)
        if not isinstance(q["covers"], list) or not all(isinstance(c, str) for c in q["covers"]):
            fail("%s: covers must be list of str" % t)
        for f in TEXT_FIELDS:
            if not isinstance(q[f], str) or not q[f].strip():
                fail("%s: field %s empty" % (t, f))
            elif re.search(r"</?[a-zA-Z][^>]*>|&[a-z#0-9]+;", q[f]):
                fail("%s: html/entity in %s" % (t, f))
            elif re.search(r"^#+ ", q[f], re.M):
                fail("%s: markdown heading in %s" % (t, f))
        if "**" not in q["example"]:
            fail("%s: example has no **bold** answer" % t)
        if not q["example"].rstrip().rstrip(".").endswith("**") and "**" not in q["example"]:
            fail("%s: example must contain bold" % t)
        if not q["spot"].startswith("“"):
            fail("%s: spot should start with a quoted clue" % t)
        if "```" in q["code"]:
            fail("%s: code has fences" % t)
        if len(q["code"].splitlines()) > 30:
            fail("%s: code is %d lines (>30)" % (t, len(q["code"].splitlines())))
        low = q["idea"].lower()
        for word in ("state", "base", "transition"):
            if sec["id"] not in ("sq-dp-6", "sq-dp-7") and word not in low:
                fail("%s: idea lacks %r" % (t, word))
        if re.search(r"(password|api[_ -]?key|secret|token)\s*[:=]", q["code"], re.I):
            fail("%s: looks like a credential" % t)
        all_covers.extend(q["covers"])
        entries[t] = q

# coverage
if os.path.exists(INPUT_PATH):
    want = [x["title"] for x in json.load(open(INPUT_PATH, encoding="utf-8"))]
    if len(all_covers) != len(set(all_covers)):
        dup = sorted({c for c in all_covers if all_covers.count(c) > 1})
        fail("titles covered more than once: %s" % dup)
    if set(all_covers) != set(want):
        fail("covers mismatch. missing=%s extra=%s" % (
            sorted(set(want) - set(all_covers)), sorted(set(all_covers) - set(want))))
else:
    print("note: input file missing, coverage check skipped")


def load(title):
    ns = {}
    exec(entries[title]["code"], ns)
    return ns


# ---------------------------------------------------------------- helpers
def rand_list(n, lo, hi):
    return [random.randint(lo, hi) for _ in range(n)]


def rand_str(n, alpha="abc"):
    return "".join(random.choice(alpha) for _ in range(n))


def subseqs(s):
    out = set()
    for r in range(len(s) + 1):
        for c in itertools.combinations(range(len(s)), r):
            out.add("".join(s[i] for i in c))
    return out


def is_subseq(sub, s):
    it = iter(s)
    return all(ch in it for ch in sub)


# ---------------------------------------------------------------- tests
def t_falling():
    f = load("Minimum Falling Path Sum")["min_fall_path_sum"]
    assert f([[1, 2, 3], [4, 5, 6], [7, 8, 9]]) == 12
    assert f([[5]]) == 5

    def brute(g):
        n = len(g)

        def go(i, j):
            if i == n - 1:
                return g[i][j]
            return g[i][j] + min(go(i + 1, k) for k in (j - 1, j, j + 1) if 0 <= k < n)
        return min(go(0, j) for j in range(n))
    for _ in range(100):
        n = random.randint(1, 5)
        g = [rand_list(n, -9, 9) for _ in range(n)]
        assert f(g) == brute(g), g


def t_triangle():
    f = load("Triangle Path Sum")["minimum_total"]
    assert f([[2], [3, 4], [6, 5, 7], [4, 1, 8, 3]]) == 11
    assert f([[-10]]) == -10

    def brute(t, i=0, j=0):
        if i == len(t) - 1:
            return t[i][j]
        return t[i][j] + min(brute(t, i + 1, j), brute(t, i + 1, j + 1))
    for _ in range(100):
        n = random.randint(1, 7)
        t = [rand_list(i + 1, -9, 9) for i in range(n)]
        assert f(t) == brute(t), t


def t_grid():
    ns = load("Minimum Path Sum")
    assert ns["min_path_sum"]([[1, 3, 1], [1, 5, 1], [4, 2, 1]]) == 7
    assert ns["max_coins"]([[1, 2], [3, 4]]) == 8
    assert ns["max_coins"]([[1, 3, 0], [2, 5, 1], [0, 6, 0]]) == 15
    assert ns["min_path_sum"]([[7]]) == 7

    def brute(g, pick):
        n, m = len(g), len(g[0])

        def go(i, j):
            if i == n - 1 and j == m - 1:
                return g[i][j]
            opts = []
            if i + 1 < n:
                opts.append(go(i + 1, j))
            if j + 1 < m:
                opts.append(go(i, j + 1))
            return g[i][j] + pick(opts)
        return go(0, 0)
    for _ in range(100):
        n, m = random.randint(1, 5), random.randint(1, 5)
        g = [rand_list(m, 0, 20) for _ in range(n)]
        assert ns["min_path_sum"](g) == brute(g, min), g
        assert ns["max_coins"](g) == brute(g, max), g


def t_unique():
    from math import comb
    ns = load("Unique Paths")
    assert ns["unique_paths"](3, 2) == 3
    assert ns["maze_obstacles"](3, 3, [[0, 0, 0], [0, 1, 0], [0, 0, 0]]) == 2
    assert ns["unique_paths"](100, 100) == comb(198, 99)
    assert ns["maze_obstacles"](1, 1, [[1]]) == 0
    assert ns["maze_obstacles"](1, 1, [[0]]) == 1
    for m in range(1, 7):
        for n in range(1, 7):
            assert ns["unique_paths"](m, n) == comb(m + n - 2, m - 1)

    def brute(g):
        m, n = len(g), len(g[0])

        def go(i, j):
            if i >= m or j >= n or g[i][j] == 1:
                return 0
            if i == m - 1 and j == n - 1:
                return 1
            return go(i + 1, j) + go(i, j + 1)
        return go(0, 0)
    for _ in range(100):
        m, n = random.randint(1, 6), random.randint(1, 6)
        g = [[1 if random.random() < 0.25 else 0 for _ in range(n)] for _ in range(m)]
        assert ns["maze_obstacles"](m, n, g) == brute(g) % (10**9 + 7), g
    # modulo check on a big empty grid
    assert ns["maze_obstacles"](100, 100, [[0] * 100 for _ in range(100)]) == comb(198, 99) % (10**9 + 7)


def inc_subseqs_best(nums):
    best, cnt = 0, 0
    n = len(nums)
    for r in range(n + 1):
        for c in itertools.combinations(range(n), r):
            if all(nums[c[k]] < nums[c[k + 1]] for k in range(len(c) - 1)):
                if r > best:
                    best, cnt = r, 1
                elif r == best:
                    cnt += 1
    return best, cnt


def t_lis():
    ns = load("Longest Increasing Subsequence")
    assert ns["length_of_lis"]([10, 9, 2, 5, 3, 7, 101, 18]) == 4
    assert ns["lis"]([10, 9, 2, 5, 3, 7, 101, 18]) == [2, 5, 7, 101]
    assert ns["length_of_lis"]([0, 8, 4, 12, 2, 10, 6, 14, 1, 9, 5, 13, 3, 11, 7, 15]) == 6
    assert ns["length_of_lis"]([7, 7, 7]) == 1
    for _ in range(100):
        nums = rand_list(random.randint(1, 9), -4, 6)
        best, _c = inc_subseqs_best(nums)
        assert ns["length_of_lis"](nums) == best, nums
        out = ns["lis"](nums)
        assert len(out) == best and is_subseq(out, nums)
        assert all(out[i] < out[i + 1] for i in range(len(out) - 1)), (nums, out)


def t_numlis():
    f = load("Number Of Longest Increasing Subsequence")["find_number_of_lis"]
    assert f([1, 3, 5, 4, 7]) == 2
    assert f([2, 2, 2, 2, 2]) == 5
    for _ in range(100):
        nums = rand_list(random.randint(1, 9), -4, 6)
        assert f(nums) == inc_subseqs_best(nums)[1], nums


def t_divisible():
    f = load("Largest Divisible Subset")["largest_divisible_subset"]
    assert f([3, 4, 16, 8]) == [4, 8, 16]
    assert len(f([1, 2, 3])) == 2
    for _ in range(100):
        nums = random.sample(range(1, 40), random.randint(1, 9))
        best = 0
        for r in range(len(nums) + 1):
            for c in itertools.combinations(nums, r):
                if all(a % b == 0 or b % a == 0 for a, b in itertools.combinations(c, 2)):
                    best = max(best, r)
        out = f(nums)
        assert len(out) == best, (nums, out, best)
        assert set(out) <= set(nums) and len(set(out)) == len(out)
        assert all(a % b == 0 or b % a == 0 for a, b in itertools.combinations(out, 2))


def t_bitonic():
    f = load("Longest Bitonic Subsequence")["lbs"]
    assert f([1, 11, 2, 10, 4, 5, 2, 1]) == 6
    assert f([1, 2, 3]) == 0 and f([3, 2, 1]) == 0

    def brute(nums):
        best = 0
        n = len(nums)
        for r in range(3, n + 1):
            for c in itertools.combinations(nums, r):
                for p in range(1, r - 1):
                    if all(c[k] < c[k + 1] for k in range(p)) and \
                       all(c[k] > c[k + 1] for k in range(p, r - 1)):
                        best = max(best, r)
        return best
    for _ in range(100):
        nums = rand_list(random.randint(1, 9), 1, 6)
        assert f(nums) == brute(nums), nums


def t_russian():
    f = load("Russian Doll Envelopes")["max_envelopes"]
    assert f([[5, 4], [6, 4], [6, 7], [2, 3]]) == 3
    assert f([[1, 1], [2, 2], [2, 3]]) == 2

    def brute(env):
        @lru_cache(None)
        def go(i):
            return 1 + max([go(j) for j in range(len(env))
                            if env[j][0] > env[i][0] and env[j][1] > env[i][1]] or [0])
        return max(go(i) for i in range(len(env)))
    for _ in range(100):
        env = [[random.randint(1, 5), random.randint(1, 5)] for _ in range(random.randint(1, 9))]
        assert f([e[:] for e in env]) == brute(tuple(map(tuple, env))), env


def lcs_len_brute(a, b):
    @lru_cache(None)
    def go(i, j):
        if i == len(a) or j == len(b):
            return 0
        if a[i] == b[j]:
            return 1 + go(i + 1, j + 1)
        return max(go(i + 1, j), go(i, j + 1))
    return go(0, 0)


def t_lcs():
    ns = load("Longest Common Subsequences")
    L, P = ns["longest_common_subsequence"], ns["print_lcs"]
    assert L("abcde", "ace") == 3 and P("abcde", "ace") == "ace"
    assert L("abc", "def") == 0 and P("abc", "def") == ""
    for _ in range(100):
        a, b = rand_str(random.randint(1, 8)), rand_str(random.randint(1, 8))
        # oracle by definition: longest common element of subsequence sets
        want = max(len(s) for s in subseqs(a) & subseqs(b))
        assert L(a, b) == want, (a, b)
        p = P(a, b)
        assert len(p) == want and is_subseq(p, a) and is_subseq(p, b), (a, b, p)


def t_substring():
    f = load("Find Longest common substring")["longest_common_substring"]
    assert f("abcdgh", "acdghr") == 4
    assert f("abc", "xyz") == 0
    for _ in range(100):
        a, b = rand_str(random.randint(1, 9)), rand_str(random.randint(1, 9))
        subs_a = {a[i:j] for i in range(len(a)) for j in range(i + 1, len(a) + 1)}
        want = max([len(s) for s in subs_a if s in b] or [0])
        assert f(a, b) == want, (a, b)


def t_lps():
    ns = load("Longest Palindromic Subsequence")
    f, g = ns["longest_palindrome_subseq"], ns["min_insertions"]
    assert f("xbcrcdb") == 5 and f("cbbd") == 2 and f("a") == 1
    assert g("mbadm") == 2 and g("a") == 0 and g("ab") == 1
    for _ in range(100):
        s = rand_str(random.randint(1, 10), "ab")
        want = max(len(x) for x in subseqs(s) if x == x[::-1])
        assert f(s) == want, s
    # brute min insertions: shortest palindrome that has s as a subsequence
    for _ in range(100):
        s = rand_str(random.randint(1, 5), "abc")
        n = len(s)
        found = None
        for L in range(n, 2 * n):
            h = (L + 1) // 2
            for half in itertools.product("abc", repeat=h):
                half = "".join(half)
                pal = half + half[::-1][L % 2:]
                if is_subseq(s, pal):
                    found = L - n
                    break
            if found is not None:
                break
        assert g(s) == found, (s, found, g(s))


def t_delete():
    f = load("Delete Operation for Two Strings")["min_distance"]
    assert f("sea", "eat") == 2 and f("newton", "wt") == 4
    for _ in range(100):
        a, b = rand_str(random.randint(1, 8)), rand_str(random.randint(1, 8))
        best = max(len(s) for s in subseqs(a) & subseqs(b))
        assert f(a, b) == len(a) + len(b) - 2 * best, (a, b)


def t_ascii():
    f = load("Minimum ASCII Delete Sum for Two Strings")["minimum_delete_sum"]
    assert f("sea", "eat") == 231 and f("delete", "leet") == 403
    for _ in range(100):
        a, b = rand_str(random.randint(1, 8)), rand_str(random.randint(1, 8))
        tot = sum(map(ord, a)) + sum(map(ord, b))
        best = max(sum(map(ord, s)) for s in subseqs(a) & subseqs(b))
        assert f(a, b) == tot - 2 * best, (a, b)


def t_edit():
    f = load("Edit Distance")["min_distance_edit"]
    assert f("horse", "ros") == 3 and f("intention", "execution") == 5 and f("family", "smile") == 3

    def brute(a, b):
        @lru_cache(None)
        def go(i, j):  # suffix based top-down recursion
            if i == len(a):
                return len(b) - j
            if j == len(b):
                return len(a) - i
            if a[i] == b[j]:
                return go(i + 1, j + 1)
            return 1 + min(go(i + 1, j), go(i, j + 1), go(i + 1, j + 1))
        return go(0, 0)
    for _ in range(100):
        a, b = rand_str(random.randint(1, 7)), rand_str(random.randint(1, 7))
        assert f(a, b) == brute(a, b), (a, b)
    # BFS oracle on tiny strings (independent of the recurrence)
    for _ in range(40):
        a, b = rand_str(random.randint(1, 4), "ab"), rand_str(random.randint(1, 4), "ab")
        seen, frontier, d = {a}, {a}, 0
        while b not in frontier:
            nxt = set()
            for s in frontier:
                for i in range(len(s) + 1):
                    for ch in "ab":
                        nxt.add(s[:i] + ch + s[i:])
                for i in range(len(s)):
                    nxt.add(s[:i] + s[i + 1:])
                    for ch in "ab":
                        nxt.add(s[:i] + ch + s[i + 1:])
            frontier = {x for x in nxt if len(x) <= 7} - seen
            seen |= frontier
            d += 1
        assert f(a, b) == d, (a, b, d)


def t_distinct():
    f = load("Distinct Subsequences")["num_distinct"]
    assert f("aab", "ab") == 2 and f("rabbbit", "rabbit") == 3 and f("babgbag", "bag") == 5
    for _ in range(100):
        s, t = rand_str(random.randint(1, 9), "ab"), rand_str(random.randint(1, 4), "ab")
        want = sum(1 for c in itertools.combinations(range(len(s)), len(t))
                   if all(s[i] == ch for i, ch in zip(c, t)))
        assert f(s, t) == want, (s, t)


def stock_brute(prices, k, fee=0, cooldown=False):
    n = len(prices)

    @lru_cache(None)
    def go(i, holding, left):
        if i >= n:
            return 0
        best = go(i + 1, holding, left)  # do nothing
        if holding:
            nxt = i + 2 if cooldown else i + 1
            best = max(best, prices[i] - fee + go(nxt, False, left))
        elif left > 0:
            best = max(best, -prices[i] + go(i + 1, True, left - 1))
        return best
    return go(0, False, k)


def t_stock():
    ns = load("Best Time to Buy and Sell Stock III")
    fk, f3 = ns["max_profit_k"], ns["max_profit_iii"]
    assert f3([3, 3, 5, 0, 0, 3, 1, 4]) == 6 and fk(2, [2, 4, 1]) == 2
    assert fk(2, [1, 2, 3, 4, 5]) == 4 and fk(1, [7, 6, 4, 3, 1]) == 0
    for _ in range(100):
        pr = rand_list(random.randint(1, 10), 0, 9)
        k = random.randint(1, 4)
        assert fk(k, pr) == stock_brute(tuple(pr), k), (k, pr)
        assert f3(pr) == stock_brute(tuple(pr), 2), pr


def t_cooldown():
    f = load("Best Time to Buy and Sell Stock with Cooldown")["max_profit_cooldown"]
    assert f([1, 2, 3, 0, 2]) == 3 and f([1]) == 0
    for _ in range(100):
        pr = rand_list(random.randint(1, 10), 0, 9)
        assert f(pr) == stock_brute(tuple(pr), 10**6, cooldown=True), pr


def t_fee():
    f = load("Best Time to Buy and Sell Stock VI")["max_profit_fee"]
    assert f([1, 3, 2, 8, 4, 9], 2) == 8 and f([1, 3, 7, 5, 10, 3], 3) == 6
    for _ in range(100):
        pr = rand_list(random.randint(1, 10), 1, 9)
        fee = random.randint(0, 4)
        assert f(pr, fee) == stock_brute(tuple(pr), 10**6, fee=fee), (pr, fee)


def t_tree():
    f = load("Network Technician's Mission")["inspectable_leaves"]
    assert f(4, 1, [0, 0, 1, 1], [(1, 2), (1, 3), (1, 4)]) == 2

    def brute(n, m, safe, edges):
        adj = {i: [] for i in range(1, n + 1)}
        for a, b in edges:
            adj[a].append(b)
            adj[b].append(a)
        cnt = 0

        def go(v, par, path):
            nonlocal cnt
            path = path + [safe[v - 1]]
            kids = [u for u in adj[v] if u != par]
            if not kids:
                run = best = 0
                for s in path:
                    run = run + 1 if s == 0 else 0
                    best = max(best, run)
                if best <= m:
                    cnt += 1
            for u in kids:
                go(u, v, path)
        go(1, 0, [])
        return cnt
    for _ in range(100):
        n = random.randint(2, 12)
        labels = list(range(2, n + 1))
        random.shuffle(labels)
        order = [1] + labels
        edges = []
        for i in range(1, n):
            p = order[random.randint(0, i - 1)]
            c = order[i]
            edges.append((p, c) if random.random() < 0.5 else (c, p))
        safe = [random.randint(0, 1) for _ in range(n)]
        m = random.randint(1, 4)
        assert f(n, m, safe, edges) == brute(n, m, safe, edges), (n, m, safe, edges)
    # deep path: no recursion problems
    n = 100000
    edges = [(i, i + 1) for i in range(1, n)]
    assert f(n, 1, [1] * n, edges) == 1


def t_cargo():
    f = load("The Cargo Weight Registry")["cargo_weight_registry"]
    assert f(5, [[30, 200], [10, 150], [40, 300], [20, 100], [10, 250]]) == \
        [[20, 100], [10, 150], [30, 200], [10, 250], [40, 300]]
    for _ in range(100):
        sh = [[random.randint(0, 9), random.randint(1, 9)] for _ in range(random.randint(1, 8))]
        out = f(len(sh), [r[:] for r in sh])
        assert sorted(map(tuple, out)) == sorted(map(tuple, sh))
        assert all(out[i][1] <= out[i + 1][1] for i in range(len(out) - 1))


def t_coins():
    f = load("Bag of Coins (Partial)")["bag_of_coins"]
    assert f([3, 15, 8, 15, 2, 11, 6]) == 30 and f([10**9]) == 10**9
    assert f([20, 4, 17, 9, 1, 25, 13, 6]) == 45
    for _ in range(100):
        c = rand_list(random.randint(1, 8), 1, 20)
        want = max(sum(x) for r in (1, 2) for x in itertools.combinations(c, r))
        assert f(c) == want, c


def t_apples():
    f = load("Apple Baskets (Partial)")["max_apples"]
    assert f(3, 3, 2, [[3, 9, 1], [4, 4, 8], [7, 2, 6]]) == 31
    assert f(2, 3, 1, [[5, 1, 2], [3, 8, 4]]) == 15
    for _ in range(100):
        n, m = random.randint(1, 6), random.randint(1, 4)
        k = random.randint(1, n)
        a = [rand_list(m, 0, 9) for _ in range(n)]
        want = max(sum(sum(a[i]) for i in c) for c in itertools.combinations(range(n), k))
        assert f(n, m, k, a) == want


TESTS = {
    "Minimum Falling Path Sum": t_falling,
    "Triangle Path Sum": t_triangle,
    "Minimum Path Sum": t_grid,
    "Unique Paths": t_unique,
    "Longest Increasing Subsequence": t_lis,
    "Number Of Longest Increasing Subsequence": t_numlis,
    "Largest Divisible Subset": t_divisible,
    "Longest Bitonic Subsequence": t_bitonic,
    "Russian Doll Envelopes": t_russian,
    "Longest Common Subsequences": t_lcs,
    "Find Longest common substring": t_substring,
    "Longest Palindromic Subsequence": t_lps,
    "Delete Operation for Two Strings": t_delete,
    "Minimum ASCII Delete Sum for Two Strings": t_ascii,
    "Edit Distance": t_edit,
    "Distinct Subsequences": t_distinct,
    "Best Time to Buy and Sell Stock III": t_stock,
    "Best Time to Buy and Sell Stock with Cooldown": t_cooldown,
    "Best Time to Buy and Sell Stock VI": t_fee,
    "Network Technician's Mission": t_tree,
    "The Cargo Weight Registry": t_cargo,
    "Bag of Coins (Partial)": t_coins,
    "Apple Baskets (Partial)": t_apples,
}

for title in entries:
    if title not in TESTS:
        fail("no test written for entry %r" % title)
for title, fn in TESTS.items():
    if title not in entries:
        fail("test for missing entry %r" % title)
        continue
    try:
        fn()
    except Exception as e:  # noqa
        import traceback
        fail("%s: %s: %s\n%s" % (title, type(e).__name__, e, traceback.format_exc(limit=3)))

if fails:
    print("%d failure(s)" % len(fails))
    sys.exit(1)
print("SOLVED DP CHECKS PASSED")
