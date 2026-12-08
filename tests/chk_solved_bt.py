#!/usr/bin/env python3
"""Checks src/data/solved/bt.json: schema, coverage of input titles, and that
every entry's code runs and matches its worked example and brute forces."""
import itertools, json, os, random, re, sys, copy

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
JSON = os.path.join(ROOT, "src", "data", "solved", "bt.json")
INPUT = "/private/tmp/claude-502/s/009228887964/scratchpad/grp_bt.json"
fails = []

def check(cond, msg):
    if not cond:
        fails.append(msg)
        print("FAIL:", msg)

data = json.load(open(JSON, encoding="utf-8"))
# ---------------- (a)(b) schema ----------------
check(isinstance(data.get("sections"), list) and 3 <= len(data["sections"]) <= 5, "3-5 sections")
FIELDS = ["title", "covers", "src", "spot", "idea", "code", "example", "trap"]
entries = []
for i, sec in enumerate(data["sections"], 1):
    check(sec.get("id") == "sq-bt-%d" % i, "section id %d" % i)
    check(sec.get("title") and sec.get("big_idea"), "section %d title/big_idea" % i)
    for q in sec["questions"]:
        entries.append(q)
        for f in FIELDS:
            check(f in q and q[f], "%s missing %s" % (q.get("title"), f))
        check(set(q) <= set(FIELDS), "%s extra keys" % q.get("title"))
        check(isinstance(q["covers"], list) and q["title"] in q["covers"], "%s covers main title" % q["title"])
        check(q["spot"].lstrip().startswith(("“", '"')), "%s spot starts with quote" % q["title"])
        check("**" in q["example"], "%s example has bold answer" % q["title"])
        check(len(q["code"].strip().splitlines()) <= 30, "%s code <= 30 lines" % q["title"])
        check("```" not in q["code"], "%s no fences in code" % q["title"])
        for f in ["title", "src", "spot", "idea", "example", "trap"]:
            check(not re.search(r"</?[a-zA-Z][^>]*>", q[f]), "%s %s has HTML" % (q["title"], f))
            check(not re.search(r"&[a-zA-Z#0-9]+;", q[f]), "%s %s has entity" % (q["title"], f))
            check(not re.search(r"^#+\s", q[f], re.M), "%s %s has heading" % (q["title"], f))
        check("password" not in q["code"].lower().replace("passwords", "").replace("pw", ""), "no credentials")

covered = [t for q in entries for t in q["covers"]]
check(len(covered) == len(set(covered)), "a title is covered twice")
if os.path.exists(INPUT):
    want = {x["title"] for x in json.load(open(INPUT, encoding="utf-8"))}
    check(set(covered) == want, "covers mismatch: missing %s extra %s" % (want - set(covered), set(covered) - want))
else:
    print("SKIP: input file missing, coverage check skipped")

# ---------------- (c) behaviour ----------------
def load(q, name):
    ns = {"__name__": "solved_entry"}
    exec(q["code"], ns)
    check(name in ns, "%s: function %s missing" % (q["title"], name))
    return ns[name]

by = {q["title"]: q for q in entries}
def get(title, name):
    return load(by[title], name)

# --- Rat in Maze
def rat_brute(maze, n):
    out = []
    def go(r, c, seen, path):
        if (r, c) == (n - 1, n - 1):
            out.append(path); return
        for ch, dr, dc in (("U", -1, 0), ("D", 1, 0), ("L", 0, -1), ("R", 0, 1)):
            nr, nc = r + dr, c + dc
            if 0 <= nr < n and 0 <= nc < n and maze[nr][nc] and (nr, nc) not in seen:
                go(nr, nc, seen | {(nr, nc)}, path + ch)
    if maze[0][0] and maze[n-1][n-1]:
        go(0, 0, {(0, 0)}, "")
    return sorted(out) or ["-1"]
f = get("Rat in Maze", "findPath")
check(sorted(f([[1,1],[1,1]], 2)) == ["DR", "RD"], "rat example")
check(f([[1,0,0,0],[1,1,0,1],[1,1,0,0],[0,1,1,1]], 4) == ["DDRDRR", "DRDDRR"], "rat sample1")
check(f([[1,0],[1,0]], 2) == ["-1"], "rat sample2")
random.seed(1)
for _ in range(300):
    n = random.randint(2, 4)
    m = [[1 if random.random() < 0.75 else 0 for _ in range(n)] for _ in range(n)]
    check(sorted(f(copy.deepcopy(m), n)) == rat_brute(m, n), "rat brute %s" % m)

