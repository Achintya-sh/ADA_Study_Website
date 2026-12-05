
/* ===== exam line data ===== */
const TOPIC_NAMES = { s0: 'Prerequisites', s1: 'Problem solving', s2: 'Complexity', s3: 'Quick Sort', s4: 'Binary trees and BSTs', s5: 'Heaps', s6: 'Backtracking', s7: 'Graphs', s8: 'DFS and BFS', s9: 'Dynamic programming I', s10: 'Dynamic programming II' };

/* Exam-style "what does this do?" questions, used by the mock exam alongside the stop quizzes */
const EXTRA_QS = [
  { t: 'Quick Sort', q: 'What is arr after this call, and what does partition return?', c: 'arr = [4, 7, 2, 6, 5]\npos = partition(arr, 0, 4)    # Lomuto, last element is the pivot', o: ['[4, 2, 5, 6, 7], returns 2', '[2, 4, 5, 6, 7], returns 2', '[4, 2, 5, 7, 6], returns 2', '[4, 5, 2, 6, 7], returns 1'], a: 0, e: 'Pivot 5. Only 4 and 2 are ≤ 5, so they are swapped into slots 0 and 1 in the order they are met: [4, 2, 7, 6, 5]. Then the pivot swaps with slot 2. The values right of the pivot are not sorted, just bigger.' },
  { t: 'Heaps', q: 'What does the max-heap array look like after this insert?', c: 'heap = [9, 7, 8, 3, 5]\ninsert(heap, 10)', o: ['[10, 7, 9, 3, 5, 8]', '[10, 9, 8, 3, 5, 7]', '[9, 7, 10, 3, 5, 8]', '[10, 7, 8, 3, 5, 9]'], a: 0, e: '10 goes to index 5. Its parent is (5 − 1) // 2 = 2, holding 8: swap. Now at index 2, the parent is index 0 holding 9: swap again. 10 is the new root.' },
  { t: 'Heaps', q: 'What does delete_max return, and what is left in the heap?', c: 'heap = [10, 7, 9, 3, 5, 8]\ntop = delete_max(heap)', o: ['10, and [9, 7, 8, 3, 5]', '10, and [8, 7, 9, 3, 5]', '10, and [9, 8, 7, 3, 5]', '8, and [10, 7, 9, 3, 5]'], a: 0, e: 'The last value 8 moves to the root: [8, 7, 9, 3, 5]. Sift down: the children are 7 and 9, so swap with the larger, 9. At index 2 there are no children left, so it stops.' },
  { t: 'Binary trees and BSTs', q: 'Insert these keys into an empty BST, in this order. What is the preorder traversal?', c: 'for k in [50, 30, 70, 20, 40, 60]:\n    root = insert(root, k)', o: ['50 30 20 40 70 60', '20 30 40 50 60 70', '20 40 30 60 70 50', '50 30 70 20 40 60'], a: 0, e: 'Preorder visits the node, then the whole left subtree, then the right. The sorted list is inorder; 20 40 30 60 70 50 is postorder; 50 30 70 20 40 60 is level order.' },
  { t: 'DFS and BFS', q: 'What does recursive DFS print, starting from 0?', c: 'adj = [[1, 2], [3], [3], []]     # directed\ndfs(0, [False] * 4, adj)', o: ['0 1 3 2', '0 1 2 3', '0 2 3 1', '0 3 1 2'], a: 0, e: 'From 0 go to 1 first, from 1 to 3. Vertex 3 has no outgoing edges, so back out to 0 and try 2. Its neighbour 3 is already visited. 0 1 2 3 would be the BFS order.' },
  { t: 'DFS and BFS', q: 'What order does BFS process the vertices in, starting from 0?', c: 'adj = [[2, 1], [0, 3], [0, 4], [1], [2]]\nbfs(0, 5, adj)', o: ['0 2 1 4 3', '0 1 2 3 4', '0 2 4 1 3', '0 2 1 3 4'], a: 0, e: 'Neighbours are queued in list order: 0 queues 2 then 1. Processing 2 queues 4; processing 1 queues 3. The queue is first in, first out, so 4 comes before 3. 0 2 4 1 3 is the DFS order.' },
  { t: 'Backtracking', q: 'What does subsets([1, 2]) return, with "exclude" tried before "include"?', c: 'def go(i):\n    if i == len(nums):\n        res.append(cur[:]); return\n    go(i + 1)                # exclude nums[i]\n    cur.append(nums[i])      # include it\n    go(i + 1)\n    cur.pop()', o: ['[[], [2], [1], [1, 2]]', '[[1, 2], [1], [2], []]', '[[], [1], [2], [1, 2]]', '[[], [], [], []]'], a: 0, e: 'The deepest decision (about 2) flips fastest. Exclude 1 then exclude 2 gives []; exclude 1, include 2 gives [2]; then the include-1 branch gives [1] and [1, 2]. [[], [], [], []] is what you get if you forget the [:] copy.' },
  { t: 'Complexity', q: 'What is the time complexity of this code?', c: 'for i in range(1, n + 1):\n    j = 1\n    while j < i:\n        j *= 2', o: ['O(n log n)', 'O(n)', 'O(n²)', 'O(log n)'], a: 0, e: 'The outer loop runs n times. The inner loop doubles j until it reaches i, about log₂ i times. The sum of log i for i up to n is Θ(n log n).' },
  { t: 'Dynamic programming I', q: 'What does rob([2, 7, 9, 3, 1]) return?', c: 'dp[i] = max(dp[i - 1], dp[i - 2] + nums[i])', o: ['12', '11', '13', '10'], a: 0, e: 'dp = [2, 7, 11, 11, 12]. Robbing houses 0, 2 and 4 gives 2 + 9 + 1 = 12. Greedily taking 7 and 3 gives only 10.' },
  { t: 'Dynamic programming II', q: '0/1 knapsack with weights [1, 3, 4], values [15, 20, 30], capacity 4. What is dp[n][W]?', o: ['35', '30', '50', '65'], a: 0, e: 'Items 1 and 3 together weigh exactly 4 and are worth 15 + 20 = 35, which beats item 4 alone (30). 50 and 65 would need a total weight above 4.' }
];

/* Syntax recall: {{answer|alternative}} marks a blank. Spaces are ignored when checking. */
const BLANKS = [
  { t: 'Quick Sort', p: 'Lomuto partition: the last element is the pivot, k marks the end of the "≤ pivot" zone.', c: 'def partition(arr, lo, hi):\n    pivot = arr[{{hi}}]\n    k = lo - {{1}}\n    for pos in range(lo, {{hi}}):\n        if arr[pos] {{<=}} pivot:\n            k += 1\n            arr[k], arr[pos] = arr[pos], arr[k]\n    arr[k + 1], arr[hi] = arr[hi], arr[k + 1]\n    return {{k + 1}}' },
  { t: 'Quick Sort', p: 'The recursive driver: stop at 0 or 1 element, and never include the pivot in either half.', c: 'def quick_sort(arr, lo, hi):\n    if lo {{>=}} hi:\n        return\n    pos = partition(arr, lo, hi)\n    quick_sort(arr, lo, {{pos - 1}})\n    quick_sort(arr, {{pos + 1}}, hi)' },
  { t: 'Binary trees and BSTs', p: 'Recursive BST insert that re-attaches whatever comes back.', c: 'def insert(node, value):\n    if node is {{None}}:\n        return {{Node(value)}}\n    if value < node.value:\n        node.{{left}} = insert(node.left, value)\n    elif value > node.value:\n        node.{{right}} = insert(node.right, value)\n    return {{node}}' },
  { t: 'Binary trees and BSTs', p: 'Inorder traversal: the one that lists a BST in sorted order.', c: 'def inorder(node, out):\n    if node is None:\n        return\n    inorder(node.{{left}}, out)\n    out.{{append}}(node.value)\n    inorder(node.{{right}}, out)' },
  { t: 'Binary trees and BSTs', p: 'The two-children delete case: copy up the inorder successor, then remove it.', c: 'succ = find_min(node.{{right}})\nnode.value = succ.{{value}}\nnode.right = delete(node.{{right}}, succ.value)' },
  { t: 'Heaps', p: 'Index arithmetic for a heap stored in a 0-based array.', c: 'left   = {{2 * i + 1}}\nright  = {{2 * i + 2}}\nparent = {{(i - 1) // 2}}' },
  { t: 'Heaps', p: 'Insert into a max-heap: add at the end, then bubble up.', c: 'def insert(heap, value):\n    heap.{{append}}(value)\n    i = len(heap) - 1\n    while i {{>}} 0:\n        parent = {{(i - 1) // 2}}\n        if heap[parent] {{<}} value:\n            heap[parent], heap[i] = heap[i], heap[parent]\n            i = {{parent}}\n        else:\n            break' },
  { t: 'Heaps', p: 'Sift down: swap with the LARGER child until the order rule holds.', c: 'def sift_down(heap, i):\n    n = len(heap)\n    while True:\n        l, r, big = 2 * i + 1, 2 * i + 2, i\n        if l < n and heap[l] > heap[{{big}}]: big = l\n        if r < n and heap[r] > heap[{{big}}]: big = r\n        if big == {{i}}:\n            return\n        heap[i], heap[big] = heap[big], heap[i]\n        i = {{big}}' },
  { t: 'Heaps', p: 'Build a heap in O(n): sift down every parent, from the last one back to the root.', c: 'def build_heap(a):\n    for i in range({{len(a) // 2 - 1}}, {{-1}}, {{-1}}):\n        sift_down(a, i)' },
  { t: 'Backtracking', p: 'All subsets: exclude, include, undo. Save a copy, not the live list.', c: 'def subsets(nums):\n    res, cur = [], []\n    def go(i):\n        if i == {{len(nums)}}:\n            res.append(cur{{[:]|.copy()}})\n            return\n        go(i + 1)\n        cur.{{append}}(nums[i])\n        go(i + 1)\n        cur.{{pop}}()\n    go(0)\n    return res' },
  { t: 'Backtracking', p: 'Permutations: two things change on CHOOSE, so two things are restored on UNDO.', c: 'def permute(i, curr, visited, n):\n    if i == n:\n        print(curr[:])\n        return\n    for num in range(1, n + 1):\n        if not visited[num]:\n            visited[num] = {{True}}\n            curr.append(num)\n            permute({{i + 1}}, curr, visited, n)\n            curr.{{pop}}()\n            visited[num] = {{False}}' },
  { t: 'DFS and BFS', p: 'Recursive DFS: mark on entry, recurse into unvisited neighbours.', c: 'def dfs(node, visited, adj):\n    visited[node] = {{True}}\n    print(node)\n    for nb in {{adj[node]}}:\n        if not {{visited[nb]}}:\n            {{dfs}}(nb, visited, adj)' },
  { t: 'DFS and BFS', p: 'BFS with a deque. Mark a vertex the moment you enqueue it.', c: 'from collections import {{deque}}\n\ndef bfs(start, n, adj):\n    visited = [False] * n\n    queue = deque([start])\n    visited[start] = True\n    order = []\n    while queue:\n        node = queue.{{popleft}}()\n        order.append(node)\n        for nb in adj[node]:\n            if not visited[nb]:\n                visited[nb] = {{True}}\n                queue.{{append}}(nb)\n    return order' },
  { t: 'Dynamic programming I', p: 'Climbing Stairs, bottom-up.', c: 'def ways_table(n):\n    dp = [1] * ({{n + 1}})\n    for i in range({{2}}, n + 1):\n        dp[i] = {{dp[i - 1] + dp[i - 2]|dp[i - 2] + dp[i - 1]}}\n    return dp[{{n}}]' },
  { t: 'Dynamic programming I', p: 'House Robber: skip house i, or rob it and add the best up to i − 2.', c: 'dp[i] = {{max}}(dp[i - 1], dp[{{i - 2}}] + nums[{{i}}])' },
  { t: 'Dynamic programming II', p: 'The LCS cell rule.', c: 'if x[i - 1] == y[j - 1]:\n    c[i][j] = {{c[i - 1][j - 1] + 1|1 + c[i - 1][j - 1]}}\nelse:\n    c[i][j] = {{max}}(c[i - 1][j], {{c[i][j - 1]}})' },
  { t: 'Dynamic programming II', p: '0/1 Knapsack: skip item i, or take it if it fits.', c: 'dp[i][c] = dp[{{i - 1}}][c]\nif w[i - 1] {{<=}} c:\n    dp[i][c] = max(dp[i][c], dp[i - 1][{{c - w[i - 1]}}] + {{v[i - 1]}})' },
  { t: 'Complexity', p: 'Master theorem for T(n) = a·T(n/b) + f(n), with c = log_b(a). Write the answers with ^ for powers.', lang: 'out', c: 'f(n) polynomially smaller than n^c  ->  T(n) = Θ({{n^c}})\nf(n) = Θ(n^c)                       ->  T(n) = Θ({{n^c log n|n^c·log n|n^c * log n|n^c lg n}})\nf(n) polynomially larger than n^c   ->  T(n) = Θ({{f(n)}})' }
];

