import { useEffect, useMemo, useRef, useState } from "react";
import { ScreenHead } from "./ScreenHead";
import { Board } from "./Board";
import { EngineInfo } from "./EngineInfo";
import { Icon, IconBtn, IconTip } from "./Icon";
import { QuickBar } from "./FightSettings";
import { pieceUrl, usePieceSet } from "../lib/pieces";
import { GLYPH, ShortChip, SidePill, budgetOf, fmtPts, pointsOf } from "./Ui";
import { Vexillum } from "./Vexillum";
import { VsMedal } from "./VsMedal";
import { vsMotion } from "../lib/motion";
import { armyName } from "../lib/army";
import { addLimit, clearBoard, mirrorArmy, quickRemoveSquare, quickSquare } from "../lib/quickadd";
import { stripeValue, usePointsSystem } from "../lib/values";
import { PRESETS } from "../lib/battles";
import { counts, fromFen, inCheck, mirror, STANDARD_FEN, validate, KIND_NAME, type Board as BoardMap, type Color, type Kind, type Piece } from "../lib/position";
import { battleFromPreset, type Battle } from "../state";
import type { Preset } from "../lib/battles";
import { BATTLE_SHORTS } from "../lib/links";

const TRAY: Kind[] = ["Q", "R", "B", "N", "P"];

type Props = {
  battle: Battle;
  setBattle: (b: Battle) => void;
  onPlay: () => void;
  /** Runs 2 fast games at once. */
  onRun: () => void;
  /** Opens the simulation settings (more games, deeper search). */
  onShare: () => void;
  onIcons?: () => void;
  /** Watch a battle from the shorts list at once (2 fast games). */
  onWatch?: (p: Preset) => void;
};

const pawnRankOk = (sq: string) => sq[1] !== "1" && sq[1] !== "8";

/**
 * Army editor. Tap a piece on the board to select it, then Remove, Swap (pick the new piece
 * in the tray) or tap an empty square to move it. Tap a tray piece to place new ones.
 */
