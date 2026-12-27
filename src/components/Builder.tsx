import { useMemo, useState } from "react";
import { Board } from "./Board";
import { EngineInfo } from "./EngineInfo";
import { pieceUrl, usePieceSet } from "../lib/pieces";
import { GLYPH, Logo, ShortChip, budgetOf, fmtPts, pointsOf } from "./Ui";
import { Vexillum, VsMedal } from "./Vexillum";
import { armyName } from "../lib/army";
import { addLimit, clearBoard, mirrorArmy, quickRemoveSquare, quickSquare } from "../lib/quickadd";
import { stripeValue, usePointsSystem } from "../lib/values";
import { PRESETS } from "../lib/battles";
import { counts, fromFen, mirror, STANDARD_FEN, validate, KIND_NAME, type Board as BoardMap, type Color, type Kind, type Piece } from "../lib/position";
import { battleFromPreset, type Battle } from "../state";
import type { Preset } from "../lib/battles";

const TRAY: Kind[] = ["Q", "R", "B", "N", "P"];

type Props = {
  battle: Battle;
  setBattle: (b: Battle) => void;
  onPlay: () => void;
  /** Runs 2 fast games at once. */
  onRun: () => void;
  /** Opens the simulation settings (more games, deeper search). */
  onSimulate: () => void;
  onShare: () => void;
};

const pawnRankOk = (sq: string) => sq[1] !== "1" && sq[1] !== "8";

/**
 * Army editor. Tap a piece on the board to select it, then Remove, Swap (pick the new piece
 * in the tray) or tap an empty square to move it. Tap a tray piece to place new ones.
 */