/* Spot the bug: a = the line indexes that are wrong (0-based), f = the fix */
const BUGS = [
  { t: 'Quick Sort', p: 'quick_sort([3, 1, 2], 0, 2) never finishes: RecursionError.', c: ['def quick_sort(arr, lo, hi):', '    if lo >= hi:', '        return', '    pos = partition(arr, lo, hi)', '    quick_sort(arr, lo, pos)', '    quick_sort(arr, pos + 1, hi)'], a: [4], e: 'The pivot is already in its final place, so the left call must stop at pos − 1. Including pos means a range whose pivot is its largest value gets the same range back, forever.', f: '    quick_sort(arr, lo, pos - 1)' },
  { t: 'Quick Sort', p: 'After partition, the pivot is not between the smaller and larger values.', c: ['def partition(arr, lo, hi):', '    pivot = arr[hi]', '    k = lo - 1', '    for pos in range(lo, hi):', '        if arr[pos] <= pivot:', '            k += 1', '            arr[k], arr[pos] = arr[pos], arr[k]', '    arr[k], arr[hi] = arr[hi], arr[k]', '    return k'], a: [7, 8], e: 'k is the last index of the "≤ pivot" zone, so the pivot belongs at k + 1. Swapping into k drops the pivot on top of a smaller value, and when nothing is ≤ pivot, k is −1, which Python reads as the last element.', f: '    arr[k + 1], arr[hi] = arr[hi], arr[k + 1]\n    return k + 1' },
  { t: 'Binary trees and BSTs', p: 'Values smaller than the root never appear in the inorder output.', c: ['def insert(node, value):', '    if node is None:', '        return Node(value)', '    if value < node.value:', '        insert(node.left, value)', '    elif value > node.value:', '        node.right = insert(node.right, value)', '    return node'], a: [4], e: 'The recursive call returns the new node, but the result is thrown away, so nothing is ever attached on the left. Both sides must re-attach what comes back.', f: '        node.left = insert(node.left, value)' },
  { t: 'Binary trees and BSTs', p: 'Deleting a node with two children breaks the BST rule.', c: ['def delete(node, key):', '    if node is None:', '        return None', '    if key < node.value:', '        node.left = delete(node.left, key)', '    elif key > node.value:', '        node.right = delete(node.right, key)', '    else:', '        if node.left is None:', '            return node.right', '        if node.right is None:', '            return node.left', '        succ = find_min(node.left)', '        node.value = succ.value', '        node.right = delete(node.right, succ.value)', '    return node'], a: [12], e: 'The inorder successor is the smallest value in the RIGHT subtree. The smallest value on the left is smaller than the rest of the left subtree, so copying it up breaks the rule, and line 15 then tries to delete a value that is not on the right at all.', f: '        succ = find_min(node.right)' },
  { t: 'Heaps', p: 'After some inserts, a child is bigger than its parent.', c: ['def insert(heap, value):', '    heap.append(value)', '    i = len(heap) - 1', '    while i > 0:', '        parent = i // 2', '        if heap[parent] < value:', '            heap[parent], heap[i] = heap[i], heap[parent]', '            i = parent', '        else:', '            break'], a: [4], e: 'i // 2 is the parent formula for 1-based arrays. With 0-based Python lists the parent of i is (i − 1) // 2: for i = 2, i // 2 gives 1, but the real parent is 0.', f: '        parent = (i - 1) // 2' },
  { t: 'Heaps', p: 'delete_max returns the right value, but the heap left behind is sometimes invalid.', c: ['def sift_down(heap, i):', '    n = len(heap)', '    while True:', '        l, r, big = 2 * i + 1, 2 * i + 2, i', '        if l < n and heap[l] > heap[big]: big = l', '        if r < n and heap[r] > heap[i]: big = r', '        if big == i:', '            return', '        heap[i], heap[big] = heap[big], heap[i]', '        i = big'], a: [5], e: 'The right child must be compared with heap[big], the larger of the parent and the left child. Comparing with heap[i] picks the right child whenever it beats the parent, even when the left child is larger, so the smaller child is promoted above its bigger sibling.', f: '        if r < n and heap[r] > heap[big]: big = r' },
  { t: 'Backtracking', p: 'subsets([1, 2]) returns [[], [], [], []] instead of four different subsets.', c: ['def subsets(nums):', '    res, cur = [], []', '    def go(i):', '        if i == len(nums):', '            res.append(cur)', '            return', '        go(i + 1)', '        cur.append(nums[i])', '        go(i + 1)', '        cur.pop()', '    go(0)', '    return res'], a: [4], e: 'res stores four references to the same list. Every undo empties it again, so by the end all four entries show []. Save a snapshot with cur[:].', f: '            res.append(cur[:])      # save a copy' },
  { t: 'Backtracking', p: 'permute(0, [], [False] * 4, 3) prints [1, 2, 3] and nothing else.', c: ['def permute(i, curr, visited, n):', '    if i == n:', '        print(curr[:])', '        return', '    for num in range(1, n + 1):', '        if not visited[num]:', '            visited[num] = True', '            curr.append(num)', '            permute(i + 1, curr, visited, n)', '            curr.pop()', '            visited[num] = True'], a: [10], e: 'CHOOSE changed two things, so UNDO must restore two things. Leaving visited[num] as True means every number stays "used" after the first branch, and no other arrangement can be built.', f: '            visited[num] = False    # undo BOTH changes' },
  { t: 'DFS and BFS', p: 'With adj = [[1, 2, 3], [0], [0], [0]] this "BFS" returns [0, 3, 2, 1] instead of [0, 1, 2, 3].', c: ['def bfs(start, n, adj):', '    visited = [False] * n', '    queue = deque([start])', '    visited[start] = True', '    order = []', '    while queue:', '        node = queue.pop()', '        order.append(node)', '        for nb in adj[node]:', '            if not visited[nb]:', '                visited[nb] = True', '                queue.append(nb)', '    return order'], a: [6], e: 'pop() removes from the right: last in, first out. That turns the queue into a stack and the search into a DFS-like order. BFS takes the oldest vertex with popleft().', f: '        node = queue.popleft()    # first in, first out' },
  { t: 'DFS and BFS', p: 'dfs(0, ...) on an undirected graph crashes with RecursionError.', c: ['def dfs(node, visited, adj):', '    print(node)', '    for nb in adj[node]:', '        if not visited[nb]:', '            dfs(nb, visited, adj)', '    visited[node] = True'], a: [5], e: 'The node is only marked after all its neighbours are explored. In an undirected graph 0 sees 1, 1 sees 0 (still unmarked), 0 sees 1 again, and so on. Mark on entry, before the loop.', f: 'def dfs(node, visited, adj):\n    visited[node] = True     # mark on ENTRY\n    print(node)\n    for nb in adj[node]:\n        if not visited[nb]:\n            dfs(nb, visited, adj)' },
  { t: 'Dynamic programming I', p: 'ways_table(4) raises IndexError instead of returning 5.', c: ['def ways_table(n):', '    dp = [1] * n', '    for i in range(2, n + 1):', '        dp[i] = dp[i - 1] + dp[i - 2]', '    return dp[n]'], a: [1], e: 'The answer lives in dp[n], so the table needs indices 0 to n: that is n + 1 slots.', f: '    dp = [1] * (n + 1)      # indices 0..n' },
  { t: 'Dynamic programming I', p: 'ways_memo(40, {}) takes minutes, as slow as plain recursion.', c: ['def ways_memo(n, memo):', '    if n <= 1:', '        return 1', '    if n in memo:', '        return memo[n]', '    return ways_memo(n - 1, memo) + ways_memo(n - 2, memo)'], a: [5], e: 'The memo is checked but never filled, so every subproblem is recomputed. Store the answer before returning it.', f: '    memo[n] = ways_memo(n - 1, memo) + ways_memo(n - 2, memo)\n    return memo[n]' },
  { t: 'Dynamic programming II', p: 'knapsack_1d([2], [3], 4) returns 6, but there is only one item, worth 3.', c: ['def knapsack_1d(w, v, W):', '    dp = [0] * (W + 1)', '    for wi, vi in zip(w, v):', '        for c in range(wi, W + 1):', '            dp[c] = max(dp[c], dp[c - wi] + vi)', '    return dp[W]'], a: [3], e: 'Looping capacity upward lets dp[c − wi] already include this item, so it is taken twice (dp[2] = 3, then dp[4] = dp[2] + 3). Loop downward so each item is used at most once.', f: '        for c in range(W, wi - 1, -1):   # downward: each item once' }
];

/* Put the lines in order. ok = extra valid orders (as index lists) when more than one order is correct. */
const PARSONS = [
  { t: 'Lomuto partition', p: 'Order the lines of partition (last element is the pivot).', c: [
    'def partition(arr, lo, hi):',
    '    pivot, k = arr[hi], lo - 1',
    '    for pos in range(lo, hi):',
    '        if arr[pos] <= pivot:',
    '            k += 1',
    '            arr[k], arr[pos] = arr[pos], arr[k]',
    '    arr[k + 1], arr[hi] = arr[hi], arr[k + 1]',
    '    return k + 1' ],
    why: 'Grow the zone (k += 1) before swapping into it, and only place the pivot after the scan, at k + 1.' },
  { t: 'Recursive DFS', p: 'Order the lines so every reachable vertex is visited exactly once.', c: [
    'def dfs(node, visited, adj):',
    '    visited[node] = True',
    '    for nb in adj[node]:',
    '        if not visited[nb]:',
    '            dfs(nb, visited, adj)' ],
    why: 'Mark on entry, before the loop. Marking afterwards lets a neighbour call straight back into this node and recurse forever.' },
  { t: 'BFS distances', p: 'Order the lines of BFS that records the distance (in edges) from start.', c: [
    'def bfs_dist(start, n, adj):',
    '    dist = [-1] * n',
    '    dist[start] = 0',
    '    queue = deque([start])',
    '    while queue:',
    '        u = queue.popleft()',
    '        for v in adj[u]:',
    '            if dist[v] == -1:',
    '                dist[v] = dist[u] + 1',
    '                queue.append(v)',
    '    return dist' ],
    ok: [[0, 1, 3, 2, 4, 5, 6, 7, 8, 9, 10], [0, 3, 1, 2, 4, 5, 6, 7, 8, 9, 10], [0, 1, 2, 3, 4, 5, 6, 7, 9, 8, 10], [0, 1, 3, 2, 4, 5, 6, 7, 9, 8, 10], [0, 3, 1, 2, 4, 5, 6, 7, 9, 8, 10]],
    why: 'dist doubles as the visited array: −1 means "not reached". Set a vertex\'s distance the moment it is discovered, from the vertex that discovered it. The queue setup and the last two lines can swap without changing the result.' },
  { t: 'Count components', p: 'Order the lines that count connected components using dfs from the puzzle above.', c: [
    'def count_components(n, adj):',
    '    visited = [False] * n',
    '    count = 0',
    '    for i in range(n):',
    '        if not visited[i]:',
    '            count += 1',
    '            dfs(i, visited, adj)',
    '    return count' ],
    ok: [[0, 2, 1, 3, 4, 5, 6, 7], [0, 1, 2, 3, 4, 6, 5, 7], [0, 2, 1, 3, 4, 6, 5, 7]],
    why: 'Each time the outer loop finds an unvisited vertex, a brand new component starts there; one dfs call then marks the whole component.' },
  { t: 'Heap delete max', p: 'Order the lines of delete_max for a max-heap stored in a list.', c: [
    'def delete_max(heap):',
    '    top = heap[0]',
    '    last = heap.pop()',
    '    if heap:',
    '        heap[0] = last',
    '        sift_down(heap, 0)',
    '    return top' ],
    why: 'Read the root before touching the list: with a one-item heap, pop() empties it and heap[0] would fail. Then the last value fills the root and sinks to its place.' },
  { t: 'All subsets', p: 'Order the lines of the include / exclude backtracking for subsets.', c: [
    'def subsets(nums):',
    '    res, cur = [], []',
    '    def go(i):',
    '        if i == len(nums):',
    '            res.append(cur[:])',
    '            return',
    '        go(i + 1)',
    '        cur.append(nums[i])',
    '        go(i + 1)',
    '        cur.pop()',
    '    go(0)',
    '    return res' ],
    ok: [[0, 1, 2, 3, 4, 5, 7, 6, 9, 8, 10, 11]],
    why: 'The base case saves a copy and returns. Then: one branch without nums[i], one with it, and an undo straight after the "with" branch. Trying "include" first is also correct; it only changes the output order.' },
  { t: 'Climbing Stairs', p: 'Order the bottom-up table version.', c: [
    'def ways_table(n):',
    '    dp = [1] * (n + 1)',
    '    for i in range(2, n + 1):',
    '        dp[i] = dp[i - 1] + dp[i - 2]',
    '    return dp[n]' ],
    why: 'Create the table with the base cases filled, fill it from small i to large, then read the answer from dp[n].' },
  { t: 'LCS table', p: 'Order the loops and the cell rule that fill the LCS table c.', c: [
    'for i in range(1, m + 1):',
    '    for j in range(1, n + 1):',
    '        if x[i - 1] == y[j - 1]:',
    '            c[i][j] = c[i - 1][j - 1] + 1',
    '        else:',
    '            c[i][j] = max(c[i - 1][j], c[i][j - 1])' ],
    why: 'Row by row, left to right, so the three cells each entry reads (diagonal, above, left) are already filled. The indentation tells you which loop is outer.' }
];

