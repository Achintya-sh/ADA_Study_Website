#!/usr/bin/env python3
"""Checks src/data/solved/fam_trees.json: schema, coverage of the question titles,
and every family template against brute force on small random inputs.
Run from the project root:  python3 tests/chk_fam_trees.py
"""
import itertools
import json
import os
import random
import re
import sys
from collections import deque

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FAM = os.path.join(ROOT, "src", "data", "solved", "fam_trees.json")
GRP = "/private/tmp/claude-502/s/009228887964/scratchpad/grp_trees.json"

random.seed(20240607)
FAILS = []


def fail(msg):
    FAILS.append(msg)
    print("FAIL:", msg)


def check(cond, msg):
    if not cond:
        fail(msg)
    return cond


# ------------------------------------------------------------------ tree helpers
class Node:
    def __init__(self, val, left=None, right=None):
        self.val, self.left, self.right = val, left, right


def from_level(vals):
    """Level-order list with None for missing children."""
    if not vals or vals[0] is None:
        return None
    root = Node(vals[0])
    q, i = deque([root]), 1
    while q and i < len(vals):
        n = q.popleft()
        if i < len(vals) and vals[i] is not None:
            n.left = Node(vals[i]); q.append(n.left)
        i += 1
        if i < len(vals) and vals[i] is not None:
            n.right = Node(vals[i]); q.append(n.right)
        i += 1
    return root


def bst_insert(root, k):
    if root is None:
        return Node(k)
    cur = root
    while True:
        if k < cur.val:
            if cur.left is None:
                cur.left = Node(k); break
            cur = cur.left
        else:
            if cur.right is None:
                cur.right = Node(k); break
            cur = cur.right
    return root


def rand_bst(n, hi=40):
    keys = random.sample(range(hi), n)
    root = None
    for k in keys:
        root = bst_insert(root, k)
    return root, keys


def rand_tree(n, lo=-5, hi=9):
    """Random shaped binary tree with n nodes and arbitrary (maybe repeated) values."""
    if n == 0:
        return None
    root = Node(random.randint(lo, hi))
    nodes, made = [root], 1
    while made < n:
        p = random.choice(nodes)
        side = random.choice(("left", "right"))
        if getattr(p, side) is None:
            c = Node(random.randint(lo, hi))
            setattr(p, side, c)
            nodes.append(c); made += 1
    return root


def inorder(r):
    return inorder(r.left) + [r.val] + inorder(r.right) if r else []


def preorder(r):
    return [r.val] + preorder(r.left) + preorder(r.right) if r else []


def shape(r):
    return None if r is None else (r.val, shape(r.left), shape(r.right))


def height(r):
    return 0 if r is None else 1 + max(height(r.left), height(r.right))


def size(r):
    return 0 if r is None else 1 + size(r.left) + size(r.right)


def all_nodes(r):
    return [] if r is None else [r] + all_nodes(r.left) + all_nodes(r.right)


def level_lists(r):
    out, lv = [], [r] if r else []
    while lv:
        out.append([n.val for n in lv])
        lv = [c for n in lv for c in (n.left, n.right) if c]
    return out


def root_leaf_sums(r):
    if r is None:
        return []
    if r.left is None and r.right is None:
        return [r.val]
    return [r.val + s for c in (r.left, r.right) if c for s in root_leaf_sums(c)]


def strictly_increasing(xs):
    return all(a < b for a, b in zip(xs, xs[1:]))


def is_complete(root):
    q, seen_gap = deque([root]), False
    while q:
        n = q.popleft()
        if n is None:
            seen_gap = True
        else:
            if seen_gap:
                return False
            q.append(n.left); q.append(n.right)
    return True


def run(code):
    ns = {"Node": Node, "__name__": "famcode"}
    exec(code, ns)
    return ns


# ------------------------------------------------------------------ per-family tests
EXPECT_BOLD = {
    "fam-trees-1": "3 1 2 4 5",
    "fam-trees-2": "2 4 5 6 7",
    "fam-trees-3": "4",
    "fam-trees-4": "False",
    "fam-trees-5": "floor 6, ceil 8",
    "fam-trees-6": "8",
    "fam-trees-7": "[1, 3, 4]",
    "fam-trees-8": "[1, 5, 2, 9, 6, 3]",
    "fam-trees-9": "1",
    "fam-trees-10": "[-1, -1, 4, 4]",
    "fam-trees-11": "index 3, array [4, 2, 1, 5, 7]",
}


