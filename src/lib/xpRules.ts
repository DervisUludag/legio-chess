// Every XP rule in one place (Derviş, 28 Dec 2026): the code that pays XP and the "How XP works" guide
// (components/XpGuide.tsx) both read these numbers, so the guide can't drift from the game. The ranks stay in
// xp.ts (RANKS), the boss bonuses on their stops in progress.ts (LESSONS · bonus), the beginner bots' wins in
// bot.ts (BEGINNERS · xp); the guide reads those lists too.
export const XP_RULES = {
  /** Signifer's March: each exercise passed (a stitch), and a stop's pass mark reached for the first time. */
  stitch: 5,
  stopDone: 25,
  /** The Daily Puzzle's lamp (first solve of the day), and a full span of lamps in a row. */
  lampGold: 20,
  lampBronze: 12,
  spanLength: 7,
  span: 50,
  /** Extra puzzles (not today's), once each. */
  extra: 10,
  extraHint: 5,
  /** Rated pool training: per solve (first try, with or without a hint), at most this many paid a day. */
  training: 5,
  trainingPerDay: 3,
  /** A battle watched to the end (not skipped), at most this many paid a day. */
  battle: 5,
  battlesPerDay: 5,
  /** Play vs the computer: a Stockfish level wins this × level (an exact depth counts as level depth / 2). */
  stockfishPerLevel: 10,
  /** A draw pays this share of a win; an odds game this share; no XP above this many undos. */
  drawShare: 0.5,
  oddsShare: 0.5,
  maxUndos: 3,
} as const;
