// Odds games (Derviş, levels round): Stockfish starts normal chess without its queen, a rook or a knight.
// Built as a start position, the same way a custom army is. Not normal chess, so it is labelled on the plate
// and the header; odds games earn half the XP and do not move the ladder.
import { Chess } from "chess.js";

export type OddsId = "none" | "q" | "r" | "n";

export const ODDS: readonly { id: OddsId; label: string; short: string }[] = [
  { id: "none", label: "None", short: "" },
  { id: "q", label: "Queen", short: "no queen" },
  { id: "r", label: "Rook", short: "no rook" },
  { id: "n", label: "Knight", short: "no knight" },
];

const KEY = "legio.odds";
export function savedOdds(): OddsId {
  try {
    const v = localStorage.getItem(KEY);
    return ODDS.some((o) => o.id === v) ? (v as OddsId) : "none";
  } catch {
    return "none";
  }
}
export function saveOdds(o: OddsId) {
  try {
    localStorage.setItem(KEY, o);
  } catch {
    /* this visit only */
  }
}

/** The queen's side pieces go: the queen, the a-file rook (with its castling right), the b-file knight. */
const SQUARE: Record<Exclude<OddsId, "none">, string> = { q: "d1", r: "a1", n: "b1" };

/** The start position with Stockfish's (`engine`'s) piece taken off. */
export function oddsFen(fen: string, odds: OddsId, engine: "w" | "b"): string {
  if (odds === "none") return fen;
  const sq = SQUARE[odds].replace("1", engine === "w" ? "1" : "8");
  const c = new Chess(fen);
  c.remove(sq as Parameters<Chess["remove"]>[0]);
  const parts = c.fen().split(" ");
  if (odds === "r") {
    const castle = parts[2].replace(engine === "w" ? "Q" : "q", "");
    parts[2] = castle || "-";
  }
  return parts.join(" ");
}
