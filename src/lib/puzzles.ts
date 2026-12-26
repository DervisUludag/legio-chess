// Tactics puzzles for Learn (stop VI) and Seven Lamps. Every solution was checked with Stockfish 19
// (multipv 3, depth 16) by scripts/verify-puzzles.mjs on 25 Dec 2026;
// back-rank and rook-mate (26 Dec 2026, multipv 3, 3 s each) are both mate in 1. Scores are centipawns
// for White; the solution is clearly the best move in each.

export type Puzzle = {
  id: string;
  theme: "Fork" | "Pin" | "Skewer" | "Discovered check" | "Back-rank mate" | "Rook mate";
  /** 1–3 stars. */
  level: 1 | 2 | 3;
  fen: string;
  prompt: string;
  /** Accepted moves in UCI. */
  solution: string[];
  explain: string;
  /** Engine record: best move (score) vs the next best. */
  check: string;
};

export const PUZZLES: Puzzle[] = [
  {
    id: "fork-knight",
    level: 1,
    theme: "Fork",
    fen: "r3k3/8/8/1N6/8/8/4PP2/4K3 w - - 0 1",
    prompt: "White to move. Attack two things at once.",
    solution: ["b5c7"],
    explain: "Nc7+ checks the king and attacks the rook on a8. The king must move, then the knight takes the rook.",
    check: "Nc7+ +5.96 · next best +0.11",
  },
  {
    id: "fork-pawn",
    level: 2,
    theme: "Fork",
    fen: "6k1/5pp1/7p/3n1r2/8/4P3/5PPP/R5K1 w - - 0 1",
    prompt: "White to move. You're a piece down. Win it back with a pawn.",
    solution: ["e3e4"],
    explain: "e4 attacks the knight on d5 and the rook on f5. Only one of them can escape.",
    check: "e4 0.00 · next best −4.41",
  },
  {
    id: "pin-bishop",
    level: 2,
    theme: "Pin",
    fen: "8/6k1/8/4q3/8/8/K5PP/2B5 w - - 0 1",
    prompt: "White to move. Trap the queen in front of her king.",
    solution: ["c1b2"],
    explain: "Bb2 pins the queen to the king on g7: she can't leave the diagonal. Qxb2+ Kxb2 trades queen for bishop, and White's pawns win.",
    check: "Bb2 +5.51 · next best −5.92",
  },
  {
    id: "skewer-rook",
    level: 1,
    theme: "Skewer",
    fen: "4q3/8/8/4k3/8/8/8/K6R w - - 0 1",
    prompt: "White to move. Check the king and win what stands behind it.",
    solution: ["h1e1"],
    explain: "Re1+ checks along the e-file. The king has to step aside, and the rook takes the queen on e8.",
    check: "Re1+ +4.03 · next best −2.96",
  },
  {
    id: "discovered-check",
    level: 3,
    theme: "Discovered check",
    fen: "4k3/8/8/8/4B3/1q6/8/4R1K1 w - - 0 1",
    prompt: "White to move. Move one piece so that another gives check.",
    solution: ["e4d5", "e4c2"],
    explain: "The bishop steps off the e-file: the rook on e1 gives check, and the bishop now attacks the queen on b3. Bd5+ or Bc2+ both win her.",
    check: "Bd5+ +4.77 · Bc2+ +4.75 · next best −0.04",
  },
  {
    id: "back-rank",
    level: 1,
    theme: "Back-rank mate",
    fen: "6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1",
    prompt: "White to move. The king is boxed in by its own pawns.",
    solution: ["d1d8"],
    explain: "Rd8# is mate: the pawns on f7, g7 and h7 block every escape square.",
    check: "Rd8# · mate in 1",
  },
  {
    id: "rook-mate",
    level: 1,
    theme: "Rook mate",
    fen: "6k1/8/6K1/8/8/8/8/R7 w - - 0 1",
    prompt: "White to move. The kings face each other. Finish it with the rook.",
    solution: ["a1a8"],
    explain: "Ra8# is mate: the white king covers f7, g7 and h7, the rook takes the whole back rank.",
    check: "Ra8# · mate in 1",
  },
];

/** The first five are the Learn path's Battle stop (VI). */
export const PATH_PUZZLES = PUZZLES.slice(0, 5);

/** Seven Lamps: one puzzle per weekday, Monday first (the sample week, all checked by Stockfish 19). */
const WEEK = ["fork-knight", "fork-pawn", "pin-bishop", "skewer-rook", "discovered-check", "back-rank", "rook-mate"];
export function dailyPuzzle(date = new Date()): Puzzle {
  const monFirst = (date.getDay() + 6) % 7;
  return PUZZLES.find((p) => p.id === WEEK[monFirst])!;
}

/** What the first hint names. */
export const HINT_THEME: Record<Puzzle["theme"], string> = {
  Fork: "Look for a fork: one move that attacks two things.",
  Pin: "Look for a pin: a piece that can't move without exposing a bigger one.",
  Skewer: "Look for a skewer: check the king and win what stands behind it.",
  "Discovered check": "Look for a discovered check: move one piece so another gives check.",
  "Back-rank mate": "Look at the back rank: the king has no way out.",
  "Rook mate": "Look for mate: the rook can cover a whole rank.",
};
