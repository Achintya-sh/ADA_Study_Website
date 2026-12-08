#!/usr/bin/env python3
"""Checks src/data/solved/fam_greedy.json: schema, title coverage, and every
template / member solution against brute force. Run from the project root."""
import itertools
import json
import os
import random
import re
import sys
from collections import deque
from fractions import Fraction

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
JSON_PATH = os.path.join(ROOT, "src", "data", "solved", "fam_greedy.json")
GRP_PATH = "/private/tmp/claude-502/s/009228887964/scratchpad/grp_greedy.json"

errors = []


def fail(msg):
    errors.append(msg)


# ------------------------------------------------------------------ schema
def check_schema(data):
    fams = data.get("families")
    if not isinstance(fams, list) or not (4 <= len(fams) <= 6):
        fail("need 4-6 families")
        return []
    fkeys = ["id", "title", "spot", "definition", "approach", "code", "code_note",
             "example", "members", "variations", "trap"]
    mkeys = ["title", "level", "change", "approach", "code"]
    seen_ids = set()
    for f in fams:
        fid = f.get("id", "?")
        for k in fkeys:
            if k not in f:
                fail(f"{fid}: missing key {k}")
        if fid in seen_ids:
            fail(f"duplicate family id {fid}")
        seen_ids.add(fid)
        if not (3 <= len(f.get("approach", [])) <= 7):
            fail(f"{fid}: approach needs 3-7 steps")
        if not (4 <= len(f.get("variations", [])) <= 6):
            fail(f"{fid}: variations need 4-6 entries")
        for v in f.get("variations", []):
            if set(v) != {"if", "then"} or not v["if"] or not v["then"]:
                fail(f"{fid}: bad variation {v}")
        if len(f.get("code", "").splitlines()) > 35:
            fail(f"{fid}: template longer than 35 lines")
        if "**" not in f.get("example", ""):
            fail(f"{fid}: example must end with a bold answer")
        if not f.get("members"):
            fail(f"{fid}: no members")
        for m in f.get("members", []):
            for k in mkeys:
                if k not in m:
                    fail(f"{fid}/{m.get('title')}: missing {k}")
            if not isinstance(m.get("level"), int):
                fail(f"{m.get('title')}: level must be int")
            if len(m.get("approach", "").split()) > 25:
                fail(f"{m.get('title')}: approach over 25 words")
            if len(m.get("code", "").splitlines()) > 25:
                fail(f"{m.get('title')}: code over 25 lines")
        # text hygiene
        blob = json.dumps(f, ensure_ascii=False)
        if "</script>" in blob:
            fail(f"{fid}: contains </script>")
        for key in ("spot", "definition", "code_note", "example", "trap"):
            t = f.get(key, "")
            if "<" in t and re.search(r"</?[a-zA-Z]+[^>]*>", t):
                fail(f"{fid}: HTML in {key}")
            if t.lstrip().startswith("#"):
                fail(f"{fid}: markdown heading in {key}")
        for blk in [f.get("code", "")] + [m.get("code", "") for m in f.get("members", [])]:
            if "```" in blk:
                fail(f"{fid}: fence inside code")
    return fams


# ------------------------------------------------------------------ brute forces
def overlap_closed(a, b):          # share at least one point
    return not (a[1] < b[0] or b[1] < a[0])


def max_subset(items, compatible):
    best = 0
    n = len(items)
    for mask in range(1 << n):
        chosen = [items[i] for i in range(n) if mask >> i & 1]
        if len(chosen) <= best:
            continue
        if all(compatible(x, y) for x, y in itertools.combinations(chosen, 2)):
            best = len(chosen)
    return best


def brute_merge(iv):
    cur = [list(x) for x in iv]
    changed = True
    while changed:
        changed = False
        for i in range(len(cur)):
            for j in range(i + 1, len(cur)):
                if overlap_closed(cur[i], cur[j]):
                    cur[i] = [min(cur[i][0], cur[j][0]), max(cur[i][1], cur[j][1])]
                    del cur[j]
                    changed = True
                    break
            if changed:
                break
    return sorted(cur)


