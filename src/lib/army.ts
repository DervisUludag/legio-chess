// What a banner says about an army: its signature piece (the emblem), a short name, and the rows.
import { counts, fromFen, type Board, type Color, type Kind } from "./position";
import type { Preset } from "./battles";
import { armyValue, fmtPts } from "./values";

export const ARMY_ORDER: Kind[] = ["Q", "R", "B", "N", "P"];
const RANK: Record<Kind, number> = { K: 0, Q: 9, R: 5, B: 3, N: 3, P: 1 };
export const PIECE_NAME: Record<Kind, [string, string]> = {
  K: ["King", "Kings"],
  Q: ["Queen", "Queens"],
  R: ["Rook", "Rooks"],
  B: ["Bishop", "Bishops"],
  N: ["Knight", "Knights"],
  P: ["Pawn", "Pawns"],
};
export const pieceCount = (k: Kind, n: number) => `${n} ${PIECE_NAME[k][n === 1 ? 0 : 1]}`;

/** Piece types on the board for one side (kings left out), highest value first. */
export const kindsOf = (c: Record<Kind, number>) => ARMY_ORDER.filter((k) => c[k] > 0);

/**
 * The army's signature piece: the highest-value type the other side lacks or has fewer of
 * (tie: value, then the larger count, then the bishop). Same armies, or more pawns only: the army's
 * highest-value type.
 * A lone king: "K".
 */
export function signature(board: Board, side: Color): Kind {
  const mine = counts(board, side);
  const theirs = counts(board, side === "w" ? "b" : "w");
  const better = (a: Kind, b: Kind) => RANK[a] - RANK[b] || mine[a] - mine[b] || (a === "B" ? 1 : b === "B" ? -1 : 0);
  const pick = (list: Kind[]) => list.reduce<Kind | null>((best, k) => (!best || better(k, best) > 0 ? k : best), null);
  // An army that only has more pawns isn't a "pawn army": a pawn emblem is used only when the army has
  // nothing but pawns (8 Pawns vs a Queen); otherwise it falls back to its own highest piece.
  const pieces = kindsOf(mine).some((k) => k !== "P");
  return pick(ARMY_ORDER.filter((k) => mine[k] > theirs[k] && !(k === "P" && pieces))) ?? pick(kindsOf(mine)) ?? "K";
}

/** "5 Knights", "The Queen", "Queen + 8 Pawns", "2 Rooks + Bishop", "15 Pieces", "Lone King". */
export function generatedName(board: Board, side: Color) {
  const c = counts(board, side);
  const kinds = kindsOf(c);
  if (!kinds.length) return "Lone King";
  const part = (k: Kind) => (c[k] === 1 ? PIECE_NAME[k][0] : pieceCount(k, c[k]));
  if (kinds.length === 1) return c[kinds[0]] === 1 ? `The ${PIECE_NAME[kinds[0]][0]}` : pieceCount(kinds[0], c[kinds[0]]);
  if (kinds.length === 2) return `${part(kinds[0])} + ${part(kinds[1])}`;
  return `${kinds.reduce((t, k) => t + c[k], 0)} Pieces`;
}

const sameArmy = (a: Board, b: Board, sa: Color, sb: Color) => {
  const x = counts(a, sa);
  const y = counts(b, sb);
  return ARMY_ORDER.every((k) => x[k] === y[k]);
};

/**
 * The preset's own name while that side still has one of the preset's armies (also after Swap colours),
 * otherwise a generated one.
 */
export function armyName(board: Board, side: Color, preset?: Preset | null) {
  if (preset) {
    const p = fromFen(preset.fen);
    const other: Color = side === "w" ? "b" : "w";
    if (sameArmy(board, p, side, side)) return side === "w" ? preset.a : preset.b;
    if (sameArmy(board, p, side, other)) return other === "w" ? preset.a : preset.b;
  }
  return generatedName(board, side);
}

/** "5 Knights, 15 points" / "The Queen: 1 Queen, 2 Bishops, 2 Knights, 8 Pawns, 29 points". */
export function bannerLabel(board: Board, side: Color, name: string) {
  const c = counts(board, side);
  const rows = kindsOf(c).map((k) => pieceCount(k, c[k]));
  const pts = fmtPts(armyValue(board, side));
  const comp = rows.length > 1 || (rows.length === 1 && rows[0].toLowerCase() !== name.toLowerCase()) ? `: ${rows.join(", ") || "king only"}` : "";
  return `${name}${comp}, ${pts} points`;
}

/** Name size on a banner, in mockup units (the banner is 180 wide); the longest word must fit too. */
export function bannerNameSize(name: string, multi: boolean) {
  const len = name.length;
  const word = Math.max(...name.split(/\s+/).map((w) => w.length));
  const size = multi ? (len <= 9 ? 18 : len <= 12 ? 16 : len <= 16 ? 14.5 : len <= 22 ? 13 : 11.5) : len <= 10 ? 21 : len <= 13 ? 18.5 : len <= 18 ? 16 : len <= 24 ? 14 : 12.5;
  return word > 11 ? Math.min(size, 13) : size;
}

/** The count under the name of a one-type army when the name doesn't already say it ("8 Queens"). */
export function bannerCount(c: Record<Kind, number>, name: string) {
  const kinds = kindsOf(c);
  if (kinds.length !== 1 || c[kinds[0]] < 2) return "";
  const t = pieceCount(kinds[0], c[kinds[0]]);
  return name.toLowerCase().includes(t.toLowerCase()) ? "" : t;
}