# --- Word Search
def ws_brute(board, word):
    m, n = len(board), len(board[0])
    def paths(r, c, i, used):
        if board[r][c] != word[i]: return False
        if i == len(word) - 1: return True
        for dr, dc in ((1,0),(-1,0),(0,1),(0,-1)):
            nr, nc = r + dr, c + dc
            if 0 <= nr < m and 0 <= nc < n and (nr, nc) not in used:
                if paths(nr, nc, i + 1, used | {(nr, nc)}): return True
        return False
    return any(paths(r, c, 0, {(r, c)}) for r in range(m) for c in range(n))
f = get("Word Search", "exist")
check(f([list("AB"), list("CD")], "ABDC") is True, "ws example")
check(f([list("AB"), list("CD")], "ABA") is False, "ws ABA")
check(f([list(r) for r in ["ABCE", "SFCS", "ADEE"]], "ABCCED") is True, "ws sample")
for _ in range(300):
    m, n = random.randint(1, 3), random.randint(1, 3)
    b = [[random.choice("ab") for _ in range(n)] for _ in range(m)]
    w = "".join(random.choice("ab") for _ in range(random.randint(1, 6)))
    check(f(copy.deepcopy(b), w) == ws_brute(b, w), "ws brute %s %s" % (b, w))

# --- N-Queens
def nq_brute(n):
    out = []
    for p in itertools.permutations(range(n)):
        if all(abs(p[i] - p[j]) != j - i for i in range(n) for j in range(i + 1, n)):
            out.append(["." * c + "Q" + "." * (n - c - 1) for c in p])
    return sorted(out)
f = get("N-Queens", "solveNQueens")
check(len(f(4)) == 2, "nq example")
check(sorted(f(4)) == [["..Q.", "Q...", "...Q", ".Q.."], [".Q..", "...Q", "Q...", "..Q."]] or
      sorted(f(4)) == sorted([[".Q..", "...Q", "Q...", "..Q."], ["..Q.", "Q...", "...Q", ".Q.."]]), "nq 4 boards")
for n in range(1, 8):
    check(sorted(f(n)) == nq_brute(n), "nq brute n=%d" % n)

# --- Sudoku
f = get("Suduko Solver", "solve_sudoku")
puz = ["53..7....", "6..195...", ".98....6.", "8...6...3", "4..8.3..1", "7...2...6", ".6....28.", "...419..5", "....8..79"]
sol = ["534678912", "672195348", "198342567", "859761423", "426853791", "713924856", "961537284", "287419635", "345286179"]
b = [list(r) for r in puz]
f(b)
check(["".join(r) for r in b] == sol, "sudoku sample")
def valid(bd):
    g = [list(r) for r in bd]
    full = set("123456789")
    return (all(set(r) == full for r in g) and all({g[r][c] for r in range(9)} == full for c in range(9)) and
            all({g[r][c] for r in range(br, br + 3) for c in range(bc, bc + 3)} == full for br in (0, 3, 6) for bc in (0, 3, 6)))
check(valid(sol), "sudoku reference solution valid")
for _ in range(5):
    b = [list(r) for r in sol]
    for _ in range(40):
        b[random.randrange(9)][random.randrange(9)] = "."
    start = copy.deepcopy(b)
    f(b)
    check(valid(["".join(r) for r in b]), "sudoku random valid")
    check(all(start[r][c] in (".", b[r][c]) for r in range(9) for c in range(9)), "sudoku keeps givens")

# --- Restore IP
def ip_brute(s):
    out = []
    for cuts in itertools.combinations(range(1, len(s)), 3):
        parts = [s[a:b] for a, b in zip((0,) + cuts, cuts + (len(s),))]
        if all(p == "0" or (p[0] != "0" and int(p) <= 255) for p in parts):
            out.append(".".join(parts))
    return sorted(out)
f = get("Restore IP Address", "restore_ip")
check(sorted(f("010010")) == ["0.10.0.10", "0.100.1.0"], "ip example")
check(sorted(f("25525511135")) == ["255.255.11.135", "255.255.111.35"], "ip sample1")
check(f("0000") == ["0.0.0.0"], "ip sample2")
check(sorted(f("101023")) == ["1.0.10.23", "1.0.102.3", "10.1.0.23", "10.10.2.3", "101.0.2.3"], "ip sample3")
for _ in range(400):
    s = "".join(random.choice("0125") for _ in range(random.randint(1, 13)))
    check(sorted(f(s)) == ip_brute(s), "ip brute %s" % s)

