// Blue round 2 (Derviş): the board's stage. Enamel name plates above and below the board (red = you / the
// first army, blue = the other side; the side to move glows a little and says so in words) and an optional thin
// red/blue advantage bar beside the board. Used by Play (Stockfish, a friend), Online and the battle replay.
// (A turn glow on the frame edge was tried and dropped: right next to the glowing plate it only doubled it.)
import { useEffect, useRef, useState, type ReactNode } from "react";
import { SideFlag } from "./Ui";
import { DifficultyMark } from "./Difficulty";
import { difficultyWords } from "../lib/ladder";

export type PlateInfo = {
  /** true: red (you / the first army); false: blue (the other side). */
  a: boolean;
  name: string;
  /** Small second line part, e.g. "White" or "V/X". */
  sub?: string;
  /** Glows: this side is to move. */
  active?: boolean;
  /** Short word on the right ("To move", "Thinking…", "Winner"). */
  tag?: string;
  /** The opponent's ladder step: the D3 difficulty dial between the sublabel and the tag. */
  mark?: number;
};

export function PlayerPlate({ a, name, sub, active, tag, mark, pos }: PlateInfo & { pos: "top" | "bottom" }) {
  return (
    <div className={`plate plate--${a ? "a" : "b"} plate--${pos}${active ? " plate--on" : ""}`}>
      <div className="plate__body">
        <SideFlag a={a} />
        <b className="plate__name">{name}</b>
        {sub ? <span className="plate__sub">{sub}</span> : null}
        {mark !== undefined ? (
          <span className="plate__mark">
            <DifficultyMark kind="dial" step={mark} />
            <span className="sr-only">{difficultyWords(mark)}</span>
          </span>
        ) : null}
        {tag ? <span className="plate__tag">{tag}</span> : null}
      </div>
    </div>
  );
}

/** Centipawns for the red side (above 0 = red better; a mate is ±100000), or null before any evaluation. */
export type Advantage = number | null;

/** "Red +1.2", "Blue mates", "Even". */
function advantageText(cpRed: Advantage) {
  if (cpRed === null) return "not measured yet";
  if (Math.abs(cpRed) >= 100000) return cpRed > 0 ? "Red mates" : "Blue mates";
  const v = Math.abs(cpRed) / 100;
  if (v < 0.05) return "even";
  return `${cpRed > 0 ? "Red" : "Blue"} +${v.toFixed(1)}`;
}

/**
 * Thin vertical eval bar. The leader's colour grows from its own plate's end (red at the bottom when the red
 * plate is at the bottom). Hover, keyboard focus or a tap shows the number.
 */
export function EvalBar({ cpRed, redBottom }: { cpRed: Advantage; redBottom: boolean }) {
  const [show, setShow] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const share = cpRed === null ? 0.5 : Math.abs(cpRed) >= 100000 ? (cpRed > 0 ? 1 : 0) : 0.5 + 0.5 * Math.tanh(cpRed / 400);
  const text = advantageText(cpRed);
  const label = `Advantage: ${text}`;
  const lead = cpRed === null || text === "even" ? "" : cpRed > 0 ? "a" : "b";
  const flash = () => {
    setShow(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setShow(false), 1800);
  };
  return (
    <div
      className={`evalbar${redBottom ? "" : " evalbar--red-top"}${show ? " evalbar--show" : ""}`}
      role="img"
      aria-label={label}
      tabIndex={0}
      onClick={flash}
      onContextMenu={(e) => e.preventDefault()}
    >
      <span className="evalbar__red" style={{ height: `${(share * 100).toFixed(1)}%` }} />
      <span className={`evalbar__num${lead ? ` evalbar__num--${lead}` : ""}`} aria-hidden="true">
        {text === "not measured yet" ? "No eval yet" : text === "even" ? "Even" : text}
      </span>
    </div>
  );
}

/** Board with its plates (top / bottom) and an optional eval bar. */
export function BoardStage({
  top,
  bottom,
  evalBar,
  children,
}: {
  top: PlateInfo;
  bottom: PlateInfo;
  /** Shown beside the board when given. */
  evalBar?: { cpRed: Advantage } | null;
  children: ReactNode;
}) {
  return (
    <div className="stage">
      <PlayerPlate {...top} pos="top" />
      <div className={`stage__row${evalBar ? " stage__row--eval" : ""}`}>
        <div className="stage__board">{children}</div>
        {evalBar ? <EvalBar cpRed={evalBar.cpRed} redBottom={bottom.a} /> : null}
      </div>
      <PlayerPlate {...bottom} pos="bottom" />
    </div>
  );
}