def brute_arrows(pts):
    lo = min(p[0] for p in pts)
    hi = max(p[1] for p in pts)
    cand = range(lo, hi + 1)
    for k in range(1, len(pts) + 1):
        for comb in itertools.combinations(cand, k):
            if all(any(s <= x <= e for x in comb) for s, e in pts):
                return k


def brute_platforms(arr, dep):
    return max(sum(1 for a, d in zip(arr, dep) if a <= t <= d)
               for t in range(min(arr), max(dep) + 1))


def brute_events(ev):
    maxday = max(e for _, e in ev)

    def rec(i, used):
        if i == len(ev):
            return 0
        best = rec(i + 1, used)
        s, e = ev[i]
        for d in range(s, e + 1):
            if not used >> d & 1:
                best = max(best, 1 + rec(i + 1, used | 1 << d))
        return best
    return rec(0, 0)


def brute_boats(people, limit):
    n = len(people)
    full = (1 << n) - 1
    memo = {0: 0}

    def f(mask):
        if mask in memo:
            return memo[mask]
        i = (mask & -mask).bit_length() - 1
        rest = mask & ~(1 << i)
        best = 1 + f(rest)
        for j in range(i + 1, n):
            if rest >> j & 1 and people[i] + people[j] <= limit:
                best = min(best, 1 + f(rest & ~(1 << j)))
        memo[mask] = best
        return best
    return f(full)


def brute_tokens(tokens, power):
    n = len(tokens)
    seen = {}

    def rec(p, sc, mask):
        key = (p, sc, mask)
        if key in seen:
            return seen[key]
        best = sc
        for i in range(n):
            if mask >> i & 1:
                continue
            if p >= tokens[i]:
                best = max(best, rec(p - tokens[i], sc + 1, mask | 1 << i))
            if sc >= 1:
                best = max(best, rec(p + tokens[i], sc - 1, mask | 1 << i))
        seen[key] = best
        return best
    return rec(power, 0, 0)


def brute_greatness(nums):
    return max(sum(1 for p, x in zip(perm, nums) if p > x)
               for perm in itertools.permutations(nums))


def brute_coin(amount, notes):
    INF = 10 ** 9
    dp = [0] + [INF] * amount
    for a in range(1, amount + 1):
        for c in notes:
            if c <= a and dp[a - c] + 1 < dp[a]:
                dp[a] = dp[a - c] + 1
    return dp[amount]


def brute_frac(val, wt, cap):
    n = len(val)
    best = Fraction(0)
    for mask in range(1 << n):
        w = sum(wt[i] for i in range(n) if mask >> i & 1)
        if w > cap:
            continue
        v = Fraction(sum(val[i] for i in range(n) if mask >> i & 1))
        rem = cap - w
        extra = Fraction(0)
        for j in range(n):
            if not mask >> j & 1:
                extra = max(extra, Fraction(val[j]) * min(wt[j], rem) / wt[j])
        best = max(best, v + extra)
    return best


def brute_pushes(word, keys):
    letters = sorted(set(word))
    cnt = {c: word.count(c) for c in letters}
    best = None
    for perm in itertools.permutations(letters):
        for assign in itertools.product(range(keys), repeat=len(letters)):
            used = [0] * keys
            cost = 0
            for ch, k in zip(perm, assign):
                used[k] += 1
                cost += cnt[ch] * used[k]
            if best is None or cost < best:
                best = cost
    return best


def brute_candy(r):
    n = len(r)
    best = None
    for c in itertools.product(range(1, n + 1), repeat=n):
        ok = all((r[i] <= r[i - 1] or c[i] > c[i - 1]) and
                 (r[i - 1] <= r[i] or c[i - 1] > c[i]) for i in range(1, n))
        if ok and (best is None or sum(c) < best):
            best = sum(c)
    return best


