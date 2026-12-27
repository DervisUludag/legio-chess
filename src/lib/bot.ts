// Beginner opponents below Stockfish's Skill Level 0 (Derviş, levels round): Tiro, Miles, Decurio, Centurio.
// Stockfish scores the moves at a low depth (MultiPV), and the bot picks among them like a learner would:
// mostly a good move (a weighted random choice with a "temperature" on the scores), now and then a clearly
// worse one (a piece left hanging), never an absurd one (no queen given away for nothing), and it still
// takes a free queen or rook most of the time. Pure code: the app and scripts/ladder-selfplay.mjs share it.

/** One move with Stockfish's score for the side to move (centipawns; a mate is ±100000). */
export type Line = { move: string; cp: number };

export type Beginner = {
  id: string;
  name: string;
  /** Plain words for the level picker. */
  hint: string;
  /** Stockfish search depth for the scores. */
  depth: number;
  /** How many of the best moves the normal choice looks at. */
  multipv: number;
  /** Temperature in centipawns: higher = more random among the good moves. */
  temp: number;
  /** Chance per move of a clearly worse move (a hanging piece), also of missing a mate in one. */
  blunder: number;
  /** The worst loss (centipawns) any chosen move may cost: keeps the queen from being given away. */
  cap: number;
  /** Chance of taking a free queen or rook when one is there. */
  takeFree: number;
  /** XP for a win (a draw earns half): below Stockfish level 1's 10, so no XP inflation. */
  xp: number;
};

export const BEGINNERS: readonly Beginner[] = [
  { id: "tiro", name: "Tiro", hint: "just learning the moves", depth: 1, multipv: 10, temp: 220, blunder: 0.3, cap: 520, takeFree: 0.7, xp: 2 },
  { id: "miles", name: "Miles", hint: "knows the moves, misses threats", depth: 1, multipv: 8, temp: 150, blunder: 0.18, cap: 480, takeFree: 0.8, xp: 4 },
  { id: "decurio", name: "Decurio", hint: "grabs free pieces, still slips", depth: 1, multipv: 6, temp: 105, blunder: 0.13, cap: 430, takeFree: 0.86, xp: 6 },
  { id: "centurio", name: "Centurio", hint: "plays solid, a mistake now and then", depth: 2, multipv: 5, temp: 110, blunder: 0.15, cap: 420, takeFree: 0.9, xp: 8 },
];

/** Every legal move gets a score (MultiPV up to this many), so worse moves are known too. */
export const LINES_MAX = 40;

const MATE = 100000;
/** Scores are clamped so a mate counts as a big gain, not an infinite one. */
const clamp = (cp: number) => Math.max(-1500, Math.min(1500, cp));

/**
 * Reads one UCI "info" line from a MultiPV search: depth, line number, score and first move.
 * Bound scores (lowerbound / upperbound) are skipped: they are not final for that depth.
 */
export function parseInfo(l: string): { depth: number; k: number; line: Line } | null {
  if (!l.startsWith("info ") || / (lower|upper)bound/.test(l)) return null;
  const d = l.match(/ depth (\d+)/);
  const s = l.match(/ score (cp|mate) (-?\d+)/);
  const pv = l.match(/ pv (\S+)/);
  if (!d || !s || !pv) return null;
  const k = Number(l.match(/ multipv (\d+)/)?.[1] ?? 1);
  const cp = s[1] === "mate" ? Math.sign(Number(s[2]) || -1) * MATE : Number(s[2]);
  return { depth: Number(d[1]), k, line: { move: pv[1], cp } };
}

/** Collects the lines of the deepest finished iteration. Feed it every engine line, then call done(). */
export function lineCollector() {
  let depth = 0;
  let cur = new Map<number, Line>();
  let last = new Map<number, Line>();
  return {
    feed(l: string) {
      const p = parseInfo(l);
      if (!p) return;
      if (p.depth > depth) {
        // a new iteration: keep the previous one in case this one does not finish
        if (cur.size) last = cur;
        cur = new Map();
        depth = p.depth;
      }
      if (p.depth === depth) cur.set(p.k, p.line);
    },
    done(): Line[] {
      const use = cur.size >= last.size ? cur : new Map([...last, ...cur]);
      return [...use.entries()].sort((a, b) => a[0] - b[0]).map(([, v]) => v);
    },
  };
}

/** The piece standing on a square, as chess.js reports it (only what the picker needs). */
type PieceAt = (sq: string) => { type: string; color: string } | null | undefined | false;

const VALUE: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

/**
 * Picks the bot's move from Stockfish's scored lines (best first or in any order).
 * `pieceAt` reads the current position (for "is this a free queen or rook?"); `rnd` returns 0..1.
 */
export function pickMove(lines: Line[], b: Beginner, pieceAt: PieceAt, rnd: () => number = Math.random): string | null {
  if (!lines.length) return null;
  let pool = [...lines].sort((x, y) => y.cp - x.cp);
  // a mate in one: the learners sometimes miss it (then they choose among the other moves)
  if (pool[0].cp >= MATE && pool.length > 1 && rnd() < b.blunder) {
    const rest = pool.filter((l) => l.cp < MATE);
    if (rest.length) pool = rest;
  }
  const best = clamp(pool[0].cp);
  const loss = (l: Line) => best - clamp(l.cp);
  // a free queen or rook: a capture of one that is (nearly) the best move
  const big = pool.find((l) => loss(l) <= 60 && VALUE[(pieceAt(l.move.slice(2, 4)) || { type: "p" }).type] >= 5);
  if (big && rnd() < b.takeFree) return big.move;
  const allowed = pool.filter((l) => loss(l) <= b.cap);
  if (rnd() < b.blunder) {
    // a clearly worse move, e.g. a piece left hanging, but never worse than the cap
    const bad = allowed.filter((l) => loss(l) >= 120);
    if (bad.length) return bad[Math.floor(rnd() * bad.length)].move;
  }
  const top = allowed.slice(0, Math.max(1, b.multipv));
  const w = top.map((l) => Math.exp(-loss(l) / b.temp));
  let r = rnd() * w.reduce((t, x) => t + x, 0);
  for (let i = 0; i < top.length; i++) {
    r -= w[i];
    if (r <= 0) return top[i].move;
  }
  return top[0].move;
}