# --- Word Break II
def wb_brute(s, d):
    d = set(d); out = []
    for mask in range(1 << max(len(s) - 1, 0)):
        parts, cur = [], s[0]
        for i in range(1, len(s)):
            if mask >> (i - 1) & 1:
                parts.append(cur); cur = s[i]
            else:
                cur += s[i]
        parts.append(cur)
        if all(p in d for p in parts):
            out.append(" ".join(parts))
    return sorted(out)
f = get("Word Break II", "word_break")
check(sorted(f("catsand", ["cat", "cats", "and", "sand"])) == ["cat sand", "cats and"], "wb example")
check(sorted(f("catsanddog", ["cat", "cats", "and", "sand", "dog"])) == ["cat sand dog", "cats and dog"], "wb sample")
check(f("abc", ["x"]) == [], "wb none")
for _ in range(300):
    s = "".join(random.choice("ab") for _ in range(random.randint(1, 9)))
    d = list({"".join(random.choice("ab") for _ in range(random.randint(1, 3))) for _ in range(random.randint(1, 5))})
    check(sorted(f(s, d)) == wb_brute(s, d), "wb brute %s %s" % (s, d))

# --- Longest subsequence repeated k times
def is_sub(t, s):
    it = iter(s); return all(c in it for c in t)
def ls_brute(s, k):
    best = ""
    for mask in range(1 << len(s)):
        t = "".join(s[i] for i in range(len(s)) if mask >> i & 1)
        if is_sub(t * k, s) and (len(t), t) > (len(best), best):
            best = t
    return best
f = get("Longest Subsequence Repeated k Times", "longest_subseq_repeated")
check(f("abacbc", 2) == "bc", "ls example")
check(f("abcabcabc", 3) == "abc", "ls sample1")
check(f("zzzzz", 2) == "zz", "ls sample3")
check(f("abc", 2) == "", "ls none")
for _ in range(300):
    s = "".join(random.choice("abc") for _ in range(random.randint(2, 12)))
    k = random.randint(2, 3)
    check(f(s, k) == ls_brute(s, k), "ls brute %s %d" % (s, k))

# --- Permutations
f = get("Generate All Permutations", "print_permutation")
check(len(f(3)) == 6 and sorted(f(3)) == [[1,2,3],[1,3,2],[2,1,3],[2,3,1],[3,1,2],[3,2,1]], "perm example")
for n in range(1, 7):
    check(sorted(f(n)) == sorted(map(list, itertools.permutations(range(1, n + 1)))), "perm brute %d" % n)

# --- Case combinations
f = get("Possible Case Combinations of a String", "generatePermutations")
check(sorted(f("a1b2")) == sorted(["a1b2", "a1B2", "A1b2", "A1B2"]), "case example")
for s in ["a", "1", "aB3", "Ab1C", "zz9Z"]:
    exp = sorted(map("".join, itertools.product(*[sorted({c.lower(), c.upper()}) for c in s])))
    check(sorted(f(s)) == exp and len(f(s)) == len(set(f(s))), "case brute %s" % s)

# --- Passwords
def pw_ok(p, level):
    n = len(p)
    if level == 1: return True
    D = "1234"
    if any(p[i] == p[i+1] for i in range(n - 1)): return False
    if sum(c in D for c in p) > 2: return False
    if level == 2: return True
    if "@" in (p[0], p[-1]) or p.count("@") > 1: return False
    if any(p[i] in D and p[i+1] in D for i in range(n - 1)): return False
    return any(c in "aeiou" for c in p)
f = get("Password Generation", "passwords")
check([len(f(2, L)) for L in (1, 2, 3)] == [100, 90, 60], "password example counts")
check(f(1, 1) == list("aeiou1234@") and f(1, 3) == list("aeiou"), "password n=1")
for n in range(1, 5):
    for L in (1, 2, 3):
        exp = sorted(p for p in map("".join, itertools.product("aeiou1234@", repeat=n)) if pw_ok(p, L))
        check(sorted(f(n, L)) == exp, "password brute n=%d level=%d" % (n, L))
check(sorted(f(5, 3)) == sorted(p for p in map("".join, itertools.product("aeiou1234@", repeat=5)) if pw_ok(p, 3)), "password n=5 level 3")

