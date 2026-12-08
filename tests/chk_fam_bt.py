#!/usr/bin/env python3
"""Checks src/data/solved/fam_bt.json: schema, coverage of the input titles,
and that every family's code template matches a brute force and its own
worked example. Run from the project root: python3 tests/chk_fam_bt.py"""
import itertools
import json
import os
import random
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
FAM = os.path.join(ROOT, "src", "data", "solved", "fam_bt.json")
GRP = "/private/tmp/claude-502/s/009228887964/scratchpad/grp_bt.json"

fails = []


def check(cond, msg):
    if not cond:
        fails.append(msg)
        print("FAIL:", msg)


# ---------------------------------------------------------------- (a) schema
data = json.load(open(FAM, encoding="utf-8"))
fams = data["families"]
check(3 <= len(fams) <= 6, "3-6 families, got %d" % len(fams))
KEYS = ["id", "title", "spot", "definition", "approach", "code", "code_note",
        "example", "members", "variations", "trap"]
TAG = re.compile(r"</?[A-Za-z][^>]*>")
ids = set()
for f in fams:
    check(list(f.keys()) == KEYS or set(f.keys()) == set(KEYS),
          "%s keys %s" % (f.get("id"), list(f.keys())))
    check(f["id"] not in ids, "duplicate id " + f["id"])
    ids.add(f["id"])
    check(re.fullmatch(r"fam-bt-\d+", f["id"]) is not None, "bad id " + f["id"])
    for k in ("title", "spot", "definition", "code", "code_note", "example", "trap"):
        check(isinstance(f[k], str) and f[k].strip(), "%s.%s empty" % (f["id"], k))
    for k in ("title", "spot", "definition", "code_note", "example", "trap"):
        check(not TAG.search(f[k]), "%s.%s contains an HTML tag" % (f["id"], k))
    check(3 <= len(f["approach"]) <= 7, "%s approach has %d steps" % (f["id"], len(f["approach"])))
    for s in f["approach"]:
        check(isinstance(s, str) and s.strip() and not TAG.search(s), "%s bad step" % f["id"])
    check(len(f["code"].rstrip("\n").split("\n")) <= 35, "%s code > 35 lines" % f["id"])
    check("```" not in f["code"], "%s code has fences" % f["id"])
    check(re.search(r"\*\*[^*]+\*\*\s*$", f["example"]) is not None,
          "%s example must end with a bold answer" % f["id"])
    check(len(f["members"]) >= 1, "%s no members" % f["id"])
    for m in f["members"]:
        check(set(m.keys()) == {"title", "level", "change"}, "%s member keys" % f["id"])
        check(isinstance(m["level"], int) and isinstance(m["title"], str)
              and isinstance(m["change"], str) and m["change"].strip()
              and not TAG.search(m["change"]), "%s member %s" % (f["id"], m.get("title")))
    check(4 <= len(f["variations"]) <= 6, "%s has %d variations" % (f["id"], len(f["variations"])))
    for v in f["variations"]:
        check(set(v.keys()) == {"if", "then"} and v["if"].strip() and v["then"].strip()
              and not TAG.search(v["if"]) and not TAG.search(v["then"]),
              "%s bad variation" % f["id"])

# ------------------------------------------------------------- (b) coverage
if os.path.exists(GRP):
    grp = json.load(open(GRP, encoding="utf-8"))
    want = {q["title"]: q["level"] for q in grp}
    seen = {}
    for f in fams:
        for m in f["members"]:
            check(m["title"] not in seen,
                  "title in two families: %s (%s, %s)" % (m["title"], seen.get(m["title"]), f["id"]))
            seen[m["title"]] = f["id"]
            if m["title"] in want:
                check(want[m["title"]] == m["level"], "level mismatch " + m["title"])
    check(set(seen) == set(want),
          "titles differ: missing %s extra %s" % (sorted(set(want) - set(seen)),
                                                  sorted(set(seen) - set(want))))
else:
    print("NOTE: %s not found; skipping the title coverage check" % GRP)


def load(fid, fn):
    f = next(x for x in fams if x["id"] == fid)
    ns = {}
    exec(compile(f["code"], fid, "exec"), ns)
    return ns[fn], f


def bold(f):
    return re.findall(r"\*\*([^*]+)\*\*", f["example"])[-1]


rnd = random.Random(7)

# ===================================================================== FAM 1
build, f1 = load("fam-bt-1", "build")
CH = "aeiou1234@"
DIG, VOW = set("1234"), set("aeiou")