def brute_incr(target):
    n = len(target)
    start = (0,) * n
    dist = {start: 0}
    q = deque([start])
    goal = tuple(target)
    while q:
        u = q.popleft()
        if u == goal:
            return dist[u]
        for l in range(n):
            for r in range(l, n):
                v = list(u)
                for k in range(l, r + 1):
                    v[k] += 1
                v = tuple(v)
                if all(v[k] <= target[k] for k in range(n)) and v not in dist:
                    dist[v] = dist[u] + 1
                    q.append(v)


def brute_flips(t):
    n = len(t)
    start = "0" * n
    dist = {start: 0}
    q = deque([start])
    while q:
        u = q.popleft()
        if u == t:
            return dist[u]
        for i in range(n):
            v = u[:i] + "".join("1" if c == "0" else "0" for c in u[i:])
            if v not in dist:
                dist[v] = dist[u] + 1
                q.append(v)


def brute_stock2(p):
    memo = {}

    def rec(i, holding):
        if i == len(p):
            return 0
        if (i, holding) in memo:
            return memo[(i, holding)]
        best = rec(i + 1, holding)
        if holding:
            best = max(best, p[i] + rec(i + 1, False))
        else:
            best = max(best, -p[i] + rec(i + 1, True))
        memo[(i, holding)] = best
        return best
    return rec(0, False)


def brute_stock1(p):
    return max([0] + [p[j] - p[i] for i in range(len(p)) for j in range(i + 1, len(p))])


def brute_weak(props):
    return sum(1 for a, d in props if any(a2 > a and d2 > d for a2, d2 in props))


def gas_valid(gas, cost, s):
    tank = 0
    n = len(gas)
    for k in range(n):
        i = (s + k) % n
        tank += gas[i] - cost[i]
        if tank < 0:
            return False
    return True


def brute_palin(s, k):
    n = len(s)
    if k > n:
        return False
    for assign in itertools.product(range(k), repeat=n):
        groups = [[] for _ in range(k)]
        for ch, g in zip(s, assign):
            groups[g].append(ch)
        if all(groups) and all(sum(1 for c in set(g) if g.count(c) % 2) <= 1 for g in groups):
            return True
    return False


# ------------------------------------------------------------------ member tests
NOTES = [2000, 500, 200, 100, 50, 20, 10, 5, 2, 1]
N_RAND = 100


def rnd_intervals(r, n, hi=9, strict=True):
    out = []
    for _ in range(n):
        s = r.randint(0, hi - 1)
        e = r.randint(s + 1, hi) if strict else r.randint(s, hi)
        out.append([s, e])
    return out


def t_nonoverlap(fn, r):
    assert fn([[1, 2], [2, 4]]) == 0
    assert fn([[1, 2], [2, 4], [1, 4]]) == 1
    for _ in range(N_RAND):
        iv = rnd_intervals(r, r.randint(1, 7))
        exp = len(iv) - max_subset(iv, lambda a, b: a[1] <= b[0] or b[1] <= a[0])
        got = fn([list(x) for x in iv])
        assert got == exp, (iv, got, exp)


def t_meetings(fn, r):
    assert fn([1, 3, 0, 5, 8, 5], [2, 4, 6, 7, 9, 9]) == 4
    assert fn([10, 12, 20], [20, 25, 30]) == 1
    for _ in range(N_RAND):
        iv = rnd_intervals(r, r.randint(1, 7), hi=10)
        exp = max_subset(iv, lambda a, b: a[1] < b[0] or b[1] < a[0])
        got = fn([x[0] for x in iv], [x[1] for x in iv])
        assert got == exp, (iv, got, exp)


