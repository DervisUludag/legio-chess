// Chapter IV Aegyptus's fixed lines (docs/MARCH_PLAN.md §5), checked with Stockfish 19 by scripts/aegyptus-verify.mjs.
// XXXVIII · The Siege Lines: saving a lost game. The rated pool holds no "equality" puzzles, so two come straight from
// the Lichess open database (CC0; scripts/aegyptus-siege.mjs picked them: tagged equality, every move of yours a
// check, well played), and one is hand-made. XL · The Pharos: the Immortal Game's finish.
import { Chess } from "chess.js";
import type { LinePuzzle } from "./britannia";

/** A Lichess row (CC0) as a line puzzle: the first move is the opponent's, shown as the last move. */
const lichess = (id: string, theme: string, fen: string, moves: string, rating: number, prompt: string): LinePuzzle => {
  const m = moves.split(" ");
  const c = new Chess(fen);
  c.move({ from: m[0].slice(0, 2), to: m[0].slice(2, 4), promotion: m[0][4] });
  return { id, theme, prompt, rating, pack: -1, fen: c.fen(), lead: m[0], line: m.slice(1), mateIn1: false };
};
const hand = (id: string, theme: string, fen: string, lead: string, moves: string, prompt: string): LinePuzzle => ({ id, theme, prompt, rating: 0, pack: -1, fen, lead, line: moves.split(" "), mateIn1: false });

export const SIEGE: LinePuzzle[] = [
  lichess("EFmqu", "Perpetual check", "2krr3/1pp3RR/p7/5p2/2b5/4n3/P3B1P1/2K5 b - - 1 29", "c4e2 g7c7 c8b8 c7b7 b8a8 b7a7", 1043, "White to move. Black is a piece up. Your two rooks can check for ever: find the start."),
  lichess("00XCT", "Sacrifice for the draw", "6Q1/7K/2k5/3r4/8/8/8/8 w - - 5 82", "h7h8 d5h5 g8h7 h5h7", 975, "Black to move. A queen against a rook is lost. Unless the rook can force a trade."),
  hand("siege-stalemate", "Stalemate trick", "8/7k/6p1/8/8/p7/P1q5/K5R1 w - - 0 1", "", "g1h1", "White to move. Your king has no move left. Give the rook away with check, and keep giving it."),
];

/** XL · The Pharos: Anderssen–Kieseritzky, London 1851, after 20…Na6: 21.Nxg7+ Kd8 22.Qf6+! Nxf6 23.Be7#. */
export const PHAROS: LinePuzzle = hand("pharos", "Sacrifice for mate", "r1b1k1nr/p2p1ppp/n2B4/1p1NPN1P/6P1/3P1Q2/P1P1K3/q5b1 w kq - 2 21", "b8a6", "f5g7 e8d8 f3f6 g8f6 d6e7", "Anderssen–Kieseritzky, London 1851. Down two rooks and a bishop. White to move: mate in three.");