/* ===== bridge (n.5) quizzes ===== */
QUIZ.b0 = [
  { q: 'What does countdown(2) print?', c: 'def countdown(n):\n    if n == 0:\n        return\n    print("down", n)\n    countdown(n - 1)\n    print("up", n)', o: ['down 2, down 1, up 1, up 2', 'down 2, up 2, down 1, up 1', 'down 2, down 1, up 2, up 1', 'down 2, down 1'], a: 0, why: 'The "up" lines run on the way back, after the inner call returns. The innermost call (n = 1) returns first, so "up 1" prints before "up 2".' },
  { q: 'Which is a correct loop invariant for find_max at the end of each iteration?', o: ['best == a[i]', 'best is the largest value in the whole array', 'best is the largest value in a[0..i]', 'i == best'], a: 2, why: 'It only talks about what has been seen so far. "Largest in the whole array" is only true at the end, which is what termination gives you.' },
  { q: 'How many calls to total are made in all by total([2, 7], 0)?', o: ['1', '2', '3', '4'], a: 2, why: 'i = 0, i = 1 and the base case i = 2. A list of n items makes n + 1 calls.' },
  { q: 'What is the most frames on the call stack at once for total(a, 0) when len(a) = n?', o: ['1', 'log n', 'n', 'n + 1'], a: 3, why: 'Frames for i = 0, 1, …, n are all waiting when the base case runs, so the recursion uses O(n) space.' },
  { q: 'A recursive function never reaches its base case. In Python you get:', o: ['An infinite loop that runs forever', 'RecursionError after about 1,000 nested calls', 'The answer 0', 'A SyntaxError before it runs'], a: 1, why: 'Each call adds a frame. Python caps the depth (about 1,000 by default) and raises RecursionError.' }
];
QUIZ.b1 = [
  { q: 'What does (n log n) / n² tend to as n grows, and what does it tell you?', o: ['0, so n log n = O(n²) but not Θ(n²)', '1, so they are Θ of each other', '∞, so n log n grows faster', 'It does not settle'], a: 0, why: 'The ratio is log n / n, which goes to 0. A ratio heading to 0 means strictly slower growth.' },
  { q: 'Is 4ⁿ = O(2ⁿ)?', o: ['Yes, the base of an exponential is just a constant', 'No, 4ⁿ / 2ⁿ = 2ⁿ grows without bound', 'Yes, because both are exponential', 'Only for n < 10'], a: 1, why: 'Exponential bases matter; log bases do not. 4ⁿ is 2ⁿ times bigger than 2ⁿ, and 2ⁿ is not a constant.' },
  { q: 'How are log₂ n and log₁₀ n related?', o: ['log₂ n is exponentially larger', 'They differ by a constant factor (about 3.32), so both are Θ(log n)', 'log₁₀ n is larger', 'They are unrelated'], a: 1, why: 'Change of base: log₂ n = log₁₀ n / log₁₀ 2. Constant factors vanish in Θ.' },
  { q: 'In a proof by induction, what does the inductive step show?', o: ['P(1) is true', 'P(n) for one large n', 'If P(k) is true then P(k + 1) is true', 'P(k + 1) without using P(k)'], a: 2, why: 'The step is the domino rule: any true case forces the next one. Together with the base case it covers every n.' },
  { q: 'From which n onwards is n² bigger than 100n?', o: ['n > 10', 'n > 100', 'n > 1,000', 'Never'], a: 1, why: 'n² > 100n exactly when n > 100. The constant 100 delays the crossover but cannot stop it.' }
];
QUIZ.b2 = [
  { q: 'What is the array after evens_first([1, 3, 2])?', o: ['[2, 1, 3]', '[2, 3, 1]', '[1, 3, 2]', '[3, 1, 2]'], a: 1, why: 'Only pos = 2 is even: k becomes 0 and a[0] swaps with a[2]. The odd numbers end up as 3, 1: their order changed, so the partition is not stable.' },
  { q: 'In a reader–writer partition, what does k mark?', o: ['The element being read', 'The last index of the kept zone', 'The number of comparisons', 'The pivot value'], a: 1, why: 'a[0..k] holds everything that passed the test. pos is the reader; k only moves when something is kept.' },
  { q: 'pair_sum_sorted uses two pointers from both ends. What does it require?', o: ['A sorted array', 'No duplicates', 'An even length', 'Positive numbers only'], a: 0, why: 'Moving the left pointer up must make the sum bigger, and moving the right pointer down must make it smaller. That is only true when the array is sorted.' },
  { q: 'In three_way, why does mid stay put after swapping with hi?', o: ['To save a comparison', 'The value swapped in from hi has not been examined yet', 'Because hi already moved', 'It should move; that is a bug'], a: 1, why: 'a[hi] came from the unread zone. Moving mid past it would leave an unchecked value in the "equal" zone.' },
  { q: 'What is the extra space used by the in-place reverse(a)?', o: ['O(1)', 'O(log n)', 'O(n)', 'O(n²)'], a: 0, why: 'Only two index variables, whatever the size of the array.' }
];
QUIZ.b3 = [
  { q: 'a = [1, 2]; b = a; b.append(3); print(a)', o: ['[1, 2]', '[1, 2, 3]', '[3]', 'Error'], a: 1, why: 'b = a makes a second name for the same list. append mutates that list, so both names see it.' },
  { q: 'a = [1, 2]; b = a; b = b + [3]; print(a)', o: ['[1, 2, 3]', '[1, 2]', '[3]', '[1, 2, [3]]'], a: 1, why: 'b + [3] builds a new list and b is rebound to it. a still names the original, unchanged list.' },
  { q: 'What does this print?', c: 'def f(x):\n    x = [0]\n\na = [5]\nf(a)\nprint(a)', o: ['[0]', '[5]', '[5, 0]', 'None'], a: 1, why: 'Inside f, x = [0] only rebinds the local name. The caller\'s list is never touched.' },
  { q: 'In reverse(head), why save nxt = cur.next first?', o: ['To make the loop faster', 'Because the next line overwrites cur.next, which would lose the rest of the list', 'It is optional', 'To count the nodes'], a: 1, why: 'cur.next = prev destroys the only link to the remaining nodes. Saving it first is what lets the loop continue.' },
  { q: 'Why does recursive list delete(head, target) return a node?', o: ['To report success', 'The node being removed may be the head itself, so the caller must re-attach whatever comes back', 'Python requires every function to return', 'To free memory'], a: 1, why: 'If the head is deleted, the caller needs the new head. Returning and re-attaching handles every position the same way, exactly like BST delete.' }
];
QUIZ.b4 = [
  { q: 'A complete tree has 12 nodes (0-based). What is the index of the last node that has a child?', o: ['5', '6', '11', '3'], a: 0, why: 'n // 2 − 1 = 5. Its left child is 2·5 + 1 = 11, the last node. Index 6 is the first leaf.' },
  { q: 'In a 0-based array heap, where are the children of index 4?', o: ['8 and 9', '9 and 10', '5 and 6', '2 and 3'], a: 1, why: '2·4 + 1 = 9 and 2·4 + 2 = 10. 8 and 9 would be the 1-based answer.' },
  { q: 'With 1-based numbering (as in CLRS), what is the parent of index 8?', o: ['3', '4', '7', '3.5'], a: 1, why: '1-based parent is ⌊i/2⌋ = 4. In 0-based numbering the parent of 8 would be (8 − 1) // 2 = 3.' },
  { q: 'What is the height (in edges) of a complete binary tree with 20 nodes?', o: ['3', '4', '5', '20'], a: 1, why: '⌊log₂ 20⌋ = 4: levels hold 1, 2, 4, 8 and then the last 5 nodes.' },
  { q: 'Which priority queue implementation has O(1) insert but O(n) extract-max?', o: ['Sorted list', 'Unsorted list', 'Binary heap', 'Balanced BST'], a: 1, why: 'Appending is instant, but the maximum must be searched for. A sorted list is the reverse: slow insert, instant extract.' }
];
QUIZ.b5 = [
  { q: 'How many subsets does a set of 5 items have (including the empty set)?', o: ['5', '10', '25', '32'], a: 3, why: 'Each item is in or out: 2⁵ = 32.' },
  { q: 'In how many orders can 4 different letters be arranged?', o: ['16', '24', '4', '256'], a: 1, why: '4! = 4 × 3 × 2 × 1 = 24. 4⁴ = 256 would allow repeats.' },
  { q: 'What is C(6, 2), the number of ways to choose 2 of 6 items?', o: ['12', '30', '15', '36'], a: 2, why: '6 × 5 / 2! = 15. 30 is the number of ordered picks; dividing by 2! removes the duplicate orders.' },
  { q: 'Generating every 3-digit code from 0–9: what does the search tree look like?', o: ['Depth 3, 10 branches per node, 1,000 leaves', 'Depth 10, 3 branches, 59,049 leaves', 'Depth 3, 3 branches, 27 leaves', 'Depth 1, 1,000 branches'], a: 0, why: 'One level per digit, ten options per digit: 10³ leaves.' },
  { q: 'At about 10⁸ steps per second, up to roughly which n can you list all n! permutations in about a second?', o: ['11', '20', '30', '100'], a: 0, why: '11! ≈ 4 × 10⁷, 12! ≈ 4.8 × 10⁸. Factorials outrun any budget almost immediately.' }
];
QUIZ.b6 = [
  { q: 'At most how many edges does a simple undirected graph with 6 vertices have?', o: ['36', '30', '15', '6'], a: 2, why: 'One edge per unordered pair: C(6, 2) = 6·5/2 = 15.' },
  { q: 'grid = [[0] * 3] * 3; grid[0][0] = 1; what is grid?', o: ['[[1, 0, 0], [0, 0, 0], [0, 0, 0]]', '[[1, 0, 0], [1, 0, 0], [1, 0, 0]]', '[[1, 1, 1], [0, 0, 0], [0, 0, 0]]', 'Error'], a: 1, why: 'All three rows are the same list, so changing "row 0" changes every row. Use [[0] * 3 for _ in range(3)].' },
  { q: 'In a grid with 4-direction moves, how many neighbours does an inside cell have, and a corner cell?', o: ['8 and 3', '4 and 2', '4 and 3', '2 and 1'], a: 1, why: 'Up, down, left, right inside. A corner loses two of them to the bounds check.' },
  { q: 'At most how many edges can a simple directed graph with n vertices have?', o: ['n(n − 1)/2', 'n(n − 1)', 'n²/4', '2n'], a: 1, why: 'Each ordered pair (u, v) with u ≠ v can be an edge, and (u, v) and (v, u) are different.' },
  { q: '"A follows B" on social media is best modelled as:', o: ['An undirected graph', 'A directed graph', 'A tree', 'A complete graph'], a: 1, why: 'Following is not symmetric: A can follow B without B following A.' }
];
QUIZ.b7 = [
  { q: 'In the traversal template, which bag gives breadth-first search?', o: ['A stack', 'A queue', 'A heap', 'A set'], a: 1, why: 'First in, first out: the oldest discoveries are handled first, so the search spreads in rings.' },
  { q: 'Why don\'t tree traversals need a visited set?', o: ['Trees are always small', 'A tree has no cycles and exactly one path to each node', 'Trees are stored in arrays', 'They do need one'], a: 1, why: 'Without cycles or alternative paths, no node can be reached twice.' },
  { q: 'Total time of BFS or DFS with adjacency lists?', o: ['O(V)', 'O(E)', 'O(V + E)', 'O(V · E)'], a: 2, why: 'Each vertex enters the bag once (V) and each adjacency list is scanned once (sum of degrees = 2E).' },
  { q: 'At any moment, the BFS queue holds vertices from at most how many distance layers?', o: ['1', '2', '3', 'All of them'], a: 1, why: 'While processing layer d, only layer d and newly found layer d + 1 can be in the queue.' },
  { q: 'Recursive DFS has no explicit bag. What plays that role?', o: ['The visited list', 'The call stack', 'A hidden queue', 'The adjacency list'], a: 1, why: 'Each pending call is a vertex waiting to resume: a stack, managed by Python.' }
];
QUIZ.b8 = [
  { q: 'Why does memoization not speed up merge sort?', o: ['Merge sort is already O(n)', 'Its subproblems are disjoint, so none repeats', 'Lists cannot be cached', 'It does speed it up a lot'], a: 1, why: 'Each half is a different piece of the array, sorted once. A cache only helps when the same question comes back.' },
  { q: 'How many calls does plain recursive fib(5) make in total (fib(0) = 0, fib(1) = 1)?', o: ['5', '6', '15', '32'], a: 2, why: 'C(n) = 1 + C(n − 1) + C(n − 2) with C(0) = C(1) = 1 gives 1, 1, 3, 5, 9, 15. Only 6 of those calls are different questions.' },
  { q: 'Coins 1, 3, 4 and amount 6: how many coins does greedy use?', o: ['2', '3', '4', '6'], a: 1, why: 'Greedy takes 4, then 1 and 1: three coins. The best is 3 + 3, two coins.' },
  { q: 'What must the arguments of an @lru_cache function be?', o: ['Integers only', 'Hashable (numbers, strings, tuples), not lists', 'Sorted', 'Fewer than three'], a: 1, why: 'The cache is a dictionary keyed by the arguments, so they must be hashable.' },
  { q: 'A greedy algorithm gives the right answer on five examples. Is it correct?', o: ['Yes, five examples are enough', 'Not necessarily: greedy needs a proof, and one counterexample disproves it', 'Yes, greedy is always optimal', 'Only if it is O(n)'], a: 1, why: 'Coins 1, 7, 10 work for most amounts and fail at 14. Examples can only disprove.' }
];
QUIZ.b9 = [
  { q: '"ACE" and "ABCDE": which is true?', o: ['"ACE" is a substring of "ABCDE"', '"ACE" is a subsequence but not a substring', 'Both', 'Neither'], a: 1, why: 'The letters appear in order with gaps: subsequence. A substring must be contiguous.' },
  { q: 'Strings of length 4 and 6: what size is the LCS table?', o: ['4 × 6', '5 × 7', '6 × 4', '3 × 5'], a: 1, why: 'One extra row and column for the empty prefixes: (m + 1) × (n + 1).' },
  { q: 'Which characters does dp[i][j] compare?', o: ['x[i] and y[j]', 'x[i − 1] and y[j − 1]', 'x[i + 1] and y[j + 1]', 'x[j] and y[i]'], a: 1, why: 'dp[i][j] is about x[:i] and y[:j]; their last characters are at string index i − 1 and j − 1.' },
  { q: 'Each cell reads the cells above, to the left and diagonally up-left. Which fill order is safe?', o: ['Bottom row first, right to left', 'Row by row from the top, left to right', 'Random order', 'Diagonal from bottom-right'], a: 1, why: 'Every source of a cell is either in an earlier row or earlier in the same row.' },
  { q: 'How many subsequences does a 4-character string with distinct characters have, counting the empty one?', o: ['10', '16', '24', '4'], a: 1, why: 'Each character is kept or dropped: 2⁴ = 16. Ten is the number of non-empty substrings.' }
];
QUIZ.b10 = [
  { q: 'Fewest moves for a knight to get from one square to another on a chessboard:', o: ['DFS', 'BFS', 'Heap', 'Backtracking'], a: 1, why: 'Squares are vertices, knight moves are equal-cost edges, and "fewest moves" is an unweighted shortest path.' },
  { q: 'Print every way to place 6 non-attacking queens on a 6×6 board:', o: ['Backtracking', 'DP', 'BFS', 'Greedy'], a: 0, why: '"Print every way" means listing arrangements. Backtracking with pruning; there are only 4 solutions.' },
  { q: 'Maximum value of items that fit in a bag of capacity W, each item used at most once:', o: ['Greedy by value', 'DP (0/1 knapsack)', 'BFS', 'Binary search'], a: 1, why: 'A maximum over many overlapping choices. Greedy by value or by value per weight can fail on 0/1 knapsack.' },
  { q: 'A stream of numbers: always be able to report the 10 largest seen so far.', o: ['Sort after every number', 'A min-heap of size 10', 'A BFS', 'Backtracking'], a: 1, why: 'Keep the top 10 in a min-heap; a new number replaces the smallest of them if it is bigger. O(log 10) per number.' },
  { q: 'Count the separate friend groups in a friendship network:', o: ['Count connected components with DFS (or BFS)', 'Heap sort the people', 'Knapsack DP', 'Binary search'], a: 0, why: 'Each new unvisited person starts a new component; one traversal marks the whole group.' },
  { q: 'Sort a million numbers in place, with an O(n log n) worst case:', o: ['Quick Sort', 'Merge sort', 'Heap sort', 'Insertion sort'], a: 2, why: 'Quick Sort is n² in the worst case; merge sort needs O(n) extra space. Heap sort is in place and n log n always.' },
  { q: 'Does the array contain two numbers adding up to T? It must run in O(n).', o: ['Two nested loops', 'A hash set of values seen so far', 'Backtracking', 'A BST'], a: 1, why: 'For each x, check whether T − x was seen: O(1) average per lookup.' },
  { q: 'How many ways are there to climb 40 stairs taking 1 or 2 steps at a time?', o: ['Backtracking: list them and count', 'DP: ways(n) = ways(n − 1) + ways(n − 2)', 'BFS', 'Greedy'], a: 1, why: 'There are 165,580,141 ways; listing them is pointless when you only need the count, which DP gives in 40 steps.' }
];
TOPIC_NAMES.b0 = 'Tracing code'; TOPIC_NAMES.b1 = 'Growth and induction'; TOPIC_NAMES.b2 = 'Swaps and partitions';
TOPIC_NAMES.b3 = 'References and linked lists'; TOPIC_NAMES.b4 = 'Complete trees and priority queues'; TOPIC_NAMES.b5 = 'Counting choices';
TOPIC_NAMES.b6 = 'Pairs, sets and grids'; TOPIC_NAMES.b7 = 'The traversal template'; TOPIC_NAMES.b8 = 'Caches and greedy';
TOPIC_NAMES.b9 = 'Prefixes and 2D tables'; TOPIC_NAMES.b10 = 'Choosing the technique';

/* extra drill items for the bridges */
BLANKS.push(
  { t: 'References and linked lists', p: 'Reverse a linked list in place: save the rest, turn the arrow, step forward.', c: 'def reverse(head):\n    prev, cur = None, head\n    while cur:\n        nxt = cur.{{next}}\n        cur.next = {{prev}}\n        prev = {{cur}}\n        cur = {{nxt}}\n    return {{prev}}' },
  { t: 'Swaps and partitions', p: 'Reader–writer partition: move every even number to the front.', c: 'k = {{-1}}\nfor pos in range(len(a)):\n    if a[pos] % 2 == 0:\n        k {{+=}} 1\n        a[k], a[{{pos}}] = a[pos], a[k]' },
  { t: 'Pairs, sets and grids', p: 'Build an R × C grid of zeros with R separate rows.', c: 'grid = [{{[0] * C}} for _ in range({{R}})]' },
  { t: 'Caches and greedy', p: 'Memoize a recursive function with the standard library.', c: 'from functools import {{lru_cache}}\n\n@lru_cache(maxsize={{None}})\ndef fib(n):\n    if n < 2:\n        return n\n    return fib(n - 1) + fib(n - 2)' }
);
BUGS.push(
  { t: 'References and linked lists', p: 'reverse of 1 → 2 → 3 returns a list containing only 1.', c: ['def reverse(head):', '    prev, cur = None, head', '    while cur:', '        cur.next = prev', '        prev = cur', '        cur = cur.next', '    return prev'], a: [3, 5], e: 'Line 4 overwrites cur.next before it is saved, so line 6 follows the new arrow (back to prev, which is None on the first pass) and the loop ends. Save the rest of the list first.', f: '        nxt = cur.next\n        cur.next = prev\n        prev = cur\n        cur = nxt' },
  { t: 'Swaps and partitions', p: 'three_way([1, 2, 0], 1) leaves [1, 0, 2]: a 0 is stuck after the 1.', c: ['def three_way(a, pivot):', '    lo, mid, hi = 0, 0, len(a) - 1', '    while mid <= hi:', '        if a[mid] < pivot:', '            a[lo], a[mid] = a[mid], a[lo]', '            lo += 1; mid += 1', '        elif a[mid] > pivot:', '            a[mid], a[hi] = a[hi], a[mid]', '            hi -= 1; mid += 1', '        else:', '            mid += 1'], a: [8], e: 'The value swapped in from hi has never been examined. Moving mid past it leaves it unchecked: here the 0 lands in the "equal" zone.', f: '            hi -= 1             # mid stays: re-examine the swapped-in value' }
);
PARSONS.push(
  { t: 'Reverse a linked list', p: 'Order the lines of the iterative reverse.', c: [
    'def reverse(head):',
    '    prev, cur = None, head',
    '    while cur:',
    '        nxt = cur.next',
    '        cur.next = prev',
    '        prev = cur',
    '        cur = nxt',
    '    return prev' ],
    why: 'Save the rest of the list before turning the arrow; move prev up to cur before cur moves on; the old tail (prev) is the new head.' }
);

