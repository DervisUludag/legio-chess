// "Vexilla" army banner (Astra O1, picked by Derviş 26 Dec 2026). Static layers come from
// scripts/banner-art.mjs (public/banners/); everything about the army is live: the signature emblem,
// the name, the composition rows, the points stripe and the total. Cloth colours: --cloth-a / --cloth-b.
import type { CSSProperties } from "react";
import { counts, type Board, type Color } from "../lib/position";
import { stripeValue, usePointsSystem } from "../lib/values";
import { bannerLabel, kindsOf, pieceCount, signature } from "../lib/army";
import { fmtPts, pointsOf } from "./Ui";

const SRC = "/banners/";

type Props = {
  board: Board;
  side: Color;
  name: string;
  /** Points of the bigger army: the full width of both stripes. */
  budget: number;
  /** The gold glow (and the check seal when `seal`). */
  lit?: boolean;
  seal?: boolean;
  onClick?: () => void;
  /** Extra words for the button's accessible name, e.g. "Pick". */
  verb?: string;
  pressed?: boolean;
};

export function Vexillum({ board, side, name, budget, lit, seal, onClick, verb, pressed }: Props) {
  usePointsSystem();
  const i = side === "w" ? 0 : 1;
  const c = counts(board, side);
  const kinds = kindsOf(c);
  const emblem = signature(board, side);
  const multi = kinds.length > 1;
  const pts = pointsOf(board, side);
  const len = name.length;
  // longest word decides too: "Knights" must fit on one line of the cloth
  const word = Math.max(...name.split(/\s+/).map((w) => w.length));
  const nameSize = multi
    ? len <= 9 ? 18 : len <= 12 ? 16 : len <= 16 ? 14.5 : 13
    : len <= 10 ? 21 : len <= 13 ? 18.5 : len <= 18 ? 16 : 14;
  const style = { "--cloth": `var(--cloth-${side === "w" ? "a" : "b"})`, "--name": word > 11 ? Math.min(nameSize, 13) : nameSize } as CSSProperties;
  // stripe: one gold segment per piece type, width = its points / budget; the rest stays dark
  const segs = kinds.map((k) => ({ k, share: stripeValue(k, c[k]) / Math.max(budget, 1e-9) }));
  const used = segs.reduce((t, s) => t + s.share, 0);

  const art = (
    <div className={`vex vex--${i}${multi ? " vex--multi" : ""}${kinds.length >= 4 ? " vex--dense" : ""}${lit ? " vex--lit" : ""}`} style={style}>
      <img className="vex__glow" src={`${SRC}glow-${i}.webp`} alt="" aria-hidden="true" />
      <img className="vex__art" src={`${SRC}art-${i}.webp`} alt="" aria-hidden="true" />
      <div className="vex__tint" aria-hidden="true">
        <img src={`${SRC}shade-${i}.webp`} alt="" />
      </div>
      <div className="vex__body" aria-hidden="true">
        <div className="vex__emblem">
          <img src={`${SRC}${emblem === "K" ? "laurel" : `emblem-${emblem}`}.webp`} alt="" />
          {emblem === "K" ? <span className="pc">♚︎</span> : null}
        </div>
        <b className="vex__name">{name}</b>
        {!multi && kinds.length === 1 && c[kinds[0]] > 1 && !name.toLowerCase().includes(pieceCount(kinds[0], c[kinds[0]]).toLowerCase()) ? (
          <span className="vex__count">{pieceCount(kinds[0], c[kinds[0]])}</span>
        ) : null}
        {multi ? (
          <ul className="vex__rows">
            {kinds.map((k) => (
              <li key={k}>
                <img src={`${SRC}mini-${k}.webp`} alt="" />
                <span>{pieceCount(k, c[k])}</span>
              </li>
            ))}
          </ul>
        ) : null}
        <span className="vex__stripe">
          {segs.map((s, n) => (
            <i key={s.k} className={`vex__seg vex__seg--${n % 3}`} style={{ width: `${Math.min(1, s.share) * 100}%` }} />
          ))}
          {used < 0.999 ? <i className="vex__rest" /> : null}
        </span>
        <span className="vex__pts">{fmtPts(pts)} pts</span>
        <i className="vex__loz" />
      </div>
      {seal ? <img className="vex__seal" src={`${SRC}seal.webp`} alt="" aria-hidden="true" /> : null}
    </div>
  );
  if (!onClick) return <div role="img" aria-label={bannerLabel(board, side, name)}>{art}</div>;
  return (
    <button type="button" className="vex-btn" onClick={onClick} aria-pressed={pressed} aria-label={`${verb ? verb + " " : ""}${bannerLabel(board, side, name)}`}>
      {art}
    </button>
  );
}

export function VsMedal() {
  return <img className="vs-medal" src={`${SRC}vs.webp`} alt="" aria-hidden="true" />;
}
