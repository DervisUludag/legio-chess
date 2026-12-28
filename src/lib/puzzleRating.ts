// The puzzle rating (docs/PUZZLE_POOL_PLAN.md §4): a Glicko-lite (Glicko-1, one game per rating period). The
// player has a rating r and a deviation RD; each first attempt at a pool puzzle is a game against the puzzle's
// fixed rating. Pure functions here (scripts/pool-tests.mjs tests them); storage is in pool.ts.

export const START = 800;
export const RD_START = 350;
export const RD_FLOOR = 60;
export const RD_MAX = 350;
/** Puzzles keep a fixed deviation: the pool only takes settled ones (Lichess RD ≤ 90). */
export const RD_PUZZLE = 80;
/** RD grows back while idle: +10 a week. */
export const RD_IDLE_PER_WEEK = 10;
/** A rating under this deviation is shown without the provisional "?". */
export const RD_SETTLED = 110;

const Q = Math.LN10 / 400;

export type Rating = { r: number; rd: number; /** last update, ms */ at: number };

/** The score of one attempt: clean 1, with a hint 0.5, a wrong move or the answer shown 0. */
export type Score = 1 | 0.5 | 0;

const g = (rd: number) => 1 / Math.sqrt(1 + (3 * Q * Q * rd * rd) / (Math.PI * Math.PI));

/** Expected score (solve chance) of rating r against a puzzle rated R. */
export function expected(r: number, R: number, rdP = RD_PUZZLE): number {
  return 1 / (1 + Math.pow(10, (-g(rdP) * (r - R)) / 400));
}

/** RD after idle time (it never goes past RD_MAX). */
export function aged(rd: number, idleMs: number): number {
  const weeks = Math.max(0, idleMs) / (7 * 86400000);
  return Math.min(RD_MAX, rd + RD_IDLE_PER_WEEK * weeks);
}

/** One Glicko-1 update against a puzzle rated R. */
export function update(me: Rating, R: number, s: Score, now = Date.now(), rdP = RD_PUZZLE): Rating {
  const rd = aged(me.rd, now - me.at);
  const gg = g(rdP);
  const E = 1 / (1 + Math.pow(10, (-gg * (me.r - R)) / 400));
  const d2 = 1 / (Q * Q * gg * gg * E * (1 - E));
  const denom = 1 / (rd * rd) + 1 / d2;
  const r = me.r + (Q / denom) * gg * (s - E);
  const rdNew = Math.sqrt(1 / denom);
  return { r: Math.round(r * 10) / 10, rd: Math.min(RD_MAX, Math.max(RD_FLOOR, rdNew)), at: now };
}

/** The target puzzle rating for the next puzzle: about a 65 % solve chance, nudged Easier / Harder. */
export const target = (r: number, nudge: -1 | 0 | 1 = 0) => r - 100 + nudge * 200;

/** What pickNext needs of a pool row: [id, …, rating, pack]. */
type PickRow = [string, string, string, number, number];

/**
 * The next puzzle: unseen, in the chosen pack if any, rated near the target (about a 65 % solve chance), picked at
 * random among the closest few so two sessions don't repeat the same order.
 */
export function pickNext<R extends PickRow>(rows: R[], t: { r: number; seen: string[] }, opts: { pack?: number | null; nudge?: -1 | 0 | 1; rnd?: () => number; skip?: string[] } = {}): R | null {
  const goal = target(t.r, opts.nudge ?? 0);
  const rnd = opts.rnd ?? Math.random;
  const seen = new Set([...t.seen, ...(opts.skip ?? [])]);
  let pool = rows.filter((r) => !seen.has(r[0]) && (opts.pack == null || r[4] === opts.pack));
  if (!pool.length) pool = rows.filter((r) => opts.pack == null || r[4] === opts.pack);
  if (!pool.length) return null;
  const near = pool.filter((r) => Math.abs(r[3] - goal) <= 150);
  const from = near.length ? near : [...pool].sort((a, b) => Math.abs(a[3] - goal) - Math.abs(b[3] - goal)).slice(0, 12);
  return from[Math.floor(rnd() * from.length)];
}
