# Handover

Last updated: 2026-12-06 (v7, Focus mode). Written for whoever picks this project up next: the user in a new session, a new AI chat, or another developer.

Read `context.md` first (what the project is and the rules it follows). `roadmap.md` says where it's going. This file says **where things stand and how to work on them**. Sections 4, 5, 8 and 12 still describe the content pipeline accurately; section 13 describes the v5 site layer on top of it; sections 14 and 15 cover the v6 content and the v7 Focus mode.

---

## 1. Status at a glance

| Area | State |
|---|---|
| Notebook content (stops 0–17, bridges 0.5–10.5, Ladder, Vault, drills, mocks) | **Done** (v4 content, unchanged in v5) |
| Build pipeline | **Done**: `build.py` assembles the notebook, `build_site.py` splits it into the multi-page site; deterministic |
| Code samples | **Tested** against brute force (`tests/tests.py`, `t2`–`t5`) |
| Source control | **Done**: git repository, `dist/` committed |
| Hosting | **Done**: Vercel serves the committed `dist/` (`vercel.json`) |
| Export / Import progress | **Done** (Backup / Sync dialog, `src/js/store.js`, tested by `tests/test_store.py`) |
| Offline (PWA) | **Done**: `dist/sw.js` precaches every route (~2.3 MB); disabled on localhost |
| Focus mode and reading settings | **Done** (v7, section 15): calm layout, optional Vivid+ feedback, font/size/spacing/line length, read aloud |
| Automatic cross-device sync | **Not started** (roadmap P3) |
| Known defects | Section 7 |
| Unverified facts | Section 8 |

**One-line summary:** the study material is finished and served as a fast multi-page site with offline support and manual Export/Import; automatic sync and link/rating verification are the remaining work.

---

## 2. What is in the repository

| Path | What it is |
|---|---|
| `build_site.py` | **The build.** Runs `build.py`, then writes the multi-page site into `dist/` |
| `build.py` | Assembles the single-file notebook from `src/` (called by `build_site.py`) |
| `src/` | Sources: original notebook, templates, snippets, JS, CSS, v4 exam data |
| `src/stops/*.html` | **Generated** by `build_site.py` (sections extracted for reference). Do not edit |
| `dist/` | **Generated** build output, committed because Vercel serves it directly |
| `dist/v4-classic.html` | The whole notebook as one self-contained file (~1 MB), linked from the Hub |
| `tests/` | Test suites (section 3) |
| `docs/` | These documents plus design specs and plans under `docs/superpowers/` |
| `vercel.json` | Hosting config: serve `dist/`, never cache `sw.js` |

The original notebook the user supplied is kept as `src/original/nb.html`. The superseded `ADA_Exam_Notebook_EndSem.html` and the old source zip are no longer part of the project.

### History in one paragraph

The user's original notebook had 22 stops plus a "Contest line" (C1–C5) built for Contest 2. A second version (the EndSem file) added an "End-sem line" (E0–E4); it's superseded. Version 3 dissolved both lines into the topic stops, added stops 11–14, rebuilt the Ladder as a tiered, gamified list and added the Vault of original problems. Version 4 added stops 15–17, rebuilt Graphs II and appended exam-practice items (section 12). Version 5 turned the single file into a multi-page site (Hub, one page per stop, Ladder, exam pages) with a Workbench, search, Export/Import and offline support, deployed on Vercel (section 13).

---

## 3. Getting running (10 minutes)

**Prerequisites:** Python 3.10 or newer and Node (the build uses it to export `dist/data/*.json`). For the optional browser checks: `pip install playwright` then `playwright install chromium`.

```bash
python3 build_site.py          # the only build command; ends with "built multi-page site: ..."
python3 tests/tests.py         # ALL TESTS PASSED
python3 tests/t2.py            # vault ok
python3 tests/t3.py            # GRAPHS II TESTS PASSED
python3 tests/t4.py            # V4 CONTENT TESTS PASSED
python3 tests/t5.py            # EXAM ITEMS PASSED
python3 tests/t6.py            # V6 LAB TESTS PASSED (labs vs brute force, needs Node)
python3 tests/test_store.py    # ALL STORE TESTS PASSED
python3 tests/chk_site.py      # ALL MULTI-PAGE SITE CHECKS PASSED (Node, no browser needed)
python3 tests/chk.py           # optional, Playwright: single-file page (dist/v4-classic.html)
python3 tests/chk4.py          # optional, Playwright: every v4 interactive item
```

