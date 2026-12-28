// Chapter III Britannia's hand-made positions (docs/MARCH_PLAN.md §5): checked with Stockfish 19 by
// scripts/britannia-verify.mjs (multipv 3, depth 20): a one-move task is clearly the best move; a mating line ends in
// mate and every move of yours is the only one that keeps the shortest mate.
import type { Puzzle } from "./puzzles";
import type { PoolPuzzle } from "./pool";

/** XXI · The Crossing: checks, captures, threats, in that order (one move each, PuzzleBoard). */
export const BRITANNIA_ONE: Puzzle[] = [
  {
    id: "crossing-check",
    level: 1,
    theme: "Check first",
    fen: "r7/p4ppp/2k2b2/8/8/8/PP3PPP/4Q1K1 w - - 0 1",
    prompt: "White to move. Look at the checks first. One of them wins the rook.",
    solution: ["e1e4"],
    explain: "Qe4+ checks the king along the diagonal, and the rook on a8 stands behind it. The king steps aside, then Qxa8.",
    check: "Qe4+ +9.64 · next best +6.16",
  },
  {
    id: "crossing-capture",
    level: 2,
    theme: "Capture first",
    fen: "1r4k1/4qppp/8/8/4n3/5P2/PP1Q2PP/5RK1 w - - 0 1",
    prompt: "White to move. The knight attacks your queen and your f2 square. No check helps: look at the captures.",
    solution: ["f3e4"],
    explain: "fxe4 takes the knight that was doing the damage. Moving the queen away would let it stay.",
    check: "fxe4 +0.06 · next best −2.81",
  },
  {
    id: "crossing-threat",
    level: 2,
    theme: "Threat",
    fen: "r5k1/pp3ppp/2n1b3/8/3PP3/5N2/5PPP/3R1BK1 w - - 0 1",
    prompt: "White to move. No good check, no good capture. Find the quiet move that attacks two pieces.",
    solution: ["d4d5"],
    explain: "d5 attacks the knight and the bishop at once. The e-pawn guards d5, and only one of them can get away.",
    check: "d5 +5.35 · next best +2.27",
  },
];

/** A hand-made mating line in the pool puzzle's shape (TrainingBoard): your moves and the replies in between. */
export type LinePuzzle = PoolPuzzle & { theme: string; prompt: string; /** defence moves that are equally good (verify notes only) */ alt?: string[] };
const line = (id: string, theme: string, fen: string, lead: string, moves: string, prompt: string): LinePuzzle => {
  const l = moves.split(" ");
  return { id, theme, prompt, rating: 0, pack: -1, fen, lead, line: l, mateIn1: l.length === 1 };
};

/** XXV · The Fog (smothered mates) and the Thames boss (Réti–Tartakower, Vienna 1910). */
export const BRITANNIA_LINES: LinePuzzle[] = [
  line("fog-one", "Smothered mate", "6rk/6pp/8/6N1/8/8/8/1K6 w - - 0 1", "", "g5f7", "White to move. The king is boxed in by his own men. Mate in one."),
  line("fog-philidor", "Smothered mate", "5r1k/6pp/7N/8/2Q5/8/8/6K1 w - - 0 1", "", "c4g8 f8g8 h6f7", "White to move. Give the queen to fill the last square, then mate. Mate in two."),
  line("fog-queenside", "Smothered mate", "k1r5/pp6/N7/4Q3/8/8/8/6K1 w - - 0 1", "", "e5b8 c8b8 a6c7", "White to move. The same idea on the other wing. Mate in two."),
  line("thames", "Double check", "rnb1kb1r/pp3ppp/2p5/4q3/4n3/3Q4/PPPB1PPP/2KR1BNR w kq - 0 9", "f6e4", "d3d8 e8d8 d2g5 d8c7 g5d8", "Réti–Tartakower, Vienna 1910. White to move: mate in three."),
];
export const THAMES = BRITANNIA_LINES.find((p) => p.id === "thames")!;
export const FOG = BRITANNIA_LINES.filter((p) => p.id.startsWith("fog-"));
