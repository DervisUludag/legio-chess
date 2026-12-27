import { useEffect, useRef, useState } from "react";
import { ScreenHead } from "./ScreenHead";
import { Chess } from "chess.js";
import { Board } from "./Board";
import { EngineInfo } from "./EngineInfo";
import { Seg, ShortChip, budgetOf } from "./Ui";
import { Vexillum, VsMedal } from "./Vexillum";
import { DEPTHS, Engine, SIM_SPEEDS, WATCH_SPEEDS } from "../lib/engine";
import { fromFen, mirror, toFen, type Board as BoardMap } from "../lib/position";
import { applyUci, playGame, score, type GameRecord } from "../lib/sim";
import { usePointsSystem } from "../lib/values";
import { awardCapped } from "../lib/xp";
import type { Battle } from "../state";

export type SpeedId = (typeof SIM_SPEEDS)[number]["id"] | "depth";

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
const WATCH_KEY = "legio.watch";
const DEPTH_KEY = "legio.depth";

/** "Three Minors win", "The Queen wins". */
const wins = (name: string) => `${name} ${/s$/i.test(name) ? "win" : "wins"}`;

/** One step of the playback queue: a move to show, or the end of a game. */
type Frame = { kind: "move"; index: number; board: BoardMap; ply: number; last: [string, string] | null } | { kind: "end"; game: GameRecord };
type Shown = { board: BoardMap; index: number; ply: number; last: [string, string] | null };

