import { useMemo, useState } from "react";
import { Board } from "./Board";
import { EngineInfo } from "./EngineInfo";
import { pieceUrl, usePieceSet } from "../lib/pieces";
import { Flag, GLYPH, Legend, Logo, PointsToggle, Seg, ShortChip, budgetOf, fmtPts, pointsOf } from "./Ui";
import { stripeValue, usePointsSystem } from "../lib/values";
import { PRESETS } from "../lib/battles";
import { counts, fromFen, kingsOnly, mirror, STANDARD_FEN, validate, KIND_NAME, type Board as BoardMap, type Color, type Kind, type Piece } from "../lib/position";
import { battleFromPreset, customBattle, type Battle } from "../state";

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
  onLearnValues?: () => void;
};

const pawnRankOk = (sq: string) => sq[1] !== "1" && sq[1] !== "8";

/**
 * Army editor. Tap a piece on the board to select it, then Remove, Swap (pick the new piece
 * in the tray) or tap an empty square to move it. Tap a tray piece to place new ones.
 */
export function Builder({ battle, setBattle, onPlay, onRun, onSimulate, onShare, onLearnValues }: Props) {
  const [side, setSide] = useState<Color>("w");
  const [selected, setSelected] = useState<string | null>(null);
  const [tool, setTool] = useState<Kind | null>(null);
  const [swapping, setSwapping] = useState(false);
  const [history, setHistory] = useState<Battle[]>([]);
  const [note, setNote] = useState("");

  usePointsSystem();
  usePieceSet();
  const board = battle.board;
  const errors = useMemo(() => validate(board), [board]);
  const budget = budgetOf(board);
  const pw = pointsOf(board, "w");
  const pb = pointsOf(board, "b");
  const selPiece = selected ? board[selected] : undefined;
  const c = counts(board, side);

  const commit = (next: BoardMap, msg = "") => {
    setHistory((h) => [...h.slice(-49), battle]);
    setBattle({ ...customBattle(next), nameA: battle.preset ? battle.nameA : "White army", nameB: battle.preset ? battle.nameB : "Black army" });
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

  const sideRow = (s: Color) => {
    const p = s === "w" ? pw : pb;
    const name = s === "w" ? battle.nameA : battle.nameB;
    return (
      <div className={`army-row${s === side ? " army-row--on" : ""}`}>
        <div className="row-between army-row__t">
          <span>
            <b>{s === "w" ? "White" : "Black"}</b> · {name}
          </span>
          <span>
            <b>{fmtPts(p)}</b> pts{p < budget ? ` · ${fmtPts(budget - p)} behind` : ""}
          </span>
        </div>
        <div className="army-row__flag">
          <Flag board={board} side={s} budget={budget} width={350} />
        </div>
        {s === side ? <Legend board={board} side={s} /> : null}
      </div>
    );
  };

  return (
    <section className="view builder">
      <header className="screen-head">
        <Logo />
        <h1 className="screen-title">Edit armies</h1>
        <button type="button" className="btn btn--primary btn--sm" disabled={errors.length > 0} onClick={onRun}>
          <span>Run 2 games →</span>
        </button>
      </header>
      <p className="dim">{battle.preset ? battle.preset.about : battle.title}</p>

      <Seg
        label="Army being edited"
        value={side}
        onChange={switchSide}
        options={[
          { id: "w", label: <><span className="pc">{GLYPH.K}</span> {side === "w" ? "Editing White" : "White"}</> },
          { id: "b", label: <><span className="pc">{GLYPH.K}</span> {side === "b" ? "Editing Black" : "Black"}</> },
        ]}
      />

      {sideRow("w")}
      <Ruler budget={budget} />
      {sideRow("b")}
      <div className="row-between compare" aria-live="polite">
        <b>{compare}</b>
        <span className="dim">{hint}</span>
      </div>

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

      <div className={`tray tray--${side}${swapping ? " tray--swap" : ""}`} role="toolbar" aria-label={`Add ${side === "w" ? "White" : "Black"} pieces`}>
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
      {note ? (
        <p className="dim" aria-live="polite">
          {note}
        </p>
      ) : null}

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

      <PointsToggle onLearn={onLearnValues} />
      <div className="row-wrap">
        <EngineInfo />
        {battle.preset ? <ShortChip code={battle.preset.episode} /> : null}
      </div>

      <div className="hair" />
      <div className="block__head block__head--static">
        <h3>Start from</h3>
      </div>
      <div className="actions">
        <button type="button" className="btn" onClick={() => { commit(kingsOnly(), "Cleared: kings only."); setSelected(null); }}>
          Kings only
        </button>
        <button type="button" className="btn" onClick={() => { commit(fromFen(STANDARD_FEN), "Normal chess armies."); setSelected(null); }}>
          Normal armies
        </button>
        <button type="button" className="btn" onClick={() => { setHistory((h) => [...h, battle]); setBattle({ ...battle, board: mirror(board), nameA: battle.nameB, nameB: battle.nameA }); setSelected(null); }}>
          Swap colours
        </button>
      </div>
      <div className="preset-strip">
        {PRESETS.map((p) => (
          <button
            key={p.slug}
            type="button"
            className={`pill${battle.preset?.slug === p.slug ? " pill--on" : ""}`}
            onClick={() => {
              setHistory((h) => [...h, battle]);
              setBattle(battleFromPreset(p));
              setSelected(null);
              setTool(null);
            }}
          >
            {p.title}
          </button>
        ))}
      </div>
    </section>
  );
}

function allSquares() {
  const out: string[] = [];
  for (const f of "abcdefgh") for (let r = 1; r <= 8; r++) out.push(`${f}${r}`);
  return out;
}

function Ruler({ budget }: { budget: number }) {
  const step = budget > 60 ? 20 : budget > 24 ? 10 : 5;
  const ticks: number[] = [];
  for (let v = 0; v < budget; v += step) ticks.push(v);
  return (
    <div className="ruler" aria-hidden="true">
      {ticks.map((v) => (
        <span key={v} style={{ left: `${(v / budget) * 100}%` }}>
          {v}
        </span>
      ))}
      <span className="ruler__end">{fmtPts(budget)}</span>
      <em>Points used</em>
    </div>
  );
}