def t_fam1(ns):
    bb, bpi = ns["build_bst"], ns["build_pre_in"]
    check(preorder(bb(list(range(1, 6)))) == [3, 1, 2, 4, 5], "fam1 example preorder")
    check(bb([]) is None, "fam1 empty")
    for n in range(0, 40):
        nums = sorted(random.sample(range(200), n))
        t = bb(nums)
        check(inorder(t) == nums, "fam1 inorder n=%d" % n)

        def bal(r):
            if r is None:
                return 0
            l, rr = bal(r.left), bal(r.right)
            return -99 if l < 0 or rr < 0 or abs(l - rr) > 1 else 1 + max(l, rr)
        check(bal(t) >= 0, "fam1 balanced n=%d" % n)
    # sample outputs of the "Complete Binary search tree" question
    t = bb([3, 5, 6]); check((t.val, t.left.val, t.right.val) == (5, 3, 6), "fam1 sample 3 5 6")
    t = bb([5, 6]); check(t.val == 5 and t.left is None and t.right.val == 6, "fam1 sample 5 6")
    # "balanced BST from a binary tree": collect with a stack, sort, build
    for _ in range(60):
        r = rand_tree(random.randint(0, 25), 0, 500)
        vals, st = [], [r] if r else []
        while st:
            x = st.pop(); vals.append(x.val)
            st.extend(c for c in (x.left, x.right) if c)
        t = bb(sorted(vals))
        check(inorder(t) == sorted(vals), "fam1 balance-from-tree values")
    # preorder + inorder
    for _ in range(150):
        n = random.randint(0, 25)
        keys = random.sample(range(500), n)
        t = None
        r = None
        # random shape with distinct values
        if n:
            r = Node(keys[0]); nodes = [r]
            for k in keys[1:]:
                while True:
                    p = random.choice(nodes); side = random.choice(("left", "right"))
                    if getattr(p, side) is None:
                        c = Node(k); setattr(p, side, c); nodes.append(c); break
        t = bpi(preorder(r), inorder(r))
        check(shape(t) == shape(r), "fam1 pre+in rebuild")
    # variation: only the preorder of a BST is given
    r, _k = rand_bst(15)
    check(shape(bpi(preorder(r), sorted(preorder(r)))) == shape(r), "fam1 variation preorder-only")
    # variation: complete tree by size
    def build_complete(nums, lo, hi):
        n = hi - lo + 1
        if n <= 0:
            return None
        if n == 1:
            return Node(nums[lo])
        h = n.bit_length() - 1
        extra = n - (2 ** h - 1)
        L = (2 ** (h - 1) - 1) + min(extra, 2 ** (h - 1))
        return Node(nums[lo + L], build_complete(nums, lo, lo + L - 1),
                    build_complete(nums, lo + L + 1, hi))
    for n in range(1, 70):
        nums = list(range(n))
        t = build_complete(nums, 0, n - 1)
        check(inorder(t) == nums and is_complete(t), "fam1 variation complete n=%d" % n)
    # variation: duplicates slide-left rule keeps valid inorder
    for _ in range(50):
        nums = sorted(random.choices(range(6), k=random.randint(1, 14)))

        def bdup(lo, hi):
            if lo > hi:
                return None
            mid = (lo + hi) // 2
            while mid > lo and nums[mid - 1] == nums[mid]:
                mid -= 1
            return Node(nums[mid], bdup(lo, mid - 1), bdup(mid + 1, hi))
        t = bdup(0, len(nums) - 1)
        ok = True
        for nd in all_nodes(t):
            if nd.left and max(inorder(nd.left)) >= nd.val:
                ok = False
        check(ok and inorder(t) == nums, "fam1 variation duplicates")


def t_fam2(ns):
    delete, trim = ns["delete"], ns["trim"]
    t = from_level([5, 3, 6, 2, 4, None, 7])
    t = delete(t, 3)
    check(inorder(t) == [2, 4, 5, 6, 7], "fam2 example")
    check(t.val == 5 and t.left.val == 2 and t.left.right.val == 4 and t.left.left is None, "fam2 example shape")
    for _ in range(300):
        n = random.randint(0, 14)
        r, keys = rand_bst(n)
        k = random.choice(keys + [random.randint(0, 40)]) if n else 3
        want = sorted(x for x in keys if x != k)
        r2 = delete(r, k)
        check(inorder(r2) == want, "fam2 delete %s from %s" % (k, sorted(keys)))
    for _ in range(300):
        n = random.randint(0, 14)
        r, keys = rand_bst(n)
        lo = random.randint(0, 30); hi = random.randint(lo, 40)
        r2 = trim(r, lo, hi)
        check(inorder(r2) == sorted(x for x in keys if lo <= x <= hi), "fam2 trim")
    # delete K times
    for _ in range(100):
        r, keys = rand_bst(random.randint(1, 14))
        ks = [random.randint(0, 40) for _ in range(5)]
        for x in ks:
            r = delete(r, x)
        check(inorder(r) == sorted(set(keys) - set(ks)), "fam2 delete K times")
    # variation: successor version
    def delete_succ(root, key):
        if root is None:
            return None
        if key < root.val:
            root.left = delete_succ(root.left, key)
        elif key > root.val:
            root.right = delete_succ(root.right, key)
        else:
            if root.left is None:
                return root.right
            if root.right is None:
                return root.left
            s = root.right
            while s.left:
                s = s.left
            root.val = s.val
            root.right = delete_succ(root.right, s.val)
        return root
    for _ in range(100):
        r, keys = rand_bst(random.randint(1, 14))
        k = random.choice(keys)
        check(inorder(delete_succ(r, k)) == sorted(set(keys) - {k}), "fam2 variation successor")
    # variation: delete minimum
    for _ in range(50):
        r, keys = rand_bst(random.randint(2, 14))
        mn = min(keys)
        if r.val == mn:
            r2 = r.right
        else:
            p = r
            while p.left.left:
                p = p.left
            p.left = p.left.right
            r2 = r
        check(inorder(r2) == sorted(set(keys) - {mn}), "fam2 variation delete min")