def t_arrows(fn, r):
    assert fn([[10, 16], [2, 8], [1, 6], [7, 12]]) == 2
    assert fn([[1, 2], [3, 4], [5, 6], [7, 8]]) == 4
    for _ in range(N_RAND):
        iv = rnd_intervals(r, r.randint(1, 6), hi=8, strict=False)
        got = fn([list(x) for x in iv])
        exp = brute_arrows(iv)
        assert got == exp, (iv, got, exp)


def t_merge(fn, r):
    assert fn([[1, 3], [2, 6], [8, 10], [15, 18]]) == [[1, 6], [8, 10], [15, 18]]
    assert fn([[1, 4], [4, 5]]) == [[1, 5]]
    for _ in range(N_RAND):
        iv = rnd_intervals(r, r.randint(1, 7), hi=14)
        got = fn([list(x) for x in iv])
        exp = brute_merge(iv)
        assert [list(x) for x in got] == exp, (iv, got, exp)


def t_insert(fn, r):
    assert fn([[1, 3], [6, 9]], [2, 5]) == [[1, 5], [6, 9]]
    assert fn([[1, 2], [3, 5], [6, 7], [8, 10], [12, 16]], [4, 8]) == [[1, 2], [3, 10], [12, 16]]
    for _ in range(N_RAND):
        pos, iv = 0, []
        for _ in range(r.randint(0, 5)):
            s = pos + r.randint(1, 3)
            e = s + r.randint(0, 3)
            iv.append([s, e])
            pos = e
        s = r.randint(0, 18)
        new = [s, s + r.randint(0, 6)]
        got = fn([list(x) for x in iv], list(new))
        exp = brute_merge(iv + [new])
        assert [list(x) for x in got] == exp, (iv, new, got, exp)


def t_platforms(fn, r):
    assert fn([900, 940, 950, 1100, 1500, 1800], [910, 1200, 1120, 1130, 1900, 2000]) == 3
    for _ in range(N_RAND):
        iv = rnd_intervals(r, r.randint(1, 7), hi=10, strict=False)
        arr, dep = [x[0] for x in iv], [x[1] for x in iv]
        got = fn(list(arr), list(dep))
        exp = brute_platforms(arr, dep)
        assert got == exp, (iv, got, exp)


def t_events(fn, r):
    assert fn([[1, 2], [2, 3], [3, 4]]) == 3
    assert fn([[1, 2], [2, 3], [3, 4], [1, 2]]) == 4
    for _ in range(N_RAND):
        ev = []
        for _ in range(r.randint(1, 7)):
            s = r.randint(1, 6)
            ev.append([s, r.randint(s, 7)])
        got = fn([list(x) for x in ev])
        exp = brute_events(ev)
        assert got == exp, (ev, got, exp)


def t_boats(fn, r):
    assert fn([1, 2], 3) == 1
    assert fn([3, 2, 2, 1], 3) == 3
    for _ in range(N_RAND):
        limit = r.randint(2, 10)
        people = [r.randint(1, limit) for _ in range(r.randint(1, 8))]
        got = fn(list(people), limit)
        exp = brute_boats(people, limit)
        assert got == exp, (people, limit, got, exp)


def t_tokens(fn, r):
    assert fn([100], 50) == 0
    assert fn([200, 100], 150) == 1
    assert fn([100, 200, 300, 400], 200) == 2
    for _ in range(N_RAND):
        tokens = [r.randint(0, 9) for _ in range(r.randint(1, 6))]
        power = r.randint(0, 12)
        got = fn(list(tokens), power)
        exp = brute_tokens(tokens, power)
        assert got == exp, (tokens, power, got, exp)


def t_greatness(fn, r):
    assert fn([1, 3, 5, 2, 1, 3, 1]) == 4
    assert fn([1, 2, 3, 4]) == 3
    for _ in range(N_RAND):
        nums = [r.randint(0, 5) for _ in range(r.randint(1, 7))]
        got = fn(list(nums))
        exp = brute_greatness(nums)
        assert got == exp, (nums, got, exp)


