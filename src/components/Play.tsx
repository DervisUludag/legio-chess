import { useEffect, useRef, useState } from "react";
import { Chess, type Square } from "chess.js";
import { Board } from "./Board";
import { EngineInfo } from "./EngineInfo";
import { Logo, Seg, Standards, saveLevel, savedLevel } from "./Ui";
import { DEPTHS, Engine, LEVELS } from "../lib/engine";
import { fromFen, STANDARD_FEN, toFen } from "../lib/position";
import { applyUci, endOf } from "../lib/sim";
import type { Battle } from "../state";

type Props = { battle: Battle | null; startFrom: "standard" | "battle"; onBack?: () => void; initialLevel?: number };
type Outcome = { text: string } | null;
type Mode = "engine" | "friend";

const MODE_KEY = "legio.playMode";
const FLIP_KEY = "legio.autoFlip";
const PDEPTH_KEY = "legio.playDepth";

/**
 * Play: against Stockfish (10 levels, or an exact depth under Advanced) or a friend on the same
 * device (pass & play, optional board flip every turn). Board first; settings in a compact panel.
 */
export function Play({ battle, startFrom: initialStart, onBack, initialLevel }: Props) {
  const [startFrom, setStartFrom] = useState<"standard" | "battle">(battle ? initialStart : "standard");
  const startFen = startFrom === "battle" && battle ? toFen(battle.board) : STANDARD_FEN.replace(" - - ", " KQkq - ");
  const [mode, setModeState] = useState<Mode>(() => (localStorage.getItem(MODE_KEY) === "friend" ? "friend" : "engine"));
  const [autoFlip, setAutoFlipState] = useState(() => localStorage.getItem(FLIP_KEY) !== "0");
  const [flipped, setFlipped] = useState(false);
  const [side, setSide] = useState<"w" | "b">("w");
  const [level, setLevelState] = useState(initialLevel ?? savedLevel());
  const [exactDepth, setExactDepthState] = useState<number>(() => Number(localStorage.getItem(PDEPTH_KEY)) || 0);
  const [evalText, setEvalText] = useState("");
  const [started, setStarted] = useState(false);
  const [uci, setUci] = useState<string[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [thinking, setThinking] = useState(false);
  const [hint, setHint] = useState<[string, string] | null>(null);
  const [outcome, setOutcome] = useState<Outcome>(null);
  const [note, setNote] = useState("");
  const engine = useRef<Engine | null>(null);

  const setMode = (m: Mode) => {
    setModeState(m);
    localStorage.setItem(MODE_KEY, m);
  };
  const setAutoFlip = (on: boolean) => {
    setAutoFlipState(on);
    localStorage.setItem(FLIP_KEY, on ? "1" : "0");
  };
  const setLevel = (n: number) => {
    setLevelState(n);
    saveLevel(n);
  };
  const setExactDepth = (d: number) => {
    setExactDepthState(d);
    localStorage.setItem(PDEPTH_KEY, String(d));
  };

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
  const friend = mode === "friend";
  const myTurn = friend || turn === side;

  useEffect(() => {
    if (!started || friend || over || turn === side || !engine.current) return;
    let cancelled = false;
    setThinking(true);
    const limit = exactDepth ? { depth: exactDepth, skill: 20 } : { movetime: L.movetime, skill: L.skill };
    engine.current
      .bestMove(startFen, uci, limit)
      .then((move) => {
        if (!cancelled && move) setUci((u) => [...u, move]);
      })
      .finally(() => !cancelled && setThinking(false));
    return () => {
      cancelled = true;
    };
  }, [started, friend, over, turn, side, startFen, uci, L.movetime, L.skill, exactDepth]);

  const targets = selected ? game.moves({ square: selected as Square, verbose: true }).map((m) => m.to as string) : [];

  const tap = (sq: string) => {
    if (!started || over || !myTurn || thinking) return;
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
    setSelected(piece && piece.color === turn ? sq : null);
  };

  const newGame = () => {
    setUci([]);
    setSelected(null);
    setHint(null);
    setOutcome(null);
    setNote("");
    setEvalText("");
  };

  const start = () => {
    newGame();
    setStarted(true);
    setFlipped(false);
  };

  const undo = () => {
    if (thinking || !uci.length) return;
    // vs Stockfish: take back your move and the engine's reply. Friend: one move.
    const drop = friend ? 1 : turn === side ? 2 : 1;
    setUci((u) => u.slice(0, Math.max(0, u.length - drop)));
    setSelected(null);
    setHint(null);
    setOutcome(null);
    setNote("");
    setEvalText("");
  };

  const askHint = async () => {
    if (!engine.current || thinking || over || !myTurn) return;
    setThinking(true);
    const { best, cp } = await engine.current.analyse(startFen, uci, 500);
    setThinking(false);
    if (best) setHint([best.slice(0, 2), best.slice(2, 4)]);
    setEvalText(evalLabel(turn === "w" ? cp : -cp));
  };

  const offerDraw = async () => {
    if (over) return;
    if (friend) return setOutcome({ text: "Draw agreed." });
    if (!engine.current || thinking) return;
    setThinking(true);
    const { cp } = await engine.current.analyse(startFen, uci, 500);
    setThinking(false);
    // cp is for the side to move. The engine accepts when it is not better than about +0.3 for itself.
    const engineScore = turn === side ? -cp : cp;
    if (engineScore <= 30) setOutcome({ text: "Draw agreed." });
    else setNote("Stockfish declines the draw. It thinks it's better.");
  };

  const resign = () => {
    if (over) return;
    if (friend) setOutcome({ text: `${turn === "w" ? nameW : nameB} resigned. ${turn === "w" ? nameB : nameW} wins.` });
    else setOutcome({ text: "You resigned. Stockfish wins." });
  };

  const history = game.history({ verbose: true });
  const last = history.length ? ([history[history.length - 1].from, history[history.length - 1].to] as [string, string]) : null;
  const check = game.inCheck() ? (Object.entries(fromFen(game.fen())).find(([, p]) => p === `${turn}K`)?.[0] ?? null) : null;

  const nameW = startFrom === "battle" && battle ? battle.nameA : "White";
  const nameB = startFrom === "battle" && battle ? battle.nameB : "Black";
  const baseOrientation: "w" | "b" = friend ? (autoFlip && started ? turn : "w") : side;
  const orientation: "w" | "b" = flipped ? (baseOrientation === "w" ? "b" : "w") : baseOrientation;

  let status: string;
  if (!started) status = friend ? "Two players, one screen. Pick a start and tap Start." : "Choose a start, your colour and the level.";
  else if (outcome) status = outcome.text;
  else if (end) {
    const winner = end === "checkmate" ? (turn === "w" ? "b" : "w") : null;
    if (friend) status = winner ? `Checkmate. ${winner === "w" ? nameW : nameB} wins!` : `Draw: ${end}.`;
    else status = winner ? (winner === side ? "Checkmate. You win!" : "Checkmate. Stockfish wins.") : `Draw: ${end}.`;
  } else if (friend) status = `${turn === "w" ? nameW : nameB} to move${turn === "w" ? " (White)" : " (Black)"}.`;
  else status = thinking ? "Stockfish is thinking…" : turn === side ? "Your move." : "…";

  const strength = exactDepth ? `depth ${exactDepth}` : `level ${level}/10 · ${L.label}`;
  const summary = friend ? `Friend · same device${autoFlip ? " · board flips" : ""}` : `vs Stockfish · you ${side === "w" ? "White" : "Black"} · ${strength}`;

  const settingsPanel = (
    <div className="panel">
      <span className="field-label">Opponent</span>
      <Seg
        label="Opponent"
        value={mode}
        onChange={setMode}
        options={[
          { id: "engine", label: "Stockfish" },
          { id: "friend", label: "A friend (same device)" },
        ]}
      />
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
      {friend ? (
        <>
          <span className="field-label">Board</span>
          <Seg
            label="Board flip"
            value={autoFlip ? "flip" : "fixed"}
            onChange={(v) => setAutoFlip(v === "flip")}
            options={[
              { id: "flip", label: "Flip every turn" },
              { id: "fixed", label: "Keep White at the bottom" },
            ]}
          />
          <p className="dim">Pass the phone after each move. Undo takes back one move.</p>
        </>
      ) : (
        <>
          <span className="field-label">You play</span>
          <Seg
            label="Your colour"
            value={side}
            onChange={setSide}
            options={[
              { id: "w", label: nameW === "White" ? "White" : `${nameW} (White)` },
              { id: "b", label: nameB === "Black" ? "Black" : `${nameB} (Black)` },
            ]}
          />
          <span className="field-label">
            Difficulty {level}/10 · {L.label}
          </span>
          <Standards level={level} onPick={(n) => { setLevel(n); setExactDepth(0); }} label="Difficulty" />
          <details className="sheet sheet--inner" open={exactDepth > 0}>
            <summary>Advanced: exact depth {exactDepth ? `(${exactDepth})` : "(off)"} ▾</summary>
            <Seg label="Exact depth" value={exactDepth} onChange={setExactDepth} options={[{ id: 0, label: "Off" }, ...DEPTHS.map((d) => ({ id: d as number, label: String(d) }))]} />
            <p className="dim">Full strength, searching exactly this many plies per move. Overrides the level. 20+ can take seconds per move on a phone.</p>
          </details>
        </>
      )}
      <EngineInfo />
    </div>
  );

  return (
    <section className="view play">
      <header className="screen-head">
        <Logo />
        <h1 className="screen-title">{friend ? "Play a friend" : "Play"}</h1>
        {started && !friend ? <span className="dim">{exactDepth ? `Depth ${exactDepth}` : `Level ${level}/10`}</span> : null}
      </header>

      <div className={`board-wrap${started && !over ? " board-wrap--sticky" : ""}`}>
        <Board
          board={fromFen(game.fen())}
          orientation={orientation}
          onSquare={tap}
          selected={selected ?? hint?.[0] ?? null}
          targets={hint && !selected ? [hint[1]] : targets}
          lastMove={last}
          check={check}
        />
      </div>
      {started ? (
        <p className={`status${over ? " status--end" : ""}`} aria-live="polite">
          {status}
        </p>
      ) : null}

      {!started ? (
        <>
          <button type="button" className="btn btn--primary" onClick={start}>
            <span>{friend ? "Start (2 players)" : "Start the game"}</span> <span aria-hidden="true">→</span>
          </button>
          <details className="sheet">
            <summary>
              {friend ? "A friend, same device" : `Computer · you ${side === "w" ? "White" : "Black"} · ${exactDepth ? `depth ${exactDepth}` : `level ${level}`}`} ▾
            </summary>
            {settingsPanel}
          </details>
        </>
      ) : (
        <>
          {note ? <p className="note-line">{note}</p> : null}
          {hint && !selected ? <p className="dim">Hint: move the highlighted piece to the marked square.</p> : null}
          {evalText ? (
            <p className="dim">
              Engine: <b className="lab">{evalText}</b> · Above 0 = White side better
            </p>
          ) : null}
          <div className={`toolbar toolbar--${friend ? 5 : 4}`}>
            <button type="button" className="btn" onClick={undo} disabled={thinking || !uci.length}>
              Undo
            </button>
            <button type="button" className="btn" onClick={askHint} disabled={thinking || over || !myTurn}>
              Hint
            </button>
            <button type="button" className="btn" onClick={offerDraw} disabled={thinking || over}>
              Draw?
            </button>
            <button type="button" className="btn btn--danger" onClick={resign} disabled={over}>
              Resign
            </button>
            {friend ? (
              <button type="button" className="btn" onClick={() => setFlipped((f) => !f)} aria-label="Flip the board">
                ⇅
              </button>
            ) : null}
          </div>
          {sanList.length ? (
            <ol className="moves">
              {sanList.map((m, i) => (i % 2 === 0 ? <li key={i}>{m} {sanList[i + 1] ?? ""}</li> : null))}
            </ol>
          ) : null}
          <p className="dim">Promotions always become a queen.</p>
          <div className="actions">
            <button type="button" className="btn" onClick={() => { newGame(); setStarted(false); }}>
              New game
            </button>
            {onBack ? (
              <button type="button" className="btn" onClick={onBack}>
                Back to the battle
              </button>
            ) : null}
          </div>
          <div className="dim summary-line">
            <span>{summary}</span>
            <EngineInfo label="About the engine" />
          </div>
        </>
      )}
    </section>
  );
}

/** "+0.4", "−1.2", "mate" — for the side shown (White). */
function evalLabel(cpWhite: number) {
  if (Math.abs(cpWhite) >= 100000) return cpWhite > 0 ? "White mates" : "Black mates";
  const v = cpWhite / 100;
  return `${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(v).toFixed(1)}`;
}