const LADDER = {"graph": [{"id": 1971, "s": "find-if-path-exists-in-graph", "t": "Find if Path Exists in Graph", "r": 0, "p": "reachability"}, {"id": 200, "s": "number-of-islands", "t": "Number of Islands", "r": 0, "p": "grid flood fill"}, {"id": 547, "s": "number-of-provinces", "t": "Number of Provinces", "r": 0, "p": "components"}, {"id": 994, "s": "rotting-oranges", "t": "Rotting Oranges", "r": 0, "p": "multi-source BFS"}, {"id": 542, "s": "01-matrix", "t": "01 Matrix", "r": 0, "p": "multi-source BFS"}, {"id": 1306, "s": "jump-game-iii", "t": "Jump Game III", "r": 1397, "p": "BFS/DFS over indices"}, {"id": 841, "s": "keys-and-rooms", "t": "Keys and Rooms", "r": 1412, "p": "reachability"}, {"id": 2368, "s": "reachable-nodes-with-restrictions", "t": "Reachable Nodes With Restrictions", "r": 1477, "p": "reachability with blocked nodes"}, {"id": 2658, "s": "maximum-number-of-fish-in-a-grid", "t": "Maximum Number of Fish in a Grid", "r": 1490, "p": "grid flood fill (sum)"}, {"id": 1557, "s": "minimum-number-of-vertices-to-reach-all-nodes", "t": "Minimum Number of Vertices to Reach All Nodes", "r": 1512, "p": "in-degree 0"}, {"id": 1992, "s": "find-all-groups-of-farmland", "t": "Find All Groups of Farmland", "r": 1539, "p": "grid flood fill (rectangles)"}, {"id": 1376, "s": "time-needed-to-inform-all-employees", "t": "Time Needed to Inform All Employees", "r": 1561, "p": "tree DFS carrying time"}, {"id": 2316, "s": "count-unreachable-pairs-of-nodes-in-an-undirected-graph", "t": "Count Unreachable Pairs of Nodes in an Undirected Graph", "r": 1604, "p": "component sizes → pairs"}, {"id": 1020, "s": "number-of-enclaves", "t": "Number of Enclaves", "r": 1615, "p": "border flood"}, {"id": 1319, "s": "number-of-operations-to-make-network-connected", "t": "Number of Operations to Make Network Connected", "r": 1633, "p": "count components"}, {"id": 1466, "s": "reorder-routes-to-make-all-paths-lead-to-the-city-zero", "t": "Reorder Routes to Make All Paths Lead to the City Zero", "r": 1634, "p": "edge direction cost"}, {"id": 1926, "s": "nearest-exit-from-entrance-in-maze", "t": "Nearest Exit from Entrance in Maze", "r": 1638, "p": "BFS shortest path"}, {"id": 1091, "s": "shortest-path-in-binary-matrix", "t": "Shortest Path in Binary Matrix", "r": 1658, "p": "BFS, 8 directions"}, {"id": 1254, "s": "number-of-closed-islands", "t": "Number of Closed Islands", "r": 1659, "p": "border flood"}, {"id": 1162, "s": "as-far-from-land-as-possible", "t": "As Far from Land as Possible", "r": 1666, "p": "multi-source BFS"}, {"id": 1905, "s": "count-sub-islands", "t": "Count Sub Islands", "r": 1679, "p": "flood fill with a condition"}, {"id": 2492, "s": "minimum-score-of-a-path-between-two-cities", "t": "Minimum Score of a Path Between Two Cities", "r": 1680, "p": "components (min edge)"}, {"id": 1765, "s": "map-of-highest-peak", "t": "Map of Highest Peak", "r": 1783, "p": "multi-source BFS"}, {"id": 934, "s": "shortest-bridge", "t": "Shortest Bridge", "r": 1826, "p": "DFS + multi-source BFS"}, {"id": 2059, "s": "minimum-operations-to-convert-number", "t": "Minimum Operations to Convert Number", "r": 1850, "p": "BFS over numbers 0–1000"}, {"id": 2039, "s": "the-time-when-the-network-becomes-idle", "t": "The Time When the Network Becomes Idle", "r": 1865, "p": "BFS distances, then a formula per node"}, {"id": 752, "s": "open-the-lock", "t": "Open the Lock", "r": 1878, "p": "BFS over lock states"}, {"id": 2608, "s": "shortest-cycle-in-a-graph", "t": "Shortest Cycle in a Graph", "r": 1904, "p": "BFS from every node"}, {"id": 827, "s": "making-a-large-island", "t": "Making A Large Island", "r": 1934, "p": "label islands, then try each 0"}, {"id": 1631, "s": "path-with-minimum-effort", "t": "Path With Minimum Effort", "r": 1948, "p": "binary search the answer + BFS"}, {"id": 815, "s": "bus-routes", "t": "Bus Routes", "r": 1964, "p": "BFS where a node is a bus route"}, {"id": 1293, "s": "shortest-path-in-a-grid-with-obstacles-elimination", "t": "Shortest Path in a Grid with Obstacles Elimination", "r": 1967, "p": "BFS on (cell, removals left)"}, {"id": 909, "s": "snakes-and-ladders", "t": "Snakes and Ladders", "r": 2020, "p": "BFS on board squares"}, {"id": 947, "s": "most-stones-removed-with-same-row-or-column", "t": "Most Stones Removed with Same Row or Column", "r": 2035, "p": "n − number of components"}, {"id": 1654, "s": "minimum-jumps-to-reach-home", "t": "Minimum Jumps to Reach Home", "r": 2124, "p": "BFS on (position, last move was back)"}, {"id": 1970, "s": "last-day-where-you-can-still-cross", "t": "Last Day Where You Can Still Cross", "r": 2124, "p": "binary search the day + BFS"}], "dp": [{"id": 70, "s": "climbing-stairs", "t": "Climbing Stairs", "r": 0, "p": "fixed jumps"}, {"id": 198, "s": "house-robber", "t": "House Robber", "r": 0, "p": "take or skip"}, {"id": 62, "s": "unique-paths", "t": "Unique Paths", "r": 0, "p": "grid counting"}, {"id": 1143, "s": "longest-common-subsequence", "t": "Longest Common Subsequence", "r": 0, "p": "two sequences"}, {"id": 322, "s": "coin-change", "t": "Coin Change", "r": 0, "p": "unbounded knapsack"}, {"id": 416, "s": "partition-equal-subset-sum", "t": "Partition Equal Subset Sum", "r": 0, "p": "0/1 subset sum"}, {"id": 746, "s": "min-cost-climbing-stairs", "t": "Min Cost Climbing Stairs", "r": 1358, "p": "fixed jumps (Frog Jump)"}, {"id": 1641, "s": "count-sorted-vowel-strings", "t": "Count Sorted Vowel Strings", "r": 1519, "p": "counting"}, {"id": 931, "s": "minimum-falling-path-sum", "t": "Minimum Falling Path Sum", "r": 1573, "p": "grid"}, {"id": 1218, "s": "longest-arithmetic-subsequence-of-given-difference", "t": "Longest Arithmetic Subsequence of Given Difference", "r": 1597, "p": "dict keyed by value"}, {"id": 1048, "s": "longest-string-chain", "t": "Longest String Chain", "r": 1599, "p": "chain by value"}, {"id": 2320, "s": "count-number-of-ways-to-place-houses", "t": "Count Number of Ways to Place Houses", "r": 1608, "p": "counting, two sides"}, {"id": 1155, "s": "number-of-dice-rolls-with-target-sum", "t": "Number of Dice Rolls With Target Sum", "r": 1654, "p": "counting knapsack"}, {"id": 2304, "s": "minimum-path-cost-in-a-grid", "t": "Minimum Path Cost in a Grid", "r": 1658, "p": "grid with move cost"}, {"id": 2915, "s": "length-of-the-longest-subsequence-that-sums-to-target", "t": "Length of the Longest Subsequence That Sums to Target", "r": 1659, "p": "0/1 knapsack (length)"}, {"id": 2466, "s": "count-ways-to-build-good-strings", "t": "Count Ways To Build Good Strings", "r": 1694, "p": "counting (Climbing Stairs)"}, {"id": 2140, "s": "solving-questions-with-brainpower", "t": "Solving Questions With Brainpower", "r": 1709, "p": "take/skip, from the back"}, {"id": 2369, "s": "check-if-there-is-a-valid-partition-for-the-array", "t": "Check if There is a Valid Partition For The Array", "r": 1780, "p": "take 2 or 3 at a time"}, {"id": 983, "s": "minimum-cost-for-tickets", "t": "Minimum Cost For Tickets", "r": 1786, "p": "fixed windows"}, {"id": 1035, "s": "uncrossed-lines", "t": "Uncrossed Lines", "r": 1806, "p": "LCS in disguise"}, {"id": 1269, "s": "number-of-ways-to-stay-in-the-same-place-after-some-steps", "t": "Number of Ways to Stay in the Same Place After Some Steps", "r": 1854, "p": "(steps, position) counting"}, {"id": 2327, "s": "number-of-people-aware-of-a-secret", "t": "Number of People Aware of a Secret", "r": 1894, "p": "dp[day] = people who learn that day"}, {"id": 1043, "s": "partition-array-for-maximum-sum", "t": "Partition Array for Maximum Sum", "r": 1916, "p": "try every last block length"}, {"id": 2435, "s": "paths-in-matrix-whose-sum-is-divisible-by-k", "t": "Paths in Matrix Whose Sum Is Divisible by K", "r": 1952, "p": "grid + remainder as extra state"}, {"id": 1463, "s": "cherry-pickup-ii", "t": "Cherry Pickup II", "r": 1957, "p": "two robots: (row, col1, col2)"}, {"id": 1105, "s": "filling-bookcase-shelves", "t": "Filling Bookcase Shelves", "r": 2014, "p": "try every last shelf"}, {"id": 1235, "s": "maximum-profit-in-job-scheduling", "t": "Maximum Profit in Job Scheduling", "r": 2023, "p": "sort by end, take/skip + binary search"}, {"id": 1626, "s": "best-team-with-no-conflicts", "t": "Best Team With No Conflicts", "r": 2027, "p": "sort, then LIS-style O(n²)"}, {"id": 801, "s": "minimum-swaps-to-make-sequences-increasing", "t": "Minimum Swaps To Make Sequences Increasing", "r": 2066, "p": "two states: swapped or not"}, {"id": 1049, "s": "last-stone-weight-ii", "t": "Last Stone Weight II", "r": 2092, "p": "0/1 subset sum nearest half"}, {"id": 2209, "s": "minimum-white-tiles-after-covering-with-carpets", "t": "Minimum White Tiles After Covering With Carpets", "r": 2106, "p": "(tile, carpets left)"}, {"id": 1937, "s": "maximum-number-of-points-with-cost", "t": "Maximum Number of Points with Cost", "r": 2106, "p": "row DP with left/right running max"}], "greedy": [{"id": 455, "s": "assign-cookies", "t": "Assign Cookies", "r": 0, "p": "sort + two pointers"}, {"id": 55, "s": "jump-game", "t": "Jump Game", "r": 0, "p": "farthest reach"}, {"id": 45, "s": "jump-game-ii", "t": "Jump Game II", "r": 0, "p": "farthest reach by levels"}, {"id": 435, "s": "non-overlapping-intervals", "t": "Non-overlapping Intervals", "r": 0, "p": "sort by end"}, {"id": 452, "s": "minimum-number-of-arrows-to-burst-balloons", "t": "Minimum Number of Arrows to Burst Balloons", "r": 0, "p": "sort by end"}, {"id": 56, "s": "merge-intervals", "t": "Merge Intervals", "r": 0, "p": "sort by start"}, {"id": 2279, "s": "maximum-bags-with-full-capacity-of-rocks", "t": "Maximum Bags With Full Capacity of Rocks", "r": 1249, "p": "cheapest first"}, {"id": 1833, "s": "maximum-ice-cream-bars", "t": "Maximum Ice Cream Bars", "r": 1253, "p": "cheapest first"}, {"id": 1710, "s": "maximum-units-on-a-truck", "t": "Maximum Units on a Truck", "r": 1310, "p": "most valuable first"}, {"id": 1029, "s": "two-city-scheduling", "t": "Two City Scheduling", "r": 1348, "p": "sort by difference"}, {"id": 2244, "s": "minimum-rounds-to-complete-all-tasks", "t": "Minimum Rounds to Complete All Tasks", "r": 1372, "p": "frequencies"}, {"id": 2410, "s": "maximum-matching-of-players-with-trainers", "t": "Maximum Matching of Players With Trainers", "r": 1381, "p": "two pointers"}, {"id": 1561, "s": "maximum-number-of-coins-you-can-get", "t": "Maximum Number of Coins You Can Get", "r": 1406, "p": "sort, take every second"}, {"id": 945, "s": "minimum-increment-to-make-array-unique", "t": "Minimum Increment to Make Array Unique", "r": 1448, "p": "sort, then raise"}, {"id": 1647, "s": "minimum-deletions-to-make-character-frequencies-unique", "t": "Minimum Deletions to Make Character Frequencies Unique", "r": 1510, "p": "frequencies"}, {"id": 881, "s": "boats-to-save-people", "t": "Boats to Save People", "r": 1530, "p": "two pointers"}, {"id": 2208, "s": "minimum-operations-to-halve-array-sum", "t": "Minimum Operations to Halve Array Sum", "r": 1550, "p": "max-heap"}, {"id": 2522, "s": "partition-string-into-substrings-with-values-at-most-k", "t": "Partition String Into Substrings With Values at Most K", "r": 1605, "p": "extend greedily"}, {"id": 1899, "s": "merge-triplets-to-form-target-triplet", "t": "Merge Triplets to Form Target Triplet", "r": 1636, "p": "filter, then combine"}, {"id": 2611, "s": "mice-and-cheese", "t": "Mice and Cheese", "r": 1663, "p": "sort by difference"}, {"id": 826, "s": "most-profit-assigning-work", "t": "Most Profit Assigning Work", "r": 1709, "p": "sort + pointer"}, {"id": 1024, "s": "video-stitching", "t": "Video Stitching", "r": 1746, "p": "intervals, farthest reach"}, {"id": 1775, "s": "equal-sum-arrays-with-minimum-number-of-operations", "t": "Equal Sum Arrays With Minimum Number of Operations", "r": 1850, "p": "biggest possible change first"}, {"id": 1589, "s": "maximum-sum-obtained-of-any-permutation", "t": "Maximum Sum Obtained of Any Permutation", "r": 1871, "p": "count uses (difference array), sort both"}, {"id": 1326, "s": "minimum-number-of-taps-to-open-to-water-a-garden", "t": "Minimum Number of Taps to Open to Water a Garden", "r": 1885, "p": "intervals, farthest reach"}, {"id": 2064, "s": "minimized-maximum-of-products-distributed-to-any-store", "t": "Minimized Maximum of Products Distributed to Any Store", "r": 1886, "p": "binary search the answer"}, {"id": 1665, "s": "minimum-initial-energy-to-finish-tasks", "t": "Minimum Initial Energy to Finish Tasks", "r": 1901, "p": "sort by minimum − actual"}, {"id": 1642, "s": "furthest-building-you-can-reach", "t": "Furthest Building You Can Reach", "r": 1962, "p": "ladders on biggest climbs (heap)"}, {"id": 2439, "s": "minimize-maximum-of-array", "t": "Minimize Maximum of Array", "r": 1965, "p": "max prefix average, rounded up"}, {"id": 1353, "s": "maximum-number-of-events-that-can-be-attended", "t": "Maximum Number of Events That Can Be Attended", "r": 2016, "p": "each day, the event ending soonest (heap)"}, {"id": 2136, "s": "earliest-possible-day-of-full-bloom", "t": "Earliest Possible Day of Full Bloom", "r": 2033, "p": "plant longest-growing first"}, {"id": 2551, "s": "put-marbles-in-bags", "t": "Put Marbles in Bags", "r": 2042, "p": "sort neighbouring-pair sums"}, {"id": 2542, "s": "maximum-subsequence-score", "t": "Maximum Subsequence Score", "r": 2056, "p": "sort by multiplier, heap of k largest"}, {"id": 871, "s": "minimum-number-of-refueling-stops", "t": "Minimum Number of Refueling Stops", "r": 2074, "p": "refuel from biggest station passed (heap)"}]};
const MOCKS = {"A": [{"id": 1833, "s": "maximum-ice-cream-bars", "t": "Maximum Ice Cream Bars", "r": 1253, "topic": "Greedy"}, {"id": 841, "s": "keys-and-rooms", "t": "Keys and Rooms", "r": 1412, "topic": "Graph"}, {"id": 2316, "s": "count-unreachable-pairs-of-nodes-in-an-undirected-graph", "t": "Count Unreachable Pairs of Nodes in an Undirected Graph", "r": 1604, "topic": "Graph"}, {"id": 2140, "s": "solving-questions-with-brainpower", "t": "Solving Questions With Brainpower", "r": 1709, "topic": "DP"}], "B": [{"id": 746, "s": "min-cost-climbing-stairs", "t": "Min Cost Climbing Stairs", "r": 1358, "topic": "DP"}, {"id": 881, "s": "boats-to-save-people", "t": "Boats to Save People", "r": 1530, "topic": "Greedy"}, {"id": 1020, "s": "number-of-enclaves", "t": "Number of Enclaves", "r": 1615, "topic": "Graph"}, {"id": 2466, "s": "count-ways-to-build-good-strings", "t": "Count Ways To Build Good Strings", "r": 1694, "topic": "DP"}], "C": [{"id": 1029, "s": "two-city-scheduling", "t": "Two City Scheduling", "r": 1348, "topic": "Greedy"}, {"id": 2368, "s": "reachable-nodes-with-restrictions", "t": "Reachable Nodes With Restrictions", "r": 1477, "topic": "Graph"}, {"id": 1218, "s": "longest-arithmetic-subsequence-of-given-difference", "t": "Longest Arithmetic Subsequence of Given Difference", "r": 1597, "topic": "DP"}, {"id": 1162, "s": "as-far-from-land-as-possible", "t": "As Far from Land as Possible", "r": 1666, "topic": "Graph"}], "D": [{"id": 2244, "s": "minimum-rounds-to-complete-all-tasks", "t": "Minimum Rounds to Complete All Tasks", "r": 1372, "topic": "Greedy"}, {"id": 1557, "s": "minimum-number-of-vertices-to-reach-all-nodes", "t": "Minimum Number of Vertices to Reach All Nodes", "r": 1512, "topic": "Graph"}, {"id": 2320, "s": "count-number-of-ways-to-place-houses", "t": "Count Number of Ways to Place Houses", "r": 1608, "topic": "DP"}, {"id": 1926, "s": "nearest-exit-from-entrance-in-maze", "t": "Nearest Exit from Entrance in Maze", "r": 1638, "topic": "Graph"}], "E": [{"id": 1306, "s": "jump-game-iii", "t": "Jump Game III", "r": 1397, "topic": "Graph"}, {"id": 1155, "s": "number-of-dice-rolls-with-target-sum", "t": "Number of Dice Rolls With Target Sum", "r": 1654, "topic": "DP"}, {"id": 1024, "s": "video-stitching", "t": "Video Stitching", "r": 1746, "topic": "Greedy"}, {"id": 909, "s": "snakes-and-ladders", "t": "Snakes and Ladders", "r": 2020, "topic": "Graph"}], "F": [{"id": 1647, "s": "minimum-deletions-to-make-character-frequencies-unique", "t": "Minimum Deletions to Make Character Frequencies Unique", "r": 1510, "topic": "Greedy"}, {"id": 1254, "s": "number-of-closed-islands", "t": "Number of Closed Islands", "r": 1659, "topic": "Graph"}, {"id": 983, "s": "minimum-cost-for-tickets", "t": "Minimum Cost For Tickets", "r": 1786, "topic": "DP"}, {"id": 1642, "s": "furthest-building-you-can-reach", "t": "Furthest Building You Can Reach", "r": 1962, "topic": "Greedy"}], "G": [{"id": 2658, "s": "maximum-number-of-fish-in-a-grid", "t": "Maximum Number of Fish in a Grid", "r": 1490, "topic": "Graph"}, {"id": 2611, "s": "mice-and-cheese", "t": "Mice and Cheese", "r": 1663, "topic": "Greedy"}, {"id": 1765, "s": "map-of-highest-peak", "t": "Map of Highest Peak", "r": 1783, "topic": "Graph"}, {"id": 1235, "s": "maximum-profit-in-job-scheduling", "t": "Maximum Profit in Job Scheduling", "r": 2023, "topic": "DP"}], "H": [{"id": 1992, "s": "find-all-groups-of-farmland", "t": "Find All Groups of Farmland", "r": 1539, "topic": "Graph"}, {"id": 1899, "s": "merge-triplets-to-form-target-triplet", "t": "Merge Triplets to Form Target Triplet", "r": 1636, "topic": "Greedy"}, {"id": 1035, "s": "uncrossed-lines", "t": "Uncrossed Lines", "r": 1806, "topic": "DP"}, {"id": 1043, "s": "partition-array-for-maximum-sum", "t": "Partition Array for Maximum Sum", "r": 1916, "topic": "DP"}]};

