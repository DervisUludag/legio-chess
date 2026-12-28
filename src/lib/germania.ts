// Chapter V Germania's fixed positions (docs/MARCH_PLAN.md §5). The one-move king-and-pawn tasks were generated and
// checked by scripts/germania-kp.mjs and re-checked by scripts/germania-verify.mjs (Stockfish 19, every move scored):
// the solution moves keep the result, every other move changes it. The play-outs (vs a bot or Stockfish) start from
// the positions below; scripts/germania.mjs plays each one through.
import type { Puzzle } from "./puzzles";

/** XLIII · The Square: can the king catch the pawn? */
export const SQUARE: Puzzle[] = [
  {
    id: "square-catch",
    level: 1,
    theme: "The square",
    fen: "8/8/8/8/P7/5k2/8/7K b - - 0 1",
    prompt: "Black to move. Draw the pawn's square (a4 to e8). One king step gets inside it.",
    solution: ["f3e4"],
    explain: "Ke4 steps into the square a4–e4–e8–a8, so the king reaches a8 in time. Ke3 or Kf4 stay outside, and the pawn queens.",
    check: "Ke4 −0.23 · next best Kf4 −8.24",
  },
  {
    id: "square-run",
    level: 2,
    theme: "The square",
    fen: "8/8/8/1P6/5k2/8/8/7K w - - 0 1",
    prompt: "White to move. The king is just outside the square. Push now, or let him in?",
    solution: ["b5b6"],
    explain: "b6: the square shrinks to b6–d8 and the king on f4 can't get inside it. A king move would let Ke5 into the square.",
    check: "b6 +6.65 · a king move 0.00",
  },
  {
    id: "square-double",
    level: 2,
    theme: "The square",
    fen: "8/8/8/8/8/6k1/P7/7K b - - 0 1",
    prompt: "Black to move. A pawn on its start square can step two: count its square from a3.",
    solution: ["g3f3", "g3f4"],
    explain: "Kf3 or Kf4 stay inside the square a3–f3–f8–a8. Kf2 or Kg4 step out, and a4 runs.",
    check: "Kf3 −0.10, Kf4 −0.11 · next best Kf2 −8.44",
  },
];

/** XLIV · The Clearing: take the opposition. */
export const CLEARING: Puzzle[] = [
  {
    id: "clearing-file",
    level: 2,
    theme: "Opposition",
    fen: "8/4k3/8/8/3PK3/8/8/8 w - - 0 1",
    prompt: "White to move. Win the pawn ending: face the black king with one square between.",
    solution: ["e4e5"],
    explain: "Ke5 takes the opposition on the file. Black has to give way, and the white king walks to the key squares in front of the pawn.",
    check: "Ke5 +6.49 · next best Kd5 0.00",
  },
  {
    id: "clearing-rank",
    level: 2,
    theme: "Opposition",
    fen: "8/8/4k3/2K5/3P4/8/8/8 w - - 0 1",
    prompt: "White to move. The opposition works along a rank too.",
    solution: ["c5c6"],
    explain: "Kc6: the kings face each other on the sixth rank. Black must step aside, and the white king reaches d7 or the pawn's key squares.",
    check: "Kc6 +6.64 · next best d5 0.00",
  },
  {
    id: "clearing-front",
    level: 3,
    theme: "Opposition",
    fen: "3k4/8/4K3/3P4/8/8/8/8 w - - 0 1",
    prompt: "White to move. Step in front of the pawn with the opposition.",
    solution: ["e6d6"],
    explain: "Kd6: the king is in front of its pawn with the opposition. Black must give way, and the pawn walks through.",
    check: "Kd6 +6.60 · next best Kf6 0.00",
  },
];

/** The play-outs: start positions (your colour is the side to move unless noted). */
export const GERMANIA_FENS = {
  /** XLI · The Rhine: K + Q vs K, mate in 10 (Stockfish: mate in 8). */
  rhine: "8/8/8/4k3/8/8/8/3QK3 w - - 0 1",
  /** XLII · Castra Vetera: K + R vs K, mate in 16. */
  vetera: "8/8/8/4k3/8/8/8/R3K3 w - - 0 1",
  /** XLV · The Ford of the Ems: K + P vs K, the king in front, promote within 20 (+6.7). */
  ems: "4k3/8/8/4K3/4P3/8/8/8 w - - 0 1",
  /** XLVII · Philidor's Line (1777): you defend as Black; the rook on the sixth rank; hold 20 moves (0.00). */
  philidor: "4k3/R7/7r/4P3/4K3/8/8/8 w - - 0 1",
  /** XLIX · The Weser: an extra knight, mate within 80 against Stockfish's level 3 (+3). */
  weser: "2r3k1/5pp1/7p/8/8/7P/5PP1/R3N1K1 w - - 0 1",
  /** L · The Eagles: the Lucena position (Salvio, 1634): build the bridge and queen the pawn (+6.6). */
  lucena: "3K4/3P2k1/8/8/8/8/2r5/5R2 w - - 0 1",
} as const;
