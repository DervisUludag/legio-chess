import { useEffect, useRef, useState } from "react";
import { ScreenHead } from "./ScreenHead";
import { Chess, type Square } from "chess.js";
import { Board } from "./Board";
import { EngineInfo } from "./EngineInfo";
import { Icon, IconBtn, IconTip } from "./Icon";
import { ROMAN, Seg, SideFlag, Standards, saveLevel, savedLevel } from "./Ui";
import { BoardStage, type PlateInfo } from "./Plates";
import { DEPTHS, Engine, LEVELS } from "../lib/engine";
import { fromFen, STANDARD_FEN, toFen } from "../lib/position";
import { applyUci, endOf } from "../lib/sim";
import { award } from "../lib/xp";
import { createRoom, onlineAvailable } from "../lib/online";
import type { Battle } from "../state";

type Props = { battle: Battle | null; startFrom: "standard" | "battle"; onBack?: () => void; initialLevel?: number; onOnline?: (code: string) => void; onIcons?: () => void };
type Outcome = { text: string; winner?: "w" | "b" } | null;
type Mode = "engine" | "friend" | "online";

const MODE_KEY = "legio.playMode";
const FLIP_KEY = "legio.autoFlip";
const PDEPTH_KEY = "legio.playDepth";

/**
 * Play: against Stockfish (10 levels, or an exact depth under Advanced) or a friend on the same
 * device (pass & play, optional board flip every turn). Board first; settings in a compact panel.
 */
