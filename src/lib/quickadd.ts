// Quick add for the army editor: "+" puts a piece on a sensible free square, "−" takes one away,
// "Clear" leaves the two kings, "Mirror" copies one army to the other side.
import { counts, inCheck, mirror, type Board, type Color, type Kind, type Piece } from "./position";

const CENTRE = ["d", "e", "c", "f", "b", "g", "a", "h"];
const HOME: Partial<Record<Kind, string[]>> = { Q: ["d"], R: ["a", "h"], B: ["c", "f"], N: ["b", "g"] };

/** Squares in the order "+" tries them, for White (Black uses the mirrored ranks). */
function order(kind: Kind): string[] {
  const out: string[] = [];
  const rank = (r: number, files: string[]) => files.forEach((f) => out.push(`${f}${r}`));
  if (kind === "P") {
    // ranks 2 then 3, then further up; never 1 or 8
    for (const r of [2, 3, 4, 5, 6, 7]) rank(r, ["e", "d", "c", "f", "b", "g", "a", "h"]);
    return out;
  }
  rank(1, [...(HOME[kind] ?? []), ...CENTRE.filter((f) => !(HOME[kind] ?? []).includes(f))]);
  for (const r of [3, 2, 4, 5, 6, 7, 8]) rank(r, CENTRE);
  return out;
}
const flip = (sq: string, side: Color) => (side === "w" ? sq : `${sq[0]}${9 - Number(sq[1])}`);
export const quickOrder = (kind: Kind, side: Color) => order(kind).map((sq) => flip(sq, side));

/** Why one more piece of this kind is not allowed (pawn, piece and promotion limits), or "". */
export function addLimit(board: Board, side: Color, kind: Kind): string {
  const c = counts(board, side);
  c[kind]++;
  const total = c.K + c.Q + c.R + c.B + c.N + c.P;
  if (kind === "P" && c.P > 8) return "8 pawns at most.";
  if (total > 16) return "16 pieces at most, king included.";
  const extra = Math.max(0, c.Q - 1) + Math.max(0, c.R - 2) + Math.max(0, c.B - 2) + Math.max(0, c.N - 2);
  if (extra > 8 - Math.min(8, c.P)) return "Each extra piece uses up one pawn: remove a pawn first.";
  return "";
}

/** The square for one more piece, or null when none is free (and safe: White may not give check). */
export function quickSquare(board: Board, side: Color, kind: Kind): string | null {
  for (const sq of quickOrder(kind, side)) {
    if (board[sq]) continue;
    const next = { ...board, [sq]: `${side}${kind}` as Piece };
    // never give check: Black may not start in check (White moves first), and "+" shouldn't check White either
    const them: Color = side === "w" ? "b" : "w";
    if (inCheck(next, them) && !inCheck(board, them)) continue;
    return sq;
  }
  return null;
}

/** The piece "−" removes: the last one "+" added if it is still there, else the one furthest along the "+" order. */
export function quickRemoveSquare(board: Board, side: Color, kind: Kind, added: string[]): string | null {
  const p = `${side}${kind}`;
  for (let i = added.length - 1; i >= 0; i--) if (board[added[i]] === p) return added[i];
  const list = quickOrder(kind, side);
  const on = Object.keys(board).filter((sq) => board[sq] === p);
  on.sort((a, b) => list.indexOf(b) - list.indexOf(a));
  return on[0] ?? null;
}

const kingSquare = (b: Board, side: Color) => Object.keys(b).find((sq) => b[sq] === `${side}K`);

/** Everything off but the two kings (missing kings go to e1 / e8, or the nearest free back-rank square). */
export function clearBoard(board: Board): Board {
  const out: Board = {};
  for (const side of ["w", "b"] as Color[]) {
    const k = kingSquare(board, side);
    if (k) out[k] = `${side}K`;
  }
  for (const side of ["w", "b"] as Color[]) {
    if (kingSquare(out, side)) continue;
    const r = side === "w" ? 1 : 8;
    const sq = ["e", ...CENTRE].map((f) => `${f}${r}`).find((s) => !out[s]);
    if (sq) out[sq] = `${side}K`;
  }
  return out;
}

/** The other side becomes the mirror image of `side`'s army (same pieces, own half of the board). */
export function mirrorArmy(board: Board, side: Color): { board: Board; dropped: number } {
  const own: Board = {};
  for (const [sq, p] of Object.entries(board)) if (p && p[0] === side) own[sq] = p;
  const out: Board = { ...own };
  let dropped = 0;
  for (const [sq, p] of Object.entries(mirror(own))) {
    if (!p) continue;
    if (out[sq]) dropped++;
    else out[sq] = p;
  }
  return { board: out, dropped };
}