**Never finish with `build.py` alone**: it writes the single-file notebook to `dist/index.html`, replacing the Hub until `build_site.py` runs again.

A clean rebuild of an unchanged checkout leaves `git status` clean; that is the reproducibility check.

Preview: `python3 -m http.server 8765 --directory dist`, then open http://localhost:8765. The service worker is not registered on localhost, so test offline behaviour on the deployed site.

### Repository layout

```
ADA_Study_Website/
├── build_site.py                  the build: runs build.py, then writes the multi-page site
├── build.py                       assembles the single-file notebook (dist/index.html, then copied to v4-classic.html)
├── vercel.json                    serve dist/; sw.js never cached
├── src/
│   ├── original/nb.html           the user's original notebook (input, do not edit)
│   ├── snippets/snips.py          every code sample, in blocks marked  #@@ name
│   ├── templates/templates_a..d.html   page content, with {{code:name}} placeholders
│   ├── data/exam_v4.py            v4 exam-practice items (turned into JS by build.py)
│   ├── css/site_redesign.css      v5 site styles (appended to the notebook CSS in assets/site.css)
│   ├── js/
│   │   ├── e_widgets.js           labs, quizzes, drills
│   │   ├── ladder.js              the Ladder data and widget, three-rung mocks, SECMAP
│   │   ├── lc_mocks.js, c_extra.js   LeetCode mocks, extra items
│   │   ├── g_widgets.js           v6 labs: topo sort, 0-1 BFS, Bellman–Ford, Floyd, MST, union-find, mono stack, deque
│   │   ├── store.js               v5 storage wrapper and Export/Import (copied to dist/assets)
│   │   ├── site_shell.js          v5 shell: top bar, search, Workbench, rails, SW registration
│   │   └── focus_mode.js          v7 Focus mode, Vivid+ feedback, reading settings, read aloud (copied to dist/assets)
│   └── stops/                     GENERATED section extracts; do not edit
├── tests/                         see the commands above
├── dist/                          GENERATED, committed (section 13)
└── docs/                          context.md, handover.md, roadmap.md, superpowers/ specs and plans
```

---

## 4. How to do the common jobs

### Add a Ladder problem
1. Open `src/js/ladder.js` and find the topic's section.
2. Add one line with the right helper:
   - Codeforces: `C('1418C', 'Mortal Kombat Tower', 'dp', 'pattern text', 1500, 'optional hint')`. The **rating must be read from Codeforces**; otherwise use an estimate helper.
   - LeetCode: `L(98, 'validate-binary-search-tree', 'bst', 'pattern text', 'm')`, where the last letter is `e`, `m`, `M` or `h` (easy 900, medium 1300, medium-hard 1500, hard 1750 estimated), or pass a real rating as the 6th argument.
   - CSES: `S(1645, 'Nearest Smaller Values', 'mono', 'pattern text', 1400)`. The last number is an estimate.
   - Original Vault problem: `O('key', 'Title', 'topic', 'pattern', estimate, 'trick')` plus a matching `<div class="prob" id="v-key">` in `templates_c.html`.
3. Topic keys: `arr sort bst heap mono bt graph g2 dp greedy`. Give a hint or trick (the 7th and 8th arguments) to make the problem appear in the Vault tab.
4. Duplicates are ignored by key, so adding the same problem twice is harmless.
5. `python3 build_site.py && python3 tests/chk_site.py`.

### Add a tested code sample to a page
1. Add a block to `src/snippets/snips.py`: a line `#@@ my_name`, then self-contained code (its own imports at the top).
2. **Add a test** in `tests/tests.py` (or `t2.py`) comparing it with a brute force on random small inputs.
3. In a template, write `{{code:my_name}}` where the code should appear.
4. Build. The build fails loudly (`missing code block my_name`) if the name doesn't match.

### Edit text on a page
Edit the matching block in `src/templates/templates_*.html`. Blocks are separated by `<!--@@ name -->` lines: `ch3 ch4 ch5 ch6` (A); `ch8_head ch8_func ch10_head ch10_knap ch11_extra ch12` (B); `ch13 ch14 ladder` (C). Content for stops 0–2 and 7–10 that came from the original notebook lives in `src/original/nb.html`; the build pulls the old contest-line bodies (`c2`, `c3`, `c4`) from there.