def t_fam3(ns):
    inorder_w, to_list, kth, gst = ns["inorder"], ns["to_list"], ns["kth_smallest"], ns["greater_sum_tree"]
    t = from_level([5, 3, 6, 2, 4, None, 7])
    check(kth(t, 3) == 4, "fam3 example")
    check(to_list(t) == [2, 3, 4, 5, 6, 7], "fam3 to_list sample")
    for _ in range(200):
        n = random.randint(1, 14)
        r, keys = rand_bst(n)
        s = sorted(keys)
        check(to_list(r) == s, "fam3 to_list")
        for k in range(1, n + 1):
            check(kth(r, k) == s[k - 1], "fam3 kth")
        # reverse + early stop
        seen = []
        inorder_w(r, lambda nd: seen.append(nd.val), reverse=True)
        check(seen == s[::-1], "fam3 reverse order")
        seen = []
        inorder_w(r, lambda nd: (seen.append(nd.val), len(seen) == 2)[1])
        check(seen == s[:2], "fam3 early stop")
        # greater sum tree
        want = {v: sum(x for x in keys if x >= v) for v in keys}
        r2 = gst(r)
        check(inorder(r2) == [want[v] for v in s], "fam3 greater sum")
    t = gst(from_level([5, 3, 6, 2, 4, None, 7]))
    check(level_lists(t) == [[18], [25, 13], [27, 22, 7]], "fam3 sample greater sum")
    # linked-list change: prev dummy, node.left = None, prev.right = node
    for _ in range(100):
        r, keys = rand_bst(random.randint(1, 14))
        dummy = Node(0)
        st = {"prev": dummy}

        def visit(nd):
            st["prev"].right = nd
            nd.left = None
            st["prev"] = nd
        inorder_w(r, visit)
        head, out = dummy.right, []
        while head:
            out.append(head.val)
            check(head.left is None, "fam3 linked list left cleared")
            head = head.right
        check(out == sorted(keys), "fam3 linked list order")
    # variation: running prefix sum with the normal direction
    r, keys = rand_bst(8)
    tot = [0]

    def v2(nd):
        tot[0] += nd.val
        nd.val = tot[0]
    inorder_w(r, v2)
    pref = list(itertools.accumulate(sorted(keys)))
    check(inorder(r) == pref, "fam3 variation prefix sums")


def t_fam4(ns):
    is_bst, range_sum = ns["is_bst"], ns["range_sum"]
    check(is_bst(from_level([5, 1, 4, None, None, 3, 6])) is False, "fam4 example")
    check(is_bst(from_level([2, 1, 3])) is True, "fam4 sample true")
    check(is_bst(None) is True, "fam4 empty")

    def brute(r):
        if r is None:
            return True
        l = inorder(r.left); rr = inorder(r.right)
        return (all(x < r.val for x in l) and all(x > r.val for x in rr)
                and brute(r.left) and brute(r.right))
    cnt = {True: 0, False: 0}
    for _ in range(1500):
        mode = random.random()
        if mode < 0.4:
            r = rand_tree(random.randint(0, 9), 0, 6)
        elif mode < 0.7:
            r, keys = rand_bst(random.randint(1, 10))
        else:                                   # BST with one value tampered
            r, keys = rand_bst(random.randint(2, 10))
            random.choice(all_nodes(r)).val = random.randint(0, 40)
        b = brute(r)
        cnt[b] += 1
        check(is_bst(r) == b, "fam4 is_bst vs brute")
    check(cnt[True] > 100 and cnt[False] > 100, "fam4 test mix too lopsided %s" % cnt)
    for _ in range(300):
        r, keys = rand_bst(random.randint(0, 14))
        lo = random.randint(0, 30); hi = random.randint(lo, 40)
        check(range_sum(r, lo, hi) == sum(x for x in keys if lo <= x <= hi), "fam4 range_sum")
    # variation: duplicates to the right, test lo <= val < hi
    def is_bst_dup(root, lo=float("-inf"), hi=float("inf")):
        if root is None:
            return True
        if not (lo <= root.val < hi):
            return False
        return is_bst_dup(root.left, lo, root.val) and is_bst_dup(root.right, root.val, hi)
    check(is_bst_dup(from_level([2, 1, 2])) is True, "fam4 variation dup ok")
    check(is_bst_dup(from_level([2, 2, 3])) is False, "fam4 variation dup left rejected")