export function Builder({ battle, setBattle, onPlay, onRun, onShare, onIcons, onWatch }: Props) {
  const [beat, setBeat] = useState(0);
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
  // the promotion card above the bottom bar: choose a piece, the result with Undo, or a short message
  const [card, setCard] = useState<{ mode: "choose"; s: Color } | { mode: "done" | "msg"; text: string } | null>(null);
  // the promote button that pulses after a locked "+" was tapped
  const [pulse, setPulse] = useState<Color | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);

  usePointsSystem();
  usePieceSet();
  const board = battle.board;
  const errors = useMemo(() => validate(board), [board]);
  const budget = budgetOf(board);
  const pw = pointsOf(board, "w");
  const pb = pointsOf(board, "b");
  const selPiece = selected ? board[selected] : undefined;
  // the selected piece's kind, when it can be removed or swapped (not a king)
  const selKind = selPiece && selPiece[1] !== "K" ? (selPiece[1] as Kind) : null;
  const who = side === "w" ? "White" : "Black";
  const other = side === "w" ? "Black" : "White";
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
    if (limit) return explainLock(s, k);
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

  /**
   * "Promote a pawn": the side's most advanced pawn leaves and the piece arrives on a free home square (or the
   * pawn's own square), the way a promotion would. The piece count stays the same. Undo brings the pawn back.
   */
  const promote = (s: Color, k: Kind) => {
    const pawns = Object.keys(board).filter((sq) => board[sq] === `${s}P`);
    if (!pawns.length) return;
    pawns.sort((a, b) => (s === "w" ? Number(b[1]) - Number(a[1]) : Number(a[1]) - Number(b[1])));
    const pawn = pawns[0];
    const without = { ...board };
    delete without[pawn];
    const them: Color = s === "w" ? "b" : "w";
    let sq = quickSquare(without, s, k);
    if (!sq && !inCheck({ ...without, [pawn]: `${s}${k}` as Piece }, them)) sq = pawn;
    if (!sq) return setCard({ mode: "msg", text: `No free square for a ${KIND_NAME[k].toLowerCase()}. Remove a piece first.` });
    setAdded((a) => ({ ...a, [s + k]: [...(a[s + k] ?? []), sq] }));
    setSelected(null);
    commit({ ...without, [sq]: `${s}${k}` as Piece }, `${s === "w" ? "White" : "Black"} pawn on ${pawn} promoted: ${KIND_NAME[k].toLowerCase()} on ${sq}.`);
    setCard({ mode: "done", text: `1 pawn promoted to a ${KIND_NAME[k].toLowerCase()}` });
  };
  /** A locked "+": a short toast with the reason, and the promote button pulses when a promotion is the way. */
  const explainLock = (s: Color, k: Kind) => {
    const cs = counts(board, s);
    const total = cs.K + cs.Q + cs.R + cs.B + cs.N + cs.P;
    let text: string;
    if (k === "P") text = cs.P >= 8 ? "8 pawns is the maximum." : "16 pieces is the maximum.";
    else if (!cs.P) text = total >= 16 ? "16 pieces is the maximum." : "No pawn left to promote.";
    else {
      text = "Needs a promotion — tap ⬆\uFE0E on the pawn row.";
      setPulse(s);
    }
    setCard({ mode: "msg", text });
  };
  // the result and messages go after a few seconds; the chooser stays until a choice, ✕ or a tap outside
  useEffect(() => {
    if (!card || card.mode === "choose") return;
    const t = setTimeout(() => setCard(null), card.mode === "done" ? 4000 : 3000);
    return () => clearTimeout(t);
  }, [card]);
  useEffect(() => {
    if (!pulse) return;
    const t = setTimeout(() => setPulse(null), 1400);
    return () => clearTimeout(t);
  }, [pulse]);
  useEffect(() => {
    if (card?.mode !== "choose") return;
    const out = (e: PointerEvent) => {
      if (!cardRef.current?.contains(e.target as Node) && !(e.target as Element).closest?.(".promote-btn")) setCard(null);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setCard(null);
    document.addEventListener("pointerdown", out);
    document.addEventListener("keydown", esc);
    cardRef.current?.querySelector<HTMLButtonElement>(".promo-pick")?.focus({ preventScroll: true });
    return () => {
      document.removeEventListener("pointerdown", out);
      document.removeEventListener("keydown", esc);
    };
  }, [card]);

  const undo = () => {
    const prev = history[history.length - 1];
    if (!prev) return;
    setHistory((h) => h.slice(0, -1));
    setBattle(prev);
    setSelected(null);
    setSwapping(false);
    setCard(null);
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
    placeOnce();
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
  // the first touch on the board: if the hint, board, edit row and tray aren't all on screen, bring them in once
  // (no animation), then the page never moves on its own again while editing
  const editTop = useRef<HTMLParagraphElement>(null);
  const trayRef = useRef<HTMLDivElement>(null);
  const placed = useRef(false);
  const placeOnce = () => {
    if (placed.current) return;
    placed.current = true;
    const top = editTop.current?.getBoundingClientRect().top;
    const bottom = trayRef.current?.getBoundingClientRect().bottom;
    if (top === undefined || bottom === undefined) return;
    const fits = bottom - top + 8 <= window.innerHeight;
    if (fits && (top < -2 || bottom > window.innerHeight + 2)) window.scrollBy({ top: top - 4, behavior: "instant" as ScrollBehavior });
  };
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
      <ul className={`steppers steppers--${s === "w" ? "a" : "b"}`} aria-label={`${who} pieces`}>
        {TRAY.map((k) => {
          const limit = addLimit(board, s, k);
          return (
            <li key={k}>
              {k === "P" ? (
                <IconBtn
                  icon="promote"
                  className={`ibtn--plain promote-btn${pulse === s ? " promote-btn--pulse" : ""}${card?.mode === "choose" && card.s === s ? " promote-btn--open" : ""}`}
                  label={`Promote a ${who} pawn${cs.P ? "" : " (no pawn left)"}`}
                  tip={cs.P ? undefined : "Promote a pawn: no pawn left to promote."}
                  disabled={!cs.P}
                  onClick={() => setCard(card?.mode === "choose" && card.s === s ? null : { mode: "choose", s })}
                />
              ) : (
                <img src={pieceUrl(`${s}${k}`)} alt="" />
              )}
              <button type="button" className="step" onClick={() => minus(s, k)} disabled={!cs[k]} aria-label={`One ${KIND_NAME[k].toLowerCase()} fewer for ${who}`}>
                −
              </button>
              <b>{cs[k]}</b>
              <button
                type="button"
                className="step"
                onClick={() => plus(s, k)}
                aria-disabled={Boolean(limit)}
                aria-label={`One more ${KIND_NAME[k].toLowerCase()} for ${who}${limit ? " (locked: tap to see why)" : ""}`}
              >
                +
              </button>
            </li>
          );
        })}
      </ul>
    );
  };

  const loadPreset = (p: Preset) => {
    setHistory((h) => [...h, battle]);
    setOrigin(p);
    setBattle(battleFromPreset(p));
    setAdded({});
    setSelected(null);
    setTool(null);
    setNote("");
  };

  return (
    <section className="view builder">
      <ScreenHead title="Edit armies" />
      <IconTip onGuide={onIcons} />

      <div className="duel duel--vex duel--edit">
        {(["w", "b"] as Color[]).map((s) => (
          <Vexillum key={s} board={board} side={s} name={s === "w" ? battle.nameA : battle.nameB} budget={budget} lit={side === s} onClick={() => switchSide(s)} pressed={side === s} verb={`Edit ${s === "w" ? "White" : "Black"}:`} />
        ))}
        <VsMedal start={beat} />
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
        <IconBtn icon="undo" onClick={undo} disabled={!history.length} />
        <IconBtn icon="clear-board" enamel onClick={() => startFrom(clearBoard(board), "Cleared: kings only.")} />
        <IconBtn icon="normal-start" onClick={() => startFrom(fromFen(STANDARD_FEN), "Normal chess armies.", null)} />
        <IconBtn
          icon="mirror"
          label={`Copy ${who}'s army to ${other}`}
          tip={`Mirror ${who}'s army`}
          onClick={() => {
            const m = mirrorArmy(board, side);
            startFrom(m.board, `${who}'s army copied to the other side${m.dropped ? ` (${m.dropped} piece${m.dropped === 1 ? "" : "s"} had no free square)` : ""}.`);
          }}
        />
        <IconBtn icon="swap-colours" onClick={() => startFrom(mirror(board), "Colours swapped.")} />
      </div>
      <div className="preset-strip" aria-label="Start from a battle">
        {PRESETS.map((p) => (
          <button
            key={p.slug}
            type="button"
            className={`pill${battle.preset?.slug === p.slug ? " pill--on" : ""}`}
            onClick={() => loadPreset(p)}
          >
            {p.title}
          </button>
        ))}
      </div>

      <p className="dim edit-hint" ref={editTop}>
        <SidePill a={side === "w"}>Editing {who}</SidePill> {hint}
      </p>
      <Board board={board} onSquare={tap} selected={selected} marks={marks} tone={side === "w" ? "a" : "b"} />

      <div className="edit-acts">
        <IconBtn
          icon="remove-piece"
          onClick={remove}
          disabled={!selKind}
          label={selKind ? `Remove the selected ${KIND_NAME[selKind].toLowerCase()} (${fmtPts(stripeValue(selKind, 1))} points)` : undefined}
        >
          {selKind ? (
            <>
              <span className="pc">{GLYPH[selKind]}</span> −{fmtPts(stripeValue(selKind, 1))} pts
            </>
          ) : null}
        </IconBtn>
        <IconBtn icon="swap-piece" pressed={swapping} onClick={() => setSwapping((s) => !s)} disabled={!selKind} />
        <IconBtn icon="undo" onClick={undo} disabled={!history.length} />
      </div>

      <div ref={trayRef} className={`tray tray--${side}${swapping ? " tray--swap" : ""}`} role="toolbar" aria-label={`Place ${side === "w" ? "White" : "Black"} pieces by hand`}>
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

      {/* under the tray, in a slot that is always there: a note never pushes the board down (Safari has no scroll
          anchoring, so anything appearing above the board made it jump) */}
      <p className="dim edit-note" aria-live="polite">
        {note}
      </p>
      {errors.length ? (
        <ul className="errors">
          {errors.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      ) : null}

      <QuickBar />
      <div className="edit-go">
        <button
          type="button"
          className="btn btn--primary"
          disabled={errors.length > 0}
          onClick={() => {
            setBeat((b) => b + 1);
            setTimeout(onRun, vsMotion() ? 280 : 0);
          }}
        >
          <span>{errors.length ? "Fix the armies first" : "Watch the fight"}</span> <span aria-hidden="true">→</span>
        </button>
      </div>

      <div className="actions">
        <button type="button" className="btn" disabled={errors.length > 0} onClick={onPlay}>
          Play it yourself
        </button>
        <IconBtn icon="share" disabled={errors.length > 0} onClick={onShare} />
      </div>

      <div className="row-wrap">
        <EngineInfo />
        {battle.preset ? <ShortChip slug={battle.preset.slug} /> : null}
      </div>

      {/* the battles from the shorts (moved here from Home): watch one at once, its short, or edit it */}
      <details className="sheet battle-list">
        <summary>
          <Icon id="watch-short" /> Battles from the shorts ▾ <span className="dim">&nbsp;{PRESETS.length}</span>
        </summary>
        <ul className="watchlist">
          {PRESETS.map((p) => (
            <li key={p.slug}>
              <button type="button" className="watchlist__go" onClick={() => onWatch?.(p)} aria-label={`Watch ${p.title}`}>
                <span className="watchlist__title">{p.title}</span>
                <span className="watchlist__play" aria-hidden="true">
                  ▶
                </span>
              </button>
              {BATTLE_SHORTS[p.slug] ? (
                <a className="watchlist__edit watchlist__short" href={BATTLE_SHORTS[p.slug]} target="_blank" rel="noreferrer" aria-label={`Watch the short: ${p.title}`}>
                  Short
                </a>
              ) : null}
              <button
                type="button"
                className="link link--inline watchlist__edit"
                onClick={() => {
                  loadPreset(p);
                  window.scrollTo({ top: 0 });
                }}
                aria-label={`Edit ${p.title}`}
              >
                Edit
              </button>
            </li>
          ))}
        </ul>
      </details>

      <div className="toast-region" role="status" aria-live="polite">
        {card ? (
          <div className={`toast promo-card${card.mode === "choose" ? " promo-card--choose" : ""}`} ref={cardRef}>
            {card.mode === "choose" ? (
              <>
                <span className="promo-card__q">Promote a {card.s === "w" ? "White" : "Black"} pawn to</span>
                <span className="promo-card__picks" role="group" aria-label="Promote to">
                  {(["Q", "R", "B", "N"] as Kind[]).map((k) => (
                    <button key={k} type="button" className="promo-pick" aria-label={KIND_NAME[k]} title={KIND_NAME[k]} onClick={() => promote(card.s, k)}>
                      <img src={pieceUrl(`${card.s}${k}`)} alt="" />
                    </button>
                  ))}
                </span>
              </>
            ) : (
              <span>{card.text}</span>
            )}
            {card.mode === "done" ? (
              <button type="button" className="btn btn--sm toast__act" onClick={undo}>
                Undo
              </button>
            ) : null}
            <IconBtn icon="close" label="Close" tip="Close" className="ibtn--plain toast__act" onClick={() => setCard(null)} />
          </div>
        ) : null}
      </div>
    </section>
  );
}

function allSquares() {
  const out: string[] = [];
  for (const f of "abcdefgh") for (let r = 1; r <= 8; r++) out.push(`${f}${r}`);
  return out;
}
