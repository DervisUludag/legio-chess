import { useEffect, useRef, useState } from "react";
import { Chess } from "chess.js";
import { Board } from "./Board";
import { Engine, SIM_SPEEDS } from "../lib/engine";
import { fromFen, mirror, toFen, type Board as BoardMap } from "../lib/position";
import { applyUci, playGame, score, type GameRecord } from "../lib/sim";
import type { Battle } from "../state";

type Props = {
  battle: Battle;
  onBack: () => void;
  onShare: (games: GameRecord[]) => void;
  /** Daily challenge: the viewer's guess, shown against the result. */
  guess?: "A" | "B" | null;
  autostart?: boolean;
};

const GAME_COUNTS = [2, 4, 6, 10, 20];

export function Simulate({ battle, onBack, onShare, guess, autostart }: Props) {
  const [count, setCount] = useState(autostart ? 4 : 6);
  const [speed, setSpeed] = useState<(typeof SIM_SPEEDS)[number]["id"]>(autostart ? "fast" : "normal");
  const [running, setRunning] = useState(false);
  const [games, setGames] = useState<GameRecord[]>([]);
  const [live, setLive] = useState<{ board: BoardMap; index: number; ply: number; last: [string, string] | null } | null>(null);
  const [replay, setReplay] = useState<GameRecord | null>(null);
  const [error, setError] = useState("");
  const cancel = useRef(false);
  const engine = useRef<Engine | null>(null);

  useEffect(() => () => {
    cancel.current = true;
    engine.current?.terminate();
  }, []);

  const run = async () => {
    setError("");
    setGames([]);
    setReplay(null);
    cancel.current = false;
    setRunning(true);
    engine.current?.terminate();
    engine.current = new Engine();
    const nodes = SIM_SPEEDS.find((s) => s.id === speed)!.nodes;
    const done: GameRecord[] = [];
    try {
      for (let i = 0; i < count && !cancel.current; i++) {
        const aIsWhite = i % 2 === 0;
        const startFen = toFen(aIsWhite ? battle.board : mirror(battle.board));
        setLive({ board: fromFen(startFen), index: i, ply: 0, last: null });
        const g = await playGame(
          engine.current,
          startFen,
          nodes,
          (game: Chess, san) => {
            const h = game.history({ verbose: true });
            const m = h[h.length - 1];
            setLive({ board: fromFen(game.fen()), index: i, ply: san.length, last: m ? [m.from, m.to] : null });
          },
          () => cancel.current,
        );
        if (!g) break;
        const winner = g.winnerColor === null ? "draw" : (g.winnerColor === "w") === aIsWhite ? "A" : "B";
        done.push({ index: i, aIsWhite, startFen, san: g.san, uci: g.uci, winner, end: g.end });
        setGames([...done]);
      }
    } catch (e) {
      setError(`The engine stopped (${(e as Error).message}). Try a smaller army or the Fast speed.`);
    }
    setRunning(false);
    setLive(null);
  };

  useEffect(() => {
    if (autostart) void run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const s = score(games);
  const finished = !running && games.length > 0;
  const leader = s.a === s.b ? null : s.a > s.b ? "A" : "B";

  return (
    <section className="view sim">
      <div className="titlebar">
        <h1>Who wins? {battle.title}</h1>
      </div>

      <div className="scoreboard">
        <div className={`scoreboard__side${leader === "A" && finished ? " scoreboard__side--win" : ""}`}>
          <span className="scoreboard__name">{battle.nameA}</span>
          <span className="scoreboard__num">{s.a}</span>
        </div>
        <div className="scoreboard__mid">
          <span>{s.draws} draw{s.draws === 1 ? "" : "s"}</span>
          <span>{games.length}/{count} games</span>
        </div>
        <div className={`scoreboard__side${leader === "B" && finished ? " scoreboard__side--win" : ""}`}>
          <span className="scoreboard__name">{battle.nameB}</span>
          <span className="scoreboard__num">{s.b}</span>
        </div>
      </div>

      {finished ? (
        <div className="verdict">
          <strong>{leader ? `${leader === "A" ? battle.nameA : battle.nameB} wins the series` : "Dead even"}</strong>
          {guess ? <span>{guess === leader ? "Your guess was right!" : leader ? "Your guess was wrong this time." : "No winner, so no one guessed right."}</span> : null}
          {battle.preset ? (
            <span className="verdict__video">
              In our video ({battle.preset.episode}): {battle.preset.video.winner === "A" ? battle.nameA : battle.preset.video.winner === "B" ? battle.nameB : "nobody"} won by {battle.preset.video.reason}.
            </span>
          ) : null}
        </div>
      ) : null}

      {replay ? (
        <Replay game={replay} battle={battle} onClose={() => setReplay(null)} />
      ) : live ? (
        <>
          <p className="status">
            Game {live.index + 1} of {count} · {battle.nameA} plays {live.index % 2 === 0 ? "White" : "Black"} · move {Math.ceil(live.ply / 2)}
          </p>
          <Board board={live.board} lastMove={live.last} />
        </>
      ) : (
        <Board board={battle.board} />
      )}

      {!running && !replay ? (
        <div className="panel">
          <div className="field">
            <span className="field__label">Games (colours swap every game)</span>
            <div className="seg seg--wrap">
              {GAME_COUNTS.map((n) => (
                <button key={n} type="button" className={count === n ? "seg__on" : ""} onClick={() => setCount(n)}>
                  {n}
                </button>
              ))}
            </div>
          </div>
          <div className="field">
            <span className="field__label">Thinking per move</span>
            <div className="seg">
              {SIM_SPEEDS.map((sp) => (
                <button key={sp.id} type="button" className={speed === sp.id ? "seg__on" : ""} onClick={() => setSpeed(sp.id)}>
                  {sp.label} <small>{sp.nodes / 1000}k nodes</small>
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : null}

      {error ? <p className="errors">{error}</p> : null}

      <div className="actions">
        {running ? (
          <button type="button" className="btn" onClick={() => (cancel.current = true)}>
            Stop after this move
          </button>
        ) : (
          <button type="button" className="btn btn--gold" onClick={run}>
            {games.length ? "Run again" : "Start the simulation"}
          </button>
        )}
        {finished ? (
          <button type="button" className="btn" onClick={() => onShare(games)}>
            Share the result
          </button>
        ) : null}
        <button type="button" className="btn btn--ghost" onClick={onBack} disabled={running}>
          Back to the battle
        </button>
      </div>

      {games.length ? (
        <table className="games">
          <thead>
            <tr>
              <th>#</th>
              <th>{battle.nameA} as</th>
              <th>Winner</th>
              <th>How</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {games.map((g) => (
              <tr key={g.index}>
                <td>{g.index + 1}</td>
                <td>{g.aIsWhite ? "White" : "Black"}</td>
                <td>{g.winner === "draw" ? "Draw" : g.winner === "A" ? battle.nameA : battle.nameB}</td>
                <td>
                  {g.end}, {Math.ceil(g.san.length / 2)} moves
                </td>
                <td>
                  <button type="button" className="link" onClick={() => setReplay(g)}>
                    Moves
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : null}
      <p className="hint">
        Both sides are Stockfish 19 (lite NNUE, in your browser) at the same strength. A series of fast engine games is a fun test, not a proof.
      </p>
    </section>
  );
}

function Replay({ game, battle, onClose }: { game: GameRecord; battle: Battle; onClose: () => void }) {
  const [ply, setPly] = useState(game.uci.length);
  const [auto, setAuto] = useState(false);
  const chess = new Chess(game.startFen);
  for (const m of game.uci.slice(0, ply)) applyUci(chess, m);
  const h = chess.history({ verbose: true });
  const last = h.length ? ([h[h.length - 1].from, h[h.length - 1].to] as [string, string]) : null;

  useEffect(() => {
    if (!auto) return;
    if (ply >= game.uci.length) {
      setAuto(false);
      return;
    }
    const t = setTimeout(() => setPly((p) => p + 1), 450);
    return () => clearTimeout(t);
  }, [auto, ply, game.uci.length]);

  return (
    <div className="replay">
      <p className="status">
        Game {game.index + 1}: {battle.nameA} as {game.aIsWhite ? "White" : "Black"} · move {Math.ceil(ply / 2)} of {Math.ceil(game.uci.length / 2)}
      </p>
      <Board board={fromFen(chess.fen())} lastMove={last} />
      <div className="toolbar">
        <button type="button" className="btn btn--small" onClick={() => setPly(0)}>
          ⏮
        </button>
        <button type="button" className="btn btn--small" onClick={() => setPly((p) => Math.max(0, p - 1))}>
          ◀
        </button>
        <button type="button" className="btn btn--small" onClick={() => { if (ply >= game.uci.length) setPly(0); setAuto((a) => !a); }}>
          {auto ? "Pause" : "Play"}
        </button>
        <button type="button" className="btn btn--small" onClick={() => setPly((p) => Math.min(game.uci.length, p + 1))}>
          ▶
        </button>
        <button type="button" className="btn btn--small" onClick={() => setPly(game.uci.length)}>
          ⏭
        </button>
      </div>
      <p className="san">
        {game.san.map((m, i) => (
          <button key={i} type="button" className={`san__move${i === ply - 1 ? " san__move--on" : ""}`} onClick={() => setPly(i + 1)}>
            {i % 2 === 0 ? `${i / 2 + 1}. ` : ""}
            {m}
          </button>
        ))}
      </p>
      <button type="button" className="btn btn--ghost" onClick={onClose}>
        Close the replay
      </button>
    </div>
  );
}