const TODO_LC = {"graph": [{"id": 200, "s": "number-of-islands", "t": "Number of Islands", "r": 0, "b": false}, {"id": 994, "s": "rotting-oranges", "t": "Rotting Oranges", "r": 0, "b": false}, {"id": 841, "s": "keys-and-rooms", "t": "Keys and Rooms", "r": 1412, "b": false}, {"id": 1557, "s": "minimum-number-of-vertices-to-reach-all-nodes", "t": "Minimum Number of Vertices to Reach All Nodes", "r": 1512, "b": false}, {"id": 2316, "s": "count-unreachable-pairs-of-nodes-in-an-undirected-graph", "t": "Count Unreachable Pairs of Nodes in an Undirected Graph", "r": 1604, "b": false}, {"id": 1020, "s": "number-of-enclaves", "t": "Number of Enclaves", "r": 1615, "b": false}, {"id": 1926, "s": "nearest-exit-from-entrance-in-maze", "t": "Nearest Exit from Entrance in Maze", "r": 1638, "b": false}, {"id": 1162, "s": "as-far-from-land-as-possible", "t": "As Far from Land as Possible", "r": 1666, "b": false}, {"id": 1631, "s": "path-with-minimum-effort", "t": "Path With Minimum Effort", "r": 1948, "b": true}, {"id": 1293, "s": "shortest-path-in-a-grid-with-obstacles-elimination", "t": "Shortest Path in a Grid with Obstacles Elimination", "r": 1967, "b": true}, {"id": 909, "s": "snakes-and-ladders", "t": "Snakes and Ladders", "r": 2020, "b": true}], "dp": [{"id": 70, "s": "climbing-stairs", "t": "Climbing Stairs", "r": 0, "b": false}, {"id": 198, "s": "house-robber", "t": "House Robber", "r": 0, "b": false}, {"id": 746, "s": "min-cost-climbing-stairs", "t": "Min Cost Climbing Stairs", "r": 1358, "b": false}, {"id": 931, "s": "minimum-falling-path-sum", "t": "Minimum Falling Path Sum", "r": 1573, "b": false}, {"id": 1218, "s": "longest-arithmetic-subsequence-of-given-difference", "t": "Longest Arithmetic Subsequence of Given Difference", "r": 1597, "b": false}, {"id": 2320, "s": "count-number-of-ways-to-place-houses", "t": "Count Number of Ways to Place Houses", "r": 1608, "b": false}, {"id": 2466, "s": "count-ways-to-build-good-strings", "t": "Count Ways To Build Good Strings", "r": 1694, "b": false}, {"id": 2140, "s": "solving-questions-with-brainpower", "t": "Solving Questions With Brainpower", "r": 1709, "b": false}, {"id": 1043, "s": "partition-array-for-maximum-sum", "t": "Partition Array for Maximum Sum", "r": 1916, "b": true}, {"id": 2435, "s": "paths-in-matrix-whose-sum-is-divisible-by-k", "t": "Paths in Matrix Whose Sum Is Divisible by K", "r": 1952, "b": true}, {"id": 1235, "s": "maximum-profit-in-job-scheduling", "t": "Maximum Profit in Job Scheduling", "r": 2023, "b": true}], "greedy": [{"id": 1833, "s": "maximum-ice-cream-bars", "t": "Maximum Ice Cream Bars", "r": 1253, "b": false}, {"id": 435, "s": "non-overlapping-intervals", "t": "Non-overlapping Intervals", "r": 0, "b": false}, {"id": 1029, "s": "two-city-scheduling", "t": "Two City Scheduling", "r": 1348, "b": false}, {"id": 2410, "s": "maximum-matching-of-players-with-trainers", "t": "Maximum Matching of Players With Trainers", "r": 1381, "b": false}, {"id": 881, "s": "boats-to-save-people", "t": "Boats to Save People", "r": 1530, "b": false}, {"id": 2208, "s": "minimum-operations-to-halve-array-sum", "t": "Minimum Operations to Halve Array Sum", "r": 1550, "b": false}, {"id": 2522, "s": "partition-string-into-substrings-with-values-at-most-k", "t": "Partition String Into Substrings With Values at Most K", "r": 1605, "b": false}, {"id": 2611, "s": "mice-and-cheese", "t": "Mice and Cheese", "r": 1663, "b": false}, {"id": 1642, "s": "furthest-building-you-can-reach", "t": "Furthest Building You Can Reach", "r": 1962, "b": true}, {"id": 2439, "s": "minimize-maximum-of-array", "t": "Minimize Maximum of Array", "r": 1965, "b": true}, {"id": 1353, "s": "maximum-number-of-events-that-can-be-attended", "t": "Maximum Number of Events That Can Be Attended", "r": 2016, "b": true}]};
const TODO_ASSIGN = [{"k": "5z3exne6jdme", "t": "Greedy Algorithms – Post Class", "c": "ADA", "n": 7, "due": 1793259000000, "u": "https://my.newtonschool.co/course/91e1m6g9ixla/assignment/5z3exne6jdme"}, {"k": "z50ump0ws8u3", "t": "Greedy Algorithms – In Class", "c": "ADA Lab", "n": 2, "due": 1793418680000, "u": "https://my.newtonschool.co/course/dmp6i4v1o35l/assignment/z50ump0ws8u3"}, {"k": "15fqi2xwpbmz", "t": "Greedy Algorithms – In Class", "c": "ADA", "n": 2, "due": 1793518647000, "u": "https://my.newtonschool.co/course/91e1m6g9ixla/assignment/15fqi2xwpbmz"}, {"k": "hbkcj9p2u5a4", "t": "Greedy Algorithms – Post Class", "c": "ADA", "n": 5, "due": 1793525400000, "u": "https://my.newtonschool.co/course/91e1m6g9ixla/assignment/hbkcj9p2u5a4"}, {"k": "v4llhdipzfhk", "t": "Greedy Algorithms, Dynamic Programming – In Class", "c": "ADA Lab", "n": 1, "due": 1793590518000, "u": "https://my.newtonschool.co/course/dmp6i4v1o35l/assignment/v4llhdipzfhk"}];

const TODO_OPEN = [{"t": "Greedy Algorithms – Post Class", "c": "ADA", "due": 1793259000000, "u": "https://my.newtonschool.co/course/91e1m6g9ixla/assignment/5z3exne6jdme", "qs": [{"k": "save-people", "n": "Save People", "d": "medium", "done": false, "lc": {"id": 881, "s": "boats-to-save-people", "r": 1530}, "h": "Sort, then two pointers: the heaviest leaves every time, with the lightest if they fit."}, {"k": "pushes-ii", "n": "Minimum Number of Pushes to Type Word II", "d": "medium", "done": false, "lc": {"id": 3016, "s": "minimum-number-of-pushes-to-type-word-ii", "r": 1534}, "h": "Count each letter. Give the 8 most frequent letters 1 push, the next 8 two pushes, and so on."}, {"k": "suffix-flips", "n": "Minimum Suffix Flips", "d": "medium", "done": false, "lc": {"id": 1529, "s": "minimum-suffix-flips", "r": 1393}, "h": "Scan left to right; every time the target changes from the previous bit (starting from 0), you need one flip."}, {"k": "k-palindromes", "n": "Construct K Palindrome Strings", "d": "medium", "done": false, "lc": {"id": 1400, "s": "construct-k-palindrome-strings", "r": 1530}, "h": "Possible exactly when (number of letters with odd count) ≤ k ≤ length of s."}, {"k": "greatness", "n": "Maximize Greatness of an Array", "d": "medium", "done": false, "lc": {"id": 2592, "s": "maximize-greatness-of-an-array", "r": 1569}, "h": "Sort, then two pointers: match each value with the smallest strictly bigger unused value."}, {"k": "candy", "n": "Optimal Candy Allocation for Children", "d": "hard", "done": false, "lc": {"id": 135, "s": "candy", "r": 0}, "h": "Two passes: left to right for the left neighbour rule, right to left for the right neighbour rule, keep the max."}, {"k": "increments", "n": "Minimum Number of Increments on Subarrays to Form a Target Array", "d": "hard", "done": false, "lc": {"id": 1526, "s": "minimum-number-of-increments-on-subarrays-to-form-a-target-array", "r": 1872}, "h": "Answer = target[0] + the sum of every rise, max(0, target[i] − target[i−1])."}]}, {"t": "Greedy Algorithms – In Class", "c": "ADA Lab", "due": 1793418680000, "u": "https://my.newtonschool.co/course/dmp6i4v1o35l/assignment/z50ump0ws8u3", "qs": [{"k": "bag-tokens", "n": "Bag of Tokens", "d": "medium", "done": false, "lc": {"id": 948, "s": "bag-of-tokens", "r": 1762}, "h": "Sort. Spend power on the cheapest token for a point; when stuck, trade one point for the most expensive token. Track the best score seen."}, {"k": "gas", "n": "Gas Stations", "d": "medium", "done": false, "lc": {"id": 134, "s": "gas-station", "r": 0}, "h": "If total gas < total cost, return −1. Otherwise run a tank; whenever it goes negative, start again from the next station."}]}, {"t": "Greedy Algorithms – In Class", "c": "ADA", "due": 1793518647000, "u": "https://my.newtonschool.co/course/91e1m6g9ixla/assignment/15fqi2xwpbmz", "qs": [{"k": "cargo", "n": "The Cargo Weight Registry", "d": "easy", "done": false, "lc": null, "h": ""}, {"k": "non-overlap", "n": "Non-Overlapping Intervals", "d": "medium", "done": false, "lc": {"id": 435, "s": "non-overlapping-intervals", "r": 0}, "h": "Sort by end; keep every interval that starts at or after the last kept end."}]}, {"t": "Greedy Algorithms – Post Class", "c": "ADA", "due": 1793525400000, "u": "https://my.newtonschool.co/course/91e1m6g9ixla/assignment/hbkcj9p2u5a4", "qs": [{"k": "n-meetings", "n": "N meetings in one room", "d": "medium", "done": false, "lc": null, "h": "Activity selection (C4): sort by end time; take a meeting only if its start is STRICTLY greater than the last chosen end. The statement says a start equal to the previous end is not allowed."}, {"k": "insert-interval", "n": "Insert Interval", "d": "medium", "done": false, "lc": {"id": 57, "s": "insert-interval", "r": 0}, "h": "Copy intervals ending before the new one, merge every overlapping one into it, then copy the rest."}, {"k": "merge-intervals", "n": "Merging Intervals", "d": "medium", "done": false, "lc": {"id": 56, "s": "merge-intervals", "r": 0}, "h": "Sort by start; extend the last merged interval while the next one starts inside it."}, {"k": "weak-chars", "n": "The Number of Weak Characters in the Game", "d": "medium", "done": false, "lc": {"id": 1996, "s": "the-number-of-weak-characters-in-the-game", "r": 1861}, "h": "Sort by attack descending, defence ascending for equal attacks; a character is weak if some earlier one had a bigger defence."}, {"k": "platforms", "n": "Minimum Platforms Required", "d": "medium", "done": false, "lc": null, "h": "Sort arrivals and departures separately and sweep with two pointers. On a tie (arrival == departure) count the arrival first: the statement says that needs a separate platform, so use arr[i] <= dep[j]."}]}, {"t": "Greedy Algorithms, Dynamic Programming – In Class", "c": "ADA Lab", "due": 1793590518000, "u": "https://my.newtonschool.co/course/dmp6i4v1o35l/assignment/v4llhdipzfhk", "qs": [{"k": "arrows", "n": "Minimum Number of Arrows required to Burst Balloons", "d": "medium", "done": false, "lc": {"id": 452, "s": "minimum-number-of-arrows-to-burst-balloons", "r": 0}, "h": "Sort by end; a new arrow only when a balloon starts strictly after the last arrow."}, {"k": "max-events", "n": "Maximum Number of Events That Can Be Attended", "d": "medium", "done": false, "lc": {"id": 1353, "s": "maximum-number-of-events-that-can-be-attended", "r": 2016}, "h": "Sort by start day. Walk day by day: push the end days of events that have started into a min-heap, drop any already over, then attend the one that ends soonest. O(n log n). Unlike N meetings, you only need one day of an event, not all of it."}]}];
const TODO_BACK = [{"t": "DP 1D (Sept 22–28)", "qs": [{"k": "frog", "n": "Frog Jump (DP)", "d": "medium", "done": false, "lc": null, "h": "Your lecture example: f(i) = min(f(i−1) + |h[i] − h[i−1]|, f(i−2) + |h[i] − h[i−2]|). C3 has the code."}, {"k": "tribonacci", "n": "Tribonacci Series", "d": "easy", "done": false, "lc": {"id": 1137, "s": "n-th-tribonacci-number", "r": 1143}, "h": "Base values t[0] = 0, t[1] = 1, t[2] = 1, then t[n] = t[n−1] + t[n−2] + t[n−3]. Check: n = 5 gives 0 1 1 2 4 7."}, {"k": "fib", "n": "Calculate Fibonacci Number", "d": "easy", "done": false, "lc": {"id": 509, "s": "fibonacci-number", "r": 0}, "h": "Two variables, one loop."}, {"k": "min-cost-stairs", "n": "Min Cost Climbing Stairs (DP) — also mid-sem Q5", "d": "medium", "done": false, "lc": {"id": 746, "s": "min-cost-climbing-stairs", "r": 1358}, "h": "dp[i] = cost[i] + min(dp[i−1], dp[i−2]); answer min(dp[n−1], dp[n−2]). The top is one past the last step."}, {"k": "frog-k", "n": "Frog Jump with k Distances (DP)", "d": "medium", "done": false, "lc": null, "h": "The statement asks for recursion: f(i) = min over j in [i − k, i − 1] of f(j) + |h[i] − h[j]|, with memoization (@cache) so it runs in O(n · k). The C3 lab shows the table version."}, {"k": "robber", "n": "House Robber (DP)", "d": "medium", "done": false, "lc": {"id": 198, "s": "house-robber", "r": 0}, "h": ""}, {"k": "robber-circle", "n": "House Robber: Circular Street", "d": "medium", "done": false, "lc": {"id": 213, "s": "house-robber-ii", "r": 0}, "h": "First and last houses are neighbours, so run House Robber twice: without the first house, and without the last. Take the max."}]}, {"t": "DP 2D and knapsack (Sept 24 – Oct 6)", "qs": [{"k": "knap01", "n": "0/1 Knapsack", "d": "medium", "done": false, "lc": null, "h": "Stop 10: dp[i][c] = max(skip, take); 1D version loops capacity downward."}, {"k": "coin2", "n": "Coin Change Problem II", "d": "medium", "done": false, "lc": {"id": 518, "s": "coin-change-ii", "r": 0}, "h": ""}, {"k": "min-coins", "n": "Minimum Number of Coins – Coin Change", "d": "medium", "done": false, "lc": {"id": 322, "s": "coin-change", "r": 0}, "h": "dp[a] = 1 + min over coins c ≤ a of dp[a − c]; dp[0] = 0; unreachable stays ∞ → return −1."}, {"k": "equal-sum", "n": "Equal Sum Partition", "d": "medium", "done": false, "lc": {"id": 416, "s": "partition-equal-subset-sum", "r": 0}, "h": "Odd total → false. Otherwise: can a subset reach total / 2? Boolean subset-sum, loop sums downward."}, {"k": "unbounded", "n": "Unbounded Knapsack Problem", "d": "medium", "done": false, "lc": null, "h": "Same as 0/1 knapsack, but loop capacity upward so an item can be reused."}, {"k": "count-k", "n": "Count Subsets with Sum K (DP)", "d": "hard", "done": false, "lc": null, "h": "Counting subset-sum: dp[0] = 1, then for each x, dp[s] = (dp[s] + dp[s − x]) % MOD for s from k down to x. The statement guarantees positive integers."}, {"k": "part-diff", "n": "Partitions with Given Difference", "d": "medium", "done": false, "lc": null, "h": "S1 − S2 = d and S1 + S2 = total, so S1 = (total + d) / 2. If total < d or total + d is odd, answer 0; else count subsets with sum S1, mod 10⁹ + 7. A 0 in nums doubles the count, which the downward loop handles."}]}, {"t": "Greedy In Class (Oct 22–27)", "qs": [{"k": "coin-greedy", "n": "Coin Change (Greedy)", "d": "easy", "done": false, "lc": null, "h": "Denominations are fixed: 1, 2, 5, 10, 20, 50, 100, 200, 500, 2000. Largest first is optimal for this system (it is canonical), so amount // coin, then amount %= coin. Bridge 8.5 shows systems where it fails."}, {"k": "fractional", "n": "Fractional Knapsack", "d": "medium", "done": false, "lc": null, "h": "Sort by value per unit weight, take whole items while they fit, then a fraction of the next one (CLRS §16.2). Return a float rounded to 6 decimal places, as the statement asks."}]}];

