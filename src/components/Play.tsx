import { useEffect, useRef, useState } from "react";
import { Chess, type Square } from "chess.js";
import { Board } from "./Board";
import { Logo, Seg, Standards, saveLevel, savedLevel } from "./Ui";
import { Engine, LEVELS } from "../lib/engine";
import { fromFen, STANDARD_FEN, toFen } from "../lib/position";
import { applyUci, endOf } from "../lib/sim";
import type { Battle } from "../state";

type Props = { battle: Battle | null; startFrom: "standard" | "battle"; onBack?: () => void; initialLevel?: number };

type Outcome = { text: string } | null;

export function Play({ battle, startFrom: initialStart, onBack, initialLevel }: Props) {
  const [startFrom, setStartFrom] = useState<"standard" | "battle">(battle ? initialStart : "standard");
  const startFen = startFrom === "battle" && battle ? toFen(battle.board) : STANDARD_FEN.replace(" - - ", " KQkq - ");
  const [side, setSide] = useState<"w" | "b">("w");
  const [level, setLevelState] = useState(initialLevel ?? savedLevel());
  const setLevel = (n: number) => {
    setLevelState(n);
    saveLevel(n);
  };
  const [evalText, setEvalText] = useState("");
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
      setEvalText("");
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
    const { best, cp } = await engine.current.analyse(startFen, uci, 500);
    setThinking(false);
    if (best) setHint([best.slice(0, 2), best.slice(2, 4)]);
    setEvalText(evalLabel(turn === "w" ? cp : -cp));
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
      <header className="screen-head">
        <Logo />
        <h1 className="screen-title">{startFrom === "battle" && battle ? "Play the battle" : "Play"}</h1>
        {started ? <span className="dim">Level {level}/10</span> : null}
      </header>
      <p className="dim">{startFrom === "battle" && battle ? battle.title : "Normal chess against Stockfish."}</p>

      {!started ? (
        <div className="panel">
          {battle ? (
            <>
              <span className="field-label">Start from</span>
              <Seg
                label="Start from"
                value={startFrom}
                onChange={setStartFrom}
                options={[
                  { id: "standard", label: "Normal chess" },
                  { id: "battle", label: "This battle" },
                ]}
              />
            </>
          ) : null}
          <span className="field-label">You play</span>
          <Seg
            label="Your colour"
            value={side}
            onChange={setSide}
            options={[
              { id: "w", label: `${nameW === "White" ? "White" : `${nameW} (White)`}` },
              { id: "b", label: `${nameB === "Black" ? "Black" : `${nameB} (Black)`}` },
            ]}
          />
          <span className="field-label">
            Difficulty {level}/10 · {L.label}
          </span>
          <Standards level={level} onPick={setLevel} label="Difficulty" />
          <button type="button" className="btn btn--primary" onClick={() => { newGame(); setStarted(true); }}>
            <span>Start the game</span> <span aria-hidden="true">→</span>
          </button>
        </div>
      ) : null}

      <p className={`status${over ? " status--end" : ""}`} aria-live="polite">
        {status}
      </p>
      <Board
        board={fromFen(game.fen())}
        orientation={side}
        onSquare={tap}
        selected={selected ?? hint?.[0] ?? null}
        targets={hint && !selected ? [hint[1]] : targets}
        lastMove={last}
        check={check}
      />
      {note ? <p className="note-line">{note}</p> : null}
      {hint && !selected ? <p className="dim">Hint: move the highlighted piece to the marked square.</p> : null}
      {evalText ? (
        <p className="dim">
          Engine: <b className="lab">{evalText}</b> · Above 0 = White side better
        </p>
      ) : null}

      {started ? (
        <div className="toolbar toolbar--4">
          <button type="button" className="btn" onClick={undo} disabled={thinking || !uci.length}>
            Undo
          </button>
          <button type="button" className="btn" onClick={askHint} disabled={thinking || over || turn !== side}>
            Hint
          </button>
          <button type="button" className="btn" onClick={offerDraw} disabled={thinking || over}>
            Draw?
          </button>
          <button type="button" className="btn btn--danger" onClick={() => setOutcome({ text: "You resigned. Stockfish wins." })} disabled={over}>
            Resign
          </button>
        </div>
      ) : null}

      {sanList.length ? (
        <ol className="moves">
          {sanList.map((m, i) => (i % 2 === 0 ? <li key={i}>{m} {sanList[i + 1] ?? ""}</li> : null))}
        </ol>
      ) : null}
      {started ? <p className="dim">Promotions always become a queen.</p> : null}

      <div className="actions">
        {started ? (
          <button type="button" className="btn" onClick={() => { newGame(); setStarted(false); }}>
            New game
          </button>
        ) : null}
        {onBack ? (
          <button type="button" className="btn" onClick={onBack}>
            Back to the battle
          </button>
        ) : null}
      </div>
    </section>
  );
}

/** "+0.4", "−1.2", "mate" — for the side shown (White). */
function evalLabel(cpWhite: number) {
  if (Math.abs(cpWhite) >= 100000) return cpWhite > 0 ? "White mates" : "Black mates";
  const v = cpWhite / 100;
  return `${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(v).toFixed(1)}`;
}