export function Builder({ battle, setBattle, onPlay, onRun, onSimulate, onShare }: Props) {
  const [side, setSide] = useState<Color>("w");
  const [selected, setSelected] = useState<string | null>(null);
  const [tool, setTool] = useState<Kind | null>(null);
  const [swapping, setSwapping] = useState(false);
  const [history, setHistory] = useState<Battle[]>([]);
  const [note, setNote] = useState("");
  // the preset this setup started from: its army names stay while an army still matches it
  const [origin, setOrigin] = useState<Preset | null>(battle.preset ?? null);
  // squares filled by "+", per piece (e.g. "wN"), so "−" takes the last one added
  const [added, setAdded] = useState<Record<string, string[]>>({});

  usePointsSystem();
  usePieceSet();
  const board = battle.board;
  const errors = useMemo(() => validate(board), [board]);
  const budget = budgetOf(board);
  const pw = pointsOf(board, "w");
  const pb = pointsOf(board, "b");
  const selPiece = selected ? board[selected] : undefined;
  const c = counts(board, side);

  const named = (next: BoardMap, from: Preset | null = origin): Battle => {
    const nameA = armyName(next, "w", from);
    const nameB = armyName(next, "b", from);
    return { board: next, title: `${nameA} vs ${nameB}`, nameA, nameB };
  };
  const commit = (next: BoardMap, msg = "") => {
    setHistory((h) => [...h.slice(-49), battle]);
    setBattle(named(next));
    setNote(msg);
  };

  const plus = (s: Color, k: Kind) => {
    const limit = addLimit(board, s, k);
    if (limit) return setNote(limit);
    const sq = quickSquare(board, s, k);
    if (!sq) return setNote(`No free square for a ${KIND_NAME[k].toLowerCase()}. Remove a piece or place it on the board.`);
    setAdded((a) => ({ ...a, [s + k]: [...(a[s + k] ?? []), sq] }));
    setSelected(null);
    setSwapping(false);
    commit({ ...board, [sq]: `${s}${k}` as Piece }, `${s === "w" ? "White" : "Black"} ${KIND_NAME[k].toLowerCase()} on ${sq}.`);
  };
  const minus = (s: Color, k: Kind) => {
    const sq = quickRemoveSquare(board, s, k, added[s + k] ?? []);
    if (!sq) return;
    const next = { ...board };
    delete next[sq];
    setAdded((a) => ({ ...a, [s + k]: (a[s + k] ?? []).filter((x) => x !== sq) }));
    if (selected === sq) setSelected(null);
    commit(next, `${s === "w" ? "White" : "Black"} ${KIND_NAME[k].toLowerCase()} on ${sq} removed.`);
  };
  const startFrom = (next: BoardMap, msg: string, from: Preset | null = origin) => {
    setHistory((h) => [...h.slice(-49), battle]);
    setOrigin(from);
    setBattle(named(next, from));
    setAdded({});
    setSelected(null);
    setTool(null);
    setSwapping(false);
    setNote(msg);
  };

  const undo = () => {
    const prev = history[history.length - 1];
    if (!prev) return;
    setHistory((h) => h.slice(0, -1));
    setBattle(prev);
    setSelected(null);
    setSwapping(false);
    setNote("Undone.");
  };

  const switchSide = (s: Color) => {
    setSide(s);
    setSelected(null);
    setTool(null);
    setSwapping(false);
    setNote("");
  };

  const tap = (sq: string) => {
    const here = board[sq];
    // 1. Placing a new piece from the tray.
    if (tool) {
      if (!here) {
        if (tool === "P" && !pawnRankOk(sq)) return setNote("Pawns can't stand on the first or last rank.");
        commit({ ...board, [sq]: `${side}${tool}` }, `${KIND_NAME[tool]} placed on ${sq}.`);
        return;
      }
      if (here[0] === side && here[1] !== "K") {
        if (tool === "P" && !pawnRankOk(sq)) return setNote("Pawns can't stand on the first or last rank.");
        commit({ ...board, [sq]: `${side}${tool}` }, `${KIND_NAME[here[1] as Kind]} on ${sq} swapped for a ${KIND_NAME[tool].toLowerCase()}.`);
        return;
      }
      setNote("That square is taken. Pick an empty square.");
      return;
    }
    // 2. Moving the selected piece to an empty square.
    if (selected && selPiece && !here) {
      if (selPiece[1] === "P" && !pawnRankOk(sq)) return setNote("Pawns can't stand on the first or last rank.");
      const next = { ...board };
      delete next[selected];
      next[sq] = selPiece;
      commit(next, `Moved to ${sq}.`);
      setSelected(sq);
      return;
    }
    // 3. Selecting.
    if (here) {
      if (selected === sq) {
        setSelected(null);
        setSwapping(false);
        return;
      }
      setSelected(sq);
      setSwapping(false);
      if (here[0] !== side) setSide(here[0] as Color);
      setNote("");
    } else {
      setSelected(null);
      setSwapping(false);
    }
  };

  const remove = () => {
    if (!selected || !selPiece || selPiece[1] === "K") return;
    const next = { ...board };
    delete next[selected];
    commit(next, `${KIND_NAME[selPiece[1] as Kind]} removed (${fmtPts(stripeValue(selPiece[1] as Kind, 1))} pts).`);
    setSelected(null);
    setSwapping(false);
  };

  const pickTray = (k: Kind) => {
    if (selected && selPiece && selPiece[1] !== "K") {
      if (k === "P" && !pawnRankOk(selected)) return setNote("Pawns can't stand on the first or last rank.");
      if (k === selPiece[1]) return setSwapping(false);
      commit({ ...board, [selected]: `${selPiece[0]}${k}` as Piece }, `Swapped for a ${KIND_NAME[k].toLowerCase()}.`);
      setSwapping(false);
      return;
    }
    setSelected(null);
    setTool((t) => (t === k ? null : k));
    setNote("");
  };

  const marks = tool
    ? allSquares().filter((sq) => !board[sq] && (tool !== "P" || pawnRankOk(sq)))
    : [];

  const diff = pw - pb;
  const compare = Math.abs(diff) < 1e-9 ? "Equal points" : `${diff > 0 ? "White" : "Black"} has ${fmtPts(Math.abs(diff))} more`;
  const hint = tool
    ? `Tap empty squares to place ${KIND_NAME[tool].toLowerCase()}s. Tap the tray piece again to stop.`
    : swapping
      ? "Pick the new piece in the tray below."
      : selected
        ? selPiece?.[1] === "K"
          ? "Kings can't be removed. Tap an empty square to move it."
          : "Remove it, swap it, or tap an empty square to move it."
        : "Tap a piece to remove or swap it";

  const steppers = (s: Color) => {
    const cs = counts(board, s);
    const who = s === "w" ? "White" : "Black";
    return (
      <ul className="steppers" aria-label={`${who} pieces`}>
        {TRAY.map((k) => {
          const limit = addLimit(board, s, k);
          return (
            <li key={k}>
              <img src={pieceUrl(`${s}${k}`)} alt="" />
              <button type="button" className="step" onClick={() => minus(s, k)} disabled={!cs[k]} aria-label={`One ${KIND_NAME[k].toLowerCase()} fewer for ${who}`}>
                −
              </button>
              <b>{cs[k]}</b>
              <button type="button" className="step" onClick={() => plus(s, k)} aria-disabled={Boolean(limit)} title={limit || undefined} aria-label={`One more ${KIND_NAME[k].toLowerCase()} for ${who}`}>
                +
              </button>
            </li>
          );
        })}
      </ul>
    );
  };

  return (
    <section className="view builder">
      <header className="screen-head">
        <Logo />
        <h1 className="screen-title">Edit armies</h1>
      </header>

      <div className="duel duel--vex duel--edit">
        {(["w", "b"] as Color[]).map((s) => (
          <Vexillum key={s} board={board} side={s} name={s === "w" ? battle.nameA : battle.nameB} budget={budget} lit={side === s} onClick={() => switchSide(s)} pressed={side === s} verb={`Edit ${s === "w" ? "White" : "Black"}:`} />
        ))}
        <VsMedal />
      </div>
      <div className="duel-steps">
        {steppers("w")}
        {steppers("b")}
      </div>
      <div className="row-between compare" aria-live="polite">
        <b className={Math.abs(pw - pb) < 1e-9 ? "" : pw > pb ? "ink-a" : "ink-b"}>{compare}</b>
        <span className="dim">
          <span className="ink-a">{fmtPts(pw)}</span> – <span className="ink-b">{fmtPts(pb)}</span> pts
        </span>
      </div>

      <div className="edit-tools" role="toolbar" aria-label="Board tools">
        <button type="button" className="tool-chip" onClick={undo} disabled={!history.length}>
          Undo
        </button>
        <button type="button" className="tool-chip tool-chip--primary" onClick={() => startFrom(clearBoard(board), "Cleared: kings only.")}>
          Clear
        </button>
        <button type="button" className="tool-chip" onClick={() => startFrom(fromFen(STANDARD_FEN), "Normal chess armies.", null)}>
          Normal start
        </button>
        <button
          type="button"
          className="tool-chip"
          aria-label={`Mirror: copy ${side === "w" ? "White" : "Black"}'s army to ${side === "w" ? "Black" : "White"}`}
          onClick={() => {
            const m = mirrorArmy(board, side);
            startFrom(m.board, `${side === "w" ? "White" : "Black"}'s army copied to the other side${m.dropped ? ` (${m.dropped} piece${m.dropped === 1 ? "" : "s"} had no free square)` : ""}.`);
          }}
        >
          Mirror
        </button>
        <button type="button" className="tool-chip" onClick={() => startFrom(mirror(board), "Colours swapped.")}>
          Swap colours
        </button>
      </div>
      <div className="preset-strip" aria-label="Start from a battle">
        {PRESETS.map((p) => (
          <button
            key={p.slug}
            type="button"
            className={`pill${battle.preset?.slug === p.slug ? " pill--on" : ""}`}
            onClick={() => {
              setHistory((h) => [...h, battle]);
              setOrigin(p);
              setBattle(battleFromPreset(p));
              setAdded({});
              setSelected(null);
              setTool(null);
              setNote("");
            }}
          >
            {p.title}
          </button>
        ))}
      </div>
      {note ? (
        <p className="dim edit-note" aria-live="polite">
          {note}
        </p>
      ) : null}

      <p className="dim">{hint}</p>
      <Board board={board} onSquare={tap} selected={selected} marks={marks} />

      <div className="edit-acts">
        <button type="button" className="btn" onClick={remove} disabled={!selPiece || selPiece[1] === "K"}>
          {selPiece && selPiece[1] !== "K" ? (
            <>
              <span className="pc">{GLYPH[selPiece[1] as Kind]}</span> Remove (+{fmtPts(stripeValue(selPiece[1] as Kind, 1))} pts)
            </>
          ) : (
            "Remove"
          )}
        </button>
        <button type="button" className={`btn${swapping ? " btn--on" : ""}`} onClick={() => setSwapping((s) => !s)} disabled={!selPiece || selPiece[1] === "K"}>
          Swap
        </button>
        <button type="button" className="btn" onClick={undo} disabled={!history.length}>
          Undo
        </button>
      </div>

      <div className={`tray tray--${side}${swapping ? " tray--swap" : ""}`} role="toolbar" aria-label={`Place ${side === "w" ? "White" : "Black"} pieces by hand`}>
        {TRAY.map((k) => (
          <button key={k} type="button" className={`chip-piece${tool === k ? " chip-piece--on" : ""}`} onClick={() => pickTray(k)} aria-pressed={tool === k} aria-label={`${KIND_NAME[k]}, ${fmtPts(stripeValue(k, 1))} points, ${c[k]} on the board`}>
            <img src={pieceUrl(`${side}${k}`)} alt="" />
            <b>
              {fmtPts(stripeValue(k, 1))} pt{stripeValue(k, 1) > 1 ? "s" : ""}
            </b>
            <em>×{c[k]}</em>
          </button>
        ))}
      </div>

      {errors.length ? (
        <ul className="errors">
          {errors.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      ) : null}

      <div className="actions">
        <button type="button" className="btn" disabled={errors.length > 0} onClick={onSimulate}>
          More games…
        </button>
        <button type="button" className="btn" disabled={errors.length > 0} onClick={onPlay}>
          Play it yourself
        </button>
        <button type="button" className="btn" disabled={errors.length > 0} onClick={onShare}>
          Share
        </button>
      </div>

      <div className="row-wrap">
        <EngineInfo />
        {battle.preset ? <ShortChip slug={battle.preset.slug} /> : null}
      </div>

      <div className="edit-go">
        <button type="button" className="btn btn--primary" disabled={errors.length > 0} onClick={onRun}>
          <span>{errors.length ? "Fix the armies first" : "Watch the fight"}</span> <span aria-hidden="true">→</span>
        </button>
      </div>
    </section>
  );
}

function allSquares() {
  const out: string[] = [];
  for (const f of "abcdefgh") for (let r = 1; r <= 8; r++) out.push(`${f}${r}`);
  return out;
}