const TODO_SHEET = [{"t": "Elite · 27 Oct · Graph", "qs": [{"k": "s-longest", "n": "Longest Path (AtCoder DP, problem G)", "d": "hard", "done": false, "lc": null, "h": "A directed graph with no cycles. Longest path = the most edges on any path. Kahn’s BFS: queue every node with in-degree 0, and when you pop u set dist[v] = max(dist[v], dist[u] + 1) for each neighbour, queueing v when its in-degree reaches 0. Answer = max(dist). A BFS-style topological order; check it on a graph with several separate pieces.", "ext": {"u": "https://atcoder.jp/contests/dp/tasks/dp_g", "l": "AtCoder"}}, {"k": "s-flight", "n": "Flight Routes Check (CSES 1682)", "d": "hard", "done": false, "lc": null, "h": "Can you get from every city to every other city? Run DFS from city 1 on the graph, then again on the REVERSED graph. If both reach everyone, answer YES; otherwise print NO and a pair that fails (city 1 to v, or v to 1). Iterative DFS: n can be 10⁵.", "ext": {"u": "https://cses.fi/problemset/task/1682", "l": "CSES"}}, {"k": "s-subs", "n": "Subordinates (CSES 1674)", "d": "medium", "done": false, "lc": null, "h": "A company tree: for each employee count everyone below them. Build the child lists, collect a DFS order from the boss with a stack, then go through it in reverse: cnt[u] = sum of (cnt[child] + 1). No recursion needed.", "ext": {"u": "https://cses.fi/problemset/task/1674", "l": "CSES"}}]}, {"t": "Elite · 26 Oct · Greedy", "qs": [{"k": "e-jump", "n": "Jump Game", "d": "medium", "done": false, "lc": {"id": 55, "s": "jump-game", "r": 0}, "h": "Track the farthest reachable index; if you ever stand past it, answer false.", "ext": null}, {"k": "e-ice", "n": "Maximum Ice Cream Bars", "d": "medium", "done": false, "lc": {"id": 1833, "s": "maximum-ice-cream-bars", "r": 1253}, "h": "Sort ascending; buy while the cost fits.", "ext": null}, {"k": "e-two", "n": "Two City Scheduling", "d": "medium", "done": false, "lc": {"id": 1029, "s": "two-city-scheduling", "r": 1348}, "h": "Sort by costA − costB; first half to A, rest to B.", "ext": null}, {"k": "e-labels", "n": "Partition Labels", "d": "medium", "done": false, "lc": {"id": 763, "s": "partition-labels", "r": 1443}, "h": "Record the last index of every letter. Sweep, extending end = max(end, last[c]); when i == end, cut a part. Example \"ababcbacadefegdehijhklij\" gives [9, 7, 8].", "ext": null}, {"k": "e-hand", "n": "Hand of Straights", "d": "medium", "done": false, "lc": {"id": 846, "s": "hand-of-straights", "r": 1565}, "h": "If len % w ≠ 0, false. Count each card; take values in increasing order and, for the smallest unused x with count n, remove n copies of each of x … x + w − 1; fail if any count is too small.", "ext": null}, {"k": "e-jump2", "n": "Jump Game II", "d": "medium", "done": false, "lc": {"id": 45, "s": "jump-game-ii", "r": 0}, "h": "Farthest-reach by levels: when i reaches the end of the current jump’s range, count a jump and set the new end to the farthest reach.", "ext": null}, {"k": "e-task", "n": "Task Scheduler", "d": "medium", "done": false, "lc": {"id": 621, "s": "task-scheduler", "r": 0}, "h": "Closed form: max(len(tasks), (maxCount − 1) × (n + 1) + numberOfTasksWithMaxCount). Check AAABBB with n = 2 gives 8.", "ext": null}, {"k": "e-reorg", "n": "Reorganize String", "d": "medium", "done": false, "lc": {"id": 767, "s": "reorganize-string", "r": 1681}, "h": "Max-heap of (count, letter). Pop the most frequent, append it, hold it back for one round, push it back with count − 1. If the heap runs dry while something is held, return \"\" (e.g. \"aaab\").", "ext": null}, {"k": "e-remk", "n": "Remove K Digits", "d": "medium", "done": false, "lc": {"id": 402, "s": "remove-k-digits", "r": 0}, "h": "Monotonic stack: while the top is bigger than the new digit and k > 0, pop. At the end drop the last k digits, strip leading zeros, return \"0\" if empty. \"10200\", k = 1 gives \"200\".", "ext": null}, {"k": "e-wiggle", "n": "Wiggle Subsequence", "d": "medium", "done": false, "lc": {"id": 376, "s": "wiggle-subsequence", "r": 0}, "h": "Two counters: up = down + 1 when the value rises, down = up + 1 when it falls; answer max(up, down). [1,7,4,9,2,5] gives 6.", "ext": null}]}, {"t": "Foundation · 27 Oct · Greedy", "qs": [{"k": "f-cookies", "n": "Assign Cookies", "d": "easy", "done": false, "lc": {"id": 455, "s": "assign-cookies", "r": 0}, "h": "Sort children by greed and cookies by size; two pointers, give each cookie to the least greedy child it satisfies.", "ext": null}, {"k": "f-lemon", "n": "Lemonade Change", "d": "easy", "done": false, "lc": {"id": 860, "s": "lemonade-change", "r": 1286}, "h": "Count fives and tens. For a 20 prefer 10 + 5 (keeps more fives), else three 5s, else false.", "ext": null}, {"k": "f-flowers", "n": "Can Place Flowers", "d": "easy", "done": false, "lc": {"id": 605, "s": "can-place-flowers", "r": 0}, "h": "Plant at any spot where the spot and both neighbours are empty (treat the ends as empty). Check [1,0,0,0,1] with n = 1 → true, n = 2 → false.", "ext": null}, {"k": "f-units", "n": "Maximum Units on a Truck", "d": "easy", "done": false, "lc": {"id": 1710, "s": "maximum-units-on-a-truck", "r": 1310}, "h": "Sort box types by units per box, descending; take as many boxes as fit.", "ext": null}, {"k": "f-chips", "n": "Minimum Cost to Move Chips to The Same Position", "d": "easy", "done": false, "lc": {"id": 1217, "s": "minimum-cost-to-move-chips-to-the-same-position", "r": 1408}, "h": "Moving by 2 is free, so only parity matters: answer = min(number of odd positions, number of even positions).", "ext": null}, {"k": "f-stock1", "n": "Best Time to Buy and Sell Stock", "d": "easy", "done": false, "lc": {"id": 121, "s": "best-time-to-buy-and-sell-stock", "r": 0}, "h": "One pass: track the lowest price so far; best = max(best, price − lowest).", "ext": null}, {"k": "f-part", "n": "Array Partition", "d": "easy", "done": false, "lc": {"id": 561, "s": "array-partition", "r": 0}, "h": "Sort; the answer is the sum of every second element (indices 0, 2, 4 …).", "ext": null}, {"k": "f-stock2", "n": "Best Time to Buy and Sell Stock II", "d": "medium", "done": false, "lc": {"id": 122, "s": "best-time-to-buy-and-sell-stock-ii", "r": 0}, "h": "Add up every rise: sum of max(0, p[i] − p[i−1]).", "ext": null}, {"k": "f-kadane", "n": "Maximum Subarray", "d": "medium", "done": false, "lc": {"id": 53, "s": "maximum-subarray", "r": 0}, "h": "Kadane: cur = max(x, cur + x); best = max(best, cur).", "ext": null}, {"k": "f-burgers", "n": "Number of Burgers with No Waste of Ingredients", "d": "medium", "done": false, "lc": {"id": 1276, "s": "number-of-burgers-with-no-waste-of-ingredients", "r": 1386}, "h": "Two equations (4j + 2s = tomatoes, j + s = cheese). Return [] unless tomatoes is even and 2 × cheese ≤ tomatoes ≤ 4 × cheese; then jumbo = (tomatoes − 2 × cheese) / 2, small = cheese − jumbo.", "ext": null}]}];

/* ===== contest line: labs ===== */
function ls2Get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } }
function ls2Set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

/* --- C2 multi-source BFS: rotting oranges --- */
function wRot(b) {
  const EX = { ex1: [[2, 1, 1], [1, 1, 0], [0, 1, 1]], ex2: [[2, 1, 1], [0, 1, 1], [1, 0, 1]], two: [[2, 1, 1, 1, 1, 0], [1, 1, 0, 1, 1, 1], [0, 1, 1, 1, 0, 1], [1, 1, 0, 1, 1, 2]] };
  let grid = EX.two.map(r => r.slice());
  const host = h('div'), cap = h('p', { class: 'cap' }), qEl = h('div', { class: 'stack' }), st = h('div', { class: 'stats' }), sp = h('div');
  let editing = true;
  const stp = Stepper(sp, f => {
    const t = h('table', { class: 'mat' });
    f.g.forEach((row, r) => t.append(h('tr', {}, ...row.map((v, c) => {
      const isNew = f.fresh && f.fresh.some(([a, bb]) => a === r && bb === c);
      const style = 'min-width:44px;cursor:pointer;' + (v === 0 ? 'background:var(--surface-2);color:var(--muted)' : v === 1 ? 'background:var(--good-bg);color:var(--good)' : 'background:var(--bad-bg);color:var(--bad)') + (isNew ? ';box-shadow:inset 0 0 0 3px var(--cur)' : '');
      return h('td', { style, tabindex: 0, 'aria-label': `row ${r} column ${c}: ${['empty', 'fresh', 'rotten'][v]}`, onclick: () => edit(r, c), onkeydown: e => { if (e.key === 'Enter') edit(r, c); } }, v === 0 ? '·' : v === 1 ? 'F' : 'R', f.time[r][c] >= 0 && v === 2 ? h('small', { style: 'display:block;font-size:10px' }, 't=' + f.time[r][c]) : '');
    }))));
    host.innerHTML = ''; host.append(h('div', { class: 'tw', style: 'margin:0' }, t));
    cap.textContent = f.msg; cap.className = 'cap' + (f.end === 'ok' ? ' good' : f.end === 'bad' ? ' bad' : '');
    qEl.innerHTML = ''; qEl.append(h('span', { class: 'mini' }, 'Queue (front on the left):'), ...(f.q.length ? f.q.map(([r, c]) => h('span', { class: 'chip' }, `(${r},${c})`)) : [h('span', { class: 'chip z' }, 'empty')]));
    st.innerHTML = ''; st.append(h('div', { class: 'stat' }, 'Minute ', h('b', {}, f.min)), h('div', { class: 'stat' }, 'Fresh left ', h('b', {}, f.left)));
  });
  function run() {
    const R = grid.length, C = grid[0].length, g = grid.map(r => r.slice()), time = g.map(r => r.map(v => v === 2 ? 0 : -1));
    let q = []; g.forEach((row, r) => row.forEach((v, c) => { if (v === 2) q.push([r, c]); }));
    let left = g.flat().filter(v => v === 1).length, min = 0;
    const F = [];
    const fr = (msg, fresh, end) => F.push({ g: g.map(r => r.slice()), time: time.map(r => r.slice()), q: q.slice(), min, left, msg, fresh, end });
    fr(`Every rotten orange goes into the queue before the loop starts: ${q.length} source${q.length === 1 ? '' : 's'}. Click cells to edit the grid (empty → fresh → rotten).`);
    while (q.length && left) {
      const level = q, next = [], newly = [];
      for (const [x, y] of level) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy;
        if (nx >= 0 && nx < R && ny >= 0 && ny < C && g[nx][ny] === 1) { g[nx][ny] = 2; time[nx][ny] = min + 1; left--; next.push([nx, ny]); newly.push([nx, ny]); }
      }
      q = next; min++;
      fr(`Minute ${min}: the ${level.length} orange${level.length === 1 ? '' : 's'} from the last level rot ${newly.length} neighbour${newly.length === 1 ? '' : 's'} (orange outline). Those become the next level.`, newly);
    }
    if (left) fr(`The queue is empty but ${left} fresh orange${left === 1 ? ' is' : 's are'} never reached: walled off by empty cells. Answer −1.`, null, 'bad');
    else fr(`No fresh oranges left. Answer: ${min} minute${min === 1 ? '' : 's'}. Each cell entered the queue once: O(R · C).`, null, 'ok');
    stp.set(F);
  }
  function edit(r, c) { grid[r][c] = (grid[r][c] + 1) % 3; run(); }
  const P = (l, k) => btn(l, () => { grid = EX[k].map(r => r.slice()); run(); });
  b.append(h('div', { class: 'row' }, h('span', { class: 'mini' }, 'Grids: '), P('Two sources', 'two'), P('LeetCode example 1', 'ex1'), P('Impossible (−1)', 'ex2'),
    btn('Random 5 × 6', () => { grid = Array.from({ length: 5 }, () => Array.from({ length: 6 }, () => { const x = Math.random(); return x < 0.15 ? 0 : x < 0.9 ? 1 : 2; })); if (!grid.flat().includes(2)) grid[0][0] = 2; run(); })),
    h('p', { class: 'mini' }, 'F = fresh, R = rotten (with the minute it rotted), · = empty.'), host, cap, st, qEl, sp);
  run();
}

