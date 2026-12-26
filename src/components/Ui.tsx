// Shared C5 pieces: the banner logo, army flags (stripe width = points), level standards I–X.
import type { ReactNode } from "react";
import { counts, POINTS, type Board, type Color, type Kind } from "../lib/position";

export const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];

/** Text glyphs (U+FE0E keeps them from turning into emoji). Used only on flags and chips. */
export const GLYPH: Record<Kind, string> = { K: "♚︎", Q: "♛︎", R: "♜︎", B: "♝︎", N: "♞︎", P: "♟︎" };
const NAME: Record<Kind, string> = { K: "king", Q: "queen", R: "rook", B: "bishop", N: "knight", P: "pawn" };
const ORDER: Kind[] = ["Q", "R", "B", "N", "P"];
const TONE: Record<Kind, string> = { K: "queen", Q: "queen", R: "rook", B: "bishop", N: "knight", P: "pawn" };

/** The swallow-tail banner with a knight over "L". size "lg" on Home, "sm" on the other screens. */
export function Logo({ size = "sm" }: { size?: "lg" | "sm" }) {
  return (
    <div className={`logo logo--${size}`} aria-hidden="true">
      <span className="logo__knight" />
      <b>L</b>
    </div>
  );
}

/** Points of the bigger army: the 100 % width of both flags. */
export const budgetOf = (board: Board) => Math.max(1, pointsOf(board, "w"), pointsOf(board, "b"));
export const pointsOf = (board: Board, side: Color) => {
  const c = counts(board, side);
  return ORDER.reduce((s, k) => s + POINTS[k] * c[k], 0);
};

export const pieceLabel = (k: Kind, n: number) => `${n} ${NAME[k]}${n === 1 ? "" : "s"}`;

/** Army flag: one stripe per piece type, stripe width = its points / budget. Hatched = points not used. */
export function Flag({ board, side, budget, banner, width = 170 }: { board: Board; side: Color; budget: number; banner?: boolean; width?: number }) {
  const c = counts(board, side);
  const parts = ORDER.filter((k) => c[k] > 0);
  const label = parts.map((k) => pieceLabel(k, c[k])).join(", ") || "no pieces";
  return (
    <div className={`flag flag--${side}${banner ? " flag--banner" : ""}`} role="img" aria-label={`${side === "w" ? "White" : "Black"}: ${label}`}>
      {parts.map((k) => {
        const share = (POINTS[k] * c[k]) / budget;
        const px = share * width;
        return (
          <i key={k} style={{ width: `${share * 100}%`, background: `var(--army-${side === "w" ? "white" : "black"}-${TONE[k]})` }}>
            {px >= 30 ? <b>{c[k]}</b> : null}
            {px >= 12 ? <span className="pc">{GLYPH[k]}</span> : null}
          </i>
        );
      })}
    </div>
  );
}

/** Legend under the flag of the side being edited: "2 rooks · 10 pts". */
export function Legend({ board, side }: { board: Board; side: Color }) {
  const c = counts(board, side);
  const parts = ORDER.filter((k) => c[k] > 0);
  return (
    <ul className="legend">
      {parts.map((k) => (
        <li key={k}>
          <s style={{ background: `var(--army-${side === "w" ? "white" : "black"}-${TONE[k]})` }} className={`flag--${side}`}>
            <span className="pc">{GLYPH[k]}</span>
          </s>
          {pieceLabel(k, c[k])} · {POINTS[k] * c[k]} pts
        </li>
      ))}
    </ul>
  );
}

/** Ten level standards in two rows. done = levels below the current one. */
export function Standards({ level, onPick, label = "Stockfish level" }: { level: number; onPick: (n: number) => void; label?: string }) {
  return (
    <div className="stds" role="radiogroup" aria-label={label}>
      {ROMAN.map((r, i) => {
        const n = i + 1;
        return (
          <button
            key={r}
            type="button"
            role="radio"
            aria-checked={n === level}
            aria-label={`Level ${n} of 10`}
            className={`std${n < level ? " std--done" : n === level ? " std--on" : ""}`}
            onClick={() => onPick(n)}
          >
            {r}
          </button>
        );
      })}
    </div>
  );
}

/** Two-way (or more) switch, 44 px high. */
export function Seg<T extends string | number>({ options, value, onChange, label }: { options: { id: T; label: ReactNode }[]; value: T; onChange: (v: T) => void; label: string }) {
  return (
    <div className="segc" role="radiogroup" aria-label={label} style={{ gridTemplateColumns: `repeat(${options.length}, 1fr)` }}>
      {options.map((o) => (
        <button key={String(o.id)} type="button" role="radio" aria-checked={o.id === value} className={o.id === value ? "on" : ""} onClick={() => onChange(o.id)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export const LEVEL_KEY = "legio.level";
export const savedLevel = () => Math.min(10, Math.max(1, Number(localStorage.getItem(LEVEL_KEY)) || 5));
export const saveLevel = (n: number) => localStorage.setItem(LEVEL_KEY, String(n));

/** "one queen, two rooks and eight pawns" — the army in words (kings left out). */
export function armyInWords(board: Board, side: Color) {
  const WORD = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
  const c = counts(board, side);
  const parts = ORDER.filter((k) => c[k] > 0).map((k) => `${WORD[c[k]] ?? c[k]} ${NAME[k]}${c[k] === 1 ? "" : "s"}`);
  if (!parts.length) return "a lone king";
  return parts.length === 1 ? parts[0] : `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}`;
}