def t_pushes(fn, r):
    assert fn("xyzxyzxyzxyz") == 12
    for _ in range(N_RAND):
        k = r.randint(1, 3)
        letters = "abcde"[:r.randint(1, 5)]
        word = "".join(r.choice(letters) for _ in range(r.randint(1, 10)))
        got = fn(word, k)
        exp = brute_pushes(word, k)
        assert got == exp, (word, k, got, exp)
    # default 8 keys: 9 distinct letters -> the 9th letter costs 2
    assert fn("abcdefghi") == 10


def t_coin(fn, r):
    assert fn(43) == 4
    assert fn(3) == 2
    assert fn(0) == 0
    for _ in range(N_RAND):
        a = r.randint(0, 300)
        assert fn(a) == brute_coin(a, NOTES), a
    assert fn(10 ** 9) == 500000


def t_frac(fn, r):
    assert fn([60, 100, 120], [10, 20, 30], 50) == "240.000000"
    assert fn([10, 20, 30], [5, 10, 15], 100) == "60.000000"
    for _ in range(N_RAND):
        n = r.randint(1, 5)
        val = [r.randint(1, 9) for _ in range(n)]
        wt = [r.randint(1, 9) for _ in range(n)]
        cap = r.randint(1, 20)
        got = fn(list(val), list(wt), cap)
        exp = brute_frac(val, wt, cap)
        assert isinstance(got, str) and re.fullmatch(r"\d+\.\d{6}", got), got
        assert abs(Fraction(got) - exp) < Fraction(1, 10 ** 6), (val, wt, cap, got, float(exp))


def t_candy(fn, r):
    assert fn([1, 0, 2]) == 5
    assert fn([1, 2, 2]) == 4
    for _ in range(N_RAND):
        rt = [r.randint(0, 4) for _ in range(r.randint(1, 5))]
        got = fn(list(rt))
        exp = brute_candy(rt)
        assert got == exp, (rt, got, exp)


def t_incr(fn, r):
    assert fn([1, 2, 3, 2, 1]) == 3
    assert fn([3, 1, 1, 2]) == 4
    for _ in range(N_RAND):
        t = [r.randint(0, 3) for _ in range(r.randint(1, 4))]
        got = fn(list(t))
        exp = brute_incr(t)
        assert got == exp, (t, got, exp)


def t_flips(fn, r):
    assert fn("10111") == 3
    assert fn("101") == 3
    for _ in range(N_RAND):
        t = "".join(r.choice("01") for _ in range(r.randint(1, 8)))
        got = fn(t)
        exp = brute_flips(t)
        assert got == exp, (t, got, exp)


def t_stock2(fn, r):
    assert fn([7, 1, 5, 3, 6, 4]) == 7
    for _ in range(N_RAND):
        p = [r.randint(1, 9) for _ in range(r.randint(1, 9))]
        got = fn(list(p))
        exp = brute_stock2(p)
        assert got == exp, (p, got, exp)


def t_stock1(fn, r):
    assert fn([7, 1, 5, 3, 6, 4]) == 5
    assert fn([7, 6, 4, 3, 1]) == 0
    for _ in range(N_RAND):
        p = [r.randint(0, 9) for _ in range(r.randint(1, 9))]
        got = fn(list(p))
        exp = brute_stock1(p)
        assert got == exp, (p, got, exp)


def t_weak(fn, r):
    assert fn([[5, 5], [6, 3], [3, 6]]) == 0
    assert fn([[2, 2], [3, 3]]) == 1
    for _ in range(N_RAND):
        props = [[r.randint(1, 5), r.randint(1, 5)] for _ in range(r.randint(2, 8))]
        got = fn([list(x) for x in props])
        exp = brute_weak(props)
        assert got == exp, (props, got, exp)


