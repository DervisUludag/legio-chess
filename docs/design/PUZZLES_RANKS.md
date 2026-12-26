# Puzzles and Ranks: design (no code yet)

Status: design only, 26 Dec 2026, for Derviş's review. Everything is stored on the device (localStorage), with no accounts. It is original to Legio Chess: Roman-legion framing, our own wording and art, nothing taken from other chess sites.

Mockups (static, `docs/design/mockups/`):

- `path.png`: the Signifer's path (Learn)
- `lamps.png`: Seven Lamps (Puzzles)
- `ranks.png`: rank insignia and ladder

## 1. Learn · The Signifer's path ("Sancaktar yolu")

**Idea.** A signifer (standard-bearer) carries the legion's banner along a road with six milestones. Each completed exercise adds a gold stitch to the banner, so the banner grows richer as you learn. The path replaces today's lesson list.

**Screen, top to bottom:**

1. Header: menu, "Learn", and the rank insignia (small).
2. The road is a winding gold line drawn on the theme ground, with six round milestone stones (I–VI) along it.
   - The **current** stone sits in the middle of the screen, larger, with the signifer and his banner standing on it.
   - Done stones show a gold stitch mark. Future stones are outlined.
3. Under the road is one big button, **Continue · <stop name>**, which opens the next unfinished exercise.
4. Tapping any done stone replays it. Tapping a future stone shows "Finish <previous stop> first", so no stop is skipped.

**The six stops** (each takes 2–4 minutes):

| Stop | Name | Teaches | Exercise (one main task) | Stitches |
|---|---|---|---|---|
| I | **The March** | How each piece moves | "Where can the knight land?" Tap every target square, then the same for rook, bishop, queen and king. | 1 per piece solved without a wrong tap (max 5) |
| II | **The Camp** | Castling | Castle short with the king e1→g1; then long; then try a blocked case (it explains why not). | 1 per castle, 1 for the blocked case (max 3) |
| III | **The Signal** | Coordinates and notation | "Tap e4", "Tap Nf3's square", "Which move is O-O?" | 3 in a row = 1 stitch (max 3) |
| IV | **The Pay** | Piece values | "Which army has more points?" Queen vs three minors (Equal), two rooks vs queen; Classic first, Kaufman reveal. | 1 per correct comparison (max 3) |
| V | **The Augur** | Reading the engine | "+2.7: who is ahead?", "−0.3?", "Mate in 4?" | 1 per correct read (max 3) |
| VI | **The Battle** | Tactics | The five checked puzzles (fork ×2, pin, skewer, discovered check). The hint gives the theme; the answer shows only after a try. | 1 per puzzle solved (max 5) |

A stop is **done** when its stitches are at least the "pass" number (I 4, II 2, III 2, IV 2, V 2, VI 3). That is real completion, not "opened", which fixes the audit's finding. The banner shows all stitches earned, up to 22.

## 2. Puzzles · Seven Lamps

**Idea.** A Roman bridge with seven arches; one oil lamp hangs under each arch. The first puzzle you solve on a calendar day lights that day's lamp. Seven lit lamps complete a **span**; the bridge then extends with a new span, and the count of spans is your long streak.

**Rules:**

- **Daily puzzle:** one per local day, the same for everyone (rotation by date), verified by Stockfish before it ships.
- **What lights the lamp:** solving it. Hints and retries are allowed, and the lamp still lights. A lamp lit without a hint burns gold; one lit after a hint burns bronze. There are no penalties beyond colour.
- **A missed day:** the current span's lamps go dark and the next solve starts again at lamp 1. Completed spans are never lost: "Best: 3 spans" stays.
- **A miss:** a wrong move shows "Not this one" and the position resets; try again without limit. After 2 misses a "Hint" button appears: first it names the theme ("Look for a fork"), then it highlights the piece. "Show the answer" appears after 3 misses. Using it lights a **grey** lamp: the day counts for the streak, but the lamp earns no XP.
- Extra puzzles after the daily one come from the path library. They earn XP but don't light lamps.

**A sample week** (the solutions were checked with Stockfish 19, multipv 3; the engine's best line is given, and each listed move is the engine's top choice):

