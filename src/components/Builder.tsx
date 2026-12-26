import { useMemo, useState } from "react";
import { Board } from "./Board";
import { PRESETS } from "../lib/battles";
import { counts, describe, fromFen, kingsOnly, mirror, points, STANDARD_FEN, validate, type Kind, type Piece } from "../lib/position";
import { battleFromPreset, customBattle, type Battle } from "../state";

const KINDS: Kind[] = ["K", "Q", "R", "B", "N", "P"];

type Props = {
  battle: Battle;
  setBattle: (b: Battle) => void;
  onPlay: () => void;
  onSimulate: () => void;
  onShare: () => void;
};

export function Builder({ battle, setBattle, onPlay, onSimulate, onShare }: Props) {
  const [tool, setTool] = useState<Piece | "erase">("wQ");
  const errors = useMemo(() => validate(battle.board), [battle.board]);
  const pw = points(battle.board, "w");
  const pb = points(battle.board, "b");
  const share = pw + pb > 0 ? (pw / (pw + pb)) * 100 : 50;

  const edit = (sq: string) => {
    const board = { ...battle.board };
    if (tool === "erase" || board[sq] === tool) {
      if (board[sq]?.[1] === "K") return; // kings are moved, not deleted
      delete board[sq];
    } else {
      if (tool[1] === "K") for (const [s, p] of Object.entries(board)) if (p === tool) delete board[s];
      if (board[sq]?.[1] === "K" && tool[1] !== "K") return; // keep the kings
      board[sq] = tool;
    }
    setBattle({ ...customBattle(board), nameA: battle.preset ? battle.nameA : "White army", nameB: battle.preset ? battle.nameB : "Black army", title: "Custom battle" });
  };

  const cw = counts(battle.board, "w");
  const cb = counts(battle.board, "b");

  return (
    <section className="view builder">
      <div className="titlebar">
        <h1>{battle.title}</h1>
        {battle.preset ? <span className="chip">From our video · {battle.preset.episode}</span> : <span className="chip chip--muted">Build your own</span>}
      </div>

      <div className="armies">
        <div className="army army--white">
          <span className="army__label">White · moves first</span>
          <strong>{battle.nameA}</strong>
          <span>{describe(battle.board, "w")}</span>
          <span className="army__pts">{pw} pts</span>
        </div>
        <div className="army army--black">
          <span className="army__label">Black</span>
          <strong>{battle.nameB}</strong>
          <span>{describe(battle.board, "b")}</span>
          <span className="army__pts">{pb} pts</span>
        </div>
      </div>
      <div className="balance" aria-label={`Material ${pw} to ${pb}`}>
        <div className="balance__white" style={{ width: `${share}%` }} />
      </div>

      <Board board={battle.board} onSquare={edit} />

      <div className="palette" role="toolbar" aria-label="Pieces">
        {(["w", "b"] as const).map((c) => (
          <div key={c} className="palette__row">
            {KINDS.map((k) => {
              const code = `${c}${k}` as Piece;
              const n = (c === "w" ? cw : cb)[k];
              return (
                <button key={code} type="button" className={`tool${tool === code ? " tool--on" : ""}`} onClick={() => setTool(code)} aria-label={`Place ${code}`}>
                  <img src={`/pieces/${code}.svg`} alt="" />
                  {n ? <span className="tool__n">{n}</span> : null}
                </button>
              );
            })}
          </div>
        ))}
        <div className="palette__row palette__row--actions">
          <button type="button" className={`tool tool--erase${tool === "erase" ? " tool--on" : ""}`} onClick={() => setTool("erase")}>
            Erase
          </button>
          <button type="button" className="btn btn--ghost" onClick={() => setBattle(customBattle(kingsOnly()))}>
            Clear
          </button>
          <button type="button" className="btn btn--ghost" onClick={() => setBattle(customBattle(fromFen(STANDARD_FEN)))}>
            Standard
          </button>
          <button type="button" className="btn btn--ghost" onClick={() => setBattle({ ...battle, board: mirror(battle.board), nameA: battle.nameB, nameB: battle.nameA, title: battle.title })}>
            Swap sides
          </button>
        </div>
      </div>
      <p className="hint">Tap a piece below, then tap squares to place it. Tap the same piece again to remove it. Kings move, they can't be removed.</p>

      {errors.length ? (
        <ul className="errors">
          {errors.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      ) : null}

      <div className="actions">
        <button type="button" className="btn btn--gold" disabled={errors.length > 0} onClick={onSimulate}>
          Who wins? Simulate
        </button>
        <button type="button" className="btn" disabled={errors.length > 0} onClick={onPlay}>
          Play it vs Stockfish
        </button>
        <button type="button" className="btn btn--ghost" disabled={errors.length > 0} onClick={onShare}>
          Share
        </button>
      </div>

      <h2 className="section-title">Battles from our videos</h2>
      <div className="preset-strip">
        {PRESETS.map((p) => (
          <button key={p.slug} type="button" className={`preset-pill${battle.preset?.slug === p.slug ? " preset-pill--on" : ""}`} onClick={() => setBattle(battleFromPreset(p))}>
            {p.title}
          </button>
        ))}
      </div>
    </section>
  );
}