export function Simulate({ battle, onEdit, onShare, guess, autostart, initialCount = 6, initialSpeed = "normal" }: Props) {
  usePointsSystem();
  const [count, setCount] = useState(initialCount);
  const [speed, setSpeed] = useState<SpeedId>(initialSpeed);
  const [depth, setDepthState] = useState<number>(() => Number(localStorage.getItem(DEPTH_KEY)) || 12);
  const [watch, setWatchState] = useState<number>(() => Number(localStorage.getItem(WATCH_KEY)) || 250);
  const [paused, setPaused] = useState(false);
  const [turbo, setTurbo] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [running, setRunning] = useState(false); // engine still computing
  const [started, setStarted] = useState(false);
  const [games, setGames] = useState<GameRecord[]>([]); // games already shown to the end
  const [shown, setShown] = useState<Shown | null>(null);
  const [queued, setQueued] = useState(0);
  const [replay, setReplay] = useState<GameRecord | null>(null);
  const [graphGame, setGraphGame] = useState(0);
  const [error, setError] = useState("");
  const cancel = useRef(false);
  const engine = useRef<Engine | null>(null);
  const frames = useRef<Frame[]>([]);
  const instant = useRef(false);
  /** Skipped or jumped to the result: no "battle watched" XP. */
  const skipped = useRef(false);
  const [instantOn, setInstantOn] = useState(false);

  const setDepth = (d: number) => {
    setDepthState(d);
    localStorage.setItem(DEPTH_KEY, String(d));
  };
  const setWatch = (w: number) => {
    setWatchState(w);
    localStorage.setItem(WATCH_KEY, String(w));
  };

  useEffect(
    () => () => {
      cancel.current = true;
      engine.current?.terminate();
    },
    [],
  );

  const push = (f: Frame) => {
    frames.current.push(f);
    setQueued(frames.current.length);
  };

  /** Shows the next frame. Returns false when the queue is empty. */
  const step = (): boolean => {
    const f = frames.current.shift();
    setQueued(frames.current.length);
    if (!f) return false;
    if (f.kind === "move") setShown({ board: f.board, index: f.index, ply: f.ply, last: f.last });
    else setGames((g) => [...g, f.game]);
    return true;
  };

  /** Jumps to the end of the game on screen. */
  const skipGame = () => {
    skipped.current = true;
    while (frames.current.length) {
      const f = frames.current[0];
      step();
      if (f.kind === "end") break;
    }
  };

  // Playback loop: one frame per watch delay (×4 when turbo). A fixed interval, so the
  // engine pushing new frames (re-renders) never resets the timer.
  useEffect(() => {
    if (!started || paused) return;
    const id = setInterval(
      () => {
        if (instant.current) while (step());
        else step();
      },
      instant.current ? 30 : watch / (turbo ? 4 : 1),
    );
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [started, paused, watch, turbo, instantOn]);

  const run = async () => {
    setError("");
    setGames([]);
    setReplay(null);
    setShown(null);
    setPaused(false);
    instant.current = false;
    skipped.current = false;
    setInstantOn(false);
    frames.current = [];
    setQueued(0);
    cancel.current = false;
    setRunning(true);
    setStarted(true);
    engine.current?.terminate();
    engine.current = new Engine();
    const limit = speed === "depth" ? { depth } : { nodes: SIM_SPEEDS.find((s) => s.id === speed)!.nodes };
    try {
      for (let i = 0; i < count && !cancel.current; i++) {
        const aIsWhite = i % 2 === 0;
        const startFen = toFen(aIsWhite ? battle.board : mirror(battle.board));
        push({ kind: "move", index: i, board: fromFen(startFen), ply: 0, last: null });
        const g = await playGame(
          engine.current,
          startFen,
          limit,
          (game: Chess, san) => {
            const h = game.history({ verbose: true });
            const m = h[h.length - 1];
            push({ kind: "move", index: i, board: fromFen(game.fen()), ply: san.length, last: m ? [m.from, m.to] : null });
          },
          () => cancel.current,
        );
        if (!g) break;
        const winner = g.winnerColor === null ? "draw" : (g.winnerColor === "w") === aIsWhite ? "A" : "B";
        push({ kind: "end", game: { index: i, aIsWhite, startFen, san: g.san, uci: g.uci, evals: g.evals, winner, end: g.end } });
      }
    } catch (e) {
      setError(`The engine stopped (${(e as Error).message}). Try a smaller army or the Fast setting.`);
    }
    setRunning(false);
  };

  useEffect(() => {
    if (autostart) void run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const s = score(games);
  const finished = started && !running && queued === 0 && games.length > 0;
  const watching = started && !finished;
  useEffect(() => {
    if (!finished) return;
    // Watched to the end (not skipped): 5 XP, at most 5 battles a day.
    if (!skipped.current && !cancel.current) awardCapped("battle", "Battle watched", 5, 5);
    const firstDecisive = games.findIndex((g) => g.winner !== "draw");
    setGraphGame(firstDecisive >= 0 ? firstDecisive : 0);
    window.scrollTo(0, 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finished]);

  const leader = s.a === s.b ? null : s.a > s.b ? "A" : "B";
  const leaderName = leader === "A" ? battle.nameA : leader === "B" ? battle.nameB : null;
  const budget = budgetOf(battle.board);
  const graphed = games[graphGame] ?? games[0];
  const speedLabel = speed === "depth" ? `depth ${depth}` : SIM_SPEEDS.find((x) => x.id === speed)!.label.toLowerCase();

  const settings = (
    <div className="panel sim-settings">
      <div className="row-between">
        <span className="field-label">Engine strength · how hard each side thinks per move</span>
      </div>
      <Seg
        label="Engine strength"
        value={speed}
        onChange={setSpeed}
        options={[...SIM_SPEEDS.map((sp) => ({ id: sp.id as SpeedId, label: sp.label })), { id: "depth" as SpeedId, label: "Depth…" }]}
      />
      {speed === "depth" ? (
        <>
          <Seg label="Exact depth (plies)" value={depth} onChange={setDepth} options={DEPTHS.map((d) => ({ id: d, label: String(d) }))} />
          <p className="dim">Exact depth per move. 20 and 22 are near full strength but can take several seconds per move on a phone.</p>
        </>
      ) : null}
      <span className="field-label">Watch speed · time between the moves you see</span>
      <Seg label="Watch speed" value={watch} onChange={setWatch} options={WATCH_SPEEDS.map((w) => ({ id: w, label: `${w / 1000} s` }))} />
      <button type="button" className="sheet-toggle" aria-expanded={moreOpen} onClick={() => setMoreOpen((o) => !o)}>
        More settings {moreOpen ? "▴" : "▾"} <span className="dim">{count} games · colours swap every game</span>
      </button>
      {moreOpen ? (
        <>
          <span className="field-label">Number of games</span>
          <Seg label="Number of games" value={count} onChange={setCount} options={GAME_COUNTS.map((n) => ({ id: n, label: String(n) }))} />
        </>
      ) : null}
      <EngineInfo />
    </div>
  );

  return (
    <section className="view sim">
      <ScreenHead
        small
        title={
          <>
            {battle.title} · {count} game{count === 1 ? "" : "s"}
          </>
        }
      />

      {finished && !replay ? (
        <>
          <h1 className="winner-line">{leaderName ? wins(leaderName) : s.draws === games.length ? (games.length === 2 ? "Both games drawn" : `All ${games.length} games drawn`) : "Dead even"}</h1>
          <p className="big-score" aria-label={`${battle.nameA} ${s.a}, ${battle.nameB} ${s.b}`}>
            <span className="ink-a">{s.a}</span>
            <i>–</i>
            <span className="ink-b">{s.b}</span>
          </p>
          <p className="score-line">
            <Dot a />
            {battle.nameA} {s.a} – {s.b} <Dot />
            {battle.nameB}
            {s.draws ? ` · ${s.draws} draw${s.draws === 1 ? "" : "s"}` : ""}
          </p>
          <div className={`result-vex${leader ? ` result-vex--${leader.toLowerCase()}` : " result-vex--draw"}`}>
            {(["A", "B"] as const).map((x) => {
              const won = leader === x;
              const lost = leader !== null && !won;
              const n = x === "A" ? s.a : s.b;
              return (
                <div key={x} className={`rv rv--${x.toLowerCase()}${won ? " rv--win" : lost ? " rv--lose" : ""}`}>
                  <Vexillum board={battle.board} side={x === "A" ? "w" : "b"} name={x === "A" ? battle.nameA : battle.nameB} budget={budget} lit={won} seal={won} />
                  <p className="rv__score">
                    <b>{n}</b> win{n === 1 ? "" : "s"}
                  </p>
                </div>
              );
            })}
            <VsMedal />
          </div>
          <p className="verdict-line">{leaderName ? `The field goes to ${leaderName}.` : "Neither army breaks."}</p>
          {guess ? (
            <p className={`verdict ${guess === leader ? "verdict--ok" : "verdict--no"}`}>
              {guess === leader ? "Your guess was right!" : leader ? "Your guess was wrong this time." : "No winner, so no one guessed right."}
            </p>
          ) : null}

          {graphed ? (
            <details className="sheet review">
              <summary>Review the games ▾</summary>
            <section className="graph-block" aria-label="Who was ahead">
              <div className="hair" />
              <div className="row-between graph-block__t">
                <b>Who was ahead</b>
                <span className="dim">Engine evaluation</span>
              </div>
              <div className="game-switch" role="radiogroup" aria-label="Game">
                {games.map((g, i) => (
                  <button key={g.index} type="button" role="radio" aria-checked={i === graphGame} className={i === graphGame ? "on" : ""} onClick={() => setGraphGame(i)}>
                    {g.winner === "draw" ? null : <Dot a={g.winner === "A"} />}Game {i + 1} · {g.winner === "draw" ? "draw" : `${short(g.winner === "A" ? battle.nameA : battle.nameB)} won`}
                  </button>
                ))}
              </div>
              <EvalGraph game={graphed} nameA={battle.nameA} nameB={battle.nameB} />
              <p className="dim">
                Above 0 = {battle.nameA} side better, below 0 = {battle.nameB} better
              </p>
            </section>
              <GamesTable games={games} battle={battle} onReplay={setReplay} />
            </details>
          ) : null}

          <div className="result-acts">
            <button type="button" className="btn btn--primary" onClick={run}>
              <span>Rematch</span> <span aria-hidden="true">→</span>
            </button>
            <button type="button" className="btn" onClick={() => onShare(games)}>
              Share
            </button>
            <button type="button" className="btn" onClick={onEdit}>
              Edit armies
            </button>
          </div>
          {battle.preset ? (
            <ShortChip
              slug={battle.preset.slug}
              note={`there, ${battle.preset.video.winner === "A" ? battle.nameA : battle.preset.video.winner === "B" ? battle.nameB : "nobody"} won by ${battle.preset.video.reason}`}
            />
          ) : null}
        </>
      ) : null}

      {replay ? (
        <Replay game={replay} battle={battle} onClose={() => setReplay(null)} />
      ) : !finished ? (
        <>
          <div className={`board-wrap${watching ? " board-wrap--sticky" : ""}`}>
            <Board board={shown?.board ?? battle.board} lastMove={shown?.last ?? null} />
          </div>
          {watching ? (
            <>
              <p className="status" aria-live="polite">
                {shown
                  ? <>Game {shown.index + 1} of {count} · <Dot a />{battle.nameA} plays {shown.index % 2 === 0 ? "White" : "Black"} · move {Math.ceil(shown.ply / 2)}</>
                  : "Stockfish is setting up the board…"}
              </p>
              <p className="score-line">
                So far: <Dot a />{battle.nameA} <span className="ink-a">{s.a}</span> – <span className="ink-b">{s.b}</span> <Dot />{battle.nameB}
                {s.draws ? ` · ${s.draws} draw${s.draws === 1 ? "" : "s"}` : ""}
              </p>
              <div className="playback" role="toolbar" aria-label="Playback">
                <button type="button" className={`btn${paused ? " btn--on" : ""}`} onClick={() => setPaused((p) => !p)}>
                  {paused ? "▶ Play" : "❚❚ Pause"}
                </button>
                {paused ? (
                  <button type="button" className="btn" onClick={() => step()} disabled={queued === 0}>
                    Step
                  </button>
                ) : null}
                <button type="button" className={`btn${turbo ? " btn--on" : ""}`} onClick={() => setTurbo((t) => !t)} aria-pressed={turbo}>
                  ×4
                </button>
                <button type="button" className="btn" onClick={skipGame} disabled={queued === 0}>
                  Skip game
                </button>
              </div>
              <div className="actions">
                <button
                  type="button"
                  className="btn"
                  onClick={() => {
                    instant.current = true;
                    skipped.current = true;
                    setInstantOn(true);
                    setPaused(false);
                  }}
                >
                  Show the result
                </button>
                {running ? (
                  <button type="button" className="btn" onClick={() => (cancel.current = true)}>
                    Stop after this game
                  </button>
                ) : null}
              </div>
            </>
          ) : (
            <>
              <button type="button" className="btn btn--primary" onClick={run}>
                <span>Watch the fight</span> <span aria-hidden="true">→</span>
              </button>
              <details className="sheet">
                <summary>
                  Options ▾ <span className="dim">&nbsp;{count} games · {speedLabel} · {watch / 1000} s</span>
                </summary>
                {settings}
              </details>
            </>
          )}
        </>
      ) : null}

      {finished && !replay ? (
        <details className="sheet">
          <summary>Options ▾ <span className="dim">&nbsp;{count} games · {speedLabel} · {watch / 1000} s</span></summary>
          {settings}
        </details>
      ) : null}

      {error ? (
        <div className="errors">
          <p>{error}</p>
          <button type="button" className="btn" onClick={run}>
            Retry
          </button>
        </div>
      ) : null}

      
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
  // a game that ended before any evaluation (e.g. a dead draw at move 0): a flat line at 0
  while (vals.length < 2) vals.push(0);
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

function GamesTable({ games, battle, onReplay }: { games: GameRecord[]; battle: Battle; onReplay: (g: GameRecord) => void }) {
  return (
    <table className="games">
      <thead>
        <tr>
          <th>#</th>
          <th>
            <Dot a />
            {short(battle.nameA)} as
          </th>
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
              {g.winner === "draw" ? null : <Dot a={g.winner === "A"} />}
              {g.winner === "draw" ? "Draw" : `${short(g.winner === "A" ? battle.nameA : battle.nameB)} won`}, {g.end}, move {Math.ceil(g.san.length / 2)}
            </td>
            <td>
              <button type="button" className="btn btn--sm" onClick={() => onReplay(g)}>
                Moves
              </button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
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
        Game {game.index + 1}: <Dot a />
        {battle.nameA} as {game.aIsWhite ? "White" : "Black"} · move {Math.ceil(ply / 2)} of {Math.ceil(game.uci.length / 2)}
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
          <button key={i} type="button" className={`san__move san__move--${(i % 2 === 0) === game.aIsWhite ? "a" : "b"}${i === ply - 1 ? " san__move--on" : ""}`} onClick={() => setPly(i + 1)}>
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

/** Small army dot: red for side A, blue for side B (the --cloth-a / --cloth-b pair). */
function Dot({ a }: { a?: boolean }) {
  return <i className={`adot adot--${a ? "a" : "b"}`} aria-hidden="true" />;
}
