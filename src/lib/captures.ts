// Captured pieces beside the plates (CC / Derviş, 28 Dec 2026). Captures come from the move history (so custom
// armies and promotions are right: a promoted queen that is taken shows as a queen); the material lead comes from
// the pieces on the board now, at the standard 1/3/3/5/9.
import { POINTS, type Board } from "./position";

type Move = { color: "w" | "b"; captured?: string };
const ORDER = ["P", "N", "B", "R", "Q"];

/** The pieces each side has taken, as piece codes of the other colour ("bN"), pawns first, queens last. */
export function capturesOf(moves: Move[]): { w: string[]; b: string[] } {
  const out = { w: [] as string[], b: [] as string[] };
  for (const m of moves) if (m.captured) out[m.color].push(`${m.color === "w" ? "b" : "w"}${m.captured.toUpperCase()}`);
  const by = (a: string, b: string) => ORDER.indexOf(a[1]) - ORDER.indexOf(b[1]);
  out.w.sort(by);
  out.b.sort(by);
  return out;
}

/** White's material minus Black's, standard points (kings 0). */
export function materialLead(board: Board): number {
  let d = 0;
  for (const p of Object.values(board)) if (p) d += (p[0] === "w" ? 1 : -1) * POINTS[p[1] as keyof typeof POINTS];
  return d;
}

/** What one plate shows: the pieces that colour took, and its lead when it is ahead. */
export type PlateCaps = { pieces: string[]; lead: number };
export function plateCaps(c: "w" | "b", moves: Move[], board: Board): PlateCaps {
  const lead = materialLead(board) * (c === "w" ? 1 : -1);
  return { pieces: capturesOf(moves)[c], lead: lead > 0 ? lead : 0 };
}
