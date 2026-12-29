// Promotion is the player's choice (Codex QA L06: a forced queen turned a win into stalemate): the queen first and
// lit (one tap), then rook, bishop and knight. Shown over the board; Escape or Cancel takes the move back.
import { useEffect, useRef } from "react";
import { pieceUrl, usePieceSet } from "../lib/pieces";

const KINDS = [
  { k: "q", name: "Queen" },
  { k: "r", name: "Rook" },
  { k: "b", name: "Bishop" },
  { k: "n", name: "Knight" },
] as const;
export type PromoKind = (typeof KINDS)[number]["k"];

export function PromotionPicker({ color, onPick, onCancel }: { color: "w" | "b"; onPick: (k: PromoKind) => void; onCancel: () => void }) {
  usePieceSet();
  const first = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    first.current?.focus({ preventScroll: true });
    const k = (e: KeyboardEvent) => e.key === "Escape" && onCancel();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onCancel]);
  return (
    <div className="promo-pick-over" onClick={(e) => e.target === e.currentTarget && onCancel()}>
      <div className="promo-pick-box" role="dialog" aria-modal="true" aria-label="Promote the pawn to">
        <p className="promo-pick-box__h">Promote to</p>
        <div className="promo-pick-box__row">
          {KINDS.map(({ k, name }, i) => (
            <button key={k} ref={i === 0 ? first : undefined} type="button" className={`promo-choice${i === 0 ? " promo-choice--first" : ""}`} onClick={() => onPick(k)} aria-label={name} title={name}>
              <img src={pieceUrl(`${color}${k.toUpperCase()}`)} alt="" draggable={false} />
              <span>{name}</span>
            </button>
          ))}
        </div>
        <button type="button" className="link link--small" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </div>
  );
}
