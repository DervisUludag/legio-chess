// "Who wins?" simulations: Stockfish plays both armies, colours swap every game.
import { Chess } from "chess.js";
import type { Engine } from "./engine";

export const MAX_PLIES = 400; // adjudicated as a draw beyond this (200 moves each)

export type GameEnd = "checkmate" | "stalemate" | "repetition" | "insufficient material" | "50-move rule" | "move limit";

export type GameRecord = {
  index: number;
  /** true: army A had White in this game (the original setup); false: colours swapped. */
  aIsWhite: boolean;
  startFen: string;
  san: string[];
  uci: string[];
  /** "A", "B" or "draw". */
  winner: "A" | "B" | "draw";
  end: GameEnd;
  /** Engine score before each move, from White's side, in centipawns (mate = ±100000). */
  evals: number[];
};

export function endOf(game: Chess, plies: number): GameEnd | null {
  if (game.isCheckmate()) return "checkmate";
  if (game.isStalemate()) return "stalemate";
  if (game.isThreefoldRepetition()) return "repetition";
  if (game.isInsufficientMaterial()) return "insufficient material";
  if (game.isDrawByFiftyMoves()) return "50-move rule";
  if (plies >= MAX_PLIES) return "move limit";
  return null;
}

/** Applies a UCI move to a chess.js game. Returns the SAN, or null if it is not legal. */
export function applyUci(game: Chess, uci: string): string | null {
  try {
    const move = game.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] || undefined });
    return move.san;
  } catch {
    return null;
  }
}

/**
 * Plays one engine-vs-engine game from startFen. onMove is called after every move.
 * Stops early (returns null) when cancelled() becomes true.
 */
export async function playGame(
  engine: Engine,
  startFen: string,
  limit: { nodes: number } | { depth: number },
  onMove: (game: Chess, san: string[]) => void,
  cancelled: () => boolean,
): Promise<{ san: string[]; uci: string[]; evals: number[]; end: GameEnd; winnerColor: "w" | "b" | null } | null> {
  const game = new Chess(startFen);
  const san: string[] = [];
  const uci: string[] = [];
  const evals: number[] = [];
  await engine.newGame();
  for (;;) {
    const end = endOf(game, uci.length);
    if (end) {
      const winnerColor = end === "checkmate" ? (game.turn() === "w" ? "b" : "w") : null;
      return { san, uci, evals, end, winnerColor };
    }
    if (cancelled()) return null;
    // Stockfish with one thread and a fixed node count plays the same game every time.
    // A random ±25 % budget per move makes every game in a series its own game.
    // (An exact depth is deterministic by design: same colours, same game.)
    const search = "depth" in limit ? { depth: limit.depth } : { nodes: Math.round(limit.nodes * (0.75 + Math.random() * 0.5)) };
    const { move, cp } = await engine.search(startFen, uci, search);
    if (!move) {
      // The engine found no move although chess.js did: treat as stalemate.
      return { san, uci, evals, end: "stalemate", winnerColor: null };
    }
    evals.push(game.turn() === "w" ? cp : -cp);
    const s = applyUci(game, move);
    if (!s) throw new Error(`illegal engine move ${move}`);
    san.push(s);
    uci.push(move);
    onMove(game, san);
  }
}

export type Score = { a: number; b: number; draws: number };

export const score = (games: GameRecord[]): Score =>
  games.reduce((s, g) => ({ a: s.a + (g.winner === "A" ? 1 : 0), b: s.b + (g.winner === "B" ? 1 : 0), draws: s.draws + (g.winner === "draw" ? 1 : 0) }), { a: 0, b: 0, draws: 0 });
