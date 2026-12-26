import { useEffect, useRef, useState } from "react";
import { Chess, type Square } from "chess.js";
import { Board } from "./Board";
import { Engine, LEVELS } from "../lib/engine";
import { fromFen, STANDARD_FEN, toFen } from "../lib/position";
import { applyUci, endOf } from "../lib/sim";
import type { Battle } from "../state";

type Props = { battle: Battle | null; startFrom: "standard" | "battle"; onBack?: () => void };

type Outcome = { text: string } | null;

export function Play({ battle, startFrom: initialStart, onBack }: Props) {
  const [startFrom, setStartFrom] = useState<"standard" | "battle">(battle ? initialStart : "standard");
  const startFen = startFrom === "battle" && battle ? toFen(battle.board) : STANDARD_FEN.replace(" - - ", " KQkq - ");
  const [side, setSide] = useState<"w" | "b">("w");
  const [level, setLevel] = useState(4);
  const [started, setStarted] = useState(false);
  const [uci, setUci] = useState<string[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [thinking, setThinking] = useState(false);
  const [hint, setHint] = useState<[string, string] | null>(null);
  const [outcome, setOutcome] = useState<Outcome>(null);
  const [note, setNote] = useState("");
  const engine = useRef<Engine | null>(null);

  useEffect(() => {
    engine.current = new Engine();
    return () => engine.current?.terminate();
  }, []);

  // The game is rebuilt from the move list, so undo is just "drop the last moves".
  const game = new Chess(startFen);
  const sanList: string[] = [];
  for (const m of uci) sanList.push(applyUci(game, m) ?? "?");
  const end = endOf(game, uci.length);
  const turn = game.turn();
  const over = Boolean(end || outcome);
  const L = LEVELS.find((l) => l.level === level)!;

  useEffect(() => {
    if (!started || over || turn === side || !engine.current) return;
    let cancelled = false;
    setThinking(true);
    engine.current
      .bestMove(startFen, uci, { movetime: L.movetime, skill: L.skill })
      .then((move) => {
        if (!cancelled && move) setUci((u) => [...u, move]);
      })
      .finally(() => !cancelled && setThinking(false));
    return () => {
      cancelled = true;
    };
  }, [started, over, turn, side, startFen, uci, L.movetime, L.skill]);

  const targets = selected ? game.moves({ square: selected as Square, verbose: true }).map((m) => m.to as string) : [];

  const tap = (sq: string) => {
    if (!started || over || turn !== side || thinking) return;
    if (selected && targets.includes(sq)) {
      const promo = game.moves({ square: selected as Square, verbose: true }).some((m) => m.to === sq && m.promotion);
      setUci((u) => [...u, `${selected}${sq}${promo ? "q" : ""}`]);
      setSelected(null);
      setHint(null);
      setNote("");
      return;
    }
    const piece = game.get(sq as Square);
    setSelected(piece && piece.color === side ? sq : null);
  };

  const newGame = () => {
    setUci([]);
    setSelected(null);
    setHint(null);
    setOutcome(null);
    setNote("");
  };

  const undo = () => {
    if (thinking || !uci.length) return;
    // Take back your last move and the engine's reply.
    const drop = turn === side ? 2 : 1;
    setUci((u) => u.slice(0, Math.max(0, u.length - drop)));
    setHint(null);
    setOutcome(null);
    setNote("");
  };

  const askHint = async () => {
    if (!engine.current || thinking || over || turn !== side) return;
    setThinking(true);
    const { best } = await engine.current.analyse(startFen, uci, 500);
    setThinking(false);
    if (best) setHint([best.slice(0, 2), best.slice(2, 4)]);
  };

  const offerDraw = async () => {
    if (!engine.current || thinking || over) return;
    setThinking(true);
    const { cp } = await engine.current.analyse(startFen, uci, 500);
    setThinking(false);
    // cp is for the side to move. The engine accepts when it is not better than about +0.3 for itself.
    const engineScore = turn === side ? -cp : cp;
    if (engineScore <= 30) setOutcome({ text: "Draw agreed." });
    else setNote("Stockfish declines the draw. It thinks it's better.");
  };

  const history = game.history({ verbose: true });
  const last = history.length ? ([history[history.length - 1].from, history[history.length - 1].to] as [string, string]) : null;
  const check = game.inCheck() ? Object.entries(fromFen(game.fen())).find(([, p]) => p === `${turn}K`)?.[0] ?? null : null;

  const nameW = startFrom === "battle" && battle ? battle.nameA : "White";
  const nameB = startFrom === "battle" && battle ? battle.nameB : "Black";

  let status: string;
  if (!started) status = "Choose a start, your colour and the level.";
  else if (outcome) status = outcome.text;
  else if (end) {
    const winner = end === "checkmate" ? (turn === "w" ? "b" : "w") : null;
    status = winner ? (winner === side ? "Checkmate. You win!" : "Checkmate. Stockfish wins.") : `Draw: ${end}.`;
  } else status = thinking ? "Stockfish is thinking…" : turn === side ? "Your move." : "…";

  return (
    <section className="view play">
      <div className="titlebar">
        <h1>{startFrom === "battle" && battle ? battle.title : "Play Stockfish"}</h1>
        {started ? <span className="chip">Level {level} · {L.label}</span> : null}
      </div>

      {!started ? (
        <div className="panel">
          {battle ? (
            <div className="field">
              <span className="field__label">Start from</span>
              <div className="seg">
                <button type="button" className={startFrom === "standard" ? "seg__on" : ""} onClick={() => setStartFrom("standard")}>
                  Normal chess
                </button>
                <button type="button" className={startFrom === "battle" ? "seg__on" : ""} onClick={() => setStartFrom("battle")}>
                  {battle.title}
                </button>
              </div>
            </div>
          ) : null}
          <div className="field">
            <span className="field__label">You play</span>
            <div className="seg">
              <button type="button" className={side === "w" ? "seg__on" : ""} onClick={() => setSide("w")}>
                {nameW} <small>(White)</small>
              </button>
              <button type="button" className={side === "b" ? "seg__on" : ""} onClick={() => setSide("b")}>
                {nameB} <small>(Black)</small>
              </button>
            </div>
          </div>
          <div className="field">
            <span className="field__label">
              Stockfish level: <strong>{level}</strong> · {L.label}
            </span>
            <input className="slider" type="range" min={1} max={10} value={level} onChange={(e) => setLevel(Number(e.target.value))} aria-label="Stockfish level" />
            <div className="slider__ends">
              <span>1 · easy</span>
              <span>10 · full strength</span>
            </div>
          </div>
          <button type="button" className="btn btn--gold" onClick={() => { newGame(); setStarted(true); }}>
            Start the game
          </button>
        </div>
      ) : null}

      <p className={`status${over ? " status--end" : ""}`}>{status}</p>
      <Board
        board={fromFen(game.fen())}
        orientation={side}
        onSquare={tap}
        selected={selected ?? hint?.[0] ?? null}
        targets={hint && !selected ? [hint[1]] : targets}
        lastMove={last}
        check={check}
      />
      {note ? <p className="hint hint--note">{note}</p> : null}
      {hint && !selected ? <p className="hint">Hint: the highlighted piece to the marked square.</p> : null}

      {started ? (
        <div className="toolbar">
          <button type="button" className="btn btn--small" onClick={undo} disabled={thinking || !uci.length}>
            Undo
          </button>
          <button type="button" className="btn btn--small" onClick={askHint} disabled={thinking || over || turn !== side}>
            Hint
          </button>
          <button type="button" className="btn btn--small" onClick={offerDraw} disabled={thinking || over}>
            Offer draw
          </button>
          <button type="button" className="btn btn--small btn--danger" onClick={() => setOutcome({ text: "You resigned. Stockfish wins." })} disabled={over}>
            Resign
          </button>
        </div>
      ) : null}

      <ol className="moves">
        {sanList.map((m, i) => (i % 2 === 0 ? <li key={i}>{m} {sanList[i + 1] ?? ""}</li> : null))}
      </ol>
      {started ? <p className="hint">Promotions always become a queen.</p> : null}

      <div className="actions">
        {started ? (
          <button type="button" className="btn" onClick={() => { newGame(); setStarted(false); }}>
            New game
          </button>
        ) : null}
        {onBack ? (
          <button type="button" className="btn btn--ghost" onClick={onBack}>
            Back to the battle
          </button>
        ) : null}
      </div>
    </section>
  );
}
