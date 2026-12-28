# Puzzles: the rated pool, a puzzle rating, theme packs

Status: plan only, 27 Dec 2026, for Derviş's review (no app code yet, nothing downloaded beyond the licence page). Companion: [MARCH_PLAN.md](MARCH_PLAN.md), whose stops draw on this pool. What stays as it is: the Daily Puzzle and the Seven Lamps ([design/PUZZLES_RANKS.md](design/PUZZLES_RANKS.md) §2).

## 1. Source and licence (checked 27 Dec 2026)

**Source:** the Lichess open database, puzzles section: <https://database.lichess.org/#puzzles>. The file is `lichess_db_puzzle.csv.zst` (<https://database.lichess.org/lichess_db_puzzle.csv.zst>).

- 311,006,374 bytes, zstd-compressed (HTTP Content-Length, 27 Dec 2026).
- 6,217,718 puzzles; the page says "This file was last updated on 2026-12-24."

**Licence, quoted exactly from the page** (<https://database.lichess.org/>):

> Database exports are released under the Creative Commons CC0 license.
> Use them for research, commercial purpose, publication, anything you like. You can download, modify and redistribute them, without asking for permission.

CC0 is a public-domain dedication, so we can ship a curated subset inside the app, change it and sell nothing differently. No attribution is required. We credit the source anyway (§8).

**Format** (from the same page): `PuzzleId,FEN,Moves,Rating,RatingDeviation,Popularity,NbPlays,Themes,GameUrl,OpeningTags,DailyDate`.

- `Moves` is UCI.
- `FEN` is the position *before the opponent's move*: the player sees the position after the first move, and the second move starts the solution.
- Every player move of a solution is an "only move", except mate in one, where any mate counts.
- `Popularity` runs from −100 to 100.
- Ratings come from Glicko-2 games between solvers and the puzzle.

**What we do not take:**

- `GameUrl`: it links to a game with player names, and we keep no third-party usernames.
- `DailyDate`.
- Lichess's theme descriptions: they live in Lichess's own source files, not in the CC0 export, so we write our own names and one-line explanations.

The tags themselves (e.g. `fork`, `mateIn2`) are part of the CC0 data.

**If the licence ever changed**, the fallback is to generate our own puzzles from public-domain master games (pre-1931 PGNs) with Stockfish 19. Scan each game for a position where the best move beats the second best by ≥ 2 pawns, or mates, and the line is short; tag it with our own rules; rate it by a first solving period. This is slower and gives fewer low-rated puzzles, so it is a plan B, not plan A.

## 2. Selection: about 4,000 puzzles

A build script (`scripts/pool-build.mjs`, run on a dev machine, never in the app) streams the file through `zstd -dc` once and keeps a row only if all of these hold:

- **Quality:** `Popularity ≥ 80`, `NbPlays ≥ 300`, `RatingDeviation ≤ 90` (the rating is settled).
- **Short:** at most 3 player moves (`Moves` ≤ 6 UCI moves after the opponent's first). Drop the `long` and `veryLong` tags, except mates in 3.
- **Clean:** it replays legally in chess.js; no underpromotion in the solution (Tiro players shouldn't meet it by accident; a later "Promotion" pack may add them); not a duplicate FEN.
- **Spread:** a fixed quota per rating band and theme, chosen by highest popularity within each cell, so no single opening dominates. The quota is capped per `OpeningTags` value.

**Rating bands** (named after the rank ladder; puzzle ratings are Lichess's):

| Band | Name | Puzzle rating | Count |
|---|---|---|---|
| 1 | Tiro | 400–799 | 600 |
| 2 | Miles | 800–1199 | 900 |
| 3 | Optio | 1200–1599 | 900 |
| 4 | Centurio | 1600–1999 | 800 |
| 5 | Tribunus | 2000–2399 | 500 |
| 6 | Legatus | 2400+ | 300 |

**Theme packs** (each puzzle gets one primary pack from its tags, first match in this order; packs open as the march reaches them):

1. `mateIn1`
2. `mateIn2`
3. `mateIn3`
4. `backRankMate`
5. `smotheredMate`
6. `anastasiaMate` / `arabianMate` (one "Mating nets" pack)
7. `fork`
8. `pin`
9. `skewer`
10. `discoveredAttack`
11. `doubleCheck`
12. `hangingPiece`
13. `trappedPiece`
14. `capturingDefender`
15. `deflection`
16. `attraction`
17. `clearance`
18. `interference`
19. `intermezzo`
20. `defensiveMove`
21. `sacrifice`
22. `pawnEndgame`
23. `rookEndgame`
24. `queenEndgame`
25. other endgames as `endgame`

There are at least 40 per pack in each band where the theme exists (no smothered mates at 400 is fine).

**Our own check on top:** for bands 1–3 (the march uses them most), re-verify the first player move with Stockfish 19 lite (multipv 2, ~0.3 s). It must be best by a clear margin, or mate. Drop the few that disagree.

## 3. Storage and size budget

**Row format** (compact JSON arrays, no keys):

```
["00sHx", "q3k1nr/1pp1nQpp/3p4/1P2p3/4P3/B1PP1b2/B5PP/5K2 b k - 0 17", "e8d7 a2e6 d7d8 f7f8", 1760, 12]
  id       FEN as in the source (before the opponent's move)                moves               rating  pack
```

About 100–110 bytes a row raw.

**Files** (versioned paths, so they can be cached forever):

- `public/puzzles/v1/band-1.json` … `band-6.json`: 300–900 rows each, about 30–95 KB raw, 10–30 KB gzipped.
- `public/puzzles/v1/index.json`: pack names, counts per band × pack, and the pool version (≤ 5 KB).

Total ≈ 440 KB raw, ≈ 140 KB gzipped (budget: ≤ 600 KB raw, ≤ 200 KB gzipped). It is not in the main bundle.

**Loading:**

- Puzzles fetches the index and only the player's band (plus the next band up once the rating comes within 100 points of it).
- The march fetches the band its stop names.
- Nothing pool-related loads on Home.

## 4. The puzzle rating

A Glicko-lite, kept on the device and in the cloud save (`legio.puzzleRating`).

**State.** Player rating `r` (start 800) and deviation `RD` (start 350, floor 60, it drifts back up 10 a week when idle, capped at 350). The puzzle has a fixed rating `R` and a fixed `RD_p` from the source.

**Update after each rated puzzle** (Glicko-1, one game per period). `q = ln 10 / 400`, the score `s` is from the table below.

- `g = 1 / sqrt(1 + 3 q² RD_p² / π²)`
- `E = 1 / (1 + 10^(−g (r − R) / 400))`
- `d² = 1 / (q² g² E (1 − E))`
- `r' = r + q / (1/RD² + 1/d²) · g · (s − E)`
- `RD' = sqrt(1 / (1/RD² + 1/d²))`, kept within the floor and cap above.

**Score `s`:**

| Result | s |
|---|---|
| Solved without a hint | 1 |
| Solved with a hint | 0.5 |
| Wrong move, or "Show the answer" | 0 |

Only the first attempt at a puzzle is rated; replays are free practice.

**Choosing the next puzzle.** Target a solve chance of about 65%, i.e. a puzzle rated about `r − 100`, random within ±150. Prefer unseen puzzles and the chosen pack, if any. The player can nudge this: Easier −200, Harder +200.

**Display:**

- "Puzzle rating 1180" with the band name ("Miles").
- While `RD > 110`, a provisional mark: "1180?".
- A small sparkline of the last 30 results.

The rating never affects XP or ranks, which stay XP-only. Proposed XP for pool puzzles (new): 5 XP per first solve, at most 15 XP a day from training, so the lamps and the march stay the main XP sources.

## 5. Screens (Puzzles tab)

1. **Daily Puzzle + Seven Lamps:** unchanged, first on the screen.
2. **Rated training:** one button "Train · 1180", which serves the next rated puzzle; the band and the rating move live.
3. **Theme packs:** a grid of packs (unlocked by the march stop that teaches them, or open after chapter II for everyone), each with progress (e.g. "Forks · 12 of 40 at your level").
4. **Later:**
   - **Puzzle Rush:** 3 minutes, start easy and climb. A wrong move costs 10 s. Best score kept.
   - **Friends puzzle board:** this week's puzzles solved and best Rush. The Worker's `weekly` table already counts puzzles; Rush would need one new column and a route (a Worker deploy, flagged when we get there).

## 6. Daily Puzzle source

It keeps the hand-made week for now. Later it can draw from the pool by date (a band 2–3 puzzle with a high popularity, the same one for everyone, picked by a seeded shuffle of the day, like Today's battle), so the lamps never repeat a week.

## 7. Offline and PWA caching

- Pool files live under `/puzzles/v1/`, which never change under the same name (a new selection becomes `/v2/`). `sw.js` adds `/puzzles/` to the immutable, cache-first paths and caches each file on first use. They stay out of the install shell, so the first install stays light.
- A "Save puzzles for offline" switch in Settings pre-caches all six bands (≈ 140 KB over the wire).
- Training works offline with whatever bands are cached. The rating updates locally and syncs on the next sign-in save.
- The Stockfish check is only at build time, so no engine is needed to play pool puzzles.

## 8. Credits & source

Not required by CC0, but fair to the people who made it. Add to Settings › Credits:

> Training puzzles: a curated selection from the Lichess open database (database.lichess.org), released under CC0. Ratings and themes are Lichess's; the explanations are ours.

The pool's build script and the list of puzzle ids go in the repo (`scripts/pool-build.mjs`, `public/puzzles/v1/`), so the selection can be rebuilt and audited.

## 9. Work plan (after approval)

1. Download the file once on a dev machine, run `pool-build.mjs`, and review the stats per band × pack (no app change).
2. Pool loader and the rating module with unit tests (rating update, puzzle choice).
3. Rated training on the Puzzles tab, then the theme packs.
4. March stops that use the pool (`P` and `D` tasks).
5. Later: Puzzle Rush, the friends puzzle board (Worker change), and the Daily Puzzle from the pool.
