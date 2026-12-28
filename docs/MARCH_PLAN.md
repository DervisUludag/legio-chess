# Signifer's March: the campaign plan

Status: plan only, 27 Dec 2026, for Derviş's review (no app code yet). Companion: [PUZZLE_POOL_PLAN.md](PUZZLE_POOL_PLAN.md) (the rated pool that several stops draw from). Builds on [design/PUZZLES_RANKS.md](design/PUZZLES_RANKS.md) §1 (the Signifer's path, stitches) and §3 (the rank ladder).

## 1. The idea in one paragraph

You are a signifer: the soldier who carries the legion's standard. The march runs in a fixed order through five provinces, ten stops each (50 in all). Every stop teaches one idea with one short task (2–4 minutes). Stitches on your banner record what you passed. Each chapter ends with a **boss**: a harder position at a famous place of that campaign. Beating it lights the chapter's map and pays the chapter's big XP, which is sized so a player who clears every stop climbs about one rank per chapter. The order follows a plausible Roman arc: Caesar's wars (Gallia 58–50 BC, Britannia 55–54 BC, Alexandria 48–47 BC), then Germanicus recovering two of the three eagles lost in AD 9 (AD 15–16). Italia is home: recruit training.

## 2. Chapters at a glance

| Ch | Province | Theme of the chapter | Stops | Boss (stop 10) | Boss XP | Rank a full clear reaches* |
|---|---|---|---|---|---|---|
| I | **Italia** · the training camp | The rules, values, first tactics, check and mate in 1 | 1–10 | **The Alpine Pass**: mate the Tiro bot with an extra queen | 100 | Immunis (300) |
| II | **Gallia** · Caesar's war | Double attacks: forks, pins, skewers, counting | 11–20 | **Alesia**: a three-move combination, then win it vs the bot | 150 | Tesserarius (700) |
| III | **Britannia** · across the sea | Forcing moves, discoveries, mating patterns | 21–30 | **The Thames**: Réti–Tartakower 1910, mate in 3 | 200 | Optio (1300) |
| IV | **Aegyptus** · the Alexandrian war | Defence, deflection, decoys, sacrifices | 31–40 | **The Pharos**: the Immortal Game's finish, mate in 3 | 250 | Signifer (2200) |
| V | **Germania** · the lost eagles | Endgames: basic mates, pawn races, opposition, rook endings | 41–50 | **The Eagles**: win a Lucena ending vs Stockfish | 300 | (Signifer, and the title *Aquilifer*) |

\*Cumulative, march XP only (stitches 5 XP, stop pass +25, boss XP). The daily puzzle, battles and games add more on top, so most players get there earlier. Ch I today pays 260 XP for its six stops (22 stitches × 5 + 6 × 25); new stops have 3 stitches each (15 + 25 = 40 XP).

## 3. Today's six stops carry over

The current `LESSONS` in `src/lib/progress.ts` become **chapter I, stops 1–6**, same ids, same order, same pass marks and stitch storage (`legio.stitches`, puzzles in `legio.puzzles`). Nothing is renamed in storage.

| New stop | Today | id (unchanged) |
|---|---|---|
| I·1 The March | The March | `moves` |
| I·2 The Camp | The Camp | `castling` |
| I·3 The Signal | The Signal | `notation` |
| I·4 The Pay | The Pay | `values` |
| I·5 The Augur | The Augur | `engine` |
| I·6 The Battle | The Battle | `tactics` |

New stops are appended to `LESSONS` with new ids, plus a `chapter` field; `marchState()` keeps its rule ("done, then the first not done is current, the rest locked"). A player who finished all six today opens the march on **I·7**. XP already paid is never paid again (stitches are unique per stop, as now). Cloud save already carries `legio.stitches`; the new keys (boss results, chapter seen) go into the same synced set.

## 4. Task types (the building blocks)

| Code | Task | How it is checked |
|---|---|---|
| **L** | Lesson: 3–5 cards, a board picture and one sentence each, then one tap-the-square question | The question |
| **G** | Guided move: the board highlights the piece; you make the move; a short line explains | The exact move |
| **F** | Find the move: one position, one best move (or any mate in 1) | The solution list; hand-made ones verified with Stockfish 19 like today's puzzles |
| **M** | Mate in N (N = 2 or 3): you play your moves, the app plays the defence | Every player move must match the solution (Lichess "only moves" rule for pool items) |
| **P** | Play-out vs a bot: from a set position, reach the goal (mate, win, hold a draw) | The result; a move limit where the lesson is "efficiently" |
| **D** | Drill: 5 positions from the rated pool for this theme and band | 3 of 5 solved without the answer shown |