| Day | Theme | Level | Position (FEN), White to move | Solution | Engine check |
|---|---|---|---|---|---|
| Mon | Knight fork | ★ | `r3k3/8/8/1N6/8/8/4PP2/4K3 w - - 0 1` | Nc7+ | +7.16 (next best +0.56) |
| Tue | Pawn fork | ★★ | `6k1/5pp1/7p/3n1r2/8/4P3/5PPP/R5K1 w - - 0 1` | e4 | 0.00 (next best −4.33: the only move that holds) |
| Wed | Pin | ★★ | `8/6k1/8/4q3/8/8/K5PP/2B5 w - - 0 1` | Bb2 | +6.24 (next best −4.74) |
| Thu | Skewer | ★ | `4q3/8/8/4k3/8/8/8/K6R w - - 0 1` | Re1+ | +91.65 (next best −39.88) |
| Fri | Discovered check | ★★★ | `4k3/8/8/8/4B3/1q6/8/4R1K1 w - - 0 1` | Bd5+ (or Bc2+) | mate in 13 (Bc2+: mate in 14) |
| Sat | Back-rank mate | ★ | `6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1` | Rd8# | mate in 1 |
| Sun | Rook mate (the box) | ★ | `6k1/8/6K1/8/8/8/8/R7 w - - 0 1` | Ra8# | mate in 1 |

Saturday and Sunday are new positions, checked the same way. The weekend is lighter on purpose: easy mates keep the streak alive.

## 3. Ranks · the Roman ladder

**XP per action:**

| Action | XP |
|---|---|
| Daily puzzle solved, no hint (gold lamp) | 20 |
| Daily puzzle solved with a hint (bronze lamp) | 12 |
| Daily puzzle via "Show the answer" (grey lamp) | 0 |
| Extra puzzle solved, no hint / with a hint | 10 / 5 |
| Span complete (7 lamps in a row) | +50 bonus |
| Learn stitch earned | 5 each (22 stitches = 110) |
| Learn stop done | +25 bonus (6 stops = 150) |
| Battle watched to the end (not skipped) | 5, max 5 a day |
| Win vs Stockfish | 10 × level (level 1 = 10 … level 10 = 100) |
| Draw vs Stockfish | 5 × level |
| Games vs a friend, losses, undo-heavy wins (more than 3 undos) | 0 |

The last row keeps XP from being farmed on one phone.

**The ladder** (cumulative XP):

| # | Rank | XP | Insignia |
|---|---|---|---|
| I | Tiro (recruit) | 0 | plain bronze disc |
| II | Miles (soldier) | 100 | bronze disc, one chevron |
| III | Immunis | 300 | bronze, two chevrons |
| IV | Tesserarius (watch officer) | 700 | bronze, the tessera (a small square tablet) |
| V | Optio | 1,300 | bronze with a gold rim, staff |
| VI | Signifer | 2,200 | gold, a small banner |
| VII | Centurio | 3,500 | gold, a crested helmet |
| VIII | Primus Pilus | 5,500 | gold, a helmet and a laurel |
| IX | Tribunus | 8,500 | gold, a broad stripe |
| X | Legatus | 13,000 | gold, an eagle and a laurel |

**How long it takes** for a casual player at about 10 minutes a day: the daily puzzle with no hint (20), 2 extra puzzles (20), 1 battle (5), and one game at level 3 won about half the time (≈15), so about **60 XP a day**, plus a span bonus of about 7 a day. Learn (260 XP) is done in the first week.

| Rank | XP | About |
|---|---|---|
| Optio | 1,300 | **about 2½–3 weeks** |
| Centurio | 3,500 | **about 7–8 weeks** |
| Legatus | 13,000 | **about 6 months** (sooner for players who win at higher levels) |

**Where the rank shows:**

- a small round insignia (24 px) beside the header mark on every screen, which opens a "Your rank" sheet (rank, XP bar to the next rank, the last 5 XP events);
- the drawer header (insignia, rank name and XP).

Ranking up shows one gold toast ("Promoted: Optio") with no sound by default.

**Storage** (localStorage):

- `legio.xp`: the total;
- `legio.xpLog`: the last 50 events (type, XP, date);
- `legio.lamps`: dates lit plus colour, current span and best;
- `legio.stitches`: per stop.

Clearing the browser data resets everything, and Settings will say so in one line. An optional later account could carry this to other devices (see `../ACCOUNTS_NOTE.md`).

## 4. Effort (after approval)

| Part | Estimate |
|---|---|
| Learn path (6 interactive stops, stitches, banner) | 4–6 days |
| Seven Lamps (daily rotation, hint ladder, lamps UI) plus 2 new verified puzzles | 2–3 days |
| XP + ranks (store, events, insignia art ×10, toast, rank sheet) | 2–3 days |
| A larger puzzle library (for example 60 verified positions) | to estimate after the pilot |
