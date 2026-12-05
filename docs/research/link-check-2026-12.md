# Ladder link and rating check, 2026-12-06

What was checked, how, what was fixed, and what could not be verified. Everything below was run from one machine on 2026-12-06 (the checks need network access). The tools are in `tools/` (stdlib Python only; Node is used when available to read the Ladder data).

## Summary

| Source | Rows | Result |
|---|---|---|
| CSES | 54 | 52 ok, 2 had the wrong title (fixed), 0 not found. After the fix: 54 ok. |
| LeetCode | 256 | 256 ok: every slug resolves and its question number equals the row id. 0 blocked, 0 wrong. |
| Codeforces | 64 | 64 ok: every problem exists and its title and rating match the official API. 0 fixed. |
| Vault | 6 | Original problems; nothing to check. |

Counts of the work done on `src/js/ladder.js`: 2 CSES titles corrected, 2 LeetCode difficulty labels corrected, 34 LeetCode estimates replaced by real community ratings, 0 Codeforces ratings changed.

## How each source was checked

All requests: User-Agent `ada-study-link-checker/1.0`, at most one request per second per host, 30 second timeout. TLS certificate verification stays on (the tools fall back to the operating system CA bundle when Python ships none). The JSON reports are rewritten after every request, so an interrupted run resumes where it stopped.

**Reading the Ladder.** `tools/ladder_data.py` evaluates `src/js/ladder.js` in Node (the data section, with the 102-problem LeetCode table from `src/original/nb.html` supplied as `LADDER`), exactly as the build does for `dist/data/ladder.json`. All 380 rows come out with their computed `eff` and `tier`. Without Node it falls back to a regex parser for the `L(...)`, `S(...)` and `C(...)` calls; on the 374 non-Vault rows the two readers gave identical urls, titles, ratings and estimates (checked once, by script).

**CSES (`tools/check_links.py`).** GET `https://cses.fi/problemset/task/<id>`. The page must answer 200 and its `<title>` (`CSES - <name>`) must equal the row title after case and punctuation folding. A wrong id gives a 404 page titled `CSES - 404`.

**LeetCode (`tools/check_links.py`).** LeetCode answers 403 (a Cloudflare challenge) to script requests for problem pages, and `/api/problems/algorithms/` is blocked the same way, so the pages were not fetched. The public GraphQL endpoint `https://leetcode.com/graphql` did answer: `question(titleSlug)` returns the frontend question id, title, slug and difficulty. A row is ok when the question exists, its frontend id equals the row id and the returned slug equals the slug in the URL. This confirms that the page exists and is the problem the row names. It does not open the page in a browser. If the endpoint had answered 403 the row would be recorded as `blocked`; none were.

**LeetCode ratings (`tools/check_links.py --lc-ratings`).** The `lc` ratings come from the community dataset at https://zerotrac.github.io/leetcode_problem_rating/data.json (one extra request). All 85 rated LeetCode rows that existed before this check matched the dataset exactly (rounded to an integer), which also confirms that this is the source the original ladder used. These are community ratings derived from contest results, not an official LeetCode figure.

