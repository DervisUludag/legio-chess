import { useEffect, useRef, useState } from "react";
import { Chess } from "chess.js";
import { Board } from "./Board";
import { Flag, Logo, Seg, budgetOf } from "./Ui";
import { Engine, SIM_SPEEDS } from "../lib/engine";
import { fromFen, mirror, toFen, type Board as BoardMap } from "../lib/position";
import { applyUci, playGame, score, type GameRecord } from "../lib/sim";
import type { Battle } from "../state";

export type SpeedId = (typeof SIM_SPEEDS)[number]["id"];

type Props = {
  battle: Battle;
  onEdit: () => void;
  onShare: (games: GameRecord[]) => void;
  /** Daily challenge: the viewer's guess, shown against the result. */
  guess?: "A" | "B" | null;
  autostart?: boolean;
  initialCount?: number;
  initialSpeed?: SpeedId;
};

const GAME_COUNTS = [2, 4, 6, 10, 20];

/** "Three Minors win", "The Queen wins". */
const wins = (name: string) => `${name} ${/s$/i.test(name) ? "win" : "wins"}`;

export function Simulate({ battle, onEdit, onShare, guess, autostart, initialCount = 6, initialSpeed = "normal" }: Props) {
  const [count, setCount] = useState(initialCount);
  const [speed, setSpeed] = useState<SpeedId>(initialSpeed);
  const [running, setRunning] = useState(false);
  const [games, setGames] = useState<GameRecord[]>([]);
  const [live, setLive] = useState<{ board: BoardMap; index: number; ply: number; last: [string, string] | null } | null>(null);
  const [replay, setReplay] = useState<GameRecord | null>(null);
  const [graphGame, setGraphGame] = useState(0);
  const [showSetup, setShowSetup] = useState(!autostart);
  const [error, setError] = useState("");
  const cancel = useRef(false);
  const engine = useRef<Engine | null>(null);

  useEffect(
    () => () => {
      cancel.current = true;
      engine.current?.terminate();
    },
    [],
  );

  const run = async () => {
    setError("");
    setGames([]);
    setReplay(null);
    setShowSetup(false);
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
        done.push({ index: i, aIsWhite, startFen, san: g.san, uci: g.uci, evals: g.evals, winner, end: g.end });
        setGames([...done]);
      }
    } catch (e) {
      setError(`The engine stopped (${(e as Error).message}). Try a smaller army or the Fast speed.`);
    }
    setRunning(false);
    setLive(null);
    const firstDecisive = done.findIndex((g) => g.winner !== "draw");
    setGraphGame(firstDecisive >= 0 ? firstDecisive : 0);
  };

  useEffect(() => {
    if (autostart) void run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const s = score(games);
  const finished = !running && games.length > 0;
  const leader = s.a === s.b ? null : s.a > s.b ? "A" : "B";
  const leaderName = leader === "A" ? battle.nameA : leader === "B" ? battle.nameB : null;
  const budget = budgetOf(battle.board);
  const scoreLine = leaderName
    ? `${leaderName} ${Math.max(s.a, s.b)} – ${Math.min(s.a, s.b)}${s.draws ? ` · ${s.draws} draw${s.draws === 1 ? "" : "s"}` : ""}`
    : `${s.a} – ${s.b}${s.draws ? ` · ${s.draws} draw${s.draws === 1 ? "" : "s"}` : ""} · no winner`;
  const shown = games[graphGame] ?? games[0];

  return (
    <section className="view sim">
      <header className="result-head">
        <p className="dim">
          {battle.title} · {count} game{count === 1 ? "" : "s"}
        </p>
        <Logo />
      </header>

      {finished ? (
        <>
          <h1 className="winner-line">{leaderName ? wins(leaderName) : "Dead even"}</h1>
          <p className="big-score" aria-label={`${battle.nameA} ${s.a}, ${battle.nameB} ${s.b}`}>
            {s.a}
            <i>–</i>
            {s.b}
          </p>
          <p className="score-line">{scoreLine}</p>
          <div className="podium-names">
            <span className={leader === "A" ? "w" : ""}>
              {battle.nameA}
              <b>
                {s.a} win{s.a === 1 ? "" : "s"}
              </b>
            </span>
            <span className={leader === "B" ? "w" : ""}>
              {battle.nameB}
              <b>
                {s.b} win{s.b === 1 ? "" : "s"}
              </b>
            </span>
          </div>
          <div className="podium">
            <div className="rod" />
            <div className={`podium__flag${leader === "A" ? " podium__flag--win" : ""}`}>
              <Flag board={battle.board} side="w" budget={budget} banner />
            </div>
            <div className={`podium__flag${leader === "B" ? " podium__flag--win" : ""}`}>
              <Flag board={battle.board} side="b" budget={budget} banner />
            </div>
          </div>
          <p className="verdict-line">{leaderName ? `The field goes to ${leaderName}.` : "Neither army breaks."}</p>
          {guess ? (
            <p className={`verdict ${guess === leader ? "verdict--ok" : "verdict--no"}`}>
              {guess === leader ? "Your guess was right!" : leader ? "Your guess was wrong this time." : "No winner, so no one guessed right."}
            </p>
          ) : null}

          {shown ? (
            <section className="graph-block" aria-label="Who was ahead">
              <div className="hair" />
              <div className="row-between graph-block__t">
                <b>Who was ahead</b>
                <span className="dim">Engine evaluation</span>
              </div>
              <div className="game-switch" role="radiogroup" aria-label="Game">
                {games.map((g, i) => (
                  <button key={g.index} type="button" role="radio" aria-checked={i === graphGame} className={i === graphGame ? "on" : ""} onClick={() => setGraphGame(i)}>
                    Game {i + 1} · {g.winner === "draw" ? "draw" : `${short(g.winner === "A" ? battle.nameA : battle.nameB)} won`}
                  </button>
                ))}
              </div>
              <EvalGraph game={shown} nameA={battle.nameA} nameB={battle.nameB} />
              <p className="dim">
                Above 0 = {battle.nameA} side better, below 0 = {battle.nameB} better
              </p>
            </section>
          ) : null}

          <div className="result-acts">
            <button type="button" className="btn btn--primary" onClick={() => onShare(games)}>
              Share card <span aria-hidden="true">→</span>
            </button>
            <button type="button" className="btn" onClick={run}>
              Rematch
            </button>
            <button type="button" className="btn" onClick={onEdit}>
              Edit armies
            </button>
          </div>

          {battle.preset ? (
            <p className="dim">
              In our video ({battle.preset.episode}): {battle.preset.video.winner === "A" ? battle.nameA : battle.preset.video.winner === "B" ? battle.nameB : "nobody"} won by{" "}
              {battle.preset.video.reason}.
            </p>
          ) : null}
        </>
      ) : (
        <h1 className="winner-line">Who wins?</h1>
      )}

      {replay ? (
        <Replay game={replay} battle={battle} onClose={() => setReplay(null)} />
      ) : live ? (
        <>
          <p className="status" aria-live="polite">
            Game {live.index + 1} of {count} · {battle.nameA} plays {live.index % 2 === 0 ? "White" : "Black"} · move {Math.ceil(live.ply / 2)}
          </p>
          <p className="score-line">
            So far: {battle.nameA} {s.a} – {s.b} {battle.nameB}
            {s.draws ? ` · ${s.draws} draw${s.draws === 1 ? "" : "s"}` : ""}
          </p>
          <Board board={live.board} lastMove={live.last} />
          <button type="button" className="btn" onClick={() => (cancel.current = true)}>
            Stop after this move
          </button>
        </>
      ) : !finished ? (
        <Board board={battle.board} />
      ) : null}

      {!running && !replay ? (
        showSetup || !finished ? (
          <div className="panel">
            <span className="field-label">Games (colours swap every game)</span>
            <Seg label="Number of games" value={count} onChange={setCount} options={GAME_COUNTS.map((n) => ({ id: n, label: String(n) }))} />
            <span className="field-label">Thinking per move</span>
            <Seg label="Thinking per move" value={speed} onChange={setSpeed} options={SIM_SPEEDS.map((sp) => ({ id: sp.id, label: sp.label }))} />
            <button type="button" className="btn btn--primary" onClick={run}>
              {games.length ? "Run again" : "Start the simulation"} <span aria-hidden="true">→</span>
            </button>
          </div>
        ) : (
          <button type="button" className="btn" onClick={() => setShowSetup(true)}>
            More games or deeper search…
          </button>
        )
      ) : null}

      {error ? <p className="errors">{error}</p> : null}

      {games.length && !replay ? (
        <table className="games">
          <thead>
            <tr>
              <th>#</th>
              <th>{short(battle.nameA)} as</th>
              <th>Result</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {games.map((g) => (
              <tr key={g.index}>
                <td>{g.index + 1}</td>
                <td>{g.aIsWhite ? "White" : "Black"}</td>
                <td>
                  {g.winner === "draw" ? "Draw" : `${short(g.winner === "A" ? battle.nameA : battle.nameB)} won`}, {g.end}, move {Math.ceil(g.san.length / 2)}
                </td>
                <td>
                  <button type="button" className="btn btn--sm" onClick={() => setReplay(g)}>
                    Moves
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : null}
      <p className="dim small-print">Both sides are Stockfish 19 (lite NNUE, in your browser) at the same strength. A series of fast engine games is a fun test, not a proof.</p>
    </section>
  );
}

/** "The Queen" → "Queen", "Three Minors" stays. Keeps the game switch short. */
const short = (name: string) => name.replace(/^The /, "");

/** Engine score per move from army A's side; above 0 = A better. Hatched area = B better. */
function EvalGraph({ game, nameA, nameB }: { game: GameRecord; nameA: string; nameB: string }) {
  const W = 320;
  const H = 108;
  const vals = game.evals.map((e) => (game.aIsWhite ? e : -e));
  if (game.end === "checkmate") vals.push(game.winner === "A" ? 100000 : -100000);
  const n = Math.max(2, vals.length);
  const y = (v: number) => H / 2 - (Math.tanh(v / 600) * H) / 2;
  const x = (i: number) => (i / (n - 1)) * W;
  const pts = vals.map((v, i) => `${x(i).toFixed(1)} ${y(v).toFixed(1)}`);
  const line = `M${pts.join(" L")}`;
  const area = `${line} L${x(vals.length - 1).toFixed(1)} ${H / 2} L0 ${H / 2} Z`;
  const moves = Math.ceil(game.san.length / 2);
  const end = game.end === "checkmate" ? `Mate on move ${moves}` : `Draw · ${game.end} · move ${moves}`;
  const step = moves > 60 ? 20 : 10;
  const ticks: number[] = [];
  for (let m = step; m < moves; m += step) ticks.push(m);
  const plyX = (m: number) => x(Math.min(vals.length - 1, m * 2));
  const id = `g${game.index}`;
  return (
    <>
    <p className="eval-end">{end}</p>
    <svg className="eval" viewBox={`-28 0 ${W + 30} ${H + 28}`} role="img" aria-label={`${end}. ${summary(vals, nameA, nameB)}`}>
      <defs>
        <clipPath id={`${id}u`}>
          <rect x="0" y="0" width={W} height={H / 2} />
        </clipPath>
        <clipPath id={`${id}d`}>
          <rect x="0" y={H / 2} width={W} height={H / 2} />
        </clipPath>
        <pattern id={`${id}h`} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="7" height="7" fill="var(--chart-down)" />
          <rect width="2" height="7" fill="var(--chart-down-pattern)" opacity=".7" />
        </pattern>
      </defs>
      <path d={area} fill="var(--chart-up)" clipPath={`url(#${id}u)`} />
      <path d={area} fill={`url(#${id}h)`} clipPath={`url(#${id}d)`} />
      <line x1="-4" x2={W} y1={H / 2} y2={H / 2} stroke="var(--chart-axis)" />
      <path d={line} fill="none" stroke="var(--chart-line)" strokeWidth="2" strokeLinejoin="round" />
      <text x="-10" y={H / 2 + 5} textAnchor="end" className="eval__t">
        0
      </text>
      <line x1="0" x2={W} y1={H} y2={H} stroke="var(--accent)" />
      {ticks.map((m) => (
        <g key={m}>
          <line x1={plyX(m)} x2={plyX(m)} y1={H} y2={H + 6} stroke="var(--accent)" />
          <text x={plyX(m)} y={H + 22} textAnchor="middle" className="eval__t">
            {m}
          </text>
        </g>
      ))}
      <text x="0" y={H + 22} className="eval__t">
        Move
      </text>
      <text x="4" y="14" className="eval__l">
        {short(nameA)} better
      </text>
      <text x="4" y={H - 6} className="eval__l">
        {short(nameB)} better
      </text>
    </svg>
    </>
  );
}

function summary(vals: number[], nameA: string, nameB: string) {
  let changes = 0;
  for (let i = 1; i < vals.length; i++) if (Math.sign(vals[i]) !== Math.sign(vals[i - 1]) && vals[i] !== 0) changes++;
  const last = vals[vals.length - 1] ?? 0;
  return `The lead changed ${changes} time${changes === 1 ? "" : "s"}; at the end ${last > 0 ? nameA : last < 0 ? nameB : "neither side"} was better.`;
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
        <button type="button" className="btn" onClick={() => setPly(0)} aria-label="First move">
          ⏮
        </button>
        <button type="button" className="btn" onClick={() => setPly((p) => Math.max(0, p - 1))} aria-label="Back one move">
          ◀
        </button>
        <button type="button" className="btn" onClick={() => { if (ply >= game.uci.length) setPly(0); setAuto((a) => !a); }}>
          {auto ? "Pause" : "Play"}
        </button>
        <button type="button" className="btn" onClick={() => setPly((p) => Math.min(game.uci.length, p + 1))} aria-label="Forward one move">
          ▶
        </button>
        <button type="button" className="btn" onClick={() => setPly(game.uci.length)} aria-label="Last move">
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
      <button type="button" className="btn" onClick={onClose}>
        Close the replay
      </button>
    </div>
  );
}