/* --- C3 Frog Jump table --- */
function wFrog(b) {
  const inp = h('input', { type: 'text', value: '10, 15, 0, 20, 5, 25', 'aria-label': 'Heights' });
  const kSel = h('select', { 'aria-label': 'k' }, ...[2, 3, 4].map(k => h('option', { value: k, text: 'up to ' + k + ' stones' })));
  const host = h('div'), cap = h('p', { class: 'cap' }), sp = h('div');
  const stp = Stepper(sp, f => {
    const t = h('table', { class: 'mat dpt' });
    t.append(h('tr', {}, h('th', {}, 'i'), ...f.h.map((_, i) => h('th', {}, i))));
    t.append(h('tr', {}, h('th', {}, 'height'), ...f.h.map((v, i) => h('td', { class: i === f.i ? 'cur' : f.src && f.src.includes(i) ? 'src' : '' }, v))));
    t.append(h('tr', {}, h('th', {}, 'dp[i]'), ...f.dp.map((v, i) => h('td', { class: (f.path && f.path.includes(i)) ? 'pth' : i === f.i ? 'cur' : f.best === i ? 'mt' : f.src && f.src.includes(i) ? 'src' : v === null ? 'dim' : '' }, v === null ? '?' : v))));
    t.append(h('tr', {}, h('th', {}, 'from'), ...f.from.map(v => h('td', { class: 'base' }, v === null ? '–' : v))));
    host.innerHTML = ''; host.append(h('div', { class: 'tw' }, t));
    cap.textContent = f.msg; cap.className = 'cap' + (f.done ? ' good' : '');
  });
  function run() {
    const hs = parseNums(inp.value, 12), k = +kSel.value;
    if (hs.length < 2) { cap.textContent = 'Enter at least two heights.'; return; }
    const n = hs.length, dp = Array(n).fill(null), from = Array(n).fill(null), F = [];
    dp[0] = 0;
    F.push({ h: hs, dp: dp.slice(), from: from.slice(), i: 0, msg: 'dp[0] = 0: the frog starts on stone 0 for free. Blue: stones it can jump from. Green outline: the cheapest choice.' });
    for (let i = 1; i < n; i++) {
      const src = []; let best = -1, val = Infinity; const parts = [];
      for (let j = Math.max(0, i - k); j < i; j++) { src.push(j); const c = dp[j] + Math.abs(hs[i] - hs[j]); parts.push(`from ${j}: ${dp[j]} + |${hs[i]} − ${hs[j]}| = ${c}`); if (c < val) { val = c; best = j; } }
      dp[i] = val; from[i] = best;
      F.push({ h: hs, dp: dp.slice(), from: from.slice(), i, src, best, msg: `dp[${i}] = min of ${parts.join('; ')}. Best: ${val}, from stone ${best}.` });
    }
    const path = []; let c = n - 1; while (c !== null) { path.unshift(c); c = from[c]; }
    F.push({ h: hs, dp: dp.slice(), from: from.slice(), i: -1, path, done: true, msg: `Minimum cost ${dp[n - 1]}. Follow "from" backwards to get the route: ${path.join(' → ')}. Time O(n · k).` });
    stp.set(F);
  }
  kSel.addEventListener('change', run);
  const P = (l, v) => btn(l, () => { inp.value = v; run(); });
  b.append(h('div', { class: 'row' }, h('label', {}, 'Heights: ', inp), h('label', {}, 'Jump ', kSel), btn('Run', run, 'pri')),
    h('div', { class: 'row' }, h('span', { class: 'mini' }, 'Lecture boards: '), P('[10,15,0,20,5,25]', '10, 15, 0, 20, 5, 25'), P('[20,10,5,15,0]', '20, 10, 5, 15, 0'), P('[25,0,15,5,10,20]', '25, 0, 15, 5, 10, 20'), P('[10,0,25,0,40,40]', '10, 0, 25, 0, 40, 40')),
    host, cap, sp);
  run();
}