Common rules: a hint is allowed and still passes (a bronze stitch, as with the lamps); "Show the answer" never earns the stitch. A stop has 3 exercises (3 stitches), pass = 2, except where noted. Bosses have one task and a pass/fail; up to three tries a day, no limit on replays after a pass.

## 5. The stops

Position sources: **H** hand-made (our own diagrams, verified with `scripts/verify-puzzles.mjs`); **P** from the rated pool by theme and rating band (see the pool plan; Lichess CC0 data); **C** a classic, public-domain game or study (pre-1931 games; moves and positions are facts, and these are old enough to be free in any case). Every engine-checked line is re-verified at build time.

### Chapter I · Italia, the training camp (stops 1–10)

The map: the Italian peninsula, a road from the camp near Capua north to the Alps (Caesar marched over them into Gaul in 58 BC).

| # | Stop | Teaches | Task | Source | Pass | Story beat |
|---|---|---|---|---|---|---|
| 1 | The March | How the pieces move | L + tap targets (today's) | H | 4 of 5 | The centurion hands you a banner pole and points down the road. "First, learn how everyone walks. Then we talk about fighting." |
| 2 | The Camp | Castling | G ×3 (today's) | H | 2 of 3 | Every night a legion builds a camp, and so does your king. Tuck him behind the wall and move the rook to the gate. |
| 3 | The Signal | Squares and notation | L + tap squares (today's) | H | 2 of 3 | Orders travel by trumpet and by letter. "e4" is a place, not a password; learn to read the map. |
| 4 | The Pay | Piece values | Compare armies (today's) | H | 2 of 3 | Payday at camp. A rook earns five, a knight three. The quartermaster checks your sums. |
| 5 | The Augur | Reading the engine | Read the bar (today's) | H | 2 of 3 | The augur reads the birds before a battle. Ours reads Stockfish. Learn what a +3 means before you trust it. |
| 6 | The Battle | First tactics | F ×5 (today's puzzles) | H | 3 of 5 | Your first skirmish. Five small fights, each with one clean blow. |
| 7 | The Forum | Captures and hanging pieces | F ×3: take what is free, and don't take what is guarded | H | 2 of 3 | At the forum everything has a price. Some pieces are free; some are bait with a hook in them. |
| 8 | The Gate | Check and the three ways out (move, block, capture) | L + F ×3 "escape the check" | H | 2 of 3 | The sentry shouts "Check!" at the gate. You have three answers. Pick the one that keeps your head. |
| 9 | The Oath | Checkmate, mate in 1 | F ×3 mate in 1 (queen, rook, two minor-piece patterns) | P (mateIn1, 400–800) + H | 2 of 3 | Recruits swear the oath at the end of training. A checkmate is the only promise chess always keeps. |
| 10 | **Boss · The Alpine Pass** | Converting a big advantage | P vs the Tiro bot: you have K+Q+pawns vs K+pawns; mate within 40 moves | H | Mate in time | The pass is narrow and the snow is early. You carry a queen to spare: finish the job before the road closes behind you. |

Reward: +100 XP, the Italia ribbon on your banner, Gallia unlocks.

### Chapter II · Gallia, Caesar's war (stops 11–20)

The map: Gaul from the Alps to the Channel, in the order of the war (58–52 BC): the Rhone, Bibracte, the Belgae, the Veneti's bays, the Rhine bridge, Avaricum, Gergovia, Alesia.

| # | Stop | Teaches | Task | Source | Pass | Story beat |
|---|---|---|---|---|---|---|
| 11 | The Rhone | Knight forks | L + F ×3 | H + P (fork, 600–1000) | 2 of 3 | The knight jumps where nobody expects. Find the square that hits two targets at once. |
| 12 | Bibracte | Queen and pawn forks | F ×3 | P (fork, 700–1100) | 2 of 3 | At Bibracte the line held, then struck twice. Even a pawn can fork if it walks in the right file. |
| 13 | The Aedui | Absolute pins | L + F ×3 | H + P (pin, 700–1100) | 2 of 3 | An ally who can't move is not much of an ally. Pin a piece to its king and it stands still. |
| 14 | The Sequani | Relative pins, and breaking a pin | F ×3 (one asks you to escape a pin) | P (pin) + H | 2 of 3 | Some pins are only polite requests. Learn when to obey and when to step out of the line. |
| 15 | The Belgae | Skewers | F ×3 | P (skewer, 800–1200) | 2 of 3 | The Belgae lined up king and treasure on one road. A skewer checks the front and takes what stands behind. |
| 16 | The Veneti | Removing the defender | F ×3 | P (capturingDefender, 900–1300) | 2 of 3 | The Veneti trusted their ships, one guard on every bay. Take the guard and the bay is open. |
| 17 | The Rhine Bridge | Counting attackers and defenders | L + F ×3 "should you capture?" | H | 2 of 3 | Caesar built a bridge in ten days, and his engineers counted every beam. Count attackers and defenders before you cross. |
| 18 | Avaricum | Trapped pieces | F ×3 | P (trappedPiece, 900–1300) | 2 of 3 | Avaricum stood between rivers and marsh, with one way in. A piece with no squares left is already lost. |
| 19 | Gergovia | Mixed drill | D (fork, pin, skewer; 800–1200) | P | 3 of 5 | Gergovia was the day Caesar's men charged without counting. Five positions, one tactic each, and no label telling you which. |
| 20 | **Boss · Alesia** | A combination, then the conversion | M (a 3-move combination: pin, then fork) then P vs the Level I bot to win | P (rating ~1250, themes fork + pin) | Combination solved, game won | Two walls, an army inside and another outside. Break the ring with one sequence, then hold what you took. |

Reward: +150 XP, the Gallia ribbon, Britannia unlocks.

### Chapter III · Britannia, across the sea (stops 21–30)

The map: the Channel crossing, the white cliffs, the Kentish shore, the Thames.

| # | Stop | Teaches | Task | Source | Pass | Story beat |
|---|---|---|---|---|---|---|
| 21 | The Crossing | Forcing moves first: checks, captures, threats | L + F ×3 | H | 2 of 3 | Before you land, scan the shore: checks, captures, threats, in that order. Then pick your beach. |
| 22 | The Cliffs | Discovered attacks | F ×3 | P (discoveredAttack, 900–1300) | 2 of 3 | From the cliffs the Britons saw everything. Move one piece and reveal the one behind it. |
| 23 | Dubris | Discovered check and double check | L + F ×3 | H + P (doubleCheck) | 2 of 3 | A double check has only one answer: the king must run. Two arrows, one target. |
| 24 | The Surf | Back-rank mate | F ×3 | P (backRankMate, 700–1100) | 2 of 3 | A king behind his own pawns is a king with no exit. The tide comes in along the last rank. |
| 25 | The Fog | Smothered mate | L + M (mate in 2) ×2 | H + C (the classic smothered pattern, as in Lucena's 1497 book) | 2 of 3 | In the fog a king is boxed in by his own men. One knight finds the gap. |
| 26 | The Shore Road | Ladder mate with two heavy pieces | P vs the bot: K+2R vs K, mate in 12 moves | H | Mate in time | Two rooks walk the king to the edge, rank by rank, like a patrol sweeping a road. |
| 27 | Cassivellaunus | Mating nets: Anastasia's and Arabian mates | F ×3 | P (anastasiaMate, arabianMate) | 2 of 3 | The British king knew the woods. Learn the two traps that work even in a forest: rook and knight, rook and pawn. |
| 28 | The Chariots | The queen's kiss and mates with king support | F ×3 | P (mateIn1/mateIn2, queen patterns) | 2 of 3 | Chariots scared the legion once. Your queen works the same way when her king stands behind her. |
| 29 | The Ford | Mate in 2 drill | D (mateIn2, 900–1400) | P | 3 of 5 | Find the ford. Two moves, and the second one is mate. |
| 30 | **Boss · The Thames** | Double check finish | M: mate in 3 from Réti–Tartakower, Vienna 1910 (9.Qd8+! Kxd8 10.Bg5++ Kc7 11.Bd8#) | C | Solved | At the river the enemy waits on the far bank. Give up your queen, send two checks at once, and the crossing is yours. |

Reward: +200 XP, the Britannia ribbon, Aegyptus unlocks.

### Chapter IV · Aegyptus, the Alexandrian war (stops 31–40)

The map: the Nile delta, Alexandria, the Pharos lighthouse on its island, the harbour.

| # | Stop | Teaches | Task | Source | Pass | Story beat |
|---|---|---|---|---|---|---|
| 31 | The Harbour | Defence: see the threat, find the only move | F ×3 (defensiveMove) | P (defensiveMove, 1000–1400) | 2 of 3 | Caesar arrived with too few men and a long list of enemies. Before any attack, ask what the other side threatens. |
| 32 | The Palace | The in-between move | F ×3 | P (intermezzo, 1100–1500) | 2 of 3 | In the palace nobody answers the question you asked. They answer a better one first. |
| 33 | The Canal | Deflection | F ×3 | P (deflection, 1100–1500) | 2 of 3 | Pull the defender away from the canal and the water goes where you want it. |
| 34 | The Library | Decoy and attraction | L + F ×3 | H + P (attraction) | 2 of 3 | The great library holds every trick. Here is an old one: invite the king to a square, then close the door. |
| 35 | The Causeway | Clearance and interference | F ×3 | P (clearance, interference) | 2 of 3 | The causeway to the island is narrow. Clear your own piece out of the road, or block the enemy's. |
| 36 | The Granary | The overloaded defender | F ×3 | P (overloading via deflection, 1200–1500) | 2 of 3 | One guard, two granaries. Make him choose, and take the one he leaves. |
| 37 | The Greek Gift | The bishop sacrifice on h7 | L + M (mate in 3) | C (Greco's pattern, 1620) + H | 2 of 3 | Beware Greeks bearing gifts, and bishops on h7. Learn when the gift works and when it is only a lost bishop. |
| 38 | The Siege Lines | Saving a lost game: perpetual check and stalemate tricks | F ×3 (draw is the goal) | P (equality themes) + H | 2 of 3 | Besieged in the palace quarter, Caesar did not win every day. He just never lost. A draw is a draw. |
| 39 | The Nile | Mixed drill: defence and sacrifices | D (1200–1500) | P | 3 of 5 | The river decides who eats. Five positions: some ask you to attack, some to survive. |
| 40 | **Boss · The Pharos** | Sacrifices for mate | M: mate in 3, the finish of Anderssen–Kieseritzky, London 1851 (the "Immortal Game": 21.Nxg7+ Kd8 22.Qf6+! Nxf6 23.Be7#) | C | Solved | Caesar held the lighthouse and the harbour stayed his. Give away almost everything; keep the one square that matters. |

Reward: +250 XP, the Aegyptus ribbon, Germania unlocks. A full clear to here reaches **Signifer** (2,200 XP), the march's namesake rank.

### Chapter V · Germania, the lost eagles (stops 41–50)

The map: the Rhine frontier, the forests, the Weser, the camps of Germanicus. The story: the eagles lost in AD 9 are found and brought home (AD 15–16). No battle scenes: the march is about recovery.

| # | Stop | Teaches | Task | Source | Pass | Story beat |
|---|---|---|---|---|---|---|
| 41 | The Rhine | King and queen vs king | L + P vs the bot: mate in 10 moves | H | Mate in time | Winter on the Rhine. The simplest mate is the one you must never miss: queen and king against a lone king. |
| 42 | Castra Vetera | King and rook vs king (the box) | L + P vs the bot: mate in 16 moves | H | Mate in time | The old camp teaches the slow way. Build a box with the rook and shrink it one row at a time. |
| 43 | The Square | Pawn races: the rule of the square | L + F ×3 "can the king catch it?" | H | 2 of 3 | A messenger runs for the river. Draw the square and you know at once if the king can catch him. |
| 44 | The Clearing | The opposition | L + F ×3 | H | 2 of 3 | Two kings face each other in a clearing, one square apart. Whoever has to step aside loses the path. |
| 45 | The Ford of the Ems | Key squares, king in front of the pawn | P vs the bot: promote the pawn | H | Promote | Lead the pawn across the ford with the king in front, like a scout. |
| 46 | The Watchtower | The rook behind the passed pawn | F ×3 + P | H + P (rookEndgame, 1100–1500) | 2 of 3 | From the watchtower the rook sees the whole file. Put it behind the runner, never in front. |
| 47 | Philidor's Line | Holding the draw in rook endings (the Philidor position, 1777) | P vs Stockfish: hold the draw for 20 moves | C | Draw held | Not every march ends in triumph. Philidor's line shows how a smaller force holds the road. |
| 48 | The Breakthrough | The pawn breakthrough (three against three) | F ×3 | H + P (pawnEndgame) | 2 of 3 | Three pawns against three, all frozen. One sacrifice and one of yours runs free. |
| 49 | The Weser | Converting an extra piece | P vs the Level III bot: win from +3 | H | Win | Germanicus did not rush. Trade pieces, push the pawns, and let the extra piece do the work. |
| 50 | **Boss · The Eagles** | The Lucena position (published 1634, Salvio) | P vs Stockfish at full strength: win R+P vs R, "building the bridge" | C | Win | The eagle is in the camp; now bring it home. Build the bridge with your rook and walk the pawn to the last rank. |

Reward: +300 XP, the Germania ribbon, the title **Aquilifer** (the eagle-bearer) next to the rank, and the full gold banner. After the march: "Campaigns" (replay any stop) and new chapters later (Hispania, Dacia, Parthia) as content packs.

## 6. Pass, retries, rewards

- Stitches as today: 5 XP each, +25 the first time the pass mark is reached. Replays earn nothing new.
- Bosses: up to 3 tries a day (resets at local midnight). A pass pays the boss XP once and adds the chapter ribbon. A hint is allowed; "Show the answer" ends the try.
- Ranks stay XP-based (no separate rank grants), so the existing ladder and the cloud save don't change. Each boss XP is sized so that clearing a chapter lands the player around the next rank (table in §2).
- Locked stops show "Finish <previous stop> first". A whole chapter shows "Beat <boss> to cross into <province>".
- Content checks before release: every H/C position verified with Stockfish 19 (multipv 3, the solution clearly best, as for today's puzzles); every P stop has at least 30 pool items in its band so replays differ.

## 7. UI and animation

Astra draws the maps; this is the brief.

**Screens.** Learn opens on the current chapter's map (one per chapter, a tall 390 × 702 band like today's path). The header shows the chapter name, "Stop 14 of 50" and the rank. Under the map is one button, **Continue · <stop>**. A chapter strip at the top (I–V shields) switches maps; locked chapters are shields in shadow with a padlock.

**What each map shows** (parchment-and-gold, the theme ground behind; ten stones per map, the boss stone larger, with a laurel ring):

| Ch | Map | Landmarks on the path |
|---|---|---|
| I | Italia from Capua to the Alps | the training camp with its square ditch, the forum, a gate, the mountain pass in snow (boss) |
| II | Gaul, the Alps to the Channel | the Rhone valley, Bibracte's hill, the Atlantic bays, the Rhine bridge, Avaricum's marsh, Gergovia's plateau, Alesia's double ring of walls (boss) |
| III | The Channel and southern Britain | the fleet crossing, white cliffs, the surf line, the fog bank, a ford on the Thames (boss) |
| IV | The Nile delta and Alexandria | the harbour, the palace, the canal, the library's columns, the causeway, the Pharos lighthouse (boss) |
| V | The Rhine and the German forests | Castra Vetera, a forest clearing, a watchtower, the Weser, an eagle standard on a camp gate (boss) |

**The walking signifer.** A small signifer with the standard stands on the current stone. When a stop is passed, he walks along the path to the next stone (an SVG path with `getPointAtLength`, 1.2 s ease-in-out, two-frame stepping sprite, the banner swaying with the same cloth breeze as the battle banners). The camera follows if the next stone is off-screen.

**Fog reveal.** Stones beyond the next one sit under a soft parchment fog (a blurred, masked layer). Passing a stop pulls the fog back to the following stone (a 600 ms mask wipe along the path). The boss stone is visible through the fog as a silhouette from the start, so the goal is always on the map.

**Chapter unlock.** Beating a boss: the chapter's ribbon is stitched onto the banner (a gold thread draws across it, 0.8 s), the province's shield on the chapter strip turns gold, then the map pans to the next chapter's first stone with a short horn sting (sound only if sounds are on).

**Reduced motion.** No walking, wiping or panning: the signifer appears on the new stone, the fog steps to its new edge, the ribbon appears stitched, with a 150 ms cross-fade. Everything stays readable without the animation: every stone has its number and state as text (`aria-label="Stop 14 of 50, The Belgae, current"`), and the map has a list view ("Stops" button) for screen readers and small screens.

**Performance.** One WebP per map (≤ 120 KB), the path and stones in SVG on top, so states change without new images. Maps load per chapter, and only the current one up front.

## 8. Build order (after approval)

1. Data model: `chapter` and `kind` on `LESSONS`, boss results in storage, cloud sync of the new keys. Chapter I stops 7–10 (hand-made positions).
2. The rated pool (see the pool plan), then chapters II–IV (mostly P and D tasks).
3. Play-out tasks against the bots (start position + goal + move limit) for the bosses and chapter V.
4. Astra's five maps, the walking and fog animation, the chapter strip.
5. Chapter V and the classic-game bosses, verified.