def t_gas(fn, r):
    assert fn([1, 2, 3, 4, 5], [3, 4, 5, 1, 2]) == 3
    assert fn([2, 3, 4], [3, 4, 3]) == -1
    for _ in range(N_RAND):
        n = r.randint(1, 7)
        gas = [r.randint(0, 6) for _ in range(n)]
        cost = [r.randint(0, 6) for _ in range(n)]
        valid = [s for s in range(n) if gas_valid(gas, cost, s)]
        got = fn(list(gas), list(cost))
        if not valid:
            assert got == -1, (gas, cost, got)
        else:
            assert got in valid, (gas, cost, got, valid)


def t_palin(fn, r):
    assert fn("annabelle", 2) is True or fn("annabelle", 2) == True
    assert not fn("leetcode", 3)
    for _ in range(N_RAND):
        s = "".join(r.choice("abc") for _ in range(r.randint(1, 6)))
        k = r.randint(1, 4)
        got = fn(s, k)
        exp = brute_palin(s, k)
        assert bool(got) == exp and isinstance(got, bool), (s, k, got, exp)


TESTS = {
    "Non-Overlapping Intervals": ("remove_overlapping", t_nonoverlap),
    "N meetings in one room": ("max_meetings", t_meetings),
    "Minimum Number of Arrows required to Burst Balloons": ("find_min_arrow_shots", t_arrows),
    "Merging Intervals": ("merge_intervals", t_merge),
    "Insert Interval": ("insert_interval", t_insert),
    "Minimum Platforms Required": ("min_platforms", t_platforms),
    "Maximum Number of Events That Can Be Attended": ("max_events", t_events),
    "Save People": ("num_rescue_boats", t_boats),
    "Bag of Tokens": ("bag_of_tokens_score", t_tokens),
    "Maximize Greatness of an Array": ("maximize_greatness", t_greatness),
    "Minimum Number of Pushes to Type Word II": ("min_pushes", t_pushes),
    "Coin Change (Greedy)": ("min_coins", t_coin),
    "Fractional Knapsack": ("fractional_knapsack", t_frac),
    "Optimal Candy Allocation for Children": ("candy", t_candy),
    "Minimum Number of Increments on Subarrays to Form a Target Array": ("min_number_operations", t_incr),
    "Minimum Suffix Flips": ("min_flips", t_flips),
    "Best Time to Buy and Sell Stock II": ("max_profit_ii", t_stock2),
    "Best Time to Buy and Sell Stock": ("max_profit", t_stock1),
    "The Number of Weak Characters in the Game": ("number_of_weak_characters", t_weak),
    "Gas Stations": ("can_complete_circuit", t_gas),
    "Construct K Palindrome Strings": ("can_construct", t_palin),
}