def pw_gen(n, level):
    def allowed(cur, ch):
        if level >= 2:
            if cur and cur[-1] == ch:
                return False
            if ch in DIG and sum(c in DIG for c in cur) == 2:
                return False
        if level >= 3:
            if ch == "@" and (not cur or len(cur) == n - 1 or "@" in cur):
                return False
            if ch in DIG and cur and cur[-1] in DIG:
                return False
        return True

    def done(cur):
        return len(cur) == n and (level < 3 or any(c in VOW for c in cur))
    return ["".join(t) for t in build(n, lambda i: CH, allowed, done)]


def pw_ok(p, level):
    n = len(p)
    if level >= 2:
        if any(p[i] == p[i + 1] for i in range(n - 1)):
            return False
        if sum(c in DIG for c in p) > 2:
            return False
    if level >= 3:
        if p[0] == "@" or p[-1] == "@" or p.count("@") > 1:
            return False
        if any(p[i] in DIG and p[i + 1] in DIG for i in range(n - 1)):
            return False
        if not any(c in VOW for c in p):
            return False
    return True


for level in (1, 2, 3):
    for n in range(1, 5 if level < 3 else 6):
        got = pw_gen(n, level)
        exp = ["".join(t) for t in itertools.product(CH, repeat=n) if pw_ok("".join(t), level)]
        check(got == exp, "F1 password level %d n=%d mismatch (%d vs %d)" % (level, n, len(got), len(exp)))
check(pw_gen(1, 3) == list("aeiou"), "F1 password 3 n=1 should be vowels only")

for N in range(1, 6):
    got = build(N, lambda i: range(1, N + 1), lambda cur, ch: ch not in cur, lambda cur: len(cur) == N)
    check(got == list(itertools.permutations(range(1, N + 1))), "F1 permutations N=%d" % N)

for s in ["a1b2", "", "7", "AbC", "xyz9Q"]:
    got = ["".join(t) for t in build(len(s), lambda i: sorted({s[i].lower(), s[i].upper()}),
                                     lambda cur, ch: True, lambda cur: len(cur) == len(s))]
    exp = ["".join(t) for t in itertools.product(*[sorted({c.lower(), c.upper()}) for c in s])]
    check(sorted(got) == sorted(exp) and len(got) == len(set(got)), "F1 case combos " + s)


def is_subseq_brute(t, s):
    pos = 0
    for ch in t:
        pos = s.find(ch, pos)
        if pos < 0:
            return False
        pos += 1
    return True


def lsr_template(s, k):
    cnt = {c: s.count(c) for c in set(s)}
    chars = sorted((c for c in cnt if cnt[c] >= k), reverse=True)

    def ok(t):
        it = iter(s)
        return all(c in it for c in t * k)
    res = build(len(s) // k, lambda i: chars, lambda cur, ch: ok("".join(cur) + ch),
                lambda cur: True)
    return max(("".join(t) for t in res), key=lambda x: (len(x), x))


def lsr_brute(s, k):
    subs = {""}
    for mask in range(1 << len(s)):
        subs.add("".join(s[i] for i in range(len(s)) if mask >> i & 1))
    good = [t for t in subs if is_subseq_brute(t * k, s)]
    return max(good, key=lambda x: (len(x), x))


for s, k, ans in [("abcabcabc", 3, "abc"), ("abacbc", 2, "bc"), ("zzzzz", 2, "zz")]:
    check(lsr_template(s, k) == ans == lsr_brute(s, k), "F1 LSR sample " + s)
for _ in range(60):
    s = "".join(rnd.choice("abc") for _ in range(rnd.randint(2, 11)))
    k = rnd.randint(2, 3)
    check(lsr_template(s, k) == lsr_brute(s, k), "F1 LSR random %s %d" % (s, k))

ex = build(3, lambda i: "ab", lambda cur, ch: not cur or cur[-1] != ch, lambda cur: len(cur) == 3)
check(", ".join("".join(t) for t in ex) == bold(f1) == "aba, bab", "F1 example answer")

# ===================================================================== FAM 2
combos, f2 = load("fam-bt-2", "combos")


def norm(lst):
    return sorted(tuple(sorted(x)) for x in lst)


def all_sets(nums):
    out = set()
    for r in range(len(nums) + 1):
        for c in itertools.combinations(nums, r):
            out.add(tuple(sorted(c)))
    return out