export function Play({ battle, startFrom: initialStart, onBack, initialLevel, onOnline, onIcons }: Props) {
  const [startFrom, setStartFrom] = useState<"standard" | "battle">(battle ? initialStart : "standard");
  const startFen = startFrom === "battle" && battle ? toFen(battle.board) : STANDARD_FEN.replace(" - - ", " KQkq - ");
  const [mode, setModeState] = useState<Mode>(() => {
    const m = localStorage.getItem(MODE_KEY);
    return m === "friend" || m === "online" ? m : "engine";
  });
  const [onlineColor, setOnlineColor] = useState<"w" | "b" | "random">("w");
  const [creating, setCreating] = useState("");
  const [canOnline, setCanOnline] = useState(false);
  useEffect(() => {
    let live = true;
    onlineAvailable().then((ok) => {
      if (!live) return;
      setCanOnline(ok);
      if (!ok) setModeState((m) => (m === "online" ? "engine" : m));
    });
    return () => {
      live = false;
    };
  }, []);
  const [autoFlip, setAutoFlipState] = useState(() => localStorage.getItem(FLIP_KEY) === "1"); // off by default
  const [flipped, setFlipped] = useState(false);
  const [side, setSide] = useState<"w" | "b">("w");
  const [level, setLevelState] = useState(initialLevel ?? savedLevel());
  const [exactDepth, setExactDepthState] = useState<number>(() => Number(localStorage.getItem(PDEPTH_KEY)) || 0);
  const [evalText, setEvalText] = useState("");
  // the engine's own scores, by ply (from White's side): its move searches, hints and draw checks. No extra search.
  const [evals, setEvals] = useState<Record<number, number>>({});
  const [started, setStarted] = useState(false);
  const [uci, setUci] = useState<string[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [thinking, setThinking] = useState(false);
  const [hint, setHint] = useState<[string, string] | null>(null);
  const [outcome, setOutcome] = useState<Outcome>(null);
  const [note, setNote] = useState("");
  const [drawOffer, setDrawOffer] = useState<"w" | "b" | null>(null);
  const [confirm, setConfirm] = useState<"resign" | "restart" | null>(null);
  const undos = useRef(0);
  const paid = useRef(false);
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
  const online = mode === "online";
  const myTurn = friend || turn === side;

  useEffect(() => {
    if (!started || friend || over || turn === side || !engine.current) return;
    let cancelled = false;
    setThinking(true);
    const limit = exactDepth ? { depth: exactDepth, skill: 20 } : { movetime: L.movetime, skill: L.skill };
    const ply = uci.length;
    engine.current
      .search(startFen, uci, limit)
      .then(({ move, cp }) => {
        if (cancelled) return;
        setEvals((e) => ({ ...e, [ply]: turn === "w" ? cp : -cp }));
        if (move) setUci((u) => [...u, move]);
      })
      .finally(() => !cancelled && setThinking(false));
    return () => {
      cancelled = true;
    };
  }, [started, friend, over, turn, side, startFen, uci, L.movetime, L.skill, exactDepth]);

  // XP vs Stockfish only: win 10 × level, draw 5 × level (an exact depth counts as level depth/2).
  // No XP for games against a friend, losses, or games with more than 3 undos.
  useEffect(() => {
    if (!started || friend || paid.current || !(end || outcome)) return;
    paid.current = true;
    if (undos.current > 3) return;
    const lv = exactDepth ? Math.min(10, Math.max(1, Math.round(exactDepth / 2))) : level;
    const winner = end === "checkmate" ? (turn === "w" ? "b" : "w") : null;
    if (winner === side) award(`Win vs Stockfish · level ${lv}`, 10 * lv);
    else if ((end && end !== "checkmate") || outcome?.text === "Draw agreed.") award(`Draw vs Stockfish · level ${lv}`, 5 * lv);
  }, [started, friend, end, outcome, exactDepth, level, turn, side]);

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
      setDrawOffer(null);
      setConfirm(null);
      return;
    }
    const piece = game.get(sq as Square);
    setSelected(piece && piece.color === turn ? sq : null);
  };

  const newGame = () => {
    setUci([]);
    setEvals({});
    setSelected(null);
    setHint(null);
    setOutcome(null);
    setNote("");
    setEvalText("");
    setDrawOffer(null);
    setConfirm(null);
    undos.current = 0;
    paid.current = false;
  };

  // Online: the server makes a room; the game screen then shows the link to send.
  const startOnline = async () => {
    setCreating("Creating the game…");
    try {
      const title = startFrom === "battle" && battle ? battle.title : "Normal chess";
      const { code } = await createRoom(startFen, title, onlineColor);
      setCreating("");
      onOnline?.(code);
    } catch (e) {
      setCreating(`Could not create the game (${(e as Error).message}). Check the connection and try again.`);
    }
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
    undos.current += 1;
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
    setEvals((e) => ({ ...e, [uci.length]: turn === "w" ? cp : -cp }));
  };

  const offerDraw = async () => {
    if (over) return;
    // A friend's draw needs the other player's yes.
    if (friend) return setDrawOffer(turn);
    if (!engine.current || thinking) return;
    setThinking(true);
    const { cp } = await engine.current.analyse(startFen, uci, 500);
    setThinking(false);
    setEvals((e) => ({ ...e, [uci.length]: turn === "w" ? cp : -cp }));
    // cp is for the side to move. The engine accepts when it is not better than about +0.3 for itself.
    const engineScore = turn === side ? -cp : cp;
    if (engineScore <= 30) setOutcome({ text: "Draw agreed." });
    else setNote("Stockfish declines the draw. It thinks it's better.");
  };

  // Destructive actions take a second tap.
  const resign = () => {
    if (over) return;
    if (confirm !== "resign") return setConfirm("resign");
    setConfirm(null);
    if (friend) setOutcome({ text: `${turn === "w" ? nameW : nameB} resigned. ${turn === "w" ? nameB : nameW} wins.`, winner: turn === "w" ? "b" : "w" });
    else setOutcome({ text: "You resigned. Stockfish wins.", winner: side === "w" ? "b" : "w" });
  };

  const restart = () => {
    if (uci.length && confirm !== "restart") return setConfirm("restart");
    newGame();
    setStarted(false);
  };

  const history = game.history({ verbose: true });
  const last = history.length ? ([history[history.length - 1].from, history[history.length - 1].to] as [string, string]) : null;
  const check = game.inCheck() ? (Object.entries(fromFen(game.fen())).find(([, p]) => p === `${turn}K`)?.[0] ?? null) : null;

  const nameW = startFrom === "battle" && battle ? battle.nameA : "White";
  const nameB = startFrom === "battle" && battle ? battle.nameB : "Black";
  const baseOrientation: "w" | "b" = friend ? (autoFlip && started ? turn : "w") : side;
  const orientation: "w" | "b" = flipped ? (baseOrientation === "w" ? "b" : "w") : baseOrientation;

  let status: string;
  // whose army the status line is about: "a" = red (you / White's army), "b" = blue (Stockfish / Black's army)
  let mark: "a" | "b" | null = null;
  if (!started) status = friend ? "Two players, one screen. Pick a start and tap Start." : "Choose a start, your colour and the level.";
  else if (outcome) status = outcome.text;
  else if (end) {
    const winner = end === "checkmate" ? (turn === "w" ? "b" : "w") : null;
    if (friend) status = winner ? `Checkmate. ${winner === "w" ? nameW : nameB} wins!` : `Draw: ${end}.`;
    else status = winner ? (winner === side ? "Checkmate. You win!" : "Checkmate. Stockfish wins.") : `Draw: ${end}.`;
    if (winner) mark = friend ? (winner === "w" ? "a" : "b") : winner === side ? "a" : "b";
  } else if (friend) {
    mark = turn === "w" ? "a" : "b";
    status =
      startFrom === "battle" && battle
        ? `${turn === "w" ? nameW : nameB} to move (${turn === "w" ? "White" : "Black"})`
        : `${turn === "w" ? "White" : "Black"} to move`;
  } else {
    status = thinking ? "Stockfish is thinking…" : turn === side ? "Your move." : "…";
    mark = turn === side ? "a" : "b";
  }

  // Plates: red = you (vs Stockfish) or White's army (a friend), blue = the other side; each sits on its side of the board.
  const winnerColor = end === "checkmate" ? (turn === "w" ? "b" : "w") : (outcome?.winner ?? null);
  const live = started && !over;
  const plateOf = (c: "w" | "b"): PlateInfo => {
    const colour = c === "w" ? "White" : "Black";
    const tag = winnerColor === c ? "Winner" : live && turn === c ? (friend ? "To move" : c === side ? "Your move" : thinking ? "Thinking…" : "To move") : undefined;
    if (friend) {
      const name = c === "w" ? nameW : nameB;
      return { a: c === "w", name, sub: name === colour ? undefined : colour, active: live && turn === c, tag };
    }
    if (c === side) return { a: true, name: "You", sub: (c === "w" ? nameW : nameB) === colour ? colour : `${c === "w" ? nameW : nameB} · ${colour}`, active: live && turn === c, tag };
    return { a: false, name: "Stockfish", sub: exactDepth ? `depth ${exactDepth}` : `${ROMAN[level - 1]}/X`, active: live && turn === c, tag };
  };
  const bottomColor = orientation;
  const topColor = orientation === "w" ? "b" : "w";
  // the advantage bar (vs Stockfish only): the engine's latest score at or before this position, for red (you)
  let cpRed: number | null = null;
  if (end === "checkmate") cpRed = winnerColor === side ? 100000 : -100000;
  else if (end) cpRed = 0;
  else {
    const known = Object.keys(evals).map(Number).filter((k) => k <= uci.length);
    if (known.length) {
      const w = evals[Math.max(...known)];
      cpRed = side === "w" ? w : -w;
    }
  }

  const strength = exactDepth ? `depth ${exactDepth}` : `level ${level}/10 · ${L.label}`;
  const summary = friend ? `Friend · same device${autoFlip ? " · board turns each move" : ""}` : `vs Stockfish · you ${side === "w" ? "White" : "Black"} · ${strength}`;

  // A friend on the same device: the board stays put unless the players turn this on.
  const flipToggle = (
    <button type="button" role="switch" aria-checked={autoFlip} className={`toggle${autoFlip ? " toggle--on" : ""}`} onClick={() => setAutoFlip(!autoFlip)}>
      <span className="toggle__text">
        <b>Turn the board each move</b>
        <span className="dim">The side to move sits at the bottom. Off: White stays at the bottom.</span>
      </span>
      <span className="toggle__knob" aria-hidden="true" />
    </button>
  );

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
          ...(canOnline ? [{ id: "online" as const, label: "A friend online (link)" }] : []),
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
      {online ? (
        <>
          <span className="field-label">You play</span>
          <Seg
            label="Your colour online"
            value={onlineColor}
            onChange={setOnlineColor}
            options={[
              { id: "w", label: "White" },
              { id: "b", label: "Black" },
              { id: "random", label: "Random" },
            ]}
          />
          <p className="dim">You get a link to send by WhatsApp or any app. Your friend opens it and the game starts. No account needed.</p>
        </>
      ) : friend ? (
        <>
          {flipToggle}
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
          <Standards
            level={level}
            onPick={(n) => {
              setLevel(n);
              setExactDepth(0);
            }}
            label="Difficulty"
          />
          <details className="sheet sheet--inner" open={exactDepth > 0}>
            <summary>Advanced: exact depth {exactDepth ? `(${exactDepth})` : "(off)"} ▾</summary>
            <Seg
              label="Exact depth"
              value={exactDepth}
              onChange={setExactDepth}
              options={[{ id: 0, label: "Off" }, ...DEPTHS.map((d) => ({ id: d as number, label: String(d) }))]}
            />
            <p className="dim">Full strength, searching exactly this many plies per move. Overrides the level. 20+ can take seconds per move on a phone.</p>
          </details>
        </>
      )}
      <EngineInfo />
    </div>
  );

  // Promotion is explained only when the side to move can promote right now.
  const canPromote = started && !over && game.moves({ verbose: true }).some((m) => m.promotion);
  const turnName = turn === "w" ? nameW : nameB;
  const moreOpen = useRef<HTMLDetailsElement>(null);

  return (
    <section className="view play">
      <ScreenHead title={friend ? "Play a friend" : "Play"} extra={started && !friend ? <span className="dim">{exactDepth ? `Depth ${exactDepth}` : `Level ${level}/10`}</span> : null} />

      <div className={`board-wrap${started && !over ? " board-wrap--sticky" : ""}`}>
        <BoardStage top={plateOf(topColor)} bottom={plateOf(bottomColor)} evalBar={friend ? null : { cpRed }}>
          <Board
            board={fromFen(game.fen())}
            orientation={orientation}
            onSquare={tap}
            selected={selected ?? hint?.[0] ?? null}
            targets={hint && !selected ? [hint[1]] : targets}
            lastMove={last}
            check={check}
          />
        </BoardStage>
      </div>
      {started ? (
        <p className={`status${over ? " status--end" : ""}`} aria-live="polite">
          {mark ? <SideFlag a={mark === "a"} /> : null}
          {status}
        </p>
      ) : null}

      {!started ? (
        <>
          <button type="button" className="btn btn--primary" onClick={online ? startOnline : start} disabled={creating === "Creating the game…"}>
            <span>{online ? "Create a game link" : friend ? "Start (2 players)" : "Start the game"}</span> <span aria-hidden="true">→</span>
          </button>
          {creating ? <p className="note-line">{creating}</p> : null}
          <details className="sheet">
            <summary>
              {online
                ? `A friend online · you ${onlineColor === "random" ? "random colour" : onlineColor === "w" ? "White" : "Black"}`
                : friend
                  ? "A friend, same device"
                  : `Computer · you ${side === "w" ? "White" : "Black"} · ${exactDepth ? `depth ${exactDepth}` : `level ${level}`}`}{" "}
              ▾
            </summary>
            {settingsPanel}
          </details>
        </>
      ) : over ? (
        <>
          <button type="button" className="btn btn--primary" onClick={start}>
            <span>New game</span> <span aria-hidden="true">→</span>
          </button>
          <div className="actions">
            <button
              type="button"
              className="btn"
              onClick={() => {
                newGame();
                setStarted(false);
              }}
            >
              Change settings
            </button>
            {onBack ? (
              <IconBtn icon="back" onClick={onBack}>
                Back to the battle
              </IconBtn>
            ) : null}
          </div>
          {sanList.length ? <MoveList san={sanList} /> : null}
        </>
      ) : (
        <>
          {drawOffer ? (
            <div className="offer" role="alertdialog" aria-label="Draw offer">
              <p>
                <SideFlag a={drawOffer === "w"} />
                <b className={drawOffer === "w" ? "ink-a" : "ink-b"}>{drawOffer === "w" ? nameW : nameB}</b> offers a draw.{" "}
                <b className={drawOffer === "w" ? "ink-b" : "ink-a"}>{drawOffer === "w" ? nameB : nameW}</b>, do you accept?
              </p>
              <div className="actions">
                <button
                  type="button"
                  className="btn btn--gold"
                  onClick={() => {
                    setDrawOffer(null);
                    setOutcome({ text: "Draw agreed." });
                  }}
                >
                  Accept
                </button>
                <button type="button" className="btn" onClick={() => setDrawOffer(null)}>
                  Decline
                </button>
              </div>
            </div>
          ) : null}
          {note ? <p className="note-line">{note}</p> : null}
          {hint && !selected ? <p className="dim">Hint: move the highlighted piece to the marked square.</p> : null}
          {canPromote ? <p className="dim">A pawn can promote: it always becomes a queen.</p> : null}
          <IconTip onGuide={onIcons} />
          <div className="toolbar toolbar--3 toolbar--icons">
            <IconBtn icon="undo" label="Take back the last move" tip="Undo" onClick={undo} disabled={thinking || !uci.length} />
            {friend ? (
              <IconBtn icon="flip-board" onClick={() => setFlipped((f) => !f)} />
            ) : (
              <IconBtn icon="hint" onClick={askHint} disabled={thinking || !myTurn} />
            )}
            <IconBtn
              icon="more"
              label="More: moves, draw, resign"
              onClick={() => {
                const d = moreOpen.current;
                if (!d) return;
                d.open = !d.open;
                if (d.open) d.scrollIntoView({ block: "nearest", behavior: "smooth" });
              }}
              aria-controls="play-more"
            />
          </div>
          <details className="sheet sheet--more" id="play-more" ref={moreOpen}>
            <summary>
              <Icon id="more" /> More: moves, draw, resign ▾
            </summary>
            <div className="panel">
              {friend ? flipToggle : null}
              {evalText ? (
                <p className="dim">
                  Engine: <b className="lab">{evalText}</b> · Above 0 = White side better
                </p>
              ) : null}
              {sanList.length ? <MoveList san={sanList} /> : <p className="dim">No moves yet.</p>}
              <div className="actions">
                <IconBtn icon="offer-draw" onClick={offerDraw} disabled={thinking || Boolean(drawOffer)}>
                  {friend ? `Offer a draw (${turnName})` : "Offer a draw"}
                </IconBtn>
                <IconBtn icon="resign" className="btn--danger" onClick={resign}>
                  {confirm === "resign" ? "Tap again to resign" : friend ? `Resign (${turnName})` : "Resign"}
                </IconBtn>
              </div>
              <div className="actions">
                <button type="button" className="btn btn--ghost" onClick={restart}>
                  {confirm === "restart" ? "Tap again: end this game" : "New game"}
                </button>
                {onBack ? (
                  <IconBtn icon="back" className="btn--ghost" onClick={onBack}>
                    Back to the battle
                  </IconBtn>
                ) : null}
              </div>
              <div className="dim summary-line">
                <span>{summary}</span>
                {friend ? null : <EngineInfo label="About the engine" />}
              </div>
            </div>
          </details>
        </>
      )}
    </section>
  );
}

/** Moves as "1. e4 e5  2. Nf3 …", numbered in the text (flex items drop list markers). */
export function MoveList({ san }: { san: string[] }) {
  return (
    <ol className="moves">
      {san.map((m, i) =>
        i % 2 === 0 ? (
          <li key={i}>
            <b>{i / 2 + 1}.</b> {m} {san[i + 1] ?? ""}
          </li>
        ) : null,
      )}
    </ol>
  );
}

/** "+0.4", "−1.2", "mate" — for the side shown (White). */
function evalLabel(cpWhite: number) {
  if (Math.abs(cpWhite) >= 100000) return cpWhite > 0 ? "White mates" : "Black mates";
  const v = cpWhite / 100;
  return `${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(v).toFixed(1)}`;
}