def t_fam5(ns):
    search, floor_ceil, insert, lca = ns["search"], ns["floor_ceil"], ns["insert"], ns["lca"]
    t = from_level([8, 4, 12, 2, 6, 10, 14])
    check(floor_ceil(t, 7) == (6, 8), "fam5 example")
    for _ in range(300):
        r, keys = rand_bst(random.randint(0, 14))
        s = sorted(keys)
        x = random.randint(-2, 42)
        fl = max([v for v in s if v <= x], default=-1)
        ce = min([v for v in s if v >= x], default=-1)
        check(floor_ceil(r, x) == (fl, ce), "fam5 floor/ceil %s %s" % (s, x))
        # search
        nd = search(r, x)
        check((nd is not None) == (x in s) and (nd is None or nd.val == x), "fam5 search")
        # min / max walks
        if r:
            a = r
            while a.left:
                a = a.left
            b = r
            while b.right:
                b = b.right
            check((a.val, b.val) == (s[0], s[-1]), "fam5 min/max walks")
            check(a.val * b.val - (a.val + b.val) == s[0] * s[-1] - (s[0] + s[-1]), "fam5 difference")
        # strict pred / succ per the change text
        pred = succ = -1
        c = r
        while c:
            if c.val < x:
                pred = c.val; c = c.right
            else:
                c = c.left
        c = r
        while c:
            if c.val > x:
                succ = c.val; c = c.left
            else:
                c = c.right
        check(pred == max([v for v in s if v < x], default=-1), "fam5 variation pred")
        check(succ == min([v for v in s if v > x], default=-1), "fam5 variation succ")
        # lca
        if len(s) >= 2:
            a, b = random.sample(s, 2)
            want = None
            for v in s:
                if min(a, b) <= v <= max(a, b):
                    # the LCA is the shallowest such node: first one met on the root path of a
                    pass
            path = []
            c = r
            while c.val != a:
                path.append(c.val); c = c.left if a < c.val else c.right
            path.append(a)
            want = [v for v in path if min(a, b) <= v <= max(a, b)][0]
            check(lca(r, a, b).val == want, "fam5 lca")
    check(insert(None, 5).val == 5, "fam5 insert into empty")
    for _ in range(200):
        r, keys = rand_bst(random.randint(0, 14))
        k = random.choice([x for x in range(41) if x not in keys])
        check(inorder(insert(r, k)) == sorted(keys + [k]), "fam5 insert")


def t_fam6(ns):
    balanced, hps, mrl = ns["balanced"], ns["has_path_sum"], ns["max_root_leaf"]
    t = from_level([1, 2, 3, 4, 5])
    check(mrl(t) == 8, "fam6 example")
    check(hps(from_level([1, 2]), 1) is False, "fam6 prefix is not a path")
    check(hps(None, 0) is False, "fam6 empty tree")

    def bal_brute(r):
        if r is None:
            return True
        return abs(height(r.left) - height(r.right)) <= 1 and bal_brute(r.left) and bal_brute(r.right)
    cnt = {True: 0, False: 0}
    for _ in range(1000):
        r = rand_tree(random.randint(0, 12))
        b = bal_brute(r)
        cnt[b] += 1
        check(balanced(r) == b, "fam6 balanced")
        if r:
            sums = root_leaf_sums(r)
            check(mrl(r) == max(sums), "fam6 max_root_leaf")
            tg = random.choice(sums + [random.randint(-10, 30)])
            check(hps(r, tg) == (tg in sums), "fam6 has_path_sum")
    check(cnt[True] > 100 and cnt[False] > 100, "fam6 balanced mix lopsided %s" % cnt)

    # variation: any-node path sum (no leaf test)
    def hps_any(root, target):
        if root is None:
            return False
        rest = target - root.val
        return rest == 0 or hps_any(root.left, rest) or hps_any(root.right, rest)

    def any_sums(r, acc=0):
        if r is None:
            return []
        s = acc + r.val
        return [s] + any_sums(r.left, s) + any_sums(r.right, s)
    for _ in range(200):
        r = rand_tree(random.randint(1, 10))
        tg = random.randint(-10, 20)
        check(hps_any(r, tg) == (tg in any_sums(r)), "fam6 variation any-node")

    # variation: diameter in edges by height + global best
    def diam(root):
        best = [0]

        def h(n):
            if n is None:
                return 0
            l, r_ = h(n.left), h(n.right)
            best[0] = max(best[0], l + r_)
            return 1 + max(l, r_)
        h(root)
        return best[0]

    def diam_brute(r):
        if r is None:
            return 0
        return max(height(r.left) + height(r.right), diam_brute(r.left), diam_brute(r.right))
    for _ in range(100):
        r = rand_tree(random.randint(0, 12))
        check(diam(r) == diam_brute(r), "fam6 variation diameter")


