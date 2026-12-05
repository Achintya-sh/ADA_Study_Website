# Research notes: weighted graphs and monotonic structures

Compiled 2026-12-05 for the v6 content update to stops 7, 12 and 13. Everything below is written in our own words from the sources listed at the end. Short tags like [algs4-4.4] point to that list.

**How this was checked**
- Every worked example was done by hand, then re-run in Python against a brute force.
- The site's labs (`src/js/g_widgets.js`) are checked again by `tests/t6.py` on these presets and on random inputs: 656 runs.
- Claims that come from our own reasoning rather than a fetched source are marked **(own)**.

**Source policy**
- Used: university course material (MIT OCW 6.006 and 6.046, Stanford CS166), textbook sites (Princeton *Algorithms* 4/e, Erickson's *Algorithms*, Laaksonen's *Competitive Programmer's Handbook*) and cp-algorithms.com.
- Wikipedia was used only to cross-check.
- Blogs, GeeksforGeeks, Medium and tutorial farms were excluded.
- LeetCode problem numbers are from memory, because LeetCode blocked automated fetching.

---

## Part A. Weighted graphs: the basics (stop 7)

### A1. Definitions

- **Weighted graph.** Every edge carries a number w(u, v), such as length, time or cost.
- **Path weight.** The weight of a path is the *sum* of its edge weights.
- **Shortest-path distance.** δ(s, v) is the smallest weight of any path from s to v.
  - δ(s, v) = ∞ when v cannot be reached from s.
  - MIT defines δ as an *infimum* rather than a minimum [mit-L11]. The reason is that a reachable negative cycle makes it −∞: going round the cycle once more always gives a lighter walk, so no minimum exists [mit-L11; erickson-8].
- **Negative edges are allowed. Negative cycles are the problem.**
  - A shortest s → v path exists exactly when v is reachable and no path from s to v touches a negative cycle [algs4-4.4].
  - In an *undirected* graph, a single negative edge u–v already forms the negative cycle u → v → u. That is why negative weights are normally studied only for directed graphs [erickson-8; mit-L12].
- **Storing weights.**
  - Edge list: `[u, v, w]` triples.
  - Adjacency list: `(neighbour, weight)` pairs.
  - Adjacency matrix: the weight in each cell, with ∞ or None for "no edge". This is already covered in stop 7.

### A2. Why BFS is not enough

BFS minimises the **number of edges**, not the total weight.

- Example: directed edges A→B (5), A→C (1), C→B (1), source A.
- BFS reaches B in one edge, at weight 5.
- The true distance is 2, along A → C → B.
- BFS is only correct when every edge has the same positive weight [mit-L11].

### A3. Optimal substructure

Every part of a shortest path is itself a shortest path.

- If some piece were not shortest, you could swap in a shorter piece and shorten the whole path [mit-L11].
- With no negative cycles, a shortest *simple* path always exists, and it has at most V − 1 edges [mit-L12]. Bellman–Ford relies on this bound (Part B3).

### A4. Relaxation: the one operation every algorithm shares

- Keep an estimate `d[v]` for every vertex: 0 for the source, ∞ for everyone else.
- `relax(u, v)`: if `d[u] + w(u, v) < d[v]`, set `d[v] = d[u] + w(u, v)` and `parent[v] = u`.
- **Upper-bound property** (CLRS's name). Every finite `d[v]` is the weight of a real path, so `d[v] ≥ δ(s, v)` at all times, and it never goes up. Algorithms differ only in the *order* in which they relax edges.
- Erickson calls an edge that would improve a distance **tense**. His generic algorithm is "relax tense edges until none are left" [erickson-8].
- An edge is relaxed exactly when it breaks the triangle inequality `d[v] ≤ d[u] + w(u, v)` [mit-L11].
- **Shortest-path tree.** When no edge is tense, the `parent` pointers form a tree rooted at s. The path in this tree to each vertex is a shortest path [algs4-4.4; erickson-8].
- Shortest paths need not be unique [algs4-4.4].

---

## Part B. Shortest paths (stop 12)

### B1. Dijkstra (non-negative weights)

**Rule:** take the unfinished vertex with the smallest `d`, mark it finished, and relax its outgoing edges.

**Why it is correct** [mit-L13]:
1. Suppose v is about to be finished. Take a true shortest path to v, and let x → y be its first edge that leaves the finished set.
2. x was finished earlier with the correct distance. Relaxing x → y then made `d[y] ≤ δ(s, y)`.
3. Weights are non-negative, so `δ(s, y) ≤ δ(s, v) ≤ d[v]`.
4. v was the smallest choice, so `d[v] ≤ d[y]`.
5. Putting these together, `d[v] = δ(s, v)`.

**Lazy deletion (how Python's `heapq` handles it).**
- `heapq` has no decrease-key operation. Instead, push a new `(d, v)` pair on every improvement and leave the old pair where it is.
- When you pop a pair, skip it if its distance no longer matches `d[v]`. Such a pair is *stale*.
- This check is essential. Without it the running time can blow up [cp-dijkstra-sparse].
- The heap holds at most E pairs, and log E ≤ 2 log V, so the total is still O((V + E) log V).

**Cost by data structure** [mit-L13; erickson-8; algs4-4.4; cp-dijkstra]:

| Priority queue | Time | Best for |
|---|---|---|
| Plain array, scan for the minimum | O(V²) | dense graphs |
| Binary heap (lazy) | O((V + E) log V) | sparse graphs |
| Fibonacci heap | O(E + V log V) | theory |

**Negative edges.**
- Counterexample [verified]: A→B (2), A→C (3), C→B (−2), B→D (2), source A. True distances: B = 1, D = 3.
- The *finish-once* version (CLRS, and the stop-12 `dijkstra_done` code) finishes B at 2 and scans B → D at that point. When C → B later lowers B to 1, B is never scanned again, so D stays at 4. That is wrong.
- The lazy version **without** a finished set re-pushes B and does reach D = 3. Allowing re-expansion is correct whenever there is no negative cycle, but it can take exponential time [erickson-8; algs4-4.4 Q&A].
- So "Dijkstra fails on negative edges" is a statement about the finish-once version. Teach it that way.

### B2. 0-1 BFS (every weight is 0 or 1)

- Use a deque. When an improvement comes over a 0-weight edge, push the vertex to the **front**. Over a 1-weight edge, push it to the **back** [cp-01bfs].
- **Invariant:** the deque only ever holds two distance values, D and D + 1, in order. Popping the front therefore does the same job as Dijkstra's extract-min, in O(1) [cp-01bfs].
- **Cost:** O(V + E). A vertex can appear twice. The older copy is stale, and processing it changes nothing.
- **When to use it:** grids where some moves are free, such as "fewest walls to break" (LC 2290, LC 1368).
- **Site lab preset:** edges 0–1 (1), 0–2 (0), 2–1 (1), 1–3 (1), 2–4 (1), 4–3 (0), 3–5 (1), 4–5 (1), source 0. Distances: 0 1 0 1 1 2. Vertex 3 first enters the back of the deque at distance 2. Later it is improved to 1 through the free edge 4–3 and jumps to the front.

### B3. Bellman–Ford (negative edges allowed)

- **Algorithm:** relax every edge, V − 1 times. Then make one more pass. If any edge still improves, a negative cycle is reachable [erickson-8; cp-bf].
- **Invariant:** after round i, `d[v]` is at most the best weight of a walk with **at most i edges** [erickson-8 Lemma 8.6]. With no negative cycle, some shortest path is simple, so it has at most V − 1 edges. Therefore V − 1 rounds are enough.
- **Early stop:** if a whole round changes nothing, stop. This helps on typical inputs but does not improve the O(V·E) worst case [cp-bf].
- **"At most k edges" needs a copy.**
  - The usual in-place version lets a value travel along several edges in one round.
  - That is harmless for plain shortest paths: it only converges faster.
  - It is a bug when the question limits the number of edges, as in LC 787. Each round must read from a copy of the previous round's array [erickson-8; mit-L12].
- **Pitfalls:**
  - With an integer "infinity" such as 10⁹, relaxing out of an unreached vertex produces garbage like 10⁹ − 1. Python's `float('inf')` does not have this problem [cp-bf].
  - Only negative cycles reachable from s are detected. To find *any* negative cycle, start with every `d = 0` [cp-bf].
- **Cost:** O(V·E) time, O(V) space.
- **Site lab preset:** the CLRS example with source s.
  - Edges in this order: s→t 6, s→y 7, t→y 8, t→x 5, t→z −4, y→x −3, y→z 9, x→t −2, z→x 7, z→s 2.
  - In-place run: round 1 gives `0 2 7 4 2`, round 2 gives `0 2 7 4 −2`, and round 3 changes nothing, so it stops early.
  - Changing x→t to −8 creates the cycle t → x → t with weight −3. The check pass then reports it.
  - The lab's "exactly 2 rounds, with copy" mode gives the best cost using at most 2 edges.

### B4. Floyd–Warshall (all pairs)

- **State:** `d_k[i][j]` is the best i → j weight using only vertices 0..k−1 as intermediate stops.
- **Recurrence:** `d_{k+1}[i][j] = min(d_k[i][j], d_k[i][k] + d_k[k][j])`. The best path either avoids k, or splits at k into two pieces that each avoid it [erickson-9; cp-fw].
- **One matrix is enough.** During phase k, row k and column k do not change, because `d[k][k] = 0`. Values only ever go down [cp-fw].
- **k must be the outermost loop.**
  - Counterexample [verified]: edges 1→3 (1), 3→4 (1), 4→2 (1), 1→2 (10).
  - In i-j-k order, `d[1][2]` is fixed at 10 before `d[1][4]` and `d[3][2]` are known.
  - In the correct k-i-j order the answer is 3 [cp-fw; erickson-9].
- **Negative cycles:** a negative entry on the diagonal at the end means a negative cycle passes through that vertex [cp-fw].
- **Cost:** Θ(V³) time, Θ(V²) space.
- **Site lab preset (own, verified):** edges 0→1 3, 1→2 2, 2→3 1, 3→0 2, 0→2 8, 3→1 7. Final matrix rows: `0 3 5 6 | 5 0 2 3 | 3 6 0 1 | 2 5 7 0`.
- **For sparse graphs with negative edges:** Johnson's algorithm runs Bellman–Ford once, reweights every edge to be non-negative, then runs Dijkstra from every vertex, for O(VE + V² log V) [mit-L14].

### B5. Shortest paths in a DAG

- Relax each vertex's outgoing edges in topological order. Every edge into v is relaxed before v is used, so one pass gives exact distances in O(V + E) [algs4-4.4; mit-L11].
- Negative weights are fine, because a DAG cannot contain a cycle.
- Negating every weight gives *longest* paths, which is the critical-path method [algs4-4.4].

### B6. Which algorithm

| Situation | Use | Time |
|---|---|---|
| unweighted, or all weights equal | BFS | O(V + E) |
| weights 0 or 1 | 0-1 BFS | O(V + E) |
| DAG, any weights (also longest path) | topological order + relaxation | O(V + E) |
| weights ≥ 0, sparse | Dijkstra with a heap | O((V + E) log V) |
| weights ≥ 0, dense | Dijkstra with an array scan | O(V²) |
| negative edges, or must detect a negative cycle | Bellman–Ford | O(V·E) |
| at most k edges | Bellman–Ford, k rounds, reading from a copy | O(k·E) |
| all pairs, small V | Floyd–Warshall | Θ(V³) |
| all pairs, sparse, negative edges | Johnson | O(VE + V² log V) |

The "V ≤ about 400" rule of thumb for Floyd–Warshall in contests is our own estimate, not from a source.

---

## Part C. Spanning trees, union-find, topological order (stop 12)

### C1. Minimum spanning trees

**Definitions.**
- A spanning tree of a connected undirected graph has exactly V − 1 edges and connects every vertex with no cycle.
- An MST is a spanning tree of least total weight [mit-6.046-L12].
- Weights may be zero or negative [algs4-4.3].
- A disconnected graph has no spanning tree. Running the algorithm anyway gives a minimum spanning *forest*.

**Cut property.**
- Split the vertices into two non-empty groups. A lightest edge crossing between them is in *some* MST. If it is strictly the lightest, it is in *every* MST [mit-6.046-L12; wiki-mst].
- Proof idea (exchange):
  1. Let e be the lightest crossing edge and T an MST that does not contain it.
  2. Adding e to T closes a cycle. That cycle must cross the cut a second time, through some edge e′.
  3. T − e′ + e is still a spanning tree, and it is no heavier, because e is a lightest crossing edge [erickson-7 Lemma 7.2].

**Cycle property.**
- An edge strictly heavier than every other edge on some cycle is in no MST.
- Proof idea:
  1. Suppose that edge is in an MST. Removing it splits the tree into two parts.
  2. The rest of the cycle reconnects the two parts through a lighter edge, giving a lighter spanning tree. Contradiction [erickson-7 Ex. 7.1].

**Uniqueness.**
- If all weights are distinct, the MST is unique [erickson-7 Lemma 7.1; algs4-4.3].
- The converse is false: repeated weights can still give a unique MST.

**An MST is not a shortest-path tree (own example, verified).**
- Triangle: s–a (3), s–b (4), a–b (2).
- MST = {a–b, s–a}, total weight 5. In it, s reaches b at cost 5.
- Shortest-path tree from s = {s–a, s–b}, total weight 7, with s → b costing 4.
- The MST minimises the *total* weight. The shortest-path tree minimises *each distance from s*.

### C2. Kruskal

**Algorithm.** Sort the edges by weight. Keep an edge if its endpoints lie in different components, and skip it otherwise [algs4-4.3; cp-kruskal-dsu].

**Why it is correct.**
- When an edge from component C is kept, every lighter edge has already been examined. Each one was either kept (so it lies inside a component) or skipped (so it closed a cycle).
- So no lighter edge crosses the cut (C, rest), and the cut property makes the kept edge safe [erickson-7 §7.5].

**Cost.**
- O(E log E) = O(E log V) for the sort.
- About O(E·α(V)) for the union-find work [algs4-4.3; mit-6.046-L12].

**Pitfalls.**
- Do not detect cycles by asking "have both endpoints been touched?". Example: edges a–b (1), c–d (2), b–c (3). When b–c arrives, both b and c have been touched, but it must be kept. Always compare `find()` results (own).
- If fewer than V − 1 edges are kept, the graph is disconnected.
- **Source erratum.** The MIT 6.046 lecture 12 notes print the Kruskal test as `Find-Set(u) = Find-Set(v)`. It should be ≠. The same notes write the cut as (C1, V∖C2), which should be (C1, V∖C1).

**Site lab preset** (stop 12's existing hand-trace graph): edges 0–1 4, 0–2 3, 1–2 1, 1–3 2, 2–3 4, 3–4 2, 4–5 6, 3–5 7.
- Kruskal keeps 1–2, 1–3, 3–4, 0–2, 4–5 and skips 0–1, 2–3, 3–5. Total 14, which matches a brute force over every spanning tree.

### C3. Prim (lazy)

**Algorithm.**
1. Grow a single tree from one vertex.
2. Keep every edge leaving the tree in a min-heap.
3. Pop the lightest edge. If both its ends are already in the tree, discard it as stale. Otherwise, add the edge and its new vertex, and push that vertex's edges [algs4-4.3; erickson-7 §7.4].

**Correctness.** The popped edge is the lightest one crossing the cut (tree, rest), so the cut property makes it safe.

**Cost.**
- Lazy version: O(E log E) time, O(E) space [algs4-4.3].
- Eager version with an indexed heap: O(E log V).
- Plain array: O(V²), best for dense graphs such as LC 1584 [mit-6.046-L12; cp-prim].

**Pitfall.** The heap key is the weight of the single edge `w(u, v)`, not the distance `d[u] + w(u, v)`. Using the distance turns it into Dijkstra.

**Prim versus Kruskal.** On the preset graph, Prim starting from 0 adds edges in the order 0–2 (3), 1–2 (1), 1–3 (2), 3–4 (2), 4–5 (6). That is the same total of 14 in a different order. Comparing the two orders is a good exam question.

### C4. Union-find (disjoint-set union)

**Structure.**
- Each set is a tree of parent pointers, and the root names the set.
- `find(x)` walks up to the root. `union(x, y)` links one root under the other [algs4-1.5].

**Optimisations.**
- **Union by size** (algs4's "weighted quick-union") or **by rank:** hang the smaller tree under the larger one.
- **Path compression:** after a `find`, point every vertex on the path straight at the root [algs4-1.5; erickson-uf].

**Why union by size keeps trees shallow.** A root of rank r has at least 2^r nodes, so no tree is taller than log₂ n [erickson-uf; algs4-1.5].

**Bounds:**

| Variant | Cost |
|---|---|
| neither optimisation | a chain can form: `find` is O(n) |
| union by size or rank only | O(log n) per `find`, Θ(m log n) for m operations |
| path compression only | amortised logarithmic [algs4-1.5; cp-dsu] |
| both | O(m·α(n)) for m operations (Tarjan 1975); α(n) ≤ 4 for any practical n; this is optimal (Fredman–Saks 1989) [erickson-uf; cp-dsu] |

**Pitfalls.**
- "Amortised" does not mean every operation is fast: a single `find` can still be slow.
- Rank is only an upper bound on height once compression has run.
- Always link the two *roots*, never x and y themselves.
- A recursive `find` in Python can hit the recursion limit; use an iterative version.

**Site lab preset** [erickson-uf convention, verified]:
- Operations: union(0,1), union(2,3), union(4,5), union(6,7), union(0,2), union(4,6), union(0,4). When sizes tie, the first argument's root becomes the root.
- Parents after the unions: `0 0 0 2 0 4 4 6`. The height is 3 = log₂ 8, so the bound is tight.
- `find(7)` follows 7 → 6 → 4 → 0, and compression gives `0 0 0 2 0 4 0 0`.
- `find(3)` then gives `0 0 0 0 0 4 0 0`.
- The lab's second preset, union(k, 0) for k = 1..7, shows a chain of height 7 when union by size is turned off.

### C5. Topological sort

**Definition.** An order of the vertices in which every edge points forward. One exists if and only if the graph has no directed cycle (it is a DAG) [algs4-4.2; erickson-6].

**Kahn's algorithm.**
1. Put every vertex with in-degree 0 into a queue.
2. Pop a vertex, output it, and lower the in-degree of each vertex it points to.
3. Push any vertex whose in-degree reaches 0.

If fewer than V vertices come out, the leftovers contain a cycle. Cost O(V + E) [algs4-4.2; wiki-topo].

**DFS method.**
- Output the vertices in reverse *finishing* order (reverse postorder).
- For an edge u → v, the vertex v always finishes before u, unless v is still on the recursion stack. That case is a back edge, which means a cycle.
- So you need three states (new, active, finished), not a single visited flag [erickson-6; algs4-4.2].

**Pitfalls.**
- Preorder is not a topological order [cp-topo].
- Start DFS from *every* unvisited vertex.
- The cp-algorithms version does not detect cycles.
- The order is rarely unique: it is unique exactly when consecutive vertices are joined by edges [wiki-topo].

**Site lab preset** (stop 12's existing trace): edges 5→2, 5→0, 4→0, 4→1, 2→3, 3→1.
- Kahn's order with ties broken by index: 4 5 2 0 3 1.
- Adding 3→5 creates the cycle 5 → 2 → 3 → 5. Only 4 then comes out, so a cycle is reported.

---

## Part D. Monotonic stacks and queues (stop 13)

### D1. The invariant and which stack to use

- A monotonic stack is an ordinary stack with one extra rule. Before pushing index i, pop every index on top that would break a fixed order. So the values from bottom to top stay sorted [usaco-stacks; cses-book].
- This solves *all nearest smaller values* [wiki-ansv].

There are two ways to read answers:
- **Previous-type answers:** scan left to right. After popping, the new top is i's answer.
- **Next-type answers:** when an index is *popped*, the current element is its answer.

| For each i, find… | Stack values (bottom → top) | Pop while `a[top] ? a[i]` | Answer read |
|---|---|---|---|
| previous smaller | strictly increasing | `>=` | top after popping |
| previous smaller-or-equal | non-decreasing | `>` | top after popping |
| previous greater | strictly decreasing | `<=` | top after popping |
| next greater | non-increasing | `<` | when popped |
| next smaller | non-decreasing | `>` | when popped |

Strict versus non-strict only matters when values repeat [cpalgo-zeromatrix; wiki-cartesian].

### D2. Why it is O(n)

- There are n pushes, one per index.
- Each pop removes something pushed earlier, so there are at most n pops.
- Each `while` loop ends with one failed comparison.
- Total work is O(n), even though a single step can pop Θ(n) items. The bound is *amortised* over the whole scan [cses-book; usaco-stacks; stanford-cs166].
- Potential argument: let Φ be the stack size. A step that pops p items costs p + 1 and changes Φ by 1 − p, so its amortised cost is 2.

### D3. Next greater element (site lab preset, verified)

- Input `a = [2, 7, 3, 5, 4, 6, 8, 1]`.
- Keep a stack of indices waiting for an answer. Pop while the top's value is less than the current value. Each popped index's answer is the current value.

| i | a[i] | popped → answer | stack (values) |
|---|---|---|---|
| 0 | 2 | — | [2] |
| 1 | 7 | 0 → 7 | [7] |
| 2 | 3 | — | [7, 3] |
| 3 | 5 | 2 → 5 | [7, 5] |
| 4 | 4 | — | [7, 5, 4] |
| 5 | 6 | 4 → 6, 3 → 6 | [7, 6] |
| 6 | 8 | 5 → 8, 1 → 8 | [8] |
| 7 | 1 | — | [8, 1] |

- Indices 6 and 7 never get popped, so their answer is −1.
- Answer: `[7, 8, 5, 6, 6, 8, −1, −1]`, from 8 pushes and 6 pops.

### D4. Largest rectangle in a histogram (LC 84)

**Why each bar's best rectangle is bounded by the nearest smaller bars.**
- An optimal rectangle is as tall as the shortest bar it covers.
- So the answer is the best of n candidates, one per bar: the widest rectangle of height h[i].
- That rectangle stretches until it meets a strictly shorter bar on each side. With L = the previous smaller index (or −1) and R = the next smaller index (or n), its width is R − L − 1 [cpalgo-zeromatrix].

**One pass.**
- Keep an increasing stack of indices, and add a height-0 sentinel at the end.
- When bar j is popped by bar i, i is j's right limit, and the new top is j's left limit.

**Preset `[2, 1, 5, 6, 2, 3]` (verified):**
- At i = 4, popping index 3 gives area 6, then popping index 2 gives area 5 × 2 = **10**.
- At the sentinel, the remaining pops give areas 3, 8 and 6.
- Best: 10.

**Duplicates.** With `>=` popping, the earlier of two equal bars is measured too narrow. The last bar of an equal run still gets the full width, so the maximum is correct. That shortcut is not safe for counting problems (D5).

### D5. Contribution counting and the tie-break (LC 907)

- a[i] is the minimum of exactly `(i − L)·(R − i)` subarrays, where L and R are its boundaries. So the sum of subarray minimums is `Σ a[i]·(i − L)·(R − i)`, computed in two stack passes.
- **Ties:** make one side strict and the other non-strict. For example, L = the previous index with a smaller value (pop `>=`) and R = the next index with a smaller-or-equal value (pop `>`). Then every subarray is credited to exactly one of its equal minimums.
- Example `[2, 2]` (true sum 6):

| Rule | Total | Why |
|---|---|---|
| strict on both sides | 8 | [2, 2] counted twice |
| non-strict on both sides | 4 | [2, 2] counted zero times |
| one strict, one non-strict (either way round) | 6 | correct |

- No fetched source covers this technique by name. It is derived from the nearest-smaller primitive and checked by brute force on 2,000 random arrays with many duplicates **(own)**.

### D6. Sliding window maximum with a monotonic deque (LC 239)

**Invariant.** The deque holds indices that are:
- in arrival order,
- inside the current window,
- with values *decreasing* from front to back.

So the front is the window maximum [usaco-sliding; cses-book].

**Why removing from the back is safe.** An index j is removed when a later index i arrives with `a[i] ≥ a[j]`. Index i stays in every future window at least as long as j would, so j can never again be the only maximum.

**Each step.**
1. Pop the front if it has left the window (`dq[0] <= i − k`). This is about *age*.
2. Pop the back while `a[back] <= a[i]`. This is about *dominance*.
3. Push i.
4. Once `i >= k − 1`, report `a[dq[0]]`.

**Cost.** Each index enters once and leaves once, so the total is O(n).

**Preset `[1, 3, −1, −3, 5, 3, 6, 7]`, k = 3 (verified):** output `[3, 3, 5, 5, 6, 7]`.
- At i = 4, index 1 leaves from the front because it has aged out.
- Then indices 3 and 2 leave from the back, because 5 dominates them.

The same deque with the comparisons flipped gives the window minimum. It reproduces the CSES Handbook example `[2, 1, 4, 5, 3, 4, 1, 2]`, k = 4 → `[1, 1, 3, 1, 1]` [cses-book].

**Other designs** [cpalgo-minstack]:
- A minimum-stack stores (value, minimum so far) pairs.
- A minimum-queue can be built from a monotonic deque, or from two minimum-stacks.

### D7. Pitfalls

1. Store **indices**, not values. Widths, distances and window age all need positions.
2. Pick strict or non-strict deliberately. "Next greater" popping on `<=` returns next greater-*or-equal*.
3. Indices left on the stack at the end have no answer. Fill in defaults, or use a sentinel.
4. Width is `R − L − 1`, with L = −1 and R = n as the defaults. In the one-pass histogram, read L from the new top *after* popping.
5. The deque front check is `dq[0] <= i − k`, done before reading the answer. Start output only at i = k − 1.

---

## What the site gained from this (v6)

| Stop | Added |
|---|---|
| 7 | Section *Weights: when edges cost different amounts*: definitions, figures for BFS-versus-lightest-path and a negative cycle, relaxation |
| 12 | Labs: Kahn's topological sort, 0-1 BFS, Bellman–Ford (in place, copy, k rounds, negative cycle), Floyd–Warshall, Kruskal and Prim, union-find forest. Figures: Dijkstra's negative-edge counterexample, the cut property, MST versus shortest-path tree. Theory: relaxation, the finish-once nuance, Floyd's loop order, union-find bounds |
| 13 | Labs: monotonic stack (next greater element, largest rectangle), sliding-window deque. Theory for the stack invariant, the O(n) argument, histogram boundaries, contribution tie-breaks, the deque rule |

---

## Sources (all fetched for this research)

**Shortest paths**
- [algs4-4.4] https://algs4.cs.princeton.edu/44sp/
- [mit-L11] https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/aa57a9785adf925bc85c1920f53755a0_MIT6_006S20_lec11.pdf
- [mit-L12] https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/2430d7903a5529451d80c17f89a41fe8_MIT6_006S20_lec12.pdf
- [mit-L13] https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/d819e7f4568aced8d5b59e03db6c7b67_MIT6_006S20_lec13.pdf
- [mit-L14] https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/7d7d5c35490f41b7b037cafbda7019ad_MIT6_006S20_lec14.pdf
- [erickson-8] https://jeffe.cs.illinois.edu/teaching/algorithms/book/08-sssp.pdf
- [erickson-9] https://jeffe.cs.illinois.edu/teaching/algorithms/book/09-apsp.pdf
- [cp-dijkstra] https://cp-algorithms.com/graph/dijkstra.html
- [cp-dijkstra-sparse] https://cp-algorithms.com/graph/dijkstra_sparse.html
- [cp-bf] https://cp-algorithms.com/graph/bellman_ford.html
- [cp-fw] https://cp-algorithms.com/graph/all-pair-shortest-path-floyd-warshall.html
- [cp-01bfs] https://cp-algorithms.com/graph/01_bfs.html

**MST, union-find, topological sort**
- [algs4-4.3] https://algs4.cs.princeton.edu/43mst/
- [algs4-1.5] https://algs4.cs.princeton.edu/15uf/
- [algs4-4.2] https://algs4.cs.princeton.edu/42digraph/
- [erickson-6] http://jeffe.cs.illinois.edu/teaching/algorithms/book/06-dfs.pdf
- [erickson-7] http://jeffe.cs.illinois.edu/teaching/algorithms/book/07-mst.pdf
- [erickson-uf] http://jeffe.cs.illinois.edu/teaching/algorithms/notes/11-unionfind.pdf
- [mit-6.046-L12] https://ocw.mit.edu/courses/6-046j-design-and-analysis-of-algorithms-spring-2015/4a7fdddff3bc419c70bb470106a1663a_MIT6_046JS15_lec12.pdf
- [cp-dsu] https://cp-algorithms.com/data_structures/disjoint_set_union.html
- [cp-kruskal-dsu] https://cp-algorithms.com/graph/mst_kruskal_with_dsu.html
- [cp-prim] https://cp-algorithms.com/graph/mst_prim.html
- [cp-topo] https://cp-algorithms.com/graph/topological-sort.html

**Monotonic structures**
- [cpalgo-minstack] https://cp-algorithms.com/data_structures/stack_queue_modification.html
- [cpalgo-zeromatrix] https://cp-algorithms.com/dynamic_programming/zero_matrix.html
- [usaco-stacks] https://usaco.guide/gold/stacks
- [usaco-sliding] https://usaco.guide/gold/sliding-window
- [cses-book] https://cses.fi/book/book.pdf (Ch. 8, "Nearest smaller elements" and "Sliding window minimum")
- [stanford-cs166] https://web.stanford.edu/class/archive/cs/cs166/cs166.1226/lectures/01/Small01.pdf

**Cross-check only:** [wiki-mst] https://en.wikipedia.org/wiki/Minimum_spanning_tree · [wiki-dsu] https://en.wikipedia.org/wiki/Disjoint-set_data_structure · [wiki-topo] https://en.wikipedia.org/wiki/Topological_sorting · [wiki-ansv] https://en.wikipedia.org/wiki/All_nearest_smaller_values · [wiki-cartesian] https://en.wikipedia.org/wiki/Cartesian_tree · https://en.wikipedia.org/wiki/Floyd%E2%80%93Warshall_algorithm

## Not verified

- The exact CLRS 3e §21.3 formula for path compression on its own. Seen only second-hand on Wikipedia, so the site says "amortised logarithmic".
- LeetCode problem numbers (fetch blocked).
- No university source names the contribution technique (D5) or gives a histogram proof (D4). Both rest on cp-algorithms' boundary argument plus brute-force checks.
- Stanford, CMU and Berkeley notes other than Stanford CS166 were not used.