**Codeforces (`tools/verify_cf.py`).** One request to the official API `https://codeforces.com/api/problemset.problems` (structured JSON, so the old "rating follows tags in the HTML list" mistake cannot occur). For each of the 64 rows it checks that `contestId + index` exists, that the title equals the official name, and that the row rating equals the official rating. It also stores the official tags (informational only; the Ladder's pattern text is free-form, so a tag mismatch is not an error). 20 rows carry a hand-written hint or trick; an API cannot verify those.

## Fixes made in `src/js/ladder.js`

### CSES titles (2)

| Task id | Old title | New title (as on cses.fi) | Topic |
|---|---|---|---|
| 1625 | Grid Paths | Grid Path Description | Backtracking |
| 1638 | Grid Paths | Grid Paths I | DP |

The ids were right and the keys (`cses:1625`, `cses:1638`) did not change, so saved ticks survive. Two different tasks had the same title, which is why they were easy to confuse.

### LeetCode difficulty labels (2)

The difficulty letter on an `L(...)` row sets the estimate (`e` 900, `m` 1300, `M` 1500, `h` 1750) when there is no rating. Compared with LeetCode's own difficulty, two rows were off:

| Id | Problem | LeetCode says | Old label (estimate) | New label (estimate) |
|---|---|---|---|---|
| 53 | Maximum Subarray | Medium | `e` (900) | `m` (1300) |
| 164 | Maximum Gap | Medium | `h` (1750) | `M` (1500, medium-hard; a judgement call, because the bucket trick is hard) |

Rows with a real rating are unaffected by this label. Three old-ladder rows (1971, 70, 455) are Easy but carry the default estimate 1250 from the line `est: p.r ? null : 1250`; they were not changed (see "Not fixed").

### LeetCode estimates replaced by real ratings (34)

These rows were unrated, so the Ladder showed an estimate (≈). The dataset has a real community rating for each; it is now passed as the 6th argument of `L(...)`. The effective rating follows the project rule `LC rating - 400` (a heuristic of this project, not an official conversion).

| Id | Problem | Old estimate | New LC rating | Effective (LC - 400) |
|---|---|---|---|---|
| 875 | Koko Eating Bananas | ≈1300 | 1766 | 1366 |
| 1011 | Capacity To Ship Packages Within D Days | ≈1300 | 1725 | 1325 |
| 969 | Pancake Sorting | ≈1300 | 1591 | 1191 |
| 1008 | Construct Binary Search Tree From Preorder Traversal | ≈1300 | 1563 | 1163 |
| 1382 | Balance A Binary Search Tree | ≈1300 | 1541 | 1141 |
| 1046 | Last Stone Weight | ≈900 | 1173 | 773 |
| 2406 | Divide Intervals Into Minimum Number Of Groups | ≈1300 | 1713 | 1313 |
| 767 | Reorganize String | ≈1300 | 1681 | 1281 |
| 1792 | Maximum Average Pass Ratio | ≈1300 | 1818 | 1418 |
| 901 | Online Stock Span | ≈1300 | 1709 | 1309 |
| 907 | Sum Of Subarray Minimums | ≈1500 | 1976 | 1576 |
| 862 | Shortest Subarray With Sum At Least K | ≈1750 | 2307 | 1907 |
| 2104 | Sum Of Subarray Ranges | ≈1500 | 1504 | 1104 |
| 1856 | Maximum Subarray Min Product | ≈1500 | 2051 | 1651 |
| 1593 | Split A String Into The Max Number Of Unique Substrings | ≈1500 | 1740 | 1340 |
| 1239 | Maximum Length Of A Concatenated String With Unique Characters | ≈1500 | 1720 | 1320 |
| 1514 | Path With Maximum Probability | ≈1300 | 1846 | 1446 |
| 787 | Cheapest Flights Within K Stops | ≈1500 | 1786 | 1386 |
| 1334 | Find The City With The Smallest Number Of Neighbors At A Threshold Distance | ≈1500 | 1855 | 1455 |
| 802 | Find Eventual Safe States | ≈1500 | 1962 | 1562 |
| 1584 | Min Cost To Connect All Points | ≈1500 | 1858 | 1458 |
| 1202 | Smallest String With Swaps | ≈1500 | 1855 | 1455 |
| 1976 | Number Of Ways To Arrive At Destination | ≈1500 | 2095 | 1695 |
| 2290 | Minimum Obstacle Removal To Reach Corner | ≈1750 | 2138 | 1738 |
| 1368 | Minimum Cost To Make At Least One Valid Path In A Grid | ≈1750 | 2069 | 1669 |
| 2092 | Find All People With Secret | ≈1750 | 2004 | 1604 |
| 860 | Lemonade Change | ≈900 | 1286 | 886 |
| 1857 | Largest Color Value In A Directed Graph | ≈1750 | 2313 | 1913 |
| 778 | Swim In Rising Water | ≈1500 | 2097 | 1697 |
| 1135 | Connecting Cities With Minimum Cost | ≈1500 | 1753 | 1353 |
| 1489 | Find Critical And Pseudo Critical Edges In Minimum Spanning Tree | ≈1750 | 2572 | 2172 |
| 1791 | Find Center Of Star Graph | ≈900 | 1287 | 887 |
| 997 | Find The Town Judge | ≈900 | 1202 | 802 |
| 763 | Partition Labels | ≈1300 | 1443 | 1043 |

Side effects of the new ratings: some problems move tier (18 rows move in total, counting the two label fixes), and the three-hour "Mock End Sem" papers are drawn by a seeded pick from rating bands, so the drawn questions can differ from before. A mock someone already started may show different questions; stored results are keyed by problem and are not lost.

### Codeforces (0 changes)

All 64 rows matched the official API on existence, title and rating. Nothing was edited.

## Tier counts and XP after the fixes

Computed by evaluating the final `ladder.js` (Node) and confirmed from the `dist/data/ladder.json` written by a build of the final sources in a scratch copy.

| Tier | Before | After | XP per solve |
|---|---|---|---|
| Warm-up | 51 | 55 | 1 |
| Foundation | 123 | 122 | 2 |
| Exam rung | 104 | 104 | 4 |
| Climb | 62 | 56 | 8 |
| Summit | 28 | 31 | 16 |
| Ego | 12 | 12 | 32 |
| Total problems | 380 | 380 | |
| Total XP | 2041 | 2043 | |

"Before" is the state of the sources at the start of this check (it equals the committed `dist/data/ladder.json`). Rank thresholds are fractions of the total XP, so they rescale by themselves. Note that `docs/context.md` section 4.3 still quotes older numbers (354 problems, 45/117/97/55/28/12) and needs updating.

## Not verified, not fixed

- **CSES ratings** (54 rows): CSES publishes none; all stay estimates.
- **LeetCode ratings, still estimates:** 137 of the 256 LeetCode rows (119 are rated). The dataset has no rating for 136 of them (not contest problems, or too new to be rated). One row, 994 Rotting Oranges (dataset rating 1433), comes from the original table in `src/original/nb.html`, which is outside the files this check could edit; its rating is still the default estimate 1250.
- **Easy old-ladder rows with the default 1250:** 1971, 70, 455 (LeetCode says Easy). Fixing them needs a per-row estimate in the `est: p.r ? null : 1250` line of `ladder.js` or a rating in `nb.html`.
- **Codeforces hints (20 rows):** the text of the hints and tricks cannot be verified by the API. I read each against my own understanding of the standard solution (for example 1418D, 1373D, 1833E, 723E, 732F) and found nothing wrong, but that is a reading, not a test.
- **LeetCode difficulty labels** were compared only for the rows without a rating (they alone use the label). The labels are LeetCode's own difficulty today; LeetCode can relabel a problem.
- The "late" badges on contest problems and the research claims elsewhere in the docs were not part of this check.
- The pages were not opened in a browser. For LeetCode the check is the GraphQL lookup described above, for CSES an HTTP 200 plus the page title.

## Re-run

From the repository root (Node optional):

```bash
python3 tools/verify_cf.py                          # Codeforces vs the official API (1 request, cached in the system temp folder)
python3 tools/check_links.py --only cses            # 54 CSES pages
python3 tools/check_links.py --only lc --lc-ratings # 256 LeetCode slugs by GraphQL, plus the rating comparison
python3 tools/check_links.py --lc-ratings           # everything in one go (resumes from the saved report)
```

Options: `--recheck` ignores the saved report, `--refresh` (verify_cf) refetches the API, `--limit N` stops after N requests, `--report PATH` and `--repo PATH` change the files used. Exit status is 1 if any row is not ok. Reports are written to `tools/reports/link-check.json` and `tools/reports/verify-cf.json`. A full LeetCode and CSES pass takes about six minutes because of the one-request-per-second limit.

Commands actually run for this document (all from the repository root, 2026-12-06): `python3 tools/verify_cf.py`; `python3 tools/check_links.py --only cses`; `python3 tools/check_links.py --only lc --lc-ratings`; after the fixes, `python3 tools/check_links.py --lc-ratings` (only the 2 changed CSES rows were re-requested; result 54 CSES ok, 256 LeetCode ok) and `python3 tools/verify_cf.py` (64 ok, from the cached API data). A first attempt failed on every request with `CERTIFICATE_VERIFY_FAILED` because this Python had no CA bundle; the tools now fall back to `/etc/ssl/cert.pem`, and the rerun above is the valid result.

## Tests

In a scratch copy of the final sources: `python3 build_site.py` then `tests/tests.py`, `t2.py`, `t3.py`, `t4.py`, `t5.py`, `t6.py`, `test_store.py` and `chk_site.py` all passed. The row count (380) did not change, so no test assertion was edited. The Playwright checks (`chk.py`, `chk4.py`) were not run.