### Add a quiz question
Append to `QUIZ.<key>` in `ladder.js` or `e_widgets.js`: `{ q, o: [4 options], a: indexOfCorrect, why }`. Quiz keys and their stops are listed in `context.md` §5.3. Register a new key's readable name in `TOPIC_NAMES` and, if it is not a plain `sN` key, in `SECMAP`, so the mock exam's "weak topic" link works.

### Add a lab (interactive widget)
Write `function wMyLab(b) { … }` using the helpers `h()`, `sv()`, `btn()`, `Stepper()`, and register it: `Object.assign(WIDGETS, { mylab: wMyLab })`. Place `<div class="lab" data-w="mylab" data-title="…"></div>` in a template.

### Add a whole new stop
Copy `head(...)` usage in `build.py` (see `ch11`–`ch14`), add the new template block, add it to `new_block` in the right DOM position, set its `data-group` to one of `found trees bt graph dp ladder exam`, and make its id match `ch<number>` so progress counting includes it.

### Change tiers, XP or ranks
`TIERS`, `RANKS` and the thresholds are near the end of the data section in `ladder.js`. Ranks use fractions of the total available XP, so adding problems rescales them automatically.

---

## 5. Gotchas learned the hard way

**Build and structure**
- `inject()` in `build.py` asserts that each stop's own quiz marker (`<div class="quiz" data-quiz="s3"></div>` and so on) appears exactly once in the original. Changing that markup breaks the build, by design.
- The build removes the sections `c1…c5` from the original by position and recovers `c2`, `c3`, `c4` bodies by regex. Don't reorder or rename those sections in `nb.html`.
- Internal links of the form `#c1…#c5`, `#e0…#e4` are rewritten by `build.py` using a map; a new link to a removed id would be a dead link. `chk.py` lists dead links.
- Python code in HTML must not contain the text `</script>`.

**Storage**
- Don't rename or reshape the `ada-*` keys (see `context.md` §5.4): they hold the user's progress.
- Unticking a problem **deletes** its key. A future sync layer must use tombstones (see `roadmap.md` §5).

**Facts**
- When reading Codeforces problem lists, the **rating follows the tags**: the order is id, name, tags, rating, solved-count. Reading it as "rating then name" attributes a neighbour's rating to the wrong problem. This happened once during the build and was caught.
- Python 3.10 features appear in a few samples (`int.bit_count`, `itertools.pairwise`, `bisect` with `key`); they're marked in the text where it matters.