for _ in range(80):
    n = rnd.randint(0, 7)
    uniq = rnd.sample(range(-5, 12), n)
    got = combos(uniq)
    check(norm(got) == sorted(all_sets(uniq)) and len(got) == 2 ** n, "F2 Find Subsets %s" % uniq)
    dup = [rnd.randint(1, 4) for _ in range(rnd.randint(0, 7))]
    got = combos(dup, skip_dups=True)
    check(norm(got) == sorted(all_sets(dup)) and len(got) == len(set(map(tuple, got))),
          "F2 Subsets II %s" % dup)
    # combination sum with reuse
    cs = sorted(rnd.sample(range(1, 9), rnd.randint(1, 4)))
    t = rnd.randint(1, 14)
    got = combos(cs, reuse=True, target=t)
    exp = set()
    for mult in itertools.product(*[range(t // v + 1) for v in cs]):
        if sum(m * v for m, v in zip(mult, cs)) == t:
            exp.add(tuple(sorted(v for m, v in zip(mult, cs) for _ in range(m))))
    check(norm(got) == sorted(exp) and len(got) == len(exp), "F2 Combination sums %s %d" % (cs, t))
    # Combination Sum II (both flags)
    dd = [rnd.randint(1, 6) for _ in range(rnd.randint(1, 7))]
    t = rnd.randint(1, 12)
    got = combos(dd, skip_dups=True, target=t)
    exp = {s for s in all_sets(dd) if sum(s) == t}
    check(norm(got) == sorted(exp) and len(got) == len(exp), "F2 Comb Sum II %s %d" % (dd, t))

for k in range(1, 6):
    for n in range(1, 46):
        got = combos(range(1, 10), k=k, target=n)
        exp = [c for c in itertools.combinations(range(1, 10), k) if sum(c) == n]
        check(norm(got) == sorted(exp), "F2 Comb Sum III k=%d n=%d" % (k, n))
check(norm(combos(range(1, 10), k=3, target=9)) == [(1, 2, 6), (1, 3, 5), (2, 3, 4)], "F2 CS3 sample")
check(norm(combos([1, 2, 3], reuse=True, target=3)) == [(1, 1, 1), (1, 2), (3,)], "F2 combo sums sample")
check(len(combos(range(1, 8), k=3)) == 35, "F2 C(7,3)")
ex = combos([1, 2, 2], skip_dups=True)
check(", ".join("[" + ",".join(map(str, x)) + "]" for x in ex) == bold(f2)
      == "[], [1], [1,2], [1,2,2], [2], [2,2]", "F2 example answer")

# ===================================================================== FAM 3
cut, f3 = load("fam-bt-3", "cut")


def ip_template(s):
    def piece_ok(p, parts):
        return len(parts) < 4 and (len(p) == 1 or p[0] != "0") and int(p) <= 255
    return sorted(".".join(p) for p in cut(s, 3, piece_ok, lambda parts: len(parts) == 4))


def ip_brute(s):
    out = []
    for a, b, c in itertools.combinations(range(1, len(s)), 3):
        ps = [s[:a], s[a:b], s[b:c], s[c:]]
        if all(str(int(p)) == p and int(p) <= 255 for p in ps):
            out.append(".".join(ps))
    return sorted(out)


for s, exp in [("25525511135", ["255.255.11.135", "255.255.111.35"]), ("0000", ["0.0.0.0"]),
               ("101023", sorted(["1.0.10.23", "1.0.102.3", "10.1.0.23", "10.10.2.3", "101.0.2.3"]))]:
    check(ip_template(s) == exp == ip_brute(s), "F3 IP sample " + s)
for _ in range(150):
    s = "".join(rnd.choice("0125") for _ in range(rnd.randint(1, 12)))
    check(ip_template(s) == ip_brute(s), "F3 IP random " + s)


def wb_template(s, words):
    ws = set(words)
    r = cut(s, max(map(len, ws)), lambda p, parts: p in ws, lambda parts: True)
    return sorted(" ".join(p) for p in r)


def wb_brute(s, words):
    ws = set(words)
    out = []
    for mask in range(1 << max(len(s) - 1, 0)):
        cuts = [0] + [i + 1 for i in range(len(s) - 1) if mask >> i & 1] + [len(s)]
        ps = [s[cuts[i]:cuts[i + 1]] for i in range(len(cuts) - 1)]
        if all(p in ws for p in ps):
            out.append(" ".join(ps))
    return sorted(out)


check(wb_template("catsanddog", ["cat", "cats", "and", "sand", "dog"])
      == ["cat sand dog", "cats and dog"], "F3 word break sample")
for _ in range(120):
    s = "".join(rnd.choice("ab") for _ in range(rnd.randint(1, 10)))
    pool = ["a", "b", "aa", "ab", "ba", "bb", "aab", "abb", "bab", "aaa"]
    words = rnd.sample(pool, rnd.randint(1, 6))
    check(wb_template(s, words) == wb_brute(s, words), "F3 word break random %s %s" % (s, words))
check(", ".join(wb_template("catsand", ["cat", "cats", "and", "sand"])) == bold(f3)
      == "cat sand, cats and", "F3 example answer")

# ===================================================================== FAM 4
walk, f4 = load("fam-bt-4", "walk")
MOVES = [("D", (1, 0)), ("L", (0, -1)), ("R", (0, 1)), ("U", (-1, 0))]


def grid_nbrs(R, C):
    return lambda x: [(d, (x[0] + dr, x[1] + dc)) for d, (dr, dc) in MOVES
                      if 0 <= x[0] + dr < R and 0 <= x[1] + dc < C]


def rat_template(maze):
    n = len(maze)
    res = walk([((0, 0), "")], grid_nbrs(n, n), lambda y, k: maze[y[0]][y[1]] == 1,
               lambda x, k: x == (n - 1, n - 1))
    return ["".join(p) for p in res] or ["-1"]


def rat_brute(maze):
    n = len(maze)
    out = []
    if maze[0][0] != 1:
        return ["-1"]
    stack = [((0, 0), frozenset([(0, 0)]), "")]
    while stack:
        (r, c), vis, path = stack.pop()
        if (r, c) == (n - 1, n - 1):
            out.append(path)
            continue
        for d, (dr, dc) in MOVES:
            nr, nc = r + dr, c + dc
            if 0 <= nr < n and 0 <= nc < n and maze[nr][nc] == 1 and (nr, nc) not in vis:
                stack.append(((nr, nc), vis | {(nr, nc)}, path + d))
    return sorted(out) or ["-1"]


check(rat_template([[1, 0, 0, 0], [1, 1, 0, 1], [1, 1, 0, 0], [0, 1, 1, 1]])
      == ["DDRDRR", "DRDDRR"], "F3 rat sample (sorted order straight out)")
check(rat_template([[1, 0], [1, 0]]) == ["-1"], "F4 rat sample 2")
for _ in range(120):
    n = rnd.randint(2, 4)
    maze = [[1 if rnd.random() < 0.75 else 0 for _ in range(n)] for _ in range(n)]
    check(rat_template(maze) == rat_brute(maze) or sorted(rat_template(maze)) == rat_brute(maze),
          "F4 rat random %s" % maze)
    got = rat_template(maze)
    check(got == sorted(got), "F4 rat order not sorted %s" % maze)


def ws_template(board, word):
    R, C = len(board), len(board[0])
    starts = [((r, c), "") for r in range(R) for c in range(C)]
    res = walk(starts, grid_nbrs(R, C), lambda y, k: board[y[0]][y[1]] == word[k],
               lambda x, k: k == len(word))
    return len(res) > 0


def ws_brute(board, word):
    R, C = len(board), len(board[0])
    cells = [(r, c) for r in range(R) for c in range(C)]
    for tup in itertools.permutations(cells, len(word)):
        if all(board[r][c] == ch for (r, c), ch in zip(tup, word)) and \
           all(abs(a[0] - b[0]) + abs(a[1] - b[1]) == 1 for a, b in zip(tup, tup[1:])):
            return True
    return False


sample = ["ABCE", "SFCS", "ADEE"]
check(ws_template(sample, "ABCCED") and not ws_template(sample, "ABCB"), "F4 word search sample")
for _ in range(120):
    R, C = rnd.randint(1, 3), rnd.randint(1, 3)
    board = ["".join(rnd.choice("AB") for _ in range(C)) for _ in range(R)]
    word = "".join(rnd.choice("AB") for _ in range(rnd.randint(1, min(5, R * C))))
    check(ws_template(board, word) == ws_brute(board, word), "F4 word search %s %s" % (board, word))


def make_tree(depth):
    if depth == 0 or rnd.random() < 0.25:
        return None
    return (rnd.randint(1, 9), make_tree(depth - 1), make_tree(depth - 1))


def tree_template(t):
    if t is None:
        return []
    nodes = {}

    def reg(x):
        if x is not None:
            nodes[id(x)] = x
            reg(x[1])
            reg(x[2])
    reg(t)
    return [p for p in walk([(id(t), t[0])],
                            lambda i: [(nodes[j][0], j) for j in
                                       (id(nodes[i][1]) if nodes[i][1] else None,
                                        id(nodes[i][2]) if nodes[i][2] else None) if j is not None],
                            lambda y, k: True,
                            lambda i, k: nodes[i][1] is None and nodes[i][2] is None)]


def tree_brute(t):
    if t is None:
        return []
    if t[1] is None and t[2] is None:
        return [[t[0]]]
    return [[t[0]] + p for sub in (t[1], t[2]) for p in tree_brute(sub)]


for _ in range(100):
    t = make_tree(4)
    check(tree_template(t) == tree_brute(t), "F4 tree paths %s" % (t,))
# sample from the statement: preorder 50 25 -1 -1 12 37 -1 -1 30 -1 -1
samp = (50, (25, None, None), (12, (37, None, None), (30, None, None)))
check(tree_template(samp) == [[50, 25], [50, 12, 37], [50, 12, 30]], "F4 tree sample")
check(", ".join("".join(p) for p in walk([((0, 0), "")], grid_nbrs(2, 2), lambda y, k: True,
                                         lambda x, k: x == (1, 1))) == bold(f4) == "DR, RD",
      "F4 example answer")

# ===================================================================== FAM 5
place, f5 = load("fam-bt-5", "place")


def queens(n, find_all=True):
    return place(list(range(n)), lambda r: range(n),
                 lambda r, c: [("col", c), ("d", r - c), ("a", r + c)], find_all=find_all)


def queens_brute(n):
    out = []
    for perm in itertools.permutations(range(n)):
        if all(abs(perm[i] - perm[j]) != j - i for i in range(n) for j in range(i + 1, n)):
            out.append(perm)
    return sorted(out)


for n in range(1, 8):
    got = sorted(tuple(d[r] for r in range(n)) for d in queens(n))
    check(got == queens_brute(n), "F5 N-Queens n=%d" % n)
check(len(queens(4, find_all=False)) == 1, "F5 one solution when find_all=False")
check(sorted(tuple(d[r] for r in range(4)) for d in queens(4)) == [(1, 3, 0, 2), (2, 0, 3, 1)]
      and bold(f5) == "2 solutions: [1,3,0,2] and [2,0,3,1]", "F5 example answer")


def sudoku(grid, b, find_all=False):
    """grid: list of strings, '.' blank; b: box size (2 for 4x4, 3 for 9x9)."""
    N = b * b
    digits = "123456789"[:N]
    cells = [(r, c) for r in range(N) for c in range(N) if grid[r][c] == "."]

    def keys(cell, v):
        r, c = cell
        return [("r", r, v), ("c", c, v), ("b", r // b, c // b, v)]
    used0 = [x for r in range(N) for c in range(N) if grid[r][c] != "."
             for x in keys((r, c), grid[r][c])]
    return place(cells, lambda cell: digits, keys, used0, find_all)


def fill(grid, sol):
    return ["".join(sol.get((r, c), ch) for c, ch in enumerate(row)) for r, row in enumerate(grid)]


board = ["53..7....", "6..195...", ".98....6.", "8...6...3", "4..8.3..1",
         "7...2...6", ".6....28.", "...419..5", "....8..79"]
expect = ["534678912", "672195348", "198342567", "859761423", "426853791",
          "713924856", "961537284", "287419635", "345286179"]
r = sudoku(board, 3)
check(len(r) == 1 and fill(board, r[0]) == expect, "F5 sudoku 9x9 sample")

base = ["1234", "3412", "2143", "4321"]
for _ in range(25):
    blanks = rnd.sample([(r, c) for r in range(4) for c in range(4)], rnd.randint(1, 7))
    g = [list(row) for row in base]
    for r_, c_ in blanks:
        g[r_][c_] = "."
    g = ["".join(row) for row in g]
    got = sudoku(g, 2, find_all=True)

    def valid(m):
        rows = m
        cols = ["".join(m[r_][c_] for r_ in range(4)) for c_ in range(4)]
        boxes = ["".join(m[r_][c_] for r_ in range(br, br + 2) for c_ in range(bc, bc + 2))
                 for br in (0, 2) for bc in (0, 2)]
        return all(sorted(x) == list("1234") for x in rows + cols + boxes)
    exp = 0
    for vals in itertools.product("1234", repeat=len(blanks)):
        m = [list(row) for row in g]
        for (r_, c_), v in zip(blanks, vals):
            m[r_][c_] = v
        if valid(["".join(row) for row in m]):
            exp += 1
    check(len(got) == exp, "F5 4x4 sudoku count %s: %d vs %d" % (g, len(got), exp))
    check(all(valid(fill(g, s)) for s in got), "F5 4x4 sudoku solutions invalid")

# -------------------------------------------------------------------- result
if fails:
    print("\n%d check(s) failed" % len(fails))
    sys.exit(1)
print("FAMILIES BT CHECKS PASSED")