/* --- C4 interval scheduling strategies --- */
function wIntervals(b) {
  const PRE = {
    clrs: [[1, 4], [3, 5], [0, 6], [5, 7], [3, 9], [5, 9], [6, 10], [8, 11], [8, 12], [2, 14], [12, 16]],
    start: [[0, 10], [1, 2], [3, 4], [5, 6]],
    short: [[0, 5], [4, 7], [6, 11]]
  };
  let ivs = PRE.clrs;
  const rule = h('select', { 'aria-label': 'Greedy rule' }, h('option', { value: 'end', text: 'Earliest finish first' }), h('option', { value: 'start', text: 'Earliest start first' }), h('option', { value: 'len', text: 'Shortest first' }));
  const viz = h('div', { class: 'viz' }), cap = h('p', { class: 'cap' }), sp = h('div');
  const optimal = list => { const s = list.slice().sort((a, c) => a[1] - c[1]); let end = -Infinity, k = 0; for (const [x, y] of s) if (x >= end) { k++; end = y; } return k; };
  const stp = Stepper(sp, f => {
    const max = Math.max(...ivs.map(x => x[1])), W = 620, rowH = 24, H = 34 + ivs.length * rowH, X = v => 30 + v * (W - 110) / max;
    const s = sv('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'img', 'aria-label': 'Interval timeline' });
    for (let t = 0; t <= max; t += Math.max(1, Math.round(max / 8))) s.append(sv('text', { x: X(t), y: 14, 'text-anchor': 'middle', class: 'sub' }, t));
    f.order.forEach((idx, row) => {
      const [a, c] = ivs[idx], y = 24 + row * rowH, stt = f.state[idx];
      const fill = stt === 'take' ? 'var(--good-bg)' : stt === 'skip' ? 'var(--bad-bg)' : 'var(--surface-2)', stroke = stt === 'take' ? 'var(--good)' : stt === 'skip' ? 'var(--bad)' : 'var(--line)';
      s.append(sv('rect', { x: X(a), y, width: Math.max(4, X(c) - X(a)), height: rowH - 6, rx: 4, style: `fill:${fill};stroke:${stroke};stroke-width:${idx === f.cur ? 3 : 1.4}` }));
      s.append(sv('text', { x: X(c) + 6, y: y + 13, class: 'sub' }, `[${a}, ${c}]`));
    });
    if (f.end !== undefined && f.end > -Infinity) s.append(sv('line', { x1: X(f.end), y1: 18, x2: X(f.end), y2: H, style: 'stroke:var(--cur);stroke-width:2;stroke-dasharray:4 3' }));
    viz.innerHTML = ''; viz.append(s);
    cap.textContent = f.msg; cap.className = 'cap' + (f.res === 'ok' ? ' good' : f.res === 'bad' ? ' bad' : '');
  });
  function run() {
    const r = rule.value;
    const key = r === 'end' ? (i => [ivs[i][1], ivs[i][0]]) : r === 'start' ? (i => [ivs[i][0], ivs[i][1]]) : (i => [ivs[i][1] - ivs[i][0], ivs[i][0]]);
    const order = ivs.map((_, i) => i).sort((a, c) => { const A = key(a), B = key(c); return A[0] - B[0] || A[1] - B[1]; });
    const state = {}, F = [], taken = [];
    const fr = (msg, cur, end, res) => F.push({ order, state: Object.assign({}, state), msg, cur, end, res });
    fr(`Sorted by ${r === 'end' ? 'finish time' : r === 'start' ? 'start time' : 'length'}. Go down the list; take an activity only if it doesn't overlap anything already taken.`, -1);
    let end = -Infinity;
    for (const i of order) {
      const [a, c] = ivs[i];
      const ok = r === 'end' ? a >= end : taken.every(j => a >= ivs[j][1] || c <= ivs[j][0]);
      state[i] = ok ? 'take' : 'skip';
      if (ok) { taken.push(i); if (r === 'end') end = c; }
      fr(ok ? `[${a}, ${c}] fits: take it.${r === 'end' ? ` Everything later must start at ${c} or after (dashed line).` : ''}` : `[${a}, ${c}] overlaps an activity already taken: skip it.`, i, r === 'end' ? end : undefined);
    }
    const best = optimal(ivs);
    fr(taken.length === best ? `Took ${taken.length}: optimal (${best} is the maximum).${r === 'end' ? ' Earliest finish is always optimal: the exchange argument above.' : ' Lucky this time; try the other presets.'}` : `Took only ${taken.length}, but ${best} is possible. This rule is not a safe greedy choice.`, -1, undefined, taken.length === best ? 'ok' : 'bad');
    stp.set(F);
  }
  rule.addEventListener('change', run);
  const P = (l, k) => btn(l, () => { ivs = PRE[k]; run(); });
  b.append(h('div', { class: 'row' }, h('label', {}, 'Greedy rule: ', rule)), h('div', { class: 'row' }, h('span', { class: 'mini' }, 'Activities: '), P('CLRS Fig. 16.1 (11 activities)', 'clrs'), P('Breaks "earliest start"', 'start'), P('Breaks "shortest"', 'short')), viz, cap, sp);
  run();
}

/* --- C5 ladder --- */
function wLadder(b) {
  let done = ls2Get('ada-ladder-v2', {});
  const tabs = h('div', { class: 'tabs' }), host = h('div'), st = h('div', { class: 'stats' });
  let cur = 'graph';
  const NAMES = { graph: 'Graph', dp: 'DP', greedy: 'Greedy' };
  function paint() {
    tabs.innerHTML = '';
    Object.keys(NAMES).forEach(k => tabs.append(btn(NAMES[k], () => { cur = k; paint(); }, k === cur ? 'on' : '')));
    const list = LADDER[cur];
    const t = h('table', {}, h('tr', {}, h('th', {}, '✓'), h('th', {}, 'Rating'), h('th', {}, 'Problem'), h('th', {}, 'Pattern')));
    list.forEach(p => {
      const id = String(p.id), band = p.r && p.r >= 1900 && p.r <= 2100;
      const cb = h('input', { type: 'checkbox', 'aria-label': 'Solved ' + p.t });
      cb.checked = !!done[id];
      cb.addEventListener('change', () => { if (cb.checked) done[id] = 1; else delete done[id]; ls2Set('ada-ladder-v2', done); window.dispatchEvent(new Event('ada-ladder-change')); });
      t.append(h('tr', { style: band ? 'background:color-mix(in srgb, var(--l-contest) 14%, var(--surface))' : '' },
        h('td', {}, cb), h('td', { class: 'n' }, p.r ? String(p.r) : 'classic'),
        h('td', {}, h('a', { href: 'https://leetcode.com/problems/' + p.s + '/', target: '_blank', rel: 'noopener' }, `${p.id}. ${p.t}`)), h('td', {}, p.p)));
    });
    host.innerHTML = ''; host.append(h('div', { class: 'tw' }, t));
    st.innerHTML = '';
    Object.keys(NAMES).forEach(k => { const L = LADDER[k], n = L.filter(p => done[String(p.id)]).length; st.append(h('div', { class: 'stat' }, NAMES[k] + ' ', h('b', {}, `${n} / ${L.length}`))); });
    const bandAll = Object.values(LADDER).flat().filter(p => p.r >= 1900 && p.r <= 2100);
    st.append(h('div', { class: 'stat' }, '1900–2100 band (≈ CF 1600) ', h('b', {}, `${bandAll.filter(p => done[String(p.id)]).length} / ${bandAll.length}`)));
  }
  window.addEventListener('ada-ladder-change', () => { done = ls2Get('ada-ladder-v2', {}); paint(); });
  b.append(tabs, st, host, h('p', { class: 'mini' }, 'Ratings: zerotrac’s public LeetCode contest problem ratings. Links open LeetCode in a new tab.'));
  paint();
}

/* --- C5 mock contest timer --- */
function wMock(b) {
  let state = ls2Get('ada-mock', { pick: 'E', len: 90, left: null, running: false, at: 0, solved: {} });
  const sel = h('select', { 'aria-label': 'Mock contest' }, ...Object.keys(MOCKS).map(k => h('option', { value: k, text: 'Mock ' + k + ('EFGH'.includes(k) ? ' (CF 1600 level)' : ' (warm-up)'), selected: k === state.pick })));
  const lenSel = h('select', { 'aria-label': 'Length' }, ...[60, 75, 90, 120].map(m => h('option', { value: m, text: m + ' minutes', selected: m === state.len })));
  const clock = h('div', { style: 'font-family:var(--f-mono);font-size:34px;font-weight:700;letter-spacing:.02em', 'aria-live': 'off' }), list = h('div'), cap = h('p', { class: 'cap' });
  const startBtn = btn('Start', () => toggle(), 'pri');
  let tick = null;
  const save = () => ls2Set('ada-mock', state);
  const remaining = () => state.left === null ? state.len * 60 : state.running ? Math.max(0, state.left - (Date.now() - state.at) / 1000) : state.left;
  function fmt(s) { s = Math.ceil(s); const m = Math.floor(s / 60), x = s % 60; return `${String(m).padStart(2, '0')}:${String(x).padStart(2, '0')}`; }
  function paintClock() {
    const r = remaining(); clock.textContent = fmt(r);
    clock.style.color = r <= 0 ? 'var(--bad)' : r < 600 ? 'var(--warn)' : 'var(--ink)';
    startBtn.textContent = state.running ? 'Pause' : state.left === null ? 'Start' : r <= 0 ? 'Time is up' : 'Resume';
    startBtn.disabled = r <= 0;
    if (r <= 0 && state.running) { state.running = false; state.left = 0; save(); clearInterval(tick); tick = null; cap.textContent = 'Time is up. Pens down: tick what you finished, then review the misses.'; cap.className = 'cap bad'; }
  }
  function toggle() {
    if (state.running) { state.left = remaining(); state.running = false; clearInterval(tick); tick = null; }
    else { if (state.left === null) state.left = state.len * 60; state.at = Date.now(); state.running = true; tick = setInterval(paintClock, 500); }
    save(); paintClock();
  }
  function reset() { clearInterval(tick); tick = null; state.left = null; state.running = false; state.solved[state.pick] = {}; save(); cap.textContent = 'Reset. Open all four problems, then press Start.'; cap.className = 'cap'; paint(); }
  function paint() {
    const m = MOCKS[state.pick], solved = state.solved[state.pick] || {};
    const t = h('table', {}, h('tr', {}, h('th', {}, 'Q'), h('th', {}, 'Rating'), h('th', {}, 'Problem'), h('th', {}, 'Topic'), h('th', {}, 'Solved')));
    m.forEach((p, i) => {
      const cb = h('input', { type: 'checkbox', 'aria-label': 'Solved Q' + (i + 1) }); cb.checked = !!solved[p.id];
      cb.addEventListener('change', () => { state.solved[state.pick] = state.solved[state.pick] || {}; if (cb.checked) state.solved[state.pick][p.id] = 1; else delete state.solved[state.pick][p.id]; save(); score(); });
      t.append(h('tr', {}, h('td', {}, 'Q' + (i + 1)), h('td', { class: 'n' }, String(p.r)), h('td', {}, h('a', { href: 'https://leetcode.com/problems/' + p.s + '/', target: '_blank', rel: 'noopener' }, `${p.id}. ${p.t}`)), h('td', {}, p.topic), h('td', {}, cb)));
    });
    list.innerHTML = ''; list.append(h('div', { class: 'tw' }, t)); score(); paintClock();
  }
  function score() {
    const m = MOCKS[state.pick], solved = state.solved[state.pick] || {}, n = m.filter(p => solved[p.id]).length;
    if (state.left === 0 || n) { cap.textContent = `${n} of 4 solved.` + (n >= 3 ? ' Contest-ready pace.' : n === 2 ? ' Solid: the third question is the one to work on.' : ' Review each miss, then retry this mock in a few days.'); cap.className = 'cap' + (n >= 3 ? ' good' : ''); }
  }
  sel.addEventListener('change', () => { if (state.running) toggle(); state.pick = sel.value; state.left = null; save(); cap.textContent = 'Open all four problems, then press Start.'; cap.className = 'cap'; paint(); });
  lenSel.addEventListener('change', () => { state.len = +lenSel.value; if (!state.running) state.left = null; save(); paintClock(); });
  b.append(h('div', { class: 'row' }, h('label', {}, 'Contest: ', sel), h('label', {}, 'Length: ', lenSel)), h('div', { class: 'row' }, clock, startBtn, btn('Reset', reset)), list, cap);
  cap.textContent = 'Open all four problems, then press Start. The timer keeps running if you reload this page.';
  paint();
  if (state.running) tick = setInterval(paintClock, 500);
}

Object.assign(WIDGETS, { rot: wRot, frog: wFrog, intervals: wIntervals, ladder: wLadder, mock: wMock });

/* ===== contest line: quizzes ===== */
QUIZ.c1 = [
  { q: 'Constraints say n ≤ 10⁵. Which approach is too slow?', o: ['Sort, then one pass: O(n log n)', 'A double loop over all pairs: O(n²)', 'BFS over a graph with n nodes and n edges', 'A one-dimensional DP: O(n)'], a: 1, why: '10⁵ squared is 10¹⁰ steps, far beyond the roughly 10⁸ simple steps a judge allows per second.' },
  { q: 'The statement says "return the answer modulo 10⁹ + 7". What does that almost always signal?', o: ['A greedy problem', 'A counting DP whose answer is huge', 'A shortest-path problem', 'Binary search'], a: 1, why: 'The modulo only matters when the number of ways explodes, which is what counting DPs produce.' },
  { q: 'Why write DFS on a 300 × 300 grid with an explicit stack rather than recursion in Python?', o: ['A stack is asymptotically faster', 'Recursion could go 90,000 calls deep, far past Python\'s default limit of 1,000', 'Recursion cannot use a visited set', 'LeetCode bans recursion'], a: 1, why: 'Both are O(R · C); the risk is RecursionError (or a crash) on deep inputs.' },
  { q: 'You\'ve spent 15 minutes on Q3 with no new idea and Q4 is unread. Best move?', o: ['Keep going until it works', 'Read Q4; come back to Q3 with fresh eyes', 'Submit random guesses', 'Rewrite Q1 to be faster'], a: 1, why: 'Ranking by confidence beats fixed order. Q4 may be easier for you, and stepping away often unblocks Q3.' },
  { q: 'A Codeforces 1600 problem is best described as:', o: ['The same as a LeetCode-1600 problem', 'A syllabus technique hidden behind one real observation, about 1900–2100 on LeetCode\'s scale', 'Always outside the syllabus', 'A trick question with no algorithm'], a: 1, why: 'CF ratings run lower than LeetCode\'s for the same difficulty. Look at the examples: BFS over states, binary search plus BFS, prefix averages.' },
  { q: '"Distribute the products so that the largest amount any store gets is as small as possible." First idea to try?', o: ['DP over stores', 'Binary search on the answer x, checking whether x is enough with a simple count', 'DFS over every distribution', 'Sort descending and assign round-robin'], a: 1, why: '"Minimise the maximum" plus a cheap yes/no check is the binary-search-on-the-answer shape (2064).' }
];
QUIZ.c2 = [
  { q: '"Every minute, every infected cell infects its 4 neighbours. How many minutes until all cells are infected?"', o: ['DFS from one infected cell', 'Multi-source BFS: queue every infected cell first', 'DP over rows', 'Greedy by distance'], a: 1, why: 'Spreading from many sources at once, counted in levels, is multi-source BFS.' },
  { q: '"Count land cells from which you cannot walk off the grid."', o: ['Count islands', 'Flood from the border first, then count the land left', 'BFS from the top-left cell', 'Sort the cells'], a: 1, why: 'Removing everything connected to the border leaves exactly the cells that can\'t escape (1020 Number of Enclaves).' },
  { q: 'Components of sizes 3, 2 and 2 in a 7-node graph. How many pairs of nodes are unreachable from each other?', o: ['12', '14', '16', '21'], a: 2, why: 'Pairs across components: 3·2 + 3·2 + 2·2 = 16. Equivalently 21 total pairs minus the 3 + 1 + 1 = 5 pairs inside components.' },
  { q: 'Fewest moves through a maze with equal-cost moves. Which tool, and what does it return if the exit is unreachable?', o: ['DFS, returns the first path found', 'BFS with a distance array; return −1 if the target is never reached', 'Greedy towards the exit', 'DP from the exit only'], a: 1, why: 'BFS reaches every cell by the fewest moves first; unreached cells keep distance −1.' },
  { q: 'Directed acyclic graph: find the fewest start nodes from which every node is reachable.', o: ['Run BFS from every node', 'Every node with in-degree 0', 'The node with the highest out-degree', 'Topological sort, then take the last node'], a: 1, why: 'Nothing can reach an in-degree-0 node, so each must be a start; in a DAG they reach everything else (1557).' },
  { q: 'Why mark a node visited when it is pushed, not when it is popped?', o: ['It changes the answer', 'Otherwise the same node can be pushed many times, wasting time and memory', 'Python requires it', 'It makes DFS into BFS'], a: 1, why: 'Correctness usually survives, but on dense graphs or big grids the duplicates can cause time limits.' }
];
QUIZ.c3 = [
  { q: 'Frog Jump on heights [10, 15, 0, 20, 5, 25] with jumps of 1 or 2: minimum cost?', o: ['15', '20', '25', '35'], a: 0, why: 'dp = [0, 5, 10, 10, 15, 15]. The best route is 0 → 1 → 3 → 5, costing 5 + 5 + 5 = 15, the f(5) = 15 from your lecture board.' },
  { q: 'Solving question i forces you to skip the next k questions. Which direction should you fill the DP?', o: ['Front to back', 'Back to front: dp[i] depends on dp[i + 1] and dp[i + k + 1]', 'Either; it never matters', 'Sort the questions first'], a: 1, why: 'The future decides what taking i is worth, so compute the later answers first (2140).' },
  { q: '"Longest subsequence where each element is the previous plus d", n up to 10⁵, values up to 10⁴ in size. Best state?', o: ['dp[i][j] over pairs of indices', 'A dictionary: best[x] = best[x − d] + 1', 'Sort, then greedy', 'BFS over values'], a: 1, why: 'O(n) with a dictionary keyed by value; O(n²) over pairs is too slow at 10⁵ (1218).' },
  { q: 'Counting DP with answer modulo 10⁹ + 7. When should you take the modulo?', o: ['Only at the very end', 'After every addition', 'Never in Python, integers are unbounded', 'Only when the answer is negative'], a: 1, why: 'Python would get the right number eventually, but huge integers make every step slower; and in other languages you\'d overflow. Mod as you go.' },
  { q: 'You memoize a recursion over n = 10⁵ states with @cache and get RecursionError. Fix?', o: ['Use a bigger cache', 'Rewrite it bottom-up as a loop over a table', 'Switch to greedy', 'Remove the base case'], a: 1, why: 'Memoization doesn\'t reduce depth: the first call still goes 10⁵ frames deep. A table has no recursion.' },
  { q: '0/1 subset-sum with a 1D array dp[t]. Which loop direction over t?', o: ['Upward, so each item can be reused', 'Downward, so each item is used at most once', 'Either', 'Random'], a: 1, why: 'Upward would let dp[t − x] already include x (bridge 9.5, stop 10).' }
];
QUIZ.c4 = [
  { q: 'Keep the maximum number of non-overlapping intervals. Sort by:', o: ['Start time', 'End time', 'Length', 'Input order'], a: 1, why: 'Earliest finish leaves the most room for the rest; the exchange argument proves it (CLRS §16.1).' },
  { q: 'Coins 1, 3, 4 and amount 6. Does "largest coin first" give the fewest coins?', o: ['Yes, 2 coins', 'No: greedy gives 3 coins (4+1+1) but 3+3 uses 2', 'Yes, 3 coins is optimal', 'There is no way to make 6'], a: 1, why: 'One counterexample is enough to rule out a greedy. Use DP.' },
  { q: 'People must go into boats holding at most two people and a weight limit. Greedy?', o: ['Pair the two lightest each time', 'Sort; pair the heaviest with the lightest if they fit, else the heaviest goes alone', 'Pair neighbours in input order', 'Fill each boat with as many as possible'], a: 1, why: 'The heaviest must go somewhere; the lightest partner is the safest choice (881).' },
  { q: 'Each of 2n people goes to city A or B, exactly n each. Sort by:', o: ['costA', 'costB', 'costA − costB', 'costA + costB'], a: 2, why: 'The difference measures how much each person prefers A; send the n with the smallest difference to A (1029).' },
  { q: 'Which of these is greedy NOT optimal for?', o: ['Fractional knapsack by value per kg', '0/1 knapsack by value per kg', 'Activity selection by earliest finish', 'Jump Game reachability'], a: 1, why: 'CLRS §16.2: capacity 50, items (10, 60), (20, 100), (30, 120): greedy gets 160, the best is 220.' },
  { q: 'Intervals [1, 2] and [2, 3]: overlapping or not?', o: ['Always overlapping', 'Never overlapping', 'Depends on the problem: 435 says no, 452 balloons share an arrow at 2', 'Only if sorted'], a: 2, why: 'Read the statement: it decides whether the comparison is >= or >.' }
];
TOPIC_NAMES.c1 = 'Contest playbook'; TOPIC_NAMES.c2 = 'Contest graphs'; TOPIC_NAMES.c3 = 'Contest DP'; TOPIC_NAMES.c4 = 'Greedy';

BLANKS.push(
  { t: 'Contest graphs', p: 'Multi-source BFS: one whole level of the queue per minute.', c: 'while q and fresh:\n    for _ in range({{len(q)}}):\n        x, y = q.{{popleft}}()\n        for dx, dy in DIRS:\n            nx, ny = x + dx, y + dy\n            if 0 <= nx < R and 0 <= ny < C and grid[nx][ny] == 1:\n                grid[nx][ny] = 2\n                fresh -= 1\n                q.{{append}}((nx, ny))\n    minutes += {{1}}' },
  { t: 'Contest DP', p: 'Frog Jump, bottom-up: the last jump came from i − 1 or i − 2.', c: 'dp[i] = min(dp[i - 1] + abs(h[i] - h[{{i - 1}}]),\n            dp[{{i - 2}}] + abs(h[i] - h[i - 2]))' },
  { t: 'Greedy', p: 'Keep the most non-overlapping intervals.', c: 'intervals.sort(key=lambda x: x[{{1}}])\nkept, end = 0, float("-inf")\nfor s, e in intervals:\n    if s {{>=}} end:\n        kept += 1\n        end = {{e}}' }
);

/* --- C5 contest to-do checklist (Newton questions + LeetCode; LeetCode ticks shared with the ladder) --- */
function wTodo(b) {
  let lc = ls2Get('ada-ladder-v2', {}), nw = ls2Get('ada-todo-newton-v2', {});
  const prog = h('div'), host = h('div', { style: 'display:flex;flex-direction:column;gap:16px' });
  const NAMES = { graph: 'Graph', dp: 'DP', greedy: 'Greedy' };
  const DIFF = { easy: 'var(--good)', medium: 'var(--warn)', hard: 'var(--bad)' };
  const isDone = q => !!nw[q.k];
  const box = (checked, label, on) => { const c = h('input', { type: 'checkbox', 'aria-label': label }); c.checked = checked; c.addEventListener('change', () => on(c.checked)); return c; };
  function qRow(q) {
    const ok = isDone(q);
    const hint = h('div', { class: 'mini', hidden: true, style: 'margin:4px 0 0;padding:6px 10px;border-left:3px solid var(--lc);background:var(--surface-2);border-radius:0 6px 6px 0;color:var(--ink)' }, q.h || '');
    const meta = [h('small', { style: `color:${DIFF[q.d]};font-weight:700` }, q.d)];
    if (q.ext) meta.push(h('small', {}, h('a', { href: q.ext.u, target: '_blank', rel: 'noopener' }, q.ext.l + ' link'))); else if (q.lc) meta.push(h('small', {}, h('a', { href: 'https://leetcode.com/problems/' + q.lc.s + '/', target: '_blank', rel: 'noopener' }, `LeetCode ${q.lc.id}`), q.lc.r ? ` · ${q.lc.r}` : ' · classic'));
    if (q.h) { const t = h('button', { type: 'button', class: 'btn', style: 'padding:1px 8px;font-size:12px;min-height:0' }, 'pattern'); t.addEventListener('click', () => { hint.hidden = !hint.hidden; t.textContent = hint.hidden ? 'pattern' : 'hide'; }); meta.push(t); }
    return h('div', { style: `display:flex;gap:10px;align-items:flex-start;padding:6px 8px;border-bottom:1px solid var(--line);${ok ? 'opacity:.6;' : ''}` },
      box(ok, 'Done: ' + q.n, v => { nw[q.k] = v ? 1 : 0; ls2Set('ada-todo-newton-v2', nw); paint(); }),
      h('div', { style: 'flex:1;min-width:0' }, h('div', { style: 'font-size:15px;' + (ok ? 'text-decoration:line-through' : '') }, q.n), h('div', { style: 'display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-top:2px' }, ...meta), hint));
  }
  function block(title, sub, qs, url) {
    const n = qs.filter(isDone).length;
    return h('div', { class: 'card', style: 'padding:0;overflow:hidden' },
      h('div', { style: 'padding:8px 12px;background:var(--surface-2);border-bottom:1px solid var(--line);display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:baseline' },
        h('div', {}, url ? h('a', { href: url, target: '_blank', rel: 'noopener', style: 'font-weight:700' }, title) : h('b', {}, title), sub ? h('div', { class: 'mini' }, sub) : ''),
        h('small', { style: 'font-family:var(--f-mono)' }, `${n} / ${qs.length}`)),
      ...qs.map(qRow));
  }
  function paint() {
    const openQs = TODO_OPEN.flatMap(a => a.qs), backQs = TODO_BACK.flatMap(a => a.qs), sheetQs = TODO_SHEET.flatMap(a => a.qs), allLC = Object.values(TODO_LC).flat();
    const nO = openQs.filter(isDone).length, nB = backQs.filter(isDone).length, nS = sheetQs.filter(isDone).length, nL = allLC.filter(p => lc[String(p.id)]).length;
    const total = openQs.length + backQs.length + sheetQs.length + allLC.length, done = nO + nB + nS + nL;
    prog.innerHTML = '';
    prog.append(h('div', { class: 'stats' }, h('div', { class: 'stat' }, 'Overall ', h('b', {}, `${done} / ${total}`)), h('div', { class: 'stat' }, 'Current assignments ', h('b', {}, `${nO} / ${openQs.length}`)), h('div', { class: 'stat' }, 'Earlier assignments ', h('b', {}, `${nB} / ${backQs.length}`)), h('div', { class: 'stat' }, 'Practice sheet ', h('b', {}, `${nS} / ${sheetQs.length}`)), h('div', { class: 'stat' }, 'LeetCode ', h('b', {}, `${nL} / ${allLC.length}`))),
      h('div', { style: 'height:8px;border-radius:99px;background:var(--surface-2);border:1px solid var(--line);margin-top:8px;overflow:hidden', 'aria-hidden': 'true' }, h('div', { style: `height:100%;width:${(done / total * 100).toFixed(1)}%;background:var(--lc)` })));
    host.innerHTML = '';
    const s1 = h('div', { style: 'display:flex;flex-direction:column;gap:10px' }, h('h4', { style: 'margin:0' }, 'Step 1 · Current Semester 3 greedy assignments'));
    TODO_OPEN.slice().sort((x, y) => x.due - y.due).forEach(a => s1.append(block(a.t, a.c, a.qs, a.u)));
    host.append(s1);
    const s2 = h('div', { style: 'display:flex;flex-direction:column;gap:10px' }, h('h4', { style: 'margin:0' }, 'Step 2 · Earlier Semester 3 DP and greedy assignments'), h('p', { class: 'mini', style: 'margin:0' }, 'Your team’s own picks for these topics. DP first.'));
    TODO_BACK.forEach(a => s2.append(block(a.t, '', a.qs)));
    host.append(s2);
    const s3 = h('div', { style: 'display:flex;flex-direction:column;gap:10px' }, h('h4', { style: 'margin:0' }, 'Step 3 · ADA Elite and Foundation practice sheet'), h('p', { class: 'mini', style: 'margin:0' }, 'From your practice-problems spreadsheet. The 2D matrix sheet is left out: matrices are not on the contest syllabus. The graph sheet uses AtCoder and CSES, not LeetCode.'));
    TODO_SHEET.forEach(a => s3.append(block(a.t, '', a.qs)));
    host.append(s3);
    const cols = h('div', { class: 'cols', style: 'margin:0' });
    Object.keys(NAMES).forEach(k => {
      const list = h('div', { style: 'display:flex;flex-direction:column;gap:2px' });
      TODO_LC[k].forEach((p, i) => {
        const ok = !!lc[String(p.id)];
        list.append(h('label', { style: `display:flex;gap:8px;align-items:flex-start;padding:5px 6px;border-radius:8px;${p.b ? 'background:color-mix(in srgb, var(--l-contest) 14%, var(--surface));' : ''}${ok ? 'opacity:.6;' : ''}` },
          box(ok, 'Solved ' + p.t, v => { if (v) lc[String(p.id)] = 1; else delete lc[String(p.id)]; ls2Set('ada-ladder-v2', lc); window.dispatchEvent(new Event('ada-ladder-change')); paint(); }),
          h('span', { style: 'flex:1;min-width:0;font-size:15px;' + (ok ? 'text-decoration:line-through' : '') }, `${i + 1}. `, h('a', { href: 'https://leetcode.com/problems/' + p.s + '/', target: '_blank', rel: 'noopener' }, `${p.id} ${p.t}`)),
          h('small', { style: 'font-family:var(--f-mono);color:var(--muted);white-space:nowrap' }, p.r ? String(p.r) : 'classic')));
      });
      cols.append(h('div', { class: 'card' }, h('h4', {}, NAMES[k]), list));
    });
    host.append(h('div', {}, h('h4', { style: 'margin:0 0 6px' }, 'Step 4 · Extra LeetCode, top to bottom'), h('p', { class: 'mini', style: 'margin:0 0 8px' }, 'Shaded rows sit right at contest level: Codeforces 1600, about 1900–2100 on LeetCode’s scale. LeetCode ticks here and in the ladder below are the same.'), cols));
    host.append(h('p', { class: 'mini' }, 'Step 5 · Tonight: Mock E below, timed. Mocks F–H if you have more evenings.'));
  }
  window.addEventListener('ada-ladder-change', () => { lc = ls2Get('ada-ladder-v2', {}); paint(); });
  b.append(prog, h('p', { class: 'mini', style: 'margin:0' }, 'Every pattern hint has been checked against the full Newton statement, including its tie rules. Press "pattern" for a one-line nudge only after you have tried.'), host);
  paint();
}
WIDGETS.todo = wTodo;

