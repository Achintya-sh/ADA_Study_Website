#!/usr/bin/env python3
"""Checks src/data/solved/trees.json: schema, coverage of the source questions,
and that every code snippet runs and agrees with a brute force."""
import heapq
import itertools
import json
import os
import random
import re
import sys
from fractions import Fraction

sys.setrecursionlimit(100000)
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
JSON_PATH = os.path.join(ROOT, "src", "data", "solved", "trees.json")
INPUT_PATH = "/private/tmp/claude-502/s/009228887964/scratchpad/grp_trees.json"
random.seed(12345)
FAILS = []


def fail(msg):
    FAILS.append(msg)
    print("FAIL:", msg)


# ------------------------------------------------------------------ tree helpers
class N:
    def __init__(self, val, left=None, right=None):
        self.val, self.left, self.right = val, left, right


def from_level(vals):
    """Level-order list, -1 = null; null nodes have no children listed."""
    if not vals or vals[0] == -1:
        return None
    root = N(vals[0])
    q, i = [root], 1
    while q and i < len(vals):
        node = q.pop(0)
        for side in ("left", "right"):
            if i < len(vals):
                v = vals[i]
                i += 1
                if v != -1:
                    c = N(v)
                    setattr(node, side, c)
                    q.append(c)
    return root


def level_list(root):
    out, q = [], [root] if root else []
    while q:
        nxt = []
        for n in q:
            out.append(n.val if n else -1)
            if n:
                nxt += [n.left, n.right]
        q = nxt
    while out and out[-1] == -1:
        out.pop()
    return out


def inorder(r):
    return inorder(r.left) + [r.val] + inorder(r.right) if r else []


def preorder(r):
    return [r.val] + preorder(r.left) + preorder(r.right) if r else []


def height(r):
    return 0 if r is None else 1 + max(height(r.left), height(r.right))


def balanced(r):
    if r is None:
        return True
    return abs(height(r.left) - height(r.right)) <= 1 and balanced(r.left) and balanced(r.right)


def valid_bst_strict(r):
    v = inorder(r)
    return all(a < b for a, b in zip(v, v[1:]))


def bst_insert(root, v, dup_right=False):
    if root is None:
        return N(v)
    cur = root
    while True:
        if v < cur.val or (v == cur.val and not dup_right):
            if cur.left is None:
                cur.left = N(v)
                return root
            cur = cur.left
        else:
            if cur.right is None:
                cur.right = N(v)
                return root
            cur = cur.right


def rand_bst(n, hi=60, distinct=True):
    vals = random.sample(range(hi), n) if distinct else [random.randrange(hi) for _ in range(n)]
    root = None
    for v in vals:
        root = bst_insert(root, v, dup_right=not distinct)
    return root


def rand_tree(n, hi=8):
    """Random binary tree shape with n nodes."""
    if n == 0:
        return None
    k = random.randrange(n)
    return N(random.randrange(hi), rand_tree(k, hi), rand_tree(n - 1 - k, hi))


def distinct_rand_tree(n):
    vals = random.sample(range(100), n)
    it = iter(vals)

    def build(m):
        if m == 0:
            return None
        k = random.randrange(m)
        node = N(next(it))
        node.left = build(k)
        node.right = build(m - 1 - k)
        return node
    return build(n)


def all_nodes(r):
    return [] if r is None else [r] + all_nodes(r.left) + all_nodes(r.right)


def same_shape(a, b):
    if a is None or b is None:
        return a is None and b is None
    return a.val == b.val and same_shape(a.left, b.left) and same_shape(a.right, b.right)


# ------------------------------------------------------------------ per-entry tests
TESTS = {}


def test(title):
    def deco(f):
        TESTS[title] = f
        return f
    return deco


