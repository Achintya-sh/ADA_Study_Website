# ADA study notebook

A multi-page study site for the Analysis and Design of Algorithms course (29 stops, a 380-problem Ladder, 8 exam tools), built from tested sources and deployed as static files on Vercel.

- `docs/context.md`  what the project is and the rules it follows
- `docs/handover.md` how to build, test and change it; open items
- `docs/roadmap.md`  where it is going

## Build

```bash
python3 build_site.py
```

This is the only build command you need. It runs `build.py` first (which assembles the single-file notebook), then splits that into the multi-page site in `dist/`. Commit the rebuilt `dist/`: Vercel serves it as is (`vercel.json`, no build step on their side).

Do **not** run `build.py` on its own as the last step: it writes the single-file notebook to `dist/index.html`, replacing the Hub homepage until `build_site.py` runs again.

Requires Python 3.10+ and Node (used to export `dist/data/*.json`).

## Test

```bash
python3 tests/tests.py && python3 tests/t2.py && python3 tests/t3.py && python3 tests/t4.py && python3 tests/t5.py && python3 tests/t6.py && python3 tests/t7.py && python3 tests/test_store.py && python3 tests/chk_site.py
```

All must pass. Optional browser checks of the single-file page need Playwright (`pip install playwright && playwright install chromium`):

```bash
python3 tests/chk.py && python3 tests/chk4.py
```

## Verify links and ratings (needs network)

```bash
python3 tools/check_links.py && python3 tools/verify_cf.py
```

Results of the last run: `docs/research/link-check-2026-12.md`.

## Preview locally

```bash
python3 -m http.server 8765 --directory dist
```

Then open http://localhost:8765. The service worker is deliberately not registered on localhost, so offline behaviour can only be checked on the deployed site.

## What is generated

Never edit these by hand; they are overwritten by every build:

- everything in `dist/`
- `src/stops/*.html` (sections extracted from the built notebook, kept for reference; edit `src/templates/`, `src/original/nb.html` or `src/js/` instead)