def t_fam7(ns):
    levels, md, rv, lv_ = ns["levels"], ns["max_depth"], ns["right_view"], ns["left_view"]
    t = from_level([1, 2, 3, 4])
    check(rv(t) == [1, 3, 4] and md(t) == 3, "fam7 example")
    check(md(None) == 0 and rv(None) == [] and levels(None) == [], "fam7 empty")
    for _ in range(300):
        r = rand_tree(random.randint(0, 15))
        # brute: depth -> values left to right via preorder (left before right)
        d = {}

        def walk(n, k):
            if n:
                d.setdefault(k, []).append(n.val)
                walk(n.left, k + 1); walk(n.right, k + 1)
        walk(r, 0)
        check(md(r) == height(r), "fam7 depth")
        check([[n.val for n in lv] for lv in levels(r)] == [d[k] for k in sorted(d)], "fam7 levels")
        check(rv(r) == [d[k][-1] for k in sorted(d)], "fam7 right view")
        check(lv_(r) == [d[k][0] for k in sorted(d)], "fam7 left view")
    # long chain: no recursion problem
    chain = Node(0); cur = chain
    for i in range(1, 3000):
        cur.right = Node(i); cur = cur.right
    check(md(chain) == 3000, "fam7 chain depth")
    # variation: recursive right view with depth == len(result)
    for _ in range(100):
        r = rand_tree(random.randint(0, 15))
        res = []

        def rec(n, k):
            if n:
                if k == len(res):
                    res.append(n.val)
                rec(n.right, k + 1); rec(n.left, k + 1)
        rec(r, 0)
        check(res == rv(r), "fam7 variation recursive right view")


