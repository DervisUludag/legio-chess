// Tactics puzzles for Learn (stop VI) and Seven Lamps. Every solution was checked with Stockfish 19
// (multipv 3, depth 16) by scripts/verify-puzzles.mjs on 25 Dec 2026;
// back-rank and rook-mate (26 Dec 2026, multipv 3, 3 s each) are both mate in 1. Scores are centipawns
// for White; the solution is clearly the best move in each.

export type Puzzle = {
  id: string;
  theme: "Fork" | "Pin" | "Skewer" | "Discovered check" | "Back-rank mate" | "Rook mate" | "Free piece" | "Count first" | "Escape check" | "Mate in 1" | "Check first" | "Capture first" | "Threat" | "The square" | "Opposition";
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

/**
 * March chapter I, stops VII–IX (The Forum, The Gate, The Oath). Checked with Stockfish 19 (multipv 3, depth 16) by
 * scripts/verify-puzzles.mjs on 27 Dec 2026; for the mates every mating move is listed (chess.js), here exactly one.
 */
export const MARCH_PUZZLES: Record<"forum" | "gate" | "oath" | "bridge", Puzzle[]> = {
  forum: [
    {
      id: "forum-free",
      level: 1,
      theme: "Free piece",
      fen: "4k3/8/8/3n4/8/8/8/3QK3 w - - 0 1",
      prompt: "White to move. One black piece has no guard. Take it.",
      solution: ["d1d5"],
      explain: "Qxd5 takes the knight for free: nothing can take the queen back.",
      check: "Qxd5 #9 · next best +9.54",
    },
    {
      id: "forum-bait",
      level: 2,
      theme: "Free piece",
      fen: "r3k2r/8/8/1p6/b5n1/8/5PPP/3QK3 w - - 0 1",
      prompt: "White to move. Both the bishop and the knight look free. Only one is.",
      solution: ["d1g4"],
      explain: "Qxg4 wins the knight. Qxa4 would be met by bxa4 (or Rxa4): the bishop is guarded, so it is bait.",
      check: "Qxg4 −0.23 · next best −1.49",
    },
    {
      id: "forum-count",
      level: 2,
      theme: "Count first",
      fen: "6k1/5ppp/1q2p3/3r4/8/2N5/5PPP/3Q2K1 w - - 0 1",
      prompt: "White to move. The rook attacks your queen. Count before you capture.",
      solution: ["c3d5"],
      explain: "Nxd5 exd5 trades a knight (3) for a rook (5). Qxd5 exd5 would give the queen (9) for the rook.",
      check: "Nxd5 −0.95 · next best −6.06",
    },
  ],
  gate: [
    {
      id: "gate-capture",
      level: 1,
      theme: "Escape check",
      fen: "4k3/8/8/8/8/8/3q4/4K3 w - - 0 1",
      prompt: "Check! The queen came too close. Which way out is best?",
      solution: ["e1d2"],
      explain: "Kxd2: capture the checking piece. Nothing guards the queen, so the king can take it.",
      check: "Kxd2 0.00 · Kf1 is mated",
    },
    {
      id: "gate-block",
      level: 2,
      theme: "Escape check",
      fen: "6k1/8/8/8/8/8/3N1PPP/r5K1 w - - 0 1",
      prompt: "Check on the back rank! The king can't move. Block it, but with care.",
      solution: ["d2f1"],
      explain: "Nf1 blocks next to the king, which guards it: Rxf1+ Kxf1. Nb1 blocks too far away: Rxb1 is mate.",
      check: "Nf1 +0.44 · Nb1 is mate in 1",
    },
    {
      id: "gate-move",
      level: 2,
      theme: "Escape check",
      fen: "4r1k1/8/8/7b/2n5/6p1/R7/4K3 w - - 0 1",
      prompt: "Check on the e-file! A block loses the rook. Find the safe square.",
      solution: ["e1f1"],
      explain: "Kf1 is the only safe square: d1 and e2 are watched by the bishop, d2 by the knight, f2 by the pawn. Re2 would lose to Bxe2.",
      check: "Kf1 −8.97 · Re2 is mated in 3",
    },
  ],
  oath: [
    {
      id: "oath-queen",
      level: 1,
      theme: "Mate in 1",
      fen: "7k/8/6K1/8/8/8/8/1Q6 w - - 0 1",
      prompt: "White to move. Checkmate in one: the king guards the escape squares.",
      solution: ["b1b8"],
      explain: "Qb8#: the queen takes the back rank, your king covers g7 and h7.",
      check: "Qb8# · mate in 1 (the only one)",
    },
    {
      id: "oath-rook",
      level: 1,
      theme: "Mate in 1",
      fen: "k7/2K5/8/8/8/8/8/7R w - - 0 1",
      prompt: "White to move. Checkmate in one with the rook.",
      solution: ["h1a1"],
      explain: "Ra1#: the rook checks along the a-file, your king covers b7 and b8.",
      check: "Ra1# · mate in 1 (the only one)",
    },
    {
      id: "oath-guard",
      level: 2,
      theme: "Mate in 1",
      fen: "6k1/5p1p/5PpQ/8/8/8/8/6K1 w - - 0 1",
      prompt: "White to move. The queen needs a guard to stand next to the king.",
      solution: ["h6g7"],
      explain: "Qg7#: the pawn on f6 guards the queen, so the king can't take her.",
      check: "Qg7# · mate in 1 (the only one)",
    },
  ],
  // II · The Rhine Bridge (counting), checked the same way on 28 Dec 2026
  bridge: [
    {
      id: "bridge-lowest",
      level: 2,
      theme: "Count first",
      fen: "r5k1/5ppp/4p3/3b4/2P5/8/5PPP/3R2K1 w - - 0 1",
      prompt: "White to move. The bishop is attacked twice and defended once. Capture with the right piece.",
      solution: ["c4d5"],
      explain: "cxd5 exd5 Rxd5: take with the cheapest attacker first. Rxd5 exd5 cxd5 would give a rook for a bishop.",
      check: "cxd5 −0.17 · next best −6.68",
    },
    {
      id: "bridge-trade",
      level: 2,
      theme: "Count first",
      fen: "3q2k1/6pp/5p2/4r3/3B4/8/4QPPP/6K1 w - - 0 1",
      prompt: "White to move. The rook attacks your queen. Which capture gains, which loses?",
      solution: ["d4e5"],
      explain: "Bxe5 fxe5 trades a bishop (3) for a rook (5). Qxe5 fxe5 would give the queen (9) for it.",
      check: "Bxe5 +0.07 · next best −3.80",
    },
    {
      id: "bridge-two",
      level: 3,
      theme: "Count first",
      fen: "3r2k1/5ppp/3p4/4n3/5P2/8/6PP/4R1K1 w - - 0 1",
      prompt: "White to move. Two attackers, one defender. Start with the pawn.",
      solution: ["f4e5"],
      explain: "fxe5 dxe5 Rxe5: the knight falls for a pawn. Rxe5 dxe5 fxe5 would give the rook for it.",
      check: "fxe5 −4.58 · next best −7.15",
    },
  ],
};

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
  "Free piece": "Look for a piece nothing defends. Check each one: who can take back?",
  "Count first": "Count: what do you give, what do you get back?",
  "Escape check": "Three ways out: move the king, block the line, or capture the checker.",
  "Mate in 1": "Look for a check that leaves the king no square at all.",
  "Check first": "Go through every check first. Which one also attacks something?",
  "Capture first": "No check helps. Now look at every capture: which piece is doing the damage?",
  "Threat": "No good check or capture. Which quiet move attacks two things at once?",
  "The square": "Draw the square from the pawn to its last rank: the king must stand inside it after his move.",
  "Opposition": "Put your king in front of his with one square between: then he has to give way.",
};