def is_min_heap(h):
    return all(h[(i - 1) // 2] <= h[i] for i in range(1, len(h)))


def is_max_heap(h):
    return all(h[(i - 1) // 2] >= h[i] for i in range(1, len(h)))


@test("Convert Sorted Array to Balanced BST")
def _(ns):
    f = ns["sortedArrayToBST"]
    r = f([-10, -3, 0, 5, 9])
    assert preorder(r) == [0, -10, -3, 5, 9] and inorder(r) == [-10, -3, 0, 5, 9]
    r = f([5, 6])
    assert level_list(r) == [5, -1, 6]
    r = f([3, 5, 6])
    assert level_list(r) == [5, 3, 6]
    assert f([]) is None
    for _ in range(100):
        a = sorted(random.sample(range(-50, 50), random.randrange(1, 30)))
        r = f(a)
        assert inorder(r) == a and balanced(r) and valid_bst_strict(r)


@test("Create a Balanced BST from a Binary Tree (Partial)")
def _(ns):
    f = ns["balanceBST"]
    r = f(from_level([10, 5, -1, 2]))
    assert preorder(r) == [5, 2, 10] and inorder(r) == [2, 5, 10]
    r = f(from_level([10, -1, 20, 30]))
    assert inorder(r) == [10, 20, 30] and balanced(r)
    for _ in range(100):
        t = distinct_rand_tree(random.randrange(1, 25))
        vals = sorted(preorder(t))
        r = f(t)
        assert inorder(r) == vals and balanced(r) and valid_bst_strict(r)


def ref_delete_inorder(vals, key):
    return [v for v in vals if v != key]


@test("Delete Node in a BST")
def _(ns):
    d, dk = ns["deleteNode"], ns["deleteKvalues"]
    r = d(from_level([15, 10, 20, 8, 12, -1, -1]), 15)
    assert r.val == 12 and level_list(r) == [12, 10, 20, 8]
    r = d(from_level([15, 10, 20, 8, 12, -1, -1]), 99)
    assert level_list(r) == [15, 10, 20, 8, 12]
    r = d(from_level([5, 3, 6, 2, 4, -1, 7]), 7)
    assert level_list(r) == [5, 3, 6, 2, 4]
    r = dk(from_level([5, 3, 6, 2, 4, -1, 7]), [3, 9])
    assert inorder(r) == [2, 4, 5, 6, 7] and valid_bst_strict(r)
    assert d(None, 3) is None
    for _ in range(100):
        t = rand_bst(random.randrange(1, 25))
        vals = inorder(t)
        key = random.choice(vals + [-5, 100])
        r = d(t, key)
        assert inorder(r) == ref_delete_inorder(vals, key) and valid_bst_strict(r)
        t = rand_bst(random.randrange(1, 25))
        vals = inorder(t)
        keys = [random.randrange(-2, 62) for _ in range(random.randrange(1, 10))]
        r = dk(t, keys)
        exp = [v for v in vals if v not in set(keys)]
        assert inorder(r) == exp and valid_bst_strict(r)
        # tree must be modified in place: surviving nodes are original objects
    t = rand_bst(15)
    ids = {id(x) for x in all_nodes(t)}
    r = dk(t, [t.val])
    assert all(id(x) in ids for x in all_nodes(r))


@test("Trim a Binary Search Tree")
def _(ns):
    f = ns["trim_bst"]
    r = f(from_level([3, 1, 4, -1, 2]), 2, 4)
    assert inorder(r) == [2, 3, 4] and level_list(r) == [3, 2, 4]
    for _ in range(100):
        t = rand_bst(random.randrange(1, 25))
        vals = inorder(t)
        lo = random.randrange(0, 60)
        hi = random.randrange(lo, 62)
        r = f(t, lo, hi)
        assert inorder(r) == [v for v in vals if lo <= v <= hi] and valid_bst_strict(r)


@test("Convert BST to a sorted linked list")
def _(ns):
    f = ns["bst_to_sorted_list"]

    def chain(h):
        out = []
        while h:
            assert h.left is None
            out.append(h.val)
            h = h.right
        return out
    assert chain(f(from_level([4, 2, 5]))) == [2, 4, 5]
    assert f(None) is None
    for _ in range(100):
        t = rand_bst(random.randrange(1, 25))
        ids = {id(x) for x in all_nodes(t)}
        vals = inorder(t)
        h = f(t)
        assert chain(h) == vals
        n, seen = h, set()
        while n:
            seen.add(id(n))
            n = n.right
        assert seen == ids


@test("Difference in operations")
def _(ns):
    f = ns["calculateDifference"]
    assert f(from_level([5, 3, 6, 2, 4, -1, -1, 1])) == -1
    assert f(from_level([50, 25, 75, 12, 37, 62, 87, -1, -1, 30, -1, 60, 70])) == 945
    assert f(N(7)) == 49 - 14
    for _ in range(100):
        t = rand_bst(random.randrange(1, 25))
        v = inorder(t)
        assert f(t) == v[0] * v[-1] - (v[0] + v[-1])


@test("Find the k'th smallest element in BST")
def _(ns):
    f = ns["kth_smallest"]
    assert f(from_level([3, 1, 4, -1, 2]), 1) == 1
    assert f(from_level([5, 3, 6, 2, 4, -1, -1, 1]), 3) == 3
    for _ in range(100):
        t = rand_bst(random.randrange(1, 25))
        v = inorder(t)
        k = random.randrange(1, len(v) + 1)
        assert f(t, k) == v[k - 1]


@test("Print BST in sorted order")
def _(ns):
    f = ns["sorted_order"]
    assert f(from_level([50, 25, 87, 12, 37, 62, 90, -1, -1, -1, -1, -1, -1, -1, 93])) == [12, 25, 37, 50, 62, 87, 90, 93]
    assert f(from_level([50, 25, 75, 12, 37, 62, 87, -1, -1, 30, -1, 60, 70])) == [12, 25, 30, 37, 50, 60, 62, 70, 75, 87]
    for _ in range(100):
        t = rand_bst(random.randrange(1, 25), hi=12, distinct=False)
        vals = [n.val for n in all_nodes(t)]
        assert f(t) == sorted(vals)


@test("Update keys in a BST")
def _(ns):
    f = ns["updateBST"]
    r = f(from_level([5, 3, 6, 2, 4, -1, 7]))
    assert level_list(r) == [18, 25, 13, 27, 22, -1, 7]
    r = f(from_level([50, 25, 75, 12, 37, 62, 87, -1, -1, 30, -1, 60, 70]))
    assert level_list(r) == [404, 496, 162, 508, 441, 294, 87, -1, -1, 471, -1, 354, 232]
    for _ in range(100):
        t = rand_bst(random.randrange(1, 25))
        v = inorder(t)
        r = f(t)
        assert inorder(r) == [sum(u for u in v if u >= x) for x in v]


@test("Range Sum of BST")
def _(ns):
    f = ns["rangeSumBST"]
    assert f(from_level([5, 3, 6, 2, 4, -1, 7]), 3, 6) == 18
    assert f(from_level([50, 25, 75, 12, 37, 62, 87, -1, -1, 30, -1, 60, 70]), 30, 61) == 177
    for _ in range(100):
        t = rand_bst(random.randrange(1, 25))
        v = inorder(t)
        lo = random.randrange(0, 60)
        hi = random.randrange(lo, 62)
        assert f(t, lo, hi) == sum(x for x in v if lo <= x <= hi)


def brute_is_bst(r):
    if r is None:
        return True
    L, R = inorder(r.left), inorder(r.right)
    return all(x < r.val for x in L) and all(x > r.val for x in R) and brute_is_bst(r.left) and brute_is_bst(r.right)


@test("Check for BST")
def _(ns):
    f = ns["isBST"]
    assert f(from_level([2, 1, 3])) is True
    assert f(from_level([5, 1, 4, -1, -1, 3, 6])) is False
    assert f(from_level([5, 3, 7, 2, 5, 6, 8])) is False
    seen = {True: 0, False: 0}
    for _ in range(300):
        t = rand_tree(random.randrange(1, 8), hi=6) if random.random() < 0.6 else rand_bst(random.randrange(1, 12))
        exp = brute_is_bst(t)
        assert f(t) == exp
        seen[exp] += 1
    assert seen[True] > 10 and seen[False] > 10


@test("Inorder Predecessor and Successor in BST")
def _(ns):
    f = ns["find_pre_suc"]
    assert f(from_level([50, 30, 70, 20, 40, 60, 80]), 65) == [60, 70]
    for _ in range(100):
        t = rand_bst(random.randrange(1, 25))
        v = inorder(t)
        key = random.randrange(-1, 63)
        pre = max([x for x in v if x < key], default=-1)
        suc = min([x for x in v if x > key], default=-1)
        assert f(t, key) == [pre, suc]


@test("Find Floor and Ceil in a BST")
def _(ns):
    f = ns["find_floor_ceil"]
    assert f(from_level([20, 8, 22, 4, 12, -1, -1]), 25) == [22, -1]
    assert f(None, 5) == [-1, -1]
    for _ in range(100):
        t = rand_bst(random.randrange(1, 25))
        v = inorder(t)
        x = random.randrange(-1, 63)
        fl = max([a for a in v if a <= x], default=-1)
        ce = min([a for a in v if a >= x], default=-1)
        assert f(t, x) == [fl, ce]


@test("Insertion into BST")
def _(ns):
    f = ns["insertIntoBST"]
    r = f(from_level([40, 20, 60, 10, 30, 50, 70]), 25)
    assert level_list(r) == [40, 20, 60, 10, 30, 50, 70, -1, -1, 25]
    assert f(None, 4).val == 4
    for _ in range(100):
        t = rand_bst(random.randrange(0, 25))
        v = inorder(t)
        x = random.choice([a for a in range(-3, 65) if a not in v])
        r = f(t, x)
        assert inorder(r) == sorted(v + [x]) and valid_bst_strict(r)


@test("Minimum in BST (Partial)")
def _(ns):
    f = ns["minValue"]
    assert f(from_level([5, 4, 6, 3, -1, -1, 7, 1])) == 1
    assert f(from_level([9, -1, 10, -1, 11])) == 9
    assert f(None) == -1
    for _ in range(100):
        t = rand_bst(random.randrange(1, 25))
        assert f(t) == min(inorder(t))


@test("Searching a key in a Binary Search Tree")
def _(ns):
    f, g = ns["findBook"], ns["search_in_bst"]
    t = from_level([50, 25, 75, 12, 30, 60, 85, -1, -1, -1, -1, 52, 70])
    assert f(t, 60) is True and g(t, 60) == 1 and g(t, 61) == 0 and f(t, 61) is False
    for _ in range(100):
        t = rand_bst(random.randrange(1, 25))
        v = inorder(t)
        x = random.randrange(-1, 63)
        assert f(t, x) == (x in v) and g(t, x) == int(x in v)


def path_to(root, v):
    out, cur = [], root
    while cur:
        out.append(cur)
        if v == cur.val:
            return out
        cur = cur.left if v < cur.val else cur.right
    return None


@test("Lowest Common Ancestor in a BST")
def _(ns):
    f = ns["LCA"]
    t = from_level([5, 4, 6, 3, -1, -1, 7, -1, -1, -1, 8])
    assert f(t, 7, 8).val == 7
    assert f(from_level([5, 3, 6]), 3, 6).val == 5
    assert f(from_level([5, 3, 6]), 3, 9) is None
    for _ in range(150):
        t = rand_bst(random.randrange(1, 25))
        a, b = random.randrange(0, 62), random.randrange(0, 62)
        pa, pb = path_to(t, a), path_to(t, b)
        if pa is None or pb is None:
            assert f(t, a, b) is None
        else:
            exp = None
            for x, y in zip(pa, pb):
                if x is y:
                    exp = x
            assert f(t, a, b) is exp


@test("Is Height Balanced Binary Tree?")
def _(ns):
    f = ns["is_height_balanced"]
    assert f(from_level([3, 9, 20, -1, -1, 15, 7])) is True
    assert f(from_level([1, 2, 3, 4, 5, -1, -1, -1, -1, 6])) is False
    assert f(from_level([4, 3, 2, 1, 2, -1, 1, -1, 0, -1, 1, -1, 0, -1, -1, 0])) is False
    assert f(None) is True
    seen = {True: 0, False: 0}
    for _ in range(200):
        t = rand_tree(random.randrange(0, 12))
        exp = balanced(t)
        assert f(t) == exp
        seen[exp] += 1
    assert seen[True] > 5 and seen[False] > 5


def root_leaf_sums(r):
    if r is None:
        return []
    if r.left is None and r.right is None:
        return [r.val]
    return [r.val + s for c in (r.left, r.right) for s in root_leaf_sums(c)]


@test("Target Sum In BT")
def _(ns):
    f = ns["has_path_sum"]
    t = from_level([1, 2, 3, 4, -1, 5, 6, -1, 7, 8, 9])
    assert f(t, 10) is True and f(t, 19) is False
    assert f(from_level([1, 2, 3]), 4) is True
    assert f(from_level([1, 2]), 1) is False
    assert f(None, 0) is False
    for _ in range(200):
        t = rand_tree(random.randrange(1, 12), hi=6)
        sums = root_leaf_sums(t)
        tgt = random.randrange(0, 20)
        assert f(t, tgt) == (tgt in sums)


@test("Maximum Depth of BT")
def _(ns):
    f = ns["max_depth"]
    assert f(from_level([10, 20, 30, 40, 50])) == 3
    assert f(from_level([2, 4, 10, 6, 5, -1, 11])) == 3
    assert f(None) == 0
    for _ in range(100):
        t = rand_tree(random.randrange(0, 20))
        assert f(t) == height(t)
    chain = None
    for i in range(20000):
        chain = N(i, None, chain)
    assert f(chain) == 20000


def right_view_ref(root):
    d = {}

    def go(n, depth):
        if n is None:
            return
        d[depth] = n.val          # later (rightmost in left-right order) overwrites
        go(n.left, depth + 1)
        go(n.right, depth + 1)
    go(root, 0)
    return [d[i] for i in range(len(d))]


@test("Right Side View of tree")
def _(ns):
    f = ns["left_view"]
    t = from_level([1, 2, 3, 4, 5, -1, 6, -1, 7, -1, -1, 8, -1, 9, -1, -1, 11, 10])
    assert f(t) == [1, 3, 6, 8, 11, 10]
    assert f(from_level([1, 2, 3, 4, 5, -1, 6, -1, 7, -1, -1, 8])) == [1, 3, 6, 8]
    for _ in range(100):
        t = rand_tree(random.randrange(1, 20))
        assert f(t) == right_view_ref(t)


@test("Maximum Path Sum from Root to Leaf")
def _(ns):
    f = ns["MaxPathSum"]
    assert f(from_level([1, 2, 3, 4, -1, 5, 6, -1, 7, 8, 9])) == 18
    for _ in range(100):
        t = rand_tree(random.randrange(1, 15), hi=20)
        assert f(t) == max(root_leaf_sums(t))


@test("Construct a Binary Tree from Preorder and Inorder")
def _(ns):
    f = ns["build_tree"]
    t = from_level([1, 2, 3, 4, -1, 5, 6, -1, -1, 7, 8])
    r = f(preorder(t), inorder(t))
    assert preorder(t) == [1, 2, 4, 3, 5, 7, 8, 6] and inorder(t) == [4, 2, 1, 7, 5, 8, 3, 6]
    assert level_list(r) == level_list(t) == [1, 2, 3, 4, -1, 5, 6, -1, -1, 7, 8]
    for _ in range(100):
        t = distinct_rand_tree(random.randrange(1, 20))
        r = f(preorder(t), inorder(t))
        assert same_shape(t, r)


@test("Add to Maximum")
def _(ns):
    f = ns["add_to_maximum"]
    assert f([3, 7, 2, 5], [-4, 6, -2]) == 9
    assert f([1, 4, 2], [3, -5, 10]) == 12
    for _ in range(100):
        nums = [random.randrange(-20, 20) for _ in range(random.randrange(1, 8))]
        ops = [random.randrange(-20, 20) for _ in range(random.randrange(1, 8))]
        a = nums[:]
        for x in ops:
            i = a.index(max(a))
            a[i] += x
        assert f(nums, ops) == max(a)


@test("Second Minimum in a Heap")
def _(ns):
    f = ns["findMinimum"]
    assert f([3, 5, 7, 12, 9]) == 5
    assert f([5, 20, 8, 25, 22, 15, 12]) == 8
    assert f([4, 9]) == 9
    for _ in range(100):
        a = [random.randrange(0, 20) for _ in range(random.randrange(2, 15))]
        heapq.heapify(a)
        assert f(a) == sorted(a)[1]


@test("Insertion in Min Heap (Partial)")
def _(ns):
    f = ns["insert"]
    h = [2, 3, 8, 6, 5]
    f(h, 1)
    assert h == [1, 3, 2, 6, 5, 8]
    h = [2, 6, 4, 9, 11, 8]
    f(h, 7)
    f(h, 1)
    assert h == [1, 2, 4, 6, 11, 8, 7, 9]
    assert f([15, 12, 10, 2, 7], 90, True) == [90, 12, 15, 2, 7, 10]
    assert f([15, 12, 11, 10, 9, 7], 8, True) == [15, 12, 11, 10, 9, 7, 8]
    for mx in (False, True):
        for _ in range(100):
            h = []
            for x in [random.randrange(0, 30) for _ in range(random.randrange(0, 15))]:
                f(h, x, mx)
                assert (is_max_heap if mx else is_min_heap)(h)
            vals = h[:]
            x = random.randrange(0, 30)
            f(h, x, mx)
            assert sorted(h) == sorted(vals + [x]) and (is_max_heap if mx else is_min_heap)(h)


@test("Delete from Min-Heap")
def _(ns):
    f = ns["delete_from_heap"]
    h = [2, 10, 15, 23, 20, 21]
    assert f(h) == 2 and h == [10, 20, 15, 23, 21]
    h = [10, 12]
    assert f(h) == 10 and h == [12]
    h = [90, 15, 10, 7, 12, 2]
    assert f(h, True) == 90 and h == [15, 12, 10, 7, 2]
    h = [12, 10]
    assert f(h, True) == 12 and h == [10]
    h = [5]
    assert f(h) == 5 and h == []
    for mx in (False, True):
        for _ in range(150):
            a = [random.randrange(0, 30) for _ in range(random.randrange(1, 20))]
            heapq.heapify(a) if not mx else None
            if mx:
                a = [-x for x in a]
                heapq.heapify(a)
                a = [-x for x in a]
            exp_top = max(a) if mx else min(a)
            rest = sorted(a)
            rest.remove(exp_top)
            top = f(a, mx)
            assert top == exp_top and sorted(a) == rest and (is_max_heap if mx else is_min_heap)(a)


@test("Check MAX Heap")
def _(ns):
    f = ns["is_max_heap"]
    assert f([90, 15, 10, 7, 12, 2]) is True
    assert f([9, 15, 10, 7, 12, 11]) is False
    assert f([5]) is True and f([4, 4, 4]) is True
    seen = {True: 0, False: 0}
    for _ in range(300):
        a = [random.randrange(0, 6) for _ in range(random.randrange(1, 10))]
        if random.random() < 0.5:
            a = [-x for x in a]
            heapq.heapify(a)
            a = [-x for x in a]
        # brute: every node >= all of its descendants
        def desc(i):
            out = []
            for c in (2 * i + 1, 2 * i + 2):
                if c < len(a):
                    out += [a[c]] + desc(c)
            return out
        exp = all(a[i] >= d for i in range(len(a)) for d in desc(i))
        assert f(a) == exp
        seen[exp] += 1
    assert seen[True] > 10 and seen[False] > 10


@test("Heap from Array")
def _(ns):
    f, g = ns["build_heap"], ns["build_minheap"]
    assert f([10, 2, 15, 7, 12, 90]) == [90, 12, 15, 2, 7, 10]
    assert f([12, 10]) == [12, 10] and f([]) == []
    a = [4, 8, 2, 10, 5]
    g(a)
    assert a == [2, 5, 4, 10, 8]
    for _ in range(100):
        a = [random.randrange(-20, 20) for _ in range(random.randrange(0, 20))]
        h = f(a)
        assert sorted(h) == sorted(a) and is_max_heap(h)
        b = a[:]
        g(b)
        assert sorted(b) == sorted(a) and is_min_heap(b)


@test("Implementation of Priority Queue")
def _(ns):
    P = ns["PriorityQueue"]
    q = P()
    q.push(5), q.push(3), q.push(7)
    assert q.pop() == 3 and q.getMin() == 5 and q.pop() == 5 and q.getMin() == 7
    q = P(True)
    q.push(5), q.push(3), q.push(7)
    assert q.empty() is False and q.pop() == 7 and q.getMax() == 5 and q.pop() == 5 and q.getMax() == 3 and q.size() == 1
    for mx in (False, True):
        for _ in range(100):
            q, ref = P(mx), []
            for _ in range(random.randrange(1, 40)):
                op = random.randrange(4)
                if op < 2 or not ref:
                    x = random.randrange(0, 20)
                    q.push(x)
                    ref.append(x)
                elif op == 2:
                    exp = max(ref) if mx else min(ref)
                    assert q.pop() == exp
                    ref.remove(exp)
                else:
                    assert (q.getMax() if mx else q.getMin()) == (max(ref) if mx else min(ref))
                assert q.size() == len(ref) and q.empty() == (not ref)


@test("Last Stone Weight")
def _(ns):
    f = ns["lastStoneWeight"]
    assert f([1, 9, 5]) == 3
    assert f([4, 4]) == 0
    for _ in range(100):
        a = [random.randrange(1, 20) for _ in range(random.randrange(1, 10))]
        s = sorted(a)
        while len(s) > 1:
            y, x = s.pop(), s.pop()
            if y != x:
                s.append(y - x)
                s.sort()
        assert f(a) == (s[0] if s else 0)


@test("Merge K sorted array")
def _(ns):
    f = ns["merge_k"]
    assert f([[1, 3], [2, 4]]) == [1, 2, 3, 4]
    assert f([[1, 2, 3, 4], [2, 2, 3, 4], [5, 5, 6, 6], [7, 8, 9, 9]]) == [1, 2, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 8, 9, 9]
    for _ in range(100):
        arrs = [sorted(random.randrange(1, 30) for _ in range(random.randrange(0, 6))) for _ in range(random.randrange(1, 6))]
        assert f(arrs) == sorted(x for a in arrs for x in a)


@test("Kth largest element in a stream")
def _(ns):
    f = ns["kth_in_stream"]
    assert f([1, 2, 3, 4, 5, 6], 4) == [-1, -1, -1, 1, 2, 3]
    assert f([3, 4], 1) == [3, 4]
    for _ in range(100):
        a = [random.randrange(1, 15) for _ in range(random.randrange(1, 15))]
        k = random.randrange(1, len(a) + 1)
        exp = [(sorted(a[:i + 1], reverse=True)[k - 1] if i + 1 >= k else -1) for i in range(len(a))]
        assert f(a, k) == exp


@test("Minimum operations to make array non-Increasing")
def _(ns):
    f = ns["minOperations"]
    assert f(4, [3, 1, 2, 1]) == 1
    assert f(4, [3, 1, 5, 1]) == 4
    for _ in range(150):
        a = [random.randrange(1, 12) for _ in range(random.randrange(1, 9))]
        cands = sorted(set(a))
        dp = {c: abs(a[0] - c) for c in cands}
        for v in a[1:]:
            dp = {c: abs(v - c) + min(dp[p] for p in cands if p >= c) for c in cands}
        assert f(len(a), a) == min(dp.values()), (a, f(len(a), a), min(dp.values()))


@test("Sum of Kth Largest and Smallest in a Stream")
def _(ns):
    f = ns["kthLargestSmallest"]
    assert f([1, 3, 5, 7, 9], [2, 4, 10], 2) == [9, 9, 11]
    for _ in range(100):
        n = random.randrange(1, 8)
        nums = [random.randrange(1, 20) for _ in range(n)]
        qs = [random.randrange(1, 20) for _ in range(random.randrange(1, 8))]
        k = random.randrange(1, n + 1)
        cur, exp = nums[:], []
        for q in qs:
            cur.append(q)
            s = sorted(cur)
            exp.append(s[k - 1] + s[-k])
        assert f(nums, qs, k) == exp


@test("Strange Prefix Median")
def _(ns):
    f = ns["odd_prefix_medians"]
    assert f([2, 1, 5, 7, 2]) == [2, 2, 2]
    for _ in range(100):
        a = [random.randrange(-20, 20) for _ in range(random.randrange(1, 20))]
        exp = [sorted(a[:i])[i // 2] for i in range(1, len(a) + 1, 2)]
        assert f(a) == exp


@test("Minimum Cost to Hire K Workers")
def _(ns):
    f = ns["mincostToHireWorkers"]
    assert f([10, 20, 5], [70, 50, 30], 2) == 105.0
    assert abs(f([3, 1, 10, 10, 1], [4, 8, 2, 2, 7], 3) - 30.67) < 0.011
    for _ in range(100):
        n = random.randrange(1, 7)
        q = [random.randrange(1, 12) for _ in range(n)]
        w = [random.randrange(1, 30) for _ in range(n)]
        k = random.randrange(1, n + 1)
        best = None
        for grp in itertools.combinations(range(n), k):
            rate = max(Fraction(w[i], q[i]) for i in grp)
            cost = rate * sum(q[i] for i in grp)
            best = cost if best is None or cost < best else best
        assert abs(f(q, w, k) - float(best)) <= 0.0051, (q, w, k)


@test("Count the Number of Potential Pivots")
def _(ns):
    f = ns["count_pivots"]
    a = [6, 1, 4, 7, 13, 10, 17, 19]
    assert f(a, len(a)) == 3
    for _ in range(150):
        a = random.sample(range(1, 40), random.randrange(1, 12))
        exp = sum(1 for i, x in enumerate(a) if all(y < x for y in a[:i]) and all(y > x for y in a[i + 1:]))
        assert f(a, len(a)) == exp


@test("Quick Select (Kth Smallest)")
def _(ns):
    f = ns["kth_smallest"]
    assert f([9, 4, 7, 1, 6, 3, 8, 2, 5], 4) == 4
    assert f([7, 10, 4, 3, 20, 15], 3) == 7
    for _ in range(150):
        a = random.sample(range(1, 100), random.randrange(1, 15))
        k = random.randrange(1, len(a) + 1)
        c = a[:]
        assert f(a, k) == sorted(a)[k - 1] and a == c
    big = random.sample(range(10 ** 6), 5000)
    assert f(big, 2500) == sorted(big)[2499]


@test("Partition the Array Using First Element as Pivot")
def _(ns):
    pf, pl = ns["partition_first"], ns["partition_last"]
    a = [6, 1, 4, 7, 13, 10, 17, 19]
    assert pf(a, 0, 7) == 2 and a == [4, 1, 6, 7, 13, 10, 17, 19]
    a = [3, 6, 8, 10, 1, 2]
    assert pl(a, 0, 5) == 1 and a == [1, 2, 8, 10, 3, 6]
    a = [4, 2, 7, 1, 5]
    assert pl(a, 0, 4) == 3 and a == [4, 2, 1, 5, 7]
    for _ in range(150):
        n = random.randrange(1, 15)
        base = [random.randrange(0, 12) for _ in range(n)]
        lo = random.randrange(0, n)
        hi = random.randrange(lo, n)
        a = base[:]
        p = a[lo]
        i = pf(a, lo, hi)
        assert a[i] == p and lo <= i <= hi
        assert all(x <= p for x in a[lo:i]) and all(x >= p for x in a[i + 1:hi + 1])
        assert a[:lo] == base[:lo] and a[hi + 1:] == base[hi + 1:] and sorted(a) == sorted(base)
        a = base[:]
        p = a[hi]
        i = pl(a, lo, hi)
        assert a[i] == p and lo <= i <= hi
        assert all(x <= p for x in a[lo:i]) and all(x > p for x in a[i + 1:hi + 1])
        assert a[:lo] == base[:lo] and a[hi + 1:] == base[hi + 1:] and sorted(a) == sorted(base)


@test("Implementing Quick Sort")
def _(ns):
    qs = ns["quick_sort"]
    a = [3, 1, 2]
    qs(a, 0, 2)
    assert a == [1, 2, 3]
    a = [3, 1, 2]
    qs(a, 0, 2, lambda x, y: x > y)
    assert a == [3, 2, 1]
    st = [["Alice", 85], ["Bob", 85], ["Charlie", 70]]
    st.reverse()
    qs(st, 0, 2, lambda x, y: (x[1], x[0]) < (y[1], y[0]))
    assert st == [["Charlie", 70], ["Alice", 85], ["Bob", 85]]
    for _ in range(150):
        a = [random.randrange(1, 15) for _ in range(random.randrange(1, 30))]
        b = a[:]
        qs(b, 0, len(b) - 1)
        assert b == sorted(a)
        b = a[:]
        qs(b, 0, len(b) - 1, lambda x, y: x > y)
        assert b == sorted(a, reverse=True)
        names = ["Ann", "Bob", "Cy", "Dee"]
        s = [[random.choice(names), random.randrange(1, 4)] for _ in range(random.randrange(1, 20))]
        t = [x[:] for x in s]
        qs(t, 0, len(t) - 1, lambda x, y: (x[1], x[0]) < (y[1], y[0]))
        assert t == sorted(s, key=lambda x: (x[1], x[0]))
    for big in (list(range(30000)), list(range(30000, 0, -1)), [7] * 30000,
                [random.randrange(1, 10 ** 9) for _ in range(30000)]):
        b = big[:]
        qs(b, 0, len(b) - 1)
        assert b == sorted(big)


# ------------------------------------------------------------------ driver
def main():
    try:
        data = json.load(open(JSON_PATH, encoding="utf-8"))
    except Exception as e:
        print("cannot load JSON:", e)
        sys.exit(1)

    # ---- schema
    secs = data.get("sections")
    if not isinstance(secs, list) or not (6 <= len(secs) <= 9):
        fail("need 6-9 sections")
        secs = secs or []
    html = re.compile(r"</?[A-Za-z][^>]*>")
    ent = re.compile(r"&[A-Za-z#0-9]+;")
    entries = []
    for si, s in enumerate(secs, 1):
        if s.get("id") != "sq-trees-%d" % si:
            fail("bad section id %r" % s.get("id"))
        for k in ("title", "big_idea"):
            if not isinstance(s.get(k), str) or not s[k].strip():
                fail("section %d missing %s" % (si, k))
        if not s.get("questions"):
            fail("section %d has no questions" % si)
        for q in s.get("questions", []):
            entries.append(q)
            for k in ("title", "src", "spot", "idea", "code", "example", "trap"):
                if not isinstance(q.get(k), str) or not q[k].strip():
                    fail("%r missing %s" % (q.get("title"), k))
            if set(q) != {"title", "covers", "src", "spot", "idea", "code", "example", "trap"}:
                fail("%r has unexpected keys %s" % (q.get("title"), sorted(q)))
            if not isinstance(q.get("covers"), list) or q["title"] not in q.get("covers", []):
                fail("%r covers must list its own title" % q.get("title"))
            for k in ("spot", "idea", "example", "trap", "title", "src", "big_idea"):
                v = q.get(k) or ""
                if html.search(v) or ent.search(v):
                    fail("%r field %s contains HTML" % (q.get("title"), k))
            if not q.get("spot", "").lstrip().startswith(('"', "“")):
                fail("%r spot should start with quoted clue words" % q.get("title"))
            if "**" not in q.get("example", ""):
                fail("%r example needs a bold answer" % q.get("title"))
            if "```" in q.get("code", "") or len(q.get("code", "").splitlines()) > 30:
                fail("%r code has fences or exceeds 30 lines" % q.get("title"))
        if html.search(s.get("big_idea", "")) or html.search(s.get("title", "")):
            fail("section %d contains HTML" % si)

    # ---- coverage
    cov = [t for q in entries for t in q.get("covers", [])]
    if len(cov) != len(set(cov)):
        fail("a title appears in covers more than once: %s" % sorted({t for t in cov if cov.count(t) > 1}))
    if os.path.exists(INPUT_PATH):
        want = {x["title"] for x in json.load(open(INPUT_PATH, encoding="utf-8"))}
        if set(cov) != want:
            fail("covers mismatch: missing %s, extra %s" % (sorted(want - set(cov)), sorted(set(cov) - want)))
    else:
        print("note: input file missing, coverage check skipped")

    # ---- code
    for q in entries:
        t = q["title"]
        ns = {"__name__": "solved_entry"}
        try:
            exec(compile(q["code"], t, "exec"), ns)
        except Exception as e:
            fail("%r code does not run: %r" % (t, e))
            continue
        if t not in TESTS:
            fail("%r has no test" % t)
            continue
        try:
            TESTS[t](ns)
        except Exception as e:
            import traceback
            fail("%r test failed: %r\n%s" % (t, e, traceback.format_exc(limit=3)))
    stale = set(TESTS) - {q["title"] for q in entries}
    if stale:
        fail("tests for unknown entries: %s" % sorted(stale))

    if FAILS:
        print("%d failure(s)" % len(FAILS))
        sys.exit(1)
    print("%d entries, %d questions covered" % (len(entries), len(cov)))
    print("SOLVED TREES CHECKS PASSED")


if __name__ == "__main__":
    main()