def t_fam8(ns):
    Heap = ns["Heap"]
    h = Heap(True)
    h.build([2, 5, 3, 9, 6]); h.push(1)
    check(h.a == [1, 5, 2, 9, 6, 3], "fam8 example %s" % h.a)
    # up-heapify build sample
    h = Heap(False)
    for v in [10, 2, 15, 7, 12, 90]:
        h.push(v)
    check(h.a == [90, 12, 15, 2, 7, 10], "fam8 up-heapify sample %s" % h.a)
    h = Heap(False)
    for v in [12, 10]:
        h.push(v)
    check(h.a == [12, 10], "fam8 up-heapify sample 2")
    for is_min in (True, False):
        for _ in range(300):
            h = Heap(is_min)
            ref = []
            for _ in range(random.randint(1, 40)):
                if ref and random.random() < 0.35:
                    got = h.pop()
                    want = min(ref) if is_min else max(ref)
                    ref.remove(want)
                    check(got == want, "fam8 pop")
                else:
                    x = random.randint(-20, 20)
                    h.push(x); ref.append(x)
                check(h.valid(), "fam8 heap invariant after op")
                check(sorted(h.a) == sorted(ref), "fam8 multiset")
            # build
            arr = [random.randint(-9, 9) for _ in range(random.randint(0, 20))]
            h2 = Heap(is_min)
            h2.build(arr)
            check(h2.valid() and sorted(h2.a) == sorted(arr), "fam8 build")
            if len(arr) > 2 and is_min:
                s = sorted(arr)
                check(min(h2.a[1], h2.a[2]) == s[1], "fam8 second minimum")
            # valid() vs brute on arbitrary arrays
            arr = [random.randint(0, 4) for _ in range(random.randint(0, 8))]
            h3 = Heap(is_min); h3.a = arr
            ok = True
            for i in range(1, len(arr)):
                p = arr[(i - 1) // 2]
                if (is_min and arr[i] < p) or ((not is_min) and arr[i] > p):
                    ok = False
            check(h3.valid() == ok, "fam8 valid vs brute")
    # variation: heap sort in place with a max-heap
    arr = [random.randint(0, 50) for _ in range(30)]
    h = Heap(False); h.build(arr)
    a, out = h.a, []
    n = len(a)
    for end in range(n - 1, 0, -1):
        a[0], a[end] = a[end], a[0]
        h.a = a[:end]
        h._down(0)
        a[:end] = h.a
    check(a == sorted(arr), "fam8 variation heap sort")


def t_fam9(ns):
    import heapq
    atm, ls, mon, mk = ns["add_to_maximum"], ns["last_stone"], ns["min_ops_non_increasing"], ns["merge_k"]
    check(atm([3, 7, 2, 5], [-4, 6, -2]) == 9, "fam9 add_to_maximum sample")
    check(ls([2, 7, 4, 1, 8, 1]) == 1, "fam9 example")
    check(mon([3, 1, 2, 1]) == 1 and mon([3, 1, 5, 1]) == 4, "fam9 min ops samples")
    check(mk([[1, 2, 3], [4, 5, 6], [7, 8, 9]]) == list(range(1, 10)), "fam9 merge sample")
    for _ in range(300):
        nums = [random.randint(-9, 9) for _ in range(random.randint(1, 8))]
        ops = [random.randint(-9, 9) for _ in range(random.randint(0, 8))]
        ref = nums[:]
        for x in ops:
            ref.remove(max(ref)); ref.append(max(ref + [0]) * 0 + 0)  # placeholder, replaced below
        ref = nums[:]
        for x in ops:
            m = max(ref); ref.remove(m); ref.append(m + x)
        check(atm(nums, ops) == max(ref), "fam9 add_to_maximum")
        st = [random.randint(1, 12) for _ in range(random.randint(1, 8))]
        ref = sorted(st)
        while len(ref) > 1:
            y, x = ref.pop(), ref.pop()
            if y != x:
                ref.append(y - x); ref.sort()
        check(ls(st) == (ref[0] if ref else 0), "fam9 last_stone")
        a = [random.randint(-4, 8) for _ in range(random.randint(1, 7))]
        cand = sorted(set(a))
        INF = float("inf")
        # brute DP: final values from candidate set, non-increasing
        dp = {c: abs(a[0] - c) for c in cand}
        dp2 = {c: abs(a[0] - c) for c in cand}
        for v in a[1:]:
            nd = {c: min(dp[p] for p in cand if p >= c) + abs(v - c) for c in cand}
            dp = nd
        check(mon(a) == min(dp.values()), "fam9 min_ops_non_increasing %s" % a)
        # variation: non-decreasing mirrored with a max-heap
        def mon_inc(arr):
            hh, cost = [], 0
            for v in arr:
                heapq.heappush(hh, -v)
                if -hh[0] > v:
                    cost += -hh[0] - v
                    heapq.heappop(hh)
                    heapq.heappush(hh, -v)
            return cost
        dpi = {c: abs(a[0] - c) for c in cand}
        for v in a[1:]:
            dpi = {c: min(dpi[p] for p in cand if p <= c) + abs(v - c) for c in cand}
        check(mon_inc(a) == min(dpi.values()), "fam9 variation non-decreasing %s" % a)
        arrs = [sorted(random.randint(0, 9) for _ in range(random.randint(0, 5))) for _ in range(random.randint(1, 5))]
        check(mk(arrs) == sorted(x for r in arrs for x in r), "fam9 merge_k")


def t_fam10(ns):
    kls, kps, pm, mch = ns["kth_largest_stream"], ns["kth_pair_sums"], ns["prefix_medians"], ns["min_cost_hire"]
    check(kls([4, 5, 8, 2], 3) == [-1, -1, 4, 4], "fam10 example")
    check(kps([1, 3, 5, 7, 9], [2, 4, 10], 2) == [9, 9, 11], "fam10 pair sums sample")
    check(pm([2, 1, 5, 7, 2]) == [2, 2, 2], "fam10 median sample")
    check(abs(mch([10, 20, 5], [70, 50, 30], 2) - 105.0) < 1e-9, "fam10 hire sample")
    for _ in range(300):
        nums = [random.randint(-9, 20) for _ in range(random.randint(1, 15))]
        k = random.randint(1, 5)
        want = []
        for i in range(len(nums)):
            pre = sorted(nums[:i + 1], reverse=True)
            want.append(pre[k - 1] if len(pre) >= k else -1)
        check(kls(nums, k) == want, "fam10 kth largest stream")
        init = [random.randint(-9, 20) for _ in range(random.randint(k, k + 6))]
        qs = [random.randint(-9, 20) for _ in range(random.randint(0, 6))]
        want = []
        cur = init[:]
        for x in qs:
            cur.append(x)
            s = sorted(cur)
            want.append(s[k - 1] + s[-k])
        check(kps(init, qs, k) == want, "fam10 kth pair sums")
        check(pm(nums) == [sorted(nums[:i + 1])[i // 2] for i in range(0, len(nums), 2)], "fam10 prefix medians")
        n = random.randint(1, 7)
        q = [random.randint(1, 10) for _ in range(n)]
        w = [random.randint(1, 30) for _ in range(n)]
        kk = random.randint(1, n)
        best = min(max(w[i] / q[i] for i in g) * sum(q[i] for i in g)
                   for g in itertools.combinations(range(n), kk))
        check(abs(mch(q, w, kk) - best) < 1e-9, "fam10 min_cost_hire")
        # variation: even prefixes average of the two tops
    import heapq
    nums = [random.randint(0, 20) for _ in range(12)]
    lo, hi, out = [], [], []
    for i, x in enumerate(nums):
        heapq.heappush(hi, -heapq.heappushpop(lo, -x))
        if len(hi) > len(lo):
            heapq.heappush(lo, -heapq.heappop(hi))
        out.append(-lo[0] if i % 2 == 0 else (-lo[0] + hi[0]) / 2)
    want = []
    for i in range(len(nums)):
        s = sorted(nums[:i + 1])
        want.append(s[i // 2] if i % 2 == 0 else (s[i // 2] + s[i // 2 + 1]) / 2)
    check(out == want, "fam10 variation even-prefix median")


def t_fam11(ns):
    partition, qs, qsel, cp = ns["partition"], ns["quick_sort"], ns["quick_select"], ns["count_pivots"]
    a = [4, 2, 7, 1, 5]
    m = partition(a, 0, 4)
    check(m == 3 and a == [4, 2, 1, 5, 7], "fam11 example")
    a = [3, 6, 8, 10, 1, 2]
    m = partition(a, 0, 5)
    check(m == 1 and a == [1, 2, 8, 10, 3, 6], "fam11 sample last-pivot")
    check(cp([6, 1, 4, 7, 13, 10, 17, 19]) == 3, "fam11 pivots sample")
    for _ in range(400):
        arr = [random.randint(0, 9) for _ in range(random.randint(1, 15))]
        a = arr[:]
        p = a[-1]
        m = partition(a, 0, len(a) - 1)
        check(a[m] == p and all(x <= p for x in a[:m]) and all(x > p for x in a[m + 1:]) and sorted(a) == sorted(arr),
              "fam11 partition invariant")
        a = arr[:]
        qs(a, 0, len(a) - 1)
        check(a == sorted(arr), "fam11 quick sort asc")
        a = arr[:]
        qs(a, 0, len(a) - 1, lambda x, y: x > y)
        check(a == sorted(arr, reverse=True), "fam11 quick sort desc")
        stu = [[random.choice("ABCDE") + str(random.randint(0, 3)), random.randint(0, 4)] for _ in range(random.randint(1, 10))]
        s2 = [x[:] for x in stu]
        qs(s2, 0, len(s2) - 1, lambda x, y: (x[1], x[0]) < (y[1], y[0]))
        check(s2 == sorted(stu, key=lambda x: (x[1], x[0])), "fam11 students")
        k = random.randint(1, len(arr))
        a = arr[:]
        check(qsel(a, 0, len(a) - 1, k - 1) == sorted(arr)[k - 1], "fam11 quick select")
        a = arr[:]
        check(qsel(a, 0, len(a) - 1, len(a) - k) == sorted(arr, reverse=True)[k - 1], "fam11 variation k-th largest")
        d = random.sample(range(60), random.randint(1, 10))
        brute = sum(1 for i, x in enumerate(d) if all(y < x for y in d[:i]) and all(y > x for y in d[i + 1:]))
        check(cp(d) == brute, "fam11 count_pivots %s" % d)

    # first-element partition per the change text
    def partition_first(arr, lo, hi):
        pivot, i = arr[lo], lo
        for j in range(lo + 1, hi + 1):
            if arr[j] < pivot:
                i += 1
                arr[i], arr[j] = arr[j], arr[i]
        arr[lo], arr[i] = arr[i], arr[lo]
        return i
    a = [6, 1, 4, 7, 13, 10, 17, 19]
    check(partition_first(a, 0, 7) == 2 and a == [4, 1, 6, 7, 13, 10, 17, 19], "fam11 first-pivot sample")
    for _ in range(100):
        arr = random.sample(range(50), random.randint(1, 12))
        a = arr[:]
        p = a[0]
        m = partition_first(a, 0, len(a) - 1)
        check(a[m] == p and all(x < p for x in a[:m]) and all(x > p for x in a[m + 1:]), "fam11 first-pivot invariant")
    # three-way sort stays correct on a big all-equal array only if depth is fine: use small
    # variation: duplicates allowed in pivot counting uses <= / >=
    arr = [2, 2, 3, 3]
    brute = sum(1 for i, x in enumerate(arr) if all(y <= x for y in arr[:i]) and all(y >= x for y in arr[i + 1:]))
    check(brute == 4, "fam11 variation dup brute sanity")


TESTS = {
    "fam-trees-1": t_fam1, "fam-trees-2": t_fam2, "fam-trees-3": t_fam3, "fam-trees-4": t_fam4,
    "fam-trees-5": t_fam5, "fam-trees-6": t_fam6, "fam-trees-7": t_fam7, "fam-trees-8": t_fam8,
    "fam-trees-9": t_fam9, "fam-trees-10": t_fam10, "fam-trees-11": t_fam11,
}

HTML = re.compile(r"</?[A-Za-z][^>]*>")


def main():
    # (a) schema
    try:
        data = json.load(open(FAM, encoding="utf-8"))
    except Exception as e:
        print("FAIL: cannot load", FAM, e)
        return 1
    fams = data.get("families") if isinstance(data, dict) else None
    if not check(isinstance(fams, list) and 8 <= len(fams) <= 11, "families must be a list of 8-11"):
        return 1
    keys = ["id", "title", "spot", "definition", "approach", "code", "code_note", "example",
            "members", "variations", "trap"]
    ids = set()
    for f in fams:
        fid = f.get("id", "?")
        check(set(f.keys()) == set(keys), "%s keys %s" % (fid, sorted(f.keys())))
        check(fid not in ids, "duplicate id " + fid)
        ids.add(fid)
        for k in ["id", "title", "spot", "definition", "code", "code_note", "example", "trap"]:
            check(isinstance(f.get(k), str) and f[k].strip(), "%s.%s must be a non-empty string" % (fid, k))
        ap = f.get("approach")
        check(isinstance(ap, list) and 3 <= len(ap) <= 7 and all(isinstance(s, str) and s.strip() for s in ap),
              "%s approach must be 3-7 strings" % fid)
        check(len(f["code"].splitlines()) <= 35, "%s code has %d lines (>35)" % (fid, len(f["code"].splitlines())))
        check("```" not in f["code"], fid + " code must not contain fences")
        check(re.search(r"\*\*[^*]+\*\*\s*\.?\s*$", f["example"]) is not None or f["example"].count("**") >= 2,
              fid + " example must have a bold answer")
        mem = f.get("members")
        check(isinstance(mem, list) and len(mem) >= 1, fid + " members")
        for m in mem or []:
            check(set(m.keys()) == {"title", "level", "change"} and isinstance(m["title"], str)
                  and isinstance(m["level"], int) and isinstance(m["change"], str) and m["change"].strip(),
                  "%s bad member %s" % (fid, m))
        va = f.get("variations")
        check(isinstance(va, list) and 4 <= len(va) <= 6, fid + " needs 4-6 variations")
        for v in va or []:
            check(set(v.keys()) == {"if", "then"} and v["if"].strip() and v["then"].strip(), fid + " bad variation")
        texts = [f[k] for k in ["title", "spot", "definition", "code_note", "example", "trap"]] + ap
        texts += [m["change"] for m in mem] + [x for v in va for x in (v["if"], v["then"])]
        for t in texts:
            check(not HTML.search(t), "%s HTML-like text: %s" % (fid, t[:60]))
            check("##" not in t, "%s markdown heading in text" % fid)

    # (b) coverage
    all_titles = [m["title"] for f in fams for m in f["members"]]
    check(len(all_titles) == len(set(all_titles)), "a title appears in two families: %s" %
          sorted({t for t in all_titles if all_titles.count(t) > 1}))
    if os.path.exists(GRP):
        grp = json.load(open(GRP, encoding="utf-8"))
        levels = {q["title"]: q["level"] for q in grp}
        check(set(all_titles) == set(levels), "member titles differ from grp_trees.json: missing=%s extra=%s" %
              (sorted(set(levels) - set(all_titles)), sorted(set(all_titles) - set(levels))))
        for f in fams:
            for m in f["members"]:
                if m["title"] in levels:
                    check(m["level"] == levels[m["title"]], "level mismatch for " + m["title"])
    else:
        print("NOTE: %s not found; skipping title coverage check" % GRP)

    # (c) templates
    for f in fams:
        fid = f["id"]
        bold = EXPECT_BOLD.get(fid)
        if bold is not None:
            check("**" + bold + "**" in f["example"], "%s example must state the answer **%s**" % (fid, bold))
        else:
            fail("no expected answer registered for " + fid)
        test = TESTS.get(fid)
        if test is None:
            fail("no template test for " + fid)
            continue
        try:
            ns = run(f["code"])
        except Exception as e:  # noqa
            fail("%s code does not run: %r" % (fid, e))
            continue
        before = len(FAILS)
        try:
            test(ns)
        except Exception as e:  # noqa
            import traceback
            traceback.print_exc()
            fail("%s template raised %r" % (fid, e))
        print("%s: %s" % (fid, "ok" if len(FAILS) == before else "FAILED"))

    if FAILS:
        print("%d failure(s)" % len(FAILS))
        return 1
    print("FAMILIES TREES CHECKS PASSED")
    return 0


if __name__ == "__main__":
    sys.exit(main())