# --- Subsets
def norm(lst):
    return sorted(tuple(x) for x in lst)
f = get("Find Subsets", "findSubsets")
check(norm(f([1, 2])) == norm([[1, 2], [1], [2], []]), "subsets example")
check(len(f([-10, 5, -6])) == 8 and len(f([0])) == 2, "subsets sample")
for n in range(0, 7):
    a = list(range(n))
    exp = [list(c) for r in range(n + 1) for c in itertools.combinations(a, r)]
    check(norm(f(a[:])) == norm(exp), "subsets brute %d" % n)

f = get("Subsets (II)", "subsetsWithDup")
check(norm(f([1, 2, 2])) == norm([[], [1], [1, 2], [1, 2, 2], [2], [2, 2]]), "subsetsII example")
for _ in range(300):
    a = [random.randint(-2, 2) for _ in range(random.randint(1, 7))]
    exp = {tuple(sorted(c)) for r in range(len(a) + 1) for c in itertools.combinations(a, r)}
    got = [tuple(sorted(x)) for x in f(a[:])]
    check(len(got) == len(set(got)) and set(got) == exp, "subsetsII brute %s" % a)

# --- Combination sums
def cs_brute(nums, t):
    out = []
    for counts in itertools.product(*[range(t // x + 1) for x in nums]):
        if sum(c * x for c, x in zip(counts, nums)) == t:
            out.append(tuple(sorted(x for x, c in zip(nums, counts) for _ in range(c))))
    return sorted(out)
f = get("Combination sums", "combinationSum")
check(norm([sorted(x) for x in f([1, 2, 3], 3)]) == norm([[1, 1, 1], [1, 2], [3]]), "combsum example")
for _ in range(200):
    nums = random.sample(range(1, 9), random.randint(1, 4))
    t = random.randint(1, 12)
    got = norm([sorted(x) for x in f(nums[:], t)])
    check(got == cs_brute(nums, t) and len(got) == len(set(got)), "combsum brute %s %d" % (nums, t))

# --- Combination Sum III
f = get("Combination Sum III", "CombinationSumThree")
check(norm(f(3, 9)) == norm([[1, 2, 6], [1, 3, 5], [2, 3, 4]]), "cs3 example")
for k in range(1, 10):
    for n in range(1, 61):
        exp = [list(c) for c in itertools.combinations(range(1, 10), k) if sum(c) == n]
        check(norm(f(k, n)) == norm(exp), "cs3 brute %d %d" % (k, n))

# --- Root to leaf
class Node:
    def __init__(self, v): self.val, self.left, self.right = v, None, None
def build(vals):
    it = iter(vals)
    def rec():
        v = next(it)
        if v == -1: return None
        nd = Node(v); nd.left = rec(); nd.right = rec(); return nd
    return rec()
def rtl_ref(root):
    out, stack = [], [(root, [root.val])] if root else []
    while stack:
        nd, p = stack.pop()
        if not nd.left and not nd.right: out.append(p)
        if nd.right: stack.append((nd.right, p + [nd.right.val]))
        if nd.left: stack.append((nd.left, p + [nd.left.val]))
    return out
f = get("Print all root to leaf paths", "rootToLeafPaths")
tr = build([int(x) for x in "50 25 -1 -1 12 37 -1 -1 30 -1 -1".split()])
check(f(tr) == [[50, 25], [50, 12, 37], [50, 12, 30]], "tree example")
check(f(None) == [], "tree empty")
def rand_tree(depth):
    if depth == 0 or random.random() < 0.3: return None
    nd = Node(random.randint(0, 99)); nd.left = rand_tree(depth - 1); nd.right = rand_tree(depth - 1); return nd
for _ in range(200):
    t = rand_tree(5)
    check(f(t) == (rtl_ref(t) if t else []), "tree brute")

# every entry must have been exercised
tested = {"Rat in Maze", "Word Search", "N-Queens", "Suduko Solver", "Restore IP Address", "Word Break II",
          "Longest Subsequence Repeated k Times", "Generate All Permutations", "Possible Case Combinations of a String",
          "Password Generation", "Find Subsets", "Subsets (II)", "Combination sums", "Combination Sum III",
          "Print all root to leaf paths"}
check(tested == set(by), "every entry has tests: %s" % (set(by) ^ tested))

if fails:
    print("%d failures" % len(fails))
    sys.exit(1)
print("SOLVED BT CHECKS PASSED")
