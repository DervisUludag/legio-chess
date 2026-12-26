// Board model for the army builder: a map from square ("a1".."h8") to a piece code ("wQ", "bN", ...).
// Positions always start with White to move, no castling and no en passant.

export type Color = "w" | "b";
export type Kind = "K" | "Q" | "R" | "B" | "N" | "P";
export type Piece = `${Color}${Kind}`;
export type Board = Partial<Record<string, Piece>>;

export const FILES = ["a", "b", "c", "d", "e", "f", "g", "h"];
export const POINTS: Record<Kind, number> = { K: 0, Q: 9, R: 5, B: 3, N: 3, P: 1 };
export const KIND_NAME: Record<Kind, string> = { K: "King", Q: "Queen", R: "Rook", B: "Bishop", N: "Knight", P: "Pawn" };

export const STANDARD_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w - - 0 1";

export const square = (file: number, rank: number) => `${FILES[file]}${rank + 1}`;

/** Board part of a FEN -> board map. */
export function fromFen(fen: string): Board {
  const board: Board = {};
  const rows = fen.split(" ")[0].split("/");
  rows.forEach((row, i) => {
    const rank = 7 - i;
    let file = 0;
    for (const ch of row) {
      if (/\d/.test(ch)) {
        file += Number(ch);
        continue;
      }
      const color: Color = ch === ch.toUpperCase() ? "w" : "b";
      board[square(file, rank)] = `${color}${ch.toUpperCase() as Kind}`;
      file += 1;
    }
  });
  return board;
}

/** Board map -> full FEN (White to move, no castling, no en passant). */
export function toFen(board: Board, turn: Color = "w"): string {
  const rows: string[] = [];
  for (let rank = 7; rank >= 0; rank--) {
    let row = "";
    let empty = 0;
    for (let file = 0; file < 8; file++) {
      const p = board[square(file, rank)];
      if (!p) {
        empty += 1;
        continue;
      }
      if (empty) row += empty;
      empty = 0;
      row += p[0] === "w" ? p[1] : p[1].toLowerCase();
    }
    if (empty) row += empty;
    rows.push(row);
  }
  return `${rows.join("/")} ${turn} - - 0 1`;
}

/** Swap the two armies: mirror the board top to bottom and swap colours. Army A now plays Black. */
export function mirror(board: Board): Board {
  const out: Board = {};
  for (const [sq, p] of Object.entries(board)) {
    if (!p) continue;
    const file = FILES.indexOf(sq[0]);
    const rank = Number(sq[1]) - 1;
    out[square(file, 7 - rank)] = `${p[0] === "w" ? "b" : "w"}${p[1] as Kind}`;
  }
  return out;
}

export function counts(board: Board, color: Color): Record<Kind, number> {
  const c: Record<Kind, number> = { K: 0, Q: 0, R: 0, B: 0, N: 0, P: 0 };
  for (const p of Object.values(board)) if (p && p[0] === color) c[p[1] as Kind] += 1;
  return c;
}

export function points(board: Board, color: Color): number {
  const c = counts(board, color);
  return (Object.keys(c) as Kind[]).reduce((sum, k) => sum + c[k] * POINTS[k], 0);
}

/** Short army description, e.g. "Q + 2R + 8P". */
export function describe(board: Board, color: Color): string {
  const c = counts(board, color);
  const parts = (["Q", "R", "B", "N", "P"] as Kind[]).filter((k) => c[k]).map((k) => (c[k] > 1 ? `${c[k]}${k}` : k));
  return parts.length ? parts.join(" + ") : "lone king";
}

const attacks = (board: Board, from: string, target: string): boolean => {
  const p = board[from];
  if (!p) return false;
  const fx = FILES.indexOf(from[0]), fy = Number(from[1]) - 1;
  const tx = FILES.indexOf(target[0]), ty = Number(target[1]) - 1;
  const dx = tx - fx, dy = ty - fy;
  const kind = p[1];
  const clear = (sx: number, sy: number) => {
    let x = fx + sx, y = fy + sy;
    while (x !== tx || y !== ty) {
      if (board[square(x, y)]) return false;
      x += sx;
      y += sy;
    }
    return true;
  };
  switch (kind) {
    case "P":
      return Math.abs(dx) === 1 && dy === (p[0] === "w" ? 1 : -1);
    case "N":
      return (Math.abs(dx) === 1 && Math.abs(dy) === 2) || (Math.abs(dx) === 2 && Math.abs(dy) === 1);
    case "K":
      return Math.max(Math.abs(dx), Math.abs(dy)) === 1;
    case "B":
      return Math.abs(dx) === Math.abs(dy) && dx !== 0 && clear(Math.sign(dx), Math.sign(dy));
    case "R":
      return (dx === 0) !== (dy === 0) && clear(Math.sign(dx), Math.sign(dy));
    case "Q":
      return ((Math.abs(dx) === Math.abs(dy) && dx !== 0) || ((dx === 0) !== (dy === 0))) && clear(Math.sign(dx), Math.sign(dy));
  }
  return false;
};

export function inCheck(board: Board, color: Color): boolean {
  const king = Object.entries(board).find(([, p]) => p === `${color}K`)?.[0];
  if (!king) return false;
  return Object.entries(board).some(([sq, p]) => p && p[0] !== color && attacks(board, sq, king));
}

/**
 * Material limits. Stockfish assumes positions that could arise in a real game
 * (≤ 8 pawns per side, at most 16 units per side, promoted pieces within the pawn budget)
 * and may crash on anything else, so the builder refuses such armies.
 */
export function validate(board: Board): string[] {
  const errors: string[] = [];
  for (const color of ["w", "b"] as Color[]) {
    const name = color === "w" ? "White" : "Black";
    const c = counts(board, color);
    if (c.K !== 1) errors.push(`${name} needs exactly one king.`);
    if (c.P > 8) errors.push(`${name} has more than 8 pawns.`);
    const total = c.K + c.Q + c.R + c.B + c.N + c.P;
    if (total > 16) errors.push(`${name} has more than 16 pieces.`);
    const extra = Math.max(0, c.Q - 1) + Math.max(0, c.R - 2) + Math.max(0, c.B - 2) + Math.max(0, c.N - 2);
    if (extra > 8 - Math.min(8, c.P)) {
      errors.push(`${name}: too many extra pieces. Each extra queen, rook, bishop or knight uses one pawn (max ${8 - Math.min(8, c.P)} more).`);
    }
  }
  for (const [sq, p] of Object.entries(board)) {
    if (p && p[1] === "P" && (sq[1] === "1" || sq[1] === "8")) errors.push(`Pawn on ${sq}: pawns can't stand on the first or last rank.`);
  }
  if (inCheck(board, "b")) errors.push("Black's king is in check, but White moves first. Move a piece.");
  const wk = Object.entries(board).find(([, p]) => p === "wK")?.[0];
  const bk = Object.entries(board).find(([, p]) => p === "bK")?.[0];
  if (wk && bk && attacks({ [wk]: "wK" }, wk, bk)) errors.push("The two kings can't stand next to each other.");
  return errors;
}

export const kingsOnly = (): Board => ({ e1: "wK", e8: "bK" });