# ------------------------------------------------------------------ template tests
def tpl_tests():
    r = random.Random(5)

    def t1(fn):
        assert fn([(1, 2), (2, 4), (1, 4)], True) == 2
        assert fn([(1, 2), (2, 4), (1, 4)], False) == 1
        for _ in range(N_RAND):
            iv = rnd_intervals(r, r.randint(1, 7))
            assert fn([tuple(x) for x in iv], True) == max_subset(iv, lambda a, b: a[1] <= b[0] or b[1] <= a[0])
            assert fn([tuple(x) for x in iv], False) == max_subset(iv, lambda a, b: a[1] < b[0] or b[1] < a[0])

    def t2(fn):
        assert fn([[1, 3], [2, 6], [8, 10]]) == [[1, 6], [8, 10]]
        assert fn([[1, 4], [4, 5]], True) == [[1, 5]]
        assert fn([[1, 4], [4, 5]], False) == [[1, 4], [4, 5]]
        for _ in range(N_RAND):
            iv = rnd_intervals(r, r.randint(1, 7), hi=14)
            assert fn([list(x) for x in iv]) == brute_merge(iv)

    def t3(fn):
        assert fn([3, 2, 2, 1], lambda small, large: small + large <= 3) == 3
        for _ in range(N_RAND):
            limit = r.randint(2, 10)
            p = [r.randint(1, limit) for _ in range(r.randint(1, 8))]
            assert fn(p, lambda a, b: a + b <= limit) == brute_boats(p, limit)

    def t4(fn):
        assert abs(fn([(6, 10), (5, 20), (4, 30)], 50) - 240) < 1e-9
        for _ in range(N_RAND):
            n = r.randint(1, 5)
            val = [r.randint(1, 9) for _ in range(n)]
            wt = [r.randint(1, 9) for _ in range(n)]
            cap = r.randint(1, 20)
            pieces = [(Fraction(v, w), w) for v, w in zip(val, wt)]
            assert abs(fn(pieces, cap) - float(brute_frac(val, wt, cap))) < 1e-6

    def t5(fn):
        assert fn([1, 2, 3, 2, 1]) == 3
        assert fn([3, 1, 1, 2]) == 4
        for _ in range(N_RAND):
            t = [r.randint(0, 3) for _ in range(r.randint(1, 4))]
            assert fn(t) == brute_incr(t)

    def t6(fn):
        assert fn([7, 1, 5, 3, 6, 4]) == 5
        for _ in range(N_RAND):
            p = [r.randint(0, 9) for _ in range(r.randint(1, 9))]
            assert fn(p) == brute_stock1(p)

    return {
        "fam-greedy-1": ("max_compatible", t1),
        "fam-greedy-2": ("sweep_merge", t2),
        "fam-greedy-3": ("pairs_two_pointers", t3),
        "fam-greedy-4": ("fill_best_first", t4),
        "fam-greedy-5": ("count_rises", t5),
        "fam-greedy-6": ("best_gap", t6),
    }


def run_code(code, fname, tester, label, seed=1):
    ns = {"__name__": "chk_ns"}
    try:
        exec(compile(code, label, "exec"), ns)
    except Exception as exc:  # noqa
        fail(f"{label}: exec error {exc!r}")
        return
    fn = ns.get(fname)
    if not callable(fn):
        fail(f"{label}: function {fname} not defined")
        return
    try:
        tester(fn) if label.startswith("template") else tester(fn, random.Random(seed))
    except AssertionError as exc:
        fail(f"{label}: wrong answer {exc}")
    except Exception as exc:  # noqa
        fail(f"{label}: runtime error {exc!r}")


# ------------------------------------------------------------------ main
def main():
    if not os.path.exists(JSON_PATH):
        print("missing", JSON_PATH)
        sys.exit(1)
    with open(JSON_PATH, encoding="utf-8") as fh:
        data = json.load(fh)
    fams = check_schema(data)

    titles = [m["title"] for f in fams for m in f.get("members", [])]
    if len(titles) != len(set(titles)):
        fail("a member title appears twice: " + str({t for t in titles if titles.count(t) > 1}))
    if os.path.exists(GRP_PATH):
        with open(GRP_PATH, encoding="utf-8") as fh:
            want = {q["title"] for q in json.load(fh)}
        if set(titles) != want:
            fail(f"title mismatch: missing {want - set(titles)}, extra {set(titles) - want}")
    else:
        print("note: grp_greedy.json not found, title-set check skipped")

    ttests = tpl_tests()
    for f in fams:
        fid = f["id"]
        if fid in ttests:
            fname, tester = ttests[fid]
            run_code(f["code"], fname, tester, f"template {fid}")
        else:
            fail(f"no template test for {fid}")
        for m in f["members"]:
            if m["title"] not in TESTS:
                fail(f"no test for member {m['title']}")
                continue
            fname, tester = TESTS[m["title"]]
            run_code(m["code"], fname, tester, f"member {m['title']}")

    if errors:
        print("FAILURES:")
        for e in errors:
            print(" -", e)
        sys.exit(1)
    print(f"{len(fams)} families, {len(titles)} members verified")
    print("FAMILIES GREEDY CHECKS PASSED")


if __name__ == "__main__":
    main()