**Tooling**
- Headless screenshots can hang if the page uses smooth scrolling. Inject `html{scroll-behavior:auto!important}` before capturing.
- A sandbox with no outside network cannot reach Codeforces, so rating checks must be run on a machine that can (the roadmap's `verify_cf.py`).
- `build_site.py` patches the notebook runtime by exact string replacement (`patch_runtime_scripts`). If a patched line in `src/` changes, the replacement silently stops applying; `tests/chk_site.py` covers the important ones.
- On multi-page routes, sections that are not on screen are **empty skeletons** (`make_offstage_stub`): only the `<section>` tag and the element ids in `REQUIRED_OFFSTAGE_IDS` survive. If a runtime script starts reading something new from another stop's DOM, it will find nothing; add the id to `REQUIRED_OFFSTAGE_IDS` or read the data from JS instead.
- The sidebar's full-text search over other stops uses `dist/assets/search-text.js`, generated from the section HTML, not the live DOM.

---

## 6. Prioritised open items

**P1**
1. ~~**Verification scripts**~~ DONE in v8 (`tools/check_links.py`, `tools/verify_cf.py`, results in `docs/research/link-check-2026-12.md`). Original note: **Verification scripts**: `verify_cf.py`, `check_links.py`, `verify_lc_ratings.py` (roadmap Phase 2). About 180 LeetCode/CSES links were typed from memory (section 8). Run them on a machine with network access and fix whatever they find.
2. ~~**CI**~~ DONE in v8 (`.github/workflows/ci.yml`, not yet run on GitHub). Original note: **CI**: run the test commands from section 3 on every push (GitHub Actions), so a broken build never reaches Vercel.
3. **Decide whether Newton School assignment links** (in the original notebook content) should be on a public URL.

**P2**
4. Automatic sync between devices (roadmap Phase 3). Export/Import already covers manual transfer.
5. Self-host fonts so offline mode keeps the real typefaces (defect 2).
6. Next-layer topic pages (SCC, bridges, LCA, tree DP, digit DP, matrix exponentiation) if the user asks for them.

Done since v4: git repository, hosting (Vercel), Export/Import, PWA/offline, Ladder data exported to JSON, one page per stop, EndSem file removed, stop-number collision and hero-map dots fixed.

---

## 7. Known defects

| # | Defect | Severity |
|---|---|---|
| 1 | Progress syncs between devices only by manual Export/Import | the reason for roadmap P3 |
| 2 | Fonts load from Google; offline falls back to system fonts | minor |
| 3 | Offline mode cannot be tested locally (service worker is skipped on localhost by design) | minor |

---

## 8. What is and isn't verified

**Verified**
- Every code sample: tested against brute force or known answers.
- Vault solutions: tested against their brute forces (Chakravyuh Reversed over every possible graph for n ≤ 5; Frozen Middle over every permutation for n ≤ 6 and every k).
- Every route (Hub, Ladder, 29 stops, 8 exam pages) loads with no script errors, builds the full sidebar, and mounts its code blocks, labs and quizzes (browser check, 2026-12-05).
- Codeforces ratings: each was read from a Codeforces problem list.
- Focus mode (v7): `tests/chk_site.py` [FOC-1]–[FOC-10] check the wiring on every route, WCAG AA contrast (≥ 4.5:1) of every Focus palette pair as declared in `site.css`, and `ADAFocus.sanitize()` in Node.

**Not verified**
- Links were checked on 2026-12-06 (all 54 CSES, 256 LeetCode, 64 Codeforces; details and limits in `docs/research/link-check-2026-12.md`). LeetCode was checked through its GraphQL endpoint, not by opening pages.
- Ratings for those problems are **estimates** (shown with ≈).
- About 20 Codeforces hints came from memory of the standard solutions.
- The "late" labels on contest problems rest on the reading of the orange 2x badge.
- Offline behaviour on the deployed site after the v5-4 cache change (and the v7 bump to `ada-atlas-v7`).
- Focus mode with a screen reader, on phones, or in every browser; read-aloud voices differ by browser and operating system.
- The research behind Focus mode (`docs/research/focus-mode.md`) is summarised from the papers; nothing in it was re-tested on this site's users.

If you deliver changes, say plainly which of these categories each new fact falls into.

---

## 9. Decisions waiting for the user

1. Sync: just the user (Worker and a token) or others too (Supabase and login).
2. Repository and site visibility (public URL vs private), including the Newton links (§6 item 3).
3. Domain: the free Vercel subdomain, or paid.
4. Which Phase 5 features are worth building.

---

## 10. Ready-to-paste starter prompt for a new AI chat

> I'm continuing a project in this repository. Read `docs/context.md`, `docs/handover.md` and `docs/roadmap.md` first, then run `python3 build_site.py` and the test commands in handover §3 to confirm the project builds and the tests pass; tell me what you see.
>
> Follow the working preferences in `context.md` §3 (plan first and ask me questions before anything large; be honest about what you verified and what you didn't; never put an unverified Codeforces rating on the Ladder). Don't edit anything in `dist/` or `src/stops/` by hand. Don't commit; I commit myself.
>
> Today I want to work on: **[choose from handover §6]**.

---

## 11. Before you hand work back

- [ ] `python3 build_site.py` and every test command in section 3 are clean.
- [ ] `dist/` was rebuilt, not hand-edited; a rebuild of the result leaves `git status` unchanged.
- [ ] New code samples have tests; new Codeforces ratings were read from Codeforces; estimates are marked ≈.
- [ ] Storage keys unchanged, or a migration written.
- [ ] Docs updated if the build, layout or status changed.
- [ ] The final message states what changed, what was checked, and what wasn't.

---

## 12. What v4 changed (2026-11-04)

**New and rebuilt content**
- **Stop 12 Graphs II** rebuilt: topological sort (Kahn and iterative DFS), DAG DP, LC 207/210/329/1857, Dijkstra with the stale-entry proof and why negatives break it, minimise-the-maximum (LC 1631/778/1514), Bellman–Ford (why V − 1 rounds; at most k edges, LC 787), Floyd–Warshall (LC 1334), MST in full (cut and cycle properties, Kruskal, Prim, LC 1584/684/1135/1489), a decision page, and four hand-trace exercises.
- **Stop 11** gains two written-out exchange arguments, the standard counterexamples and tested LC 621/763/55/45/452 code. **Stop 10** gains three memo → table → one-row conversions (LCS, edit distance, LC 97) and drills.
- **New stops:** 15 Bridges (tree DP, DAG DP, binary search + check, union-find extras, two heaps, trie), 16 Contest readiness (constraints, Python pitfalls, 13-template sheet, explain-it-aloud, a 3-hour LeetCode mock with answers, syllabus map), 17 Appendix (merge sort, amortised analysis, hashing, what comes next).
- **Practice items appended** (never inserted, so saved ids stay valid): 26 mock extras, quiz questions for stops 11, 12, 15, 16, 17, 7 fill-ins, 8 bug hunts, 4 ordering puzzles. Source of truth: `src/data/exam_v4.py`, turned into JSON by `build.py`.
- **Ladder:** 26 new LeetCode problems (380 rows). **Mocks:** nine three-problem LeetCode mocks (`src/js/lc_mocks.js`, storage key `ada-mock-lc`).
- **Defects 1–3 fixed:** exam-prep stops relabelled X1–X8, hero map second row for stops 11–17, quick review checked on the new stops.

**New files:** `src/templates/templates_d.html`, `src/js/c_extra.js`, `src/js/lc_mocks.js`, `src/data/exam_v4.py`, `tests/t3.py` (Graphs II), `t4.py` (all other new code), `t5.py` (exam items run for real), `chk4.py` (browser test of every new interactive item).

**Release routine (v4; superseded by section 3):** `python build.py`, then `tests/tests.py`, `t2.py`, `t3.py`, `t4.py`, `t5.py` (all must pass), then `python tests/chk.py` and `python tests/chk4.py` (browser).

**Not verified in v4**
- The new LeetCode slugs and Easy/Medium/Hard labels were typed from memory and never opened; Ladder ratings for them are estimates (shown with ≈).
- No new interactive labs were built (stop 12 reuses the Dijkstra lab).
- End-sem format: `context.md` §1 records a teacher note (unseen Codeforces 1400/1500/1600); the user later said the end-sem is LeetCode-style. v4 supports both: the Codeforces rungs (Exam M1–M6) and the LeetCode mocks.
- `heapq`, `collections` and `bisect` are allowed in the end-sem (user, 2026-11-04); individual problems can still forbid them (Contest 1 Q3 did).


---

## 13. What v5 changed (2026-11 to 2026-12)

**The site layer.** `build_site.py` takes the single-file notebook from `build.py` and writes:

| Output | What it is |
|---|---|
| `dist/index.html`, `dist/hub.html` | Command Hub (overview, resume, progress) |
| `dist/ladder.html` | The Ladder and Vault |
| `dist/stops/<id>.html` | One page per stop (`ch0`–`ch17`, bridges `b0`–`b10`) |
| `dist/exam/<id>.html` | Mock, drills, bugs, order, mistakes, practice, cards, cheat sheet |
| `dist/v4-classic.html` | The whole notebook as one file |
| `dist/assets/site.css` | Notebook CSS + `src/css/site_redesign.css` |
| `dist/assets/runtime-1..7.js` | The notebook's runtime scripts, shared by every page (were inline per page until 2026-12-05) |
| `dist/assets/search-text.js` | Lower-cased text of every section, for sidebar search across stops; loaded async |
| `dist/assets/store.js`, `site_shell.js` | Copied from `src/js/` |
| `dist/data/*.json` | Ladder, quizzes, drills exported as JSON (export artefacts; no page reads them) |
| `dist/sw.js`, `dist/manifest.json` | PWA: precaches every route; cache name bumps when the asset list changes |

**How a route page works.** Every page carries the notebook shell. The active section goes in `#activeStopStage`; every other section is an empty skeleton in the hidden `#adaOffstagePool`, so the original scripts (sidebar, progress, map dots, exam tools) find what they expect. Pages are 24–68 KB; the first visit also downloads the shared assets (~1 MB uncompressed, cached afterwards).

**Features added:** Command Hub, per-stop pages with pager, Workbench split view (code/labs/quiz tabs), resizable and collapsible sidebars, command search over stops and Ladder, light/dark theme, Export/Import with merge, offline support, Vercel deployment.

---

## 14. What v6 changed (2026-12-05)

Researched content for weighted graphs and monotonic structures. Research notes with citations (Princeton *Algorithms*, MIT 6.006/6.046, Erickson, cp-algorithms, CSES Handbook, USACO Guide, Stanford CS166) are in `docs/research/content.md`.

- **Stop 7:** new section *Weights: when edges cost different amounts* (template block `ch7_weights` in `templates_b.html`, injected before the stop's quiz by `build.py`): path weight, δ, why BFS fails, negative cycles, relaxation, three SVG figures.
- **Stop 12:** six new labs (`topo`, `zobfs`, `bford`, `floyd`, `mst`, `dsu`), three figures (Dijkstra negative-edge counterexample, cut property, MST vs shortest-path tree), and theory on 0-1 BFS, the Bellman–Ford check pass, Floyd's loop order, Prim vs Dijkstra and union-find bounds.
- **Stop 13:** labs `mono` (next greater, largest rectangle) and `slidewin`; theory for the stack invariant table, the amortised O(n) argument, histogram boundaries, the contribution tie-break and the deque rule.
- **Code:** labs live in `src/js/g_widgets.js`. Each lab's algorithm is a pure frame function on `window.ADA_LAB_ALGOS`, tested against brute force by `tests/t6.py`.
- **Not verified:** LeetCode problem numbers cited in the research (LeetCode blocks fetching); the exact CLRS formula for path compression alone (the site says "amortised logarithmic").

**Navigation feel (same release).** Reported: clicking a stop "sometimes doesn't open", pages "just jump", no feedback.
- *Route map nodes missed clicks.* SVG links only hit-test painted shapes, and the dots rendered 7–12 px wide. Each node now has a transparent `rect.hit` (runtime in `nb.html`); `paintProgress` paints only `circle[data-id]` so the hit area stays invisible.
- *Clicks looked stuck.* Every stop is a separate page, so a click waits on the network with nothing on screen. `site_shell.js` now shows a progress bar under the top bar and a pulsing pending link the moment a click registers (`beginNavFeedback`), prefetches internal pages on hover/touch/focus, and clears the state on `pageshow` (back/forward cache) or after 12 s.
- *Slow networks.* `sw.js` is still network first, but serves the cached copy after `NAV_TIMEOUT_MS` (3.5 s) instead of waiting indefinitely, and falls back to the Hub only for page navigations (it used to return `hub.html` for failed scripts too). Cache is now `ada-atlas-v6-1`.
- *Jumps.* Cross-page view transitions (`@view-transition` in `site_redesign.css`; Chrome/Edge 126+, Safari 18.2+, others unchanged); the top bar and Study map keep still while the page fades. The Study map keeps its scroll position between pages (`prepareStudyMapRail`, called from the inline route script before first paint) instead of re-centring every time. In-page jumps flash the heading you land on (`:target`).
- Gotcha: anything with a `view-transition-name` (the top bar) paints above page-level fixed layers, so the progress bar lives inside `#siteTopBar`. Chrome DevTools viewport emulation suppresses cross-document view transitions; test at the window's real size.

---

## 15. What v7 changed (2026-12-06)

**Focus mode and reading settings.** A ◎ Focus button in the top bar (or the **F** key) opens a small panel. Research notes, with sources, are in `docs/research/focus-mode.md`.

- **Focus mode (on/off).** Hides the Study map, the right sidebar, the resizers and most top-bar buttons (only Focus, the streak chip and the theme button stay), narrows the text column to 860 px and switches to a quieter canvas palette in light and dark. The inline "Mark understood" button and the stop pager stay. Workbench mode is left alone.
- **Feedback: Calm or Vivid+.** Calm also mutes the chapter and good/bad colours. Vivid+ keeps the normal colours and adds sparks, a streak chip (×N), short toasts and optional sound, but only on the reader's own actions and only while Focus mode is on. The step progress track under steppers shows in both.
- **Reading settings (with or without Focus mode).** Font (Atkinson Hyperlegible, Lexend, IBM Plex Sans, system), text size (17/18/20/22 px), wider letter and word spacing, shorter lines (64 characters), a line focus band that follows the mouse, and read aloud with four speeds.

**Files**
| File | What changed |
|---|---|
| `src/js/focus_mode.js` | New. Panel, state, Vivid+ engine, step tracks, line focus band, read aloud, keyboard shortcut. Copied to `dist/assets/focus_mode.js`; loaded on every route right after `site_shell.js`. Public API: `window.ADAFocus` (`getState`, `setState`, `toggle`, `reward`, `miss`, `sanitize`) |
| `src/css/site_redesign.css` | Focus palettes, declutter rules, reading-setting rules, feedback styles, panel styles, reduced-motion override |
| `build_site.py` | `#fmStreak` and `#focusBtn` in the top bar; `FOCUS_PREPAINT_SCRIPT` in `<head>`; copies `focus_mode.js`; script tag; SW asset list and cache name |
| `tests/chk_site.py` | Checks [FOC-1]–[FOC-10] |

**Storage** (see `context.md` §5.4). `localStorage` `ada-focus` holds `{on, accent, sound, motion, font, size, spacing, measure, lineFocus, rate}`; every missing or invalid field falls back to its default (`ADAFocus.sanitize`). It is a per-device preference and is not part of Export/Import. The streak lives in `sessionStorage` `ada-fm-streak`, so it survives page changes but not a closed tab.

**`<html>` attributes.** `data-focus="1"` (only when on), `data-focus-accent="calm|vivid"` (always), `data-read-font`, `data-read-size`, `data-read-spacing="wide"`, `data-read-measure="64"`, `data-fm-motion="reduce"` (each absent at its default). `FOCUS_PREPAINT_SCRIPT` sets them from `ada-focus` before `site.css` paints, so a page never flashes the full layout before collapsing; `focus_mode.js` keeps them in sync afterwards. CSS keys everything off these attributes.

**How it hooks into the runtime.** The notebook runtime (`nb.html`, `e_widgets.js`, `g_widgets.js`, `ladder.js`) is not modified. `focus_mode.js` listens instead:
- quiz answers: a document click listener reads the classes the runtime sets on `button.opt` (`ok` / `no`) and celebrates a finished `.quiz` or `#drill` once;
- labs: a `MutationObserver` watches `.cap` elements turning `cap good`, and only rewards when the reader touched that lab in the last 2 s;
- steppers: a thin `.fm-steptrack` is inserted after each `div.stp`, and its `span.pos` text ("Step i / n") is observed;
- "Got it" in the flashcards, `.done-btn` turning `on`, and Ladder ticks (capture-phase `change` plus the `ada-ladder-change` event).

These are delegated or observed rather than attached per element because labs are built after load, cloned into the Workbench dock, and rebuilt on reset; a per-element listener would miss them or fire twice.

**Also in this release**
- **"IBM Plex Mono" removed.** The site asked for it in four CSS rules, one inline style in `site_shell.js` and the import textarea in `build_site.py`, but never loaded it, so those spots fell back to the system monospace. They now use `var(--f-mono)` (JetBrains Mono, which is loaded).
- **Service worker cache** bumped to `ada-atlas-v7`, with `./assets/focus_mode.js` precached.

**How to test it**
1. `python3 build_site.py && python3 tests/chk_site.py` (needs Node for [FOC-10]; without Node that one check is skipped with a note).
2. `python3 -m http.server 8765 --directory dist`, open a stop with a quiz, a lab and a stepper (Stop 12 has all three). Press **F**: the sidebars go and the palette calms. Open the panel, pick Vivid+, answer a quiz question, step a walkthrough to the end, mark the stop understood. Switch to Calm: the same actions should be quiet.
3. Try each reading setting with Focus mode off; reload to confirm nothing flashes. Try "Reduce motion" and the system reduced-motion setting: no sparks or shakes, only a brief ring.
4. Click "Read this page aloud": each block highlights as it is read; Pause, Resume and Stop work.

**Gotchas**
- `focus_mode.js` relies on runtime details: the `ok` / `no` classes on `.q .opt`, `.cap` becoming `cap good` / `cap bad`, `.done-btn` gaining `on`, the exact "Step i / n" text in `.stp span.pos`, a flashcard button whose text is exactly "Got it", and `ada-ladder-change` being dispatched synchronously inside the checkbox change handler. Renaming any of these silently switches the matching effect off; nothing else breaks.
- Reduced motion: the effects check both the panel's "Reduce motion" switch (`data-fm-motion="reduce"`) and the system `prefers-reduced-motion` setting. With either one, nothing moves.
- Read aloud uses the browser's `speechSynthesis`. Where it is missing the button and speed menu are hidden and a note says so. Voices differ by browser and operating system.
- Lexend and IBM Plex Sans load from Google Fonts **only when chosen** (`<link id="fmFontLink">`); they are not precached (the service worker only keeps a copy after one online use), so offline they can fall back to the next font in the stack, like the other Google fonts (defect 2).
- Do not change `--c1`…`--c5`, `--accent` or `--cur` in the Focus palettes: lab legends name those colours.
- The Focus palette colours are checked for contrast by [FOC-6], which reads them out of `site.css`. If you change a palette colour, rerun `chk_site.py`.

---

## 16. What v8 changed (2026-12-06)

**Sandbox (`dist/sandbox.html`, source `src/sandbox/sandbox.html`).** Monaco 0.52.2 and Pyodide 0.26.4 from jsDelivr; code runs in a Web Worker in the browser. Linked from every CSES row on the Ladder ("▶ Code here"). Storage keys are in `context.md` §5.4; code, tests and notes are now part of Export/Import (`data['ada-sbx']`, optional, newest-wins by `at`, ids must be 1–8 digits, size caps on import). A run with no expected output shows a neutral "ran" summary, an unknown `#id` shows a notice, and a failed Pyodide load or a crashed worker is reported with a Retry instead of hanging.

**Build.** `replace_once()` / `sub_first()` in `build_site.py` and `build.py` make every exact-string patch fail the build, naming the patch, when it matches the wrong number of times (this replaces the old "silently stops applying" gotcha). One dead rewrite in `build.py` (`#c1…#c5` links) matched nothing on every build and was replaced by a loud error. `build_sandbox()` raises if its parsed problem ids differ from the `cses:` rows in `ladder.json`.

**Pages.** Runtime scripts load with `defer` (inline route logic moved to `assets/route_init.js`); on localhost this gave no measurable speed-up (about 100 ms either way), so treat it as unproven. Added meta description, theme-color, favicon (`assets/icon.svg`), PNG and maskable icons plus apple-touch-icon (generated by `tools/make_icons.py` into `src/assets_static/`), Open Graph title/description, a skip link, and accessible names on the top-bar buttons. Product name is "GOD OF ADA" in titles, manifest and hub.

**Offline.** `sw.js` cache is `ada-atlas-v8`; it precaches `sandbox.html` and the icons, and caches `cdn.jsdelivr.net` GETs cache-first in a separate `ada-cdn-v1` cache that the activate cleanup keeps. **Not tested in a real browser** (the service worker is not registered on localhost); in particular unknown is whether the sandbox's blob-URL worker is controlled by the service worker, which Pyodide offline needs.

**Touch and layout (CSS only).** Sub-24 px targets (excluding inline text links) went from 1128 to 0 at 375 px and 768 px across all 39 routes; the narrow top bar no longer overlaps (the Hub button is hidden at 540 px and below because the brand mark links to the Hub). Still small: Ladder tick boxes and `.ada-resizer` handles on desktop, bare stop-number links in a few tables, and 16 px SVG graph nodes on stop 4.5.

**Ladder data.** CSES titles for tasks 1625 and 1638 fixed (keys unchanged). Two LeetCode difficulty labels fixed (53, 164). 34 estimated LeetCode ratings replaced by community ratings (zerotrac dataset), which moved 18 problems between tiers: new tier counts 55 / 122 / 104 / 56 / 31 / 12, 380 problems, 2043 XP (was 51/123/104/62/28/12, 2041). The seeded End Sem mock papers draw by rating band, so a paper's questions may differ from before; this was not diffed. `tools/reports/*.json` are generated outputs.

**Tests.** `chk_site.py` gained sandbox, service-worker (evaluated in Node with mocks) and icon checks; `test_store.py` gained sandbox round-trip, old-file and malformed-data cases.

**Study features.** `src/js/srs.js` (pure functions, injected inside the `c_extra` script block by `build.py`, tested by `tests/srs_test.js` via `tests/t7.py`) schedules the My mistakes deck (Leitner boxes, rules in `context.md` §5.4; `store.js` keeps `box`/`due` through Export/Import with the same validation). The mistakes page shows "N due today, M later" and its button practises only due items. The Hub has a "Today's 10 minutes" card (`renderTodayCard` in `site_shell.js`): up to 3 quiz questions from topics you have missed (or the stop quizzes for a new user), due mistakes, and one unsolved Exam-rung Ladder problem, chosen deterministically per local day; answering there updates the deck. Verified in the browser with seeded and empty storage; the schedule rules and the Today selection are unit-tested in Node.

**Also fixed:** `ladder.html#v-…` deep links now scroll to the Vault entry (the target is built after the browser's own fragment scroll; `site_shell.js` retries after load).

**Not done (decided 2026-12-06):** self-hosted fonts; Subresource Integrity for Monaco and Pyodide (they load many sub-files dynamically, so the two entry scripts alone would give little protection); Subresource Integrity hashes for Monaco and Pyodide; Playwright checks (`chk.py`, `chk4.py`) were not run. Open items from the agents: LeetCode row 994 (Rotting Oranges, dataset rating 1433) is defined in `nb.html` and keeps the default estimate, as do 1971, 70 and 455 (Easy problems at the default 1250).

