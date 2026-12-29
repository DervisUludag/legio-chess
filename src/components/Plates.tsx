// Blue round 2 (Derviş): the board's stage. Enamel name plates above and below the board (red = you / the
// first army, blue = the other side; the side to move glows a little and says so in words) and an optional thin
// red/blue advantage bar beside the board. Used by Play (Stockfish, a friend), Online and the battle replay.
// (A turn glow on the frame edge was tried and dropped: right next to the glowing plate it only doubled it.)
import { useEffect, useRef, useState, type ReactNode } from "react";
import { SideFlag } from "./Ui";
import { Avatar } from "./Avatar";
import { DifficultyMark } from "./Difficulty";
import { difficultyWords } from "../lib/ladder";
import { pieceSet, pieceUrl, usePieceSet } from "../lib/pieces";
import type { PlateCaps } from "../lib/captures";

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
  /** The pieces this side has taken and its material lead (src/lib/captures.ts). */
  caps?: PlateCaps;
  /** The player's avatar (in the side's ring colour) in place of the flag; undefined = the flag (bots, armies). */
  avatar?: string | null;
  /** A game clock: the time shown ("4:59", "9.4"), running (this side's clock is going), low (under 20 s). */
  clock?: { text: string; running: boolean; low: boolean; label: string };
};

export function PlayerPlate({ a, name, sub, active, tag, mark, caps, avatar, clock, pos }: PlateInfo & { pos: "top" | "bottom" }) {
  return (
    <div className={`plate plate--${a ? "a" : "b"} plate--${pos}${active ? " plate--on" : ""}`}>
      <div className="plate__body">
        {avatar !== undefined ? <Avatar id={avatar} size={30} ring={a ? "a" : "b"} className="plate__avatar" /> : <SideFlag a={a} />}
        <b className="plate__name">{name}</b>
        {sub ? <span className="plate__sub">{sub}</span> : null}
        {caps && (caps.pieces.length || caps.lead) ? <Captures caps={caps} /> : <span className="plate__fill" />}
        {mark !== undefined ? (
          <span className="plate__mark">
            <DifficultyMark kind="dial" step={mark} />
            <span className="sr-only">{difficultyWords(mark)}</span>
          </span>
        ) : null}
        {tag ? <span className="plate__tag">{tag}</span> : null}
        {clock ? (
          <span className={`plate__clock${clock.running ? " plate__clock--run" : ""}${clock.low ? " plate__clock--low" : ""}`} role="timer" aria-label={clock.label}>
            {clock.text}
          </span>
        ) : null}
      </div>
    </div>
  );
}

const KIND_WORD: Record<string, string> = { P: "pawn", N: "knight", B: "bishop", R: "rook", Q: "queen" };
// the glyph strip's geometry (px, matches .caps in index.css): a glyph, the step inside a group, the gap between groups
const G = 15;
const STEP = 6;
const GAP = 3;

/**
 * Taken pieces as small glyphs in the current set, grouped by kind (pawns, minors, rooks, queens), and "+N" for the
 * side that is ahead. One line: when the plate is too narrow the strip keeps the most valuable pieces and folds the
 * rest (pawns first) into a "+k" count. Spoken as one sentence.
 */
function Captures({ caps }: { caps: PlateCaps }) {
  usePieceSet();
  const ref = useRef<HTMLSpanElement>(null);
  const [room, setRoom] = useState(999);
  useEffect(() => {
    const el = ref.current;
    if (!el || !("ResizeObserver" in window)) return;
    const ro = new ResizeObserver(([e]) => setRoom(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const width = (list: string[], extra: number) => {
    let w = 0;
    let prev = "";
    for (const c of list) {
      w += !prev ? G : c[1] === prev ? STEP : G + GAP;
      prev = c[1];
    }
    return w + (caps.lead ? 26 : 0) + (extra ? 24 : 0);
  };
  // drop the cheapest pieces (the list is cheapest first) until the strip fits
  let shown = caps.pieces;
  while (shown.length && width(shown, caps.pieces.length - shown.length) > room) shown = shown.slice(1);
  const hidden = caps.pieces.length - shown.length;
  const counts = caps.pieces.reduce<Record<string, number>>((m, c) => ((m[c[1]] = (m[c[1]] ?? 0) + 1), m), {});
  const said = Object.entries(counts)
    .map(([k, n]) => `${n} ${KIND_WORD[k]}${n > 1 ? "s" : ""}`)
    .join(", ");
  return (
    <span className="caps" ref={ref}>
      <span className="sr-only">
        {said ? `Took ${said}.` : ""}
        {caps.lead ? ` Ahead by ${caps.lead}.` : ""}
      </span>
      <span className="caps__row" aria-hidden="true">
        {hidden ? <span className="caps__more">+{hidden}</span> : null}
        {shown.map((c, i) => {
          const cls = `caps__p${i === 0 ? " caps__p--first" : c[1] !== shown[i - 1][1] ? " caps__p--group" : ""}`;
          return <img key={i} className={`${cls} piece--${pieceSet()}`} src={pieceUrl(c)} alt="" draggable={false} />;
        })}
        {caps.lead ? <b className="caps__lead">+{caps.lead}</b> : null}
      </span>
    </span>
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
