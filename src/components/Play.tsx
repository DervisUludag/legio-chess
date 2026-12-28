import { useEffect, useRef, useState } from "react";
import { ScreenHead } from "./ScreenHead";
import { Chess, type Square } from "chess.js";
import { Board } from "./Board";
import { EngineInfo } from "./EngineInfo";
import { Icon, IconBtn, IconTip } from "./Icon";
import { Seg, SideFlag } from "./Ui";
import { BoardStage, type PlateInfo } from "./Plates";
import { DifficultyMark } from "./Difficulty";
import { LevelPicker } from "./LevelPicker";
import { DEPTHS, Engine } from "../lib/engine";
import { LINES_MAX, pickMove } from "../lib/bot";
import { difficultyWords, ladderWords, recordLadder, setLadderOn, setManualStep, STEPS, stepOfLevel, TWO_WINS_FROM, useLadder } from "../lib/ladder";
import { ODDS, oddsFen, saveOdds, savedOdds, type OddsId } from "../lib/odds";
import { fromFen, STANDARD_FEN, toFen } from "../lib/position";
import { applyUci, endOf } from "../lib/sim";
import { award } from "../lib/xp";
import { createRoom, onlineAvailable } from "../lib/online";
import type { Battle } from "../state";
import { clearGame, loadGame, saveGame } from "../lib/playGame";

type Props = {
  battle: Battle | null;
  startFrom: "standard" | "battle";
  /** Resume the saved game (if any) instead of opening a fresh setup. */
  resume?: boolean;
  /** Start at once with the current settings (Home › Play now). */
  autostart?: boolean;
  /** Back to the editor; shown for a game started from a battle. */
  onBack?: () => void;
  initialLevel?: number;
  onOnline?: (code: string) => void;
  onIcons?: () => void;
};
type Outcome = { text: string; winner?: "w" | "b" } | null;
type Mode = "engine" | "friend" | "online";

const MODE_KEY = "legio.playMode";
const FLIP_KEY = "legio.autoFlip";
const PDEPTH_KEY = "legio.playDepth";

/**
 * Play: against the opponent ladder (four beginner bots, then Stockfish levels I-X, or an exact depth under
 * Advanced) or a friend on the same device (pass & play, optional board flip every turn). Odds games: Stockfish
 * starts without its queen, a rook or a knight. Board first; settings in a compact panel.
 * The game in progress is saved (src/lib/playGame.ts) and resumed when Play opens again: tab switches and reloads
 * never end it; only New game / Change settings (or confirming a new game elsewhere) do.
 */
export function Play({ battle, startFrom: initialStart, resume = false, autostart = false, onBack, initialLevel, onOnline, onIcons }: Props) {
  const [saved] = useState(() => (resume ? loadGame() : null));
  const [startFrom, setStartFrom] = useState<"standard" | "battle">(saved?.startFrom ?? (battle ? initialStart : "standard"));
  const [side, setSide] = useState<"w" | "b">(saved?.side ?? "w");
  const [odds, setOddsState] = useState<OddsId>(() => (saved?.odds as OddsId | undefined) ?? savedOdds());
  const [mode, setModeState] = useState<Mode>(() => {
    if (saved) return saved.mode;
    const m = localStorage.getItem(MODE_KEY);
    return m === "friend" || m === "online" ? m : "engine";
  });
  // the started game's own start position and army names (fixed at Start)
  const [gameFen, setGameFen] = useState<string | null>(saved?.startFen ?? null);
  const [gameNames, setGameNames] = useState<[string, string] | null>(saved ? [saved.nameW, saved.nameB] : null);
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
  const [flipped, setFlipped] = useState(saved?.flipped ?? false);
  const ladder = useLadder();
  // the opponent of the game being played (fixed at Start, so the ladder moving at the end doesn't change it)
  const [gameStep, setGameStep] = useState<number | null>(saved?.gameStep ?? null);
  const [toast, setToast] = useState("");
  const [ladderLine, setLadderLine] = useState(saved?.ladderLine ?? "");
  const [exactDepth, setExactDepthState] = useState<number>(() => saved?.exactDepth ?? (Number(localStorage.getItem(PDEPTH_KEY)) || 0));
  const [evalText, setEvalText] = useState(saved?.evalText ?? "");
  // the engine's own scores, by ply (from White's side): its move searches, hints and draw checks. No extra search.
  const [evals, setEvals] = useState<Record<number, number>>(saved?.evals ?? {});
  const [started, setStarted] = useState(Boolean(saved));
  const [uci, setUci] = useState<string[]>(saved?.uci ?? []);
  const [selected, setSelected] = useState<string | null>(null);
  const [thinking, setThinking] = useState(false);
  const [hint, setHint] = useState<[string, string] | null>(saved?.hint ?? null);
  const [outcome, setOutcome] = useState<Outcome>(saved?.outcome ?? null);
  const [note, setNote] = useState("");
  const [drawOffer, setDrawOffer] = useState<"w" | "b" | null>(null);
  const [confirm, setConfirm] = useState<"resign" | "restart" | null>(null);
  const undos = useRef(saved?.undos ?? 0);
  const paid = useRef(saved?.paid ?? false);
  /** This game moves the ladder (set at Start). */
  const ladderGame = useRef(saved?.ladderGame ?? false);
  const engine = useRef<Engine | null>(null);

  const setMode = (m: Mode) => {
    setModeState(m);
    localStorage.setItem(MODE_KEY, m);
  };
  const setAutoFlip = (on: boolean) => {
    setAutoFlipState(on);
    localStorage.setItem(FLIP_KEY, on ? "1" : "0");
  };
  const setOdds = (o: OddsId) => {
    setOddsState(o);
    saveOdds(o);
  };
  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(""), 4500);
    return () => window.clearTimeout(t);
  }, [toast]);
  const setExactDepth = (d: number) => {
    setExactDepthState(d);
    localStorage.setItem(PDEPTH_KEY, String(d));
  };

  useEffect(() => {
    engine.current = new Engine();
    return () => engine.current?.terminate();
  }, []);

  const friend = mode === "friend";
  const online = mode === "online";
  const engineMode = mode === "engine";
  // the ladder picks the opponent unless it is off or an exact depth is set
  const useLadderNow = engineMode && ladder.on && !exactDepth;
  const pickedStep = initialLevel && !ladder.on ? stepOfLevel(initialLevel) : useLadderNow ? ladder.state.step : ladder.manual;
  const step = gameStep ?? pickedStep;
  const S = STEPS[step];
  const level = S.level?.level ?? 0;
  const oppName = exactDepth || !S.beginner ? "Stockfish" : S.name;
  const oddsOn = engineMode && startFrom === "standard" && odds !== "none";
  const oddsShort = ODDS.find((o) => o.id === odds)!.short;
  const baseFen = startFrom === "battle" && battle ? toFen(battle.board) : STANDARD_FEN.replace(" - - ", " KQkq - ");
  const setupFen = oddsOn ? oddsFen(baseFen, odds, side === "w" ? "b" : "w") : baseFen;
  // a started game keeps its own start position (the editor may have changed the battle since)
  const startFen = started && gameFen ? gameFen : setupFen;
  const setupNames: [string, string] = startFrom === "battle" && battle ? [battle.nameA, battle.nameB] : ["White", "Black"];
  const [nameW, nameB] = started && gameNames ? gameNames : setupNames;

  // The game is rebuilt from the move list, so undo is just "drop the last moves".
  const game = new Chess(startFen);
  const sanList: string[] = [];
  for (const m of uci) sanList.push(applyUci(game, m) ?? "?");
  const end = endOf(game, uci.length);
  const turn = game.turn();
  const over = Boolean(end || outcome);
  const fen = game.fen();
  const myTurn = friend || turn === side;

  useEffect(() => {
    if (!started || friend || over || turn === side || !engine.current) return;
    let cancelled = false;
    setThinking(true);
    const ply = uci.length;
    const record = (cp: number) => setEvals((e) => ({ ...e, [ply]: turn === "w" ? cp : -cp }));
    const b = exactDepth ? undefined : STEPS[step].beginner;
    const L = STEPS[step].level;
    let job: Promise<string | null>;
    if (b) {
      // a beginner bot: Stockfish scores the moves at a low depth, the bot picks like a learner;
      // it waits 0.4-0.8 s in all so its replies never feel instant
      const pos = new Chess(fen);
      const legal = pos.moves({ verbose: true });
      const wait = new Promise((r) => setTimeout(r, 400 + Math.random() * 400));
      job = engine.current
        .lines(startFen, uci, b.depth, Math.min(LINES_MAX, legal.length))
        .then((lines) => {
          if (lines.length) record(Math.max(...lines.map((l) => l.cp)));
          const m = pickMove(lines, b, (sq) => pos.get(sq as Square));
          if (m && legal.some((x) => x.lan === m || `${x.from}${x.to}` === m.slice(0, 4))) return m;
          // never stall: any legal move
          const r = legal[Math.floor(Math.random() * legal.length)];
          return r ? `${r.from}${r.to}${r.promotion ?? ""}` : null;
        })
        .then(async (m) => {
          await wait;
          return m;
        });
    } else {
      const limit = exactDepth || !L ? { depth: exactDepth || 12, skill: 20 } : { movetime: L.movetime, skill: L.skill };
      job = engine.current.search(startFen, uci, limit).then(({ move, cp }) => {
        record(cp);
        return move;
      });
    }
    job
      .then((move) => {
        if (cancelled) return;
        if (move) setUci((u) => [...u, move]);
      })
      .finally(() => !cancelled && setThinking(false));
    return () => {
      cancelled = true;
    };
  }, [started, friend, over, turn, side, startFen, fen, uci, step, exactDepth]);

  // XP vs the computer only: a Stockfish level wins 10 × level, draws 5 × level (an exact depth counts as
  // level depth/2); the beginner bots win 2 / 4 / 6 / 8 (half for a draw). Odds games earn half.
  // No XP for games against a friend, losses, or games with more than 3 undos.
  // The ladder moves on the same games, except odds games (and only when the ladder chose the opponent).
  useEffect(() => {
    if (!started || friend || paid.current || !(end || outcome)) return;
    paid.current = true;
    const winner = end === "checkmate" ? (turn === "w" ? "b" : "w") : (outcome?.winner ?? null);
    const result = winner ? (winner === side ? "win" : "loss") : "draw";
    // the messages appear right after this render (the ladder itself is saved now)
    const say = (line: string, toastText?: string | null) =>
      window.setTimeout(() => {
        setLadderLine(line);
        if (toastText) setToast(toastText);
      }, 0);
    if (undos.current > 3) {
      if (ladderGame.current) say("More than 3 undos: this game doesn't move the ladder.");
      return;
    }
    const st = STEPS[step];
    const lv = exactDepth ? Math.min(10, Math.max(1, Math.round(exactDepth / 2))) : (st.level?.level ?? 0);
    const who = exactDepth || st.level ? `Stockfish · level ${lv}` : st.name;
    const base = exactDepth || st.level ? 10 * lv : st.beginner!.xp;
    const k = oddsOn ? 0.5 : 1;
    const tag = oddsOn ? ` · odds (${oddsShort})` : "";
    if (result === "win") award(`Win vs ${who}${tag}`, Math.max(1, Math.round(base * k)));
    else if (result === "draw") award(`Draw vs ${who}${tag}`, Math.max(1, Math.round((base / 2) * k)));
    if (ladderGame.current) {
      const words = ladderWords(recordLadder(result));
      say(words.line, words.toast);
    } else if (oddsOn && ladder.on && !exactDepth) say("Odds game: the ladder doesn't move.");
  }, [started, friend, end, outcome, exactDepth, step, turn, side, oddsOn, oddsShort, ladder.on]);

  // keep the game (vs the computer or a friend here) for the next time Play opens; the setup screen has none
  useEffect(() => {
    if (!started || online || !gameFen) {
      if (!started) clearGame();
      return;
    }
    saveGame({
      v: 1,
      startFen: gameFen,
      startFrom,
      nameW,
      nameB,
      mode: friend ? "friend" : "engine",
      side,
      odds,
      exactDepth,
      gameStep,
      ladderGame: ladderGame.current,
      uci,
      evals,
      outcome,
      undos: undos.current,
      paid: paid.current,
      ladderLine,
      hint,
      evalText,
      flipped,
    });
  }, [started, online, gameFen, startFrom, nameW, nameB, friend, side, odds, exactDepth, gameStep, uci, evals, outcome, ladderLine, hint, evalText, flipped]);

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
    setLadderLine("");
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
    // the next opponent: the ladder's current step (it may have moved at the end of the last game)
    setGameStep(pickedStep);
    ladderGame.current = useLadderNow && !oddsOn && startFrom === "standard";
    setGameFen(setupFen);
    setGameNames(setupNames);
    setStarted(true);
    setFlipped(false);
  };

  // Home › Play now: one tap to a game (only from a fresh setup, never over a saved game)
  useEffect(() => {
    if (autostart && !saved && !online) start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
    else setNote(`${oppName} declines the draw. It thinks it's better.`);
  };

  // Destructive actions take a second tap.
  const resign = () => {
    if (over) return;
    if (confirm !== "resign") return setConfirm("resign");
    setConfirm(null);
    if (friend) setOutcome({ text: `${turn === "w" ? nameW : nameB} resigned. ${turn === "w" ? nameB : nameW} wins.`, winner: turn === "w" ? "b" : "w" });
    else setOutcome({ text: `You resigned. ${oppName} wins.`, winner: side === "w" ? "b" : "w" });
  };

  const restart = () => {
    if (uci.length && confirm !== "restart") return setConfirm("restart");
    newGame();
    setStarted(false);
    setGameStep(null);
  };

  const history = game.history({ verbose: true });
  const last = history.length ? ([history[history.length - 1].from, history[history.length - 1].to] as [string, string]) : null;
  const check = game.inCheck() ? (Object.entries(fromFen(game.fen())).find(([, p]) => p === `${turn}K`)?.[0] ?? null) : null;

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
    else status = winner ? (winner === side ? "Checkmate. You win!" : `Checkmate. ${oppName} wins.`) : `Draw: ${end}.`;
    if (winner) mark = friend ? (winner === "w" ? "a" : "b") : winner === side ? "a" : "b";
  } else if (friend) {
    mark = turn === "w" ? "a" : "b";
    status =
      startFrom === "battle" && battle
        ? `${turn === "w" ? nameW : nameB} to move (${turn === "w" ? "White" : "Black"})`
        : `${turn === "w" ? "White" : "Black"} to move`;
  } else {
    status = thinking ? `${oppName} is thinking…` : turn === side ? "Your move." : "…";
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
    const strengthSub = exactDepth ? `depth ${exactDepth}` : S.beginner ? "beginner bot" : S.name;
    const nextTag = !started && useLadderNow ? "Next opponent" : undefined;
    return {
      a: false,
      name: oppName,
      sub: oddsOn ? `${strengthSub} · ${oddsShort}` : strengthSub,
      active: live && turn === c,
      tag: tag ?? nextTag,
      // the difficulty dial; with odds the plate is too full, so it stays on the next-opponent line only
      mark: exactDepth || oddsOn ? undefined : step,
    };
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

  const strength = exactDepth ? `depth ${exactDepth}` : S.beginner ? `${S.name} (beginner)` : `level ${level}/10 · ${S.level!.label}`;
  const oddsWords = oddsOn ? ` · odds: ${oddsShort}` : "";
  const summary = friend
    ? `Friend · same device${autoFlip ? " · board turns each move" : ""}`
    : `vs ${oppName} · you ${side === "w" ? "White" : "Black"} · ${strength}${oddsWords}`;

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

  // The setup in the open (Derviş, 27 Dec 2026): every choice is a chip row on one panel, the 14-step level list
  // folds into one "Next opponent · Change ›" row, and Start stays pinned above the tab bar.
  const [pickOpen, setPickOpen] = useState(false);
  const shownStep = useLadderNow ? ladder.state.step : ladder.on ? ladder.state.step : ladder.manual;
  const settingsPanel = (
    <div className="panel play-setup">
      <span className="field-label">Opponent</span>
      <Seg
        label="Opponent"
        value={mode}
        onChange={setMode}
        options={[
          { id: "engine", label: "Stockfish" },
          { id: "friend", label: "Friend · phone" },
          ...(canOnline ? [{ id: "online" as const, label: "Friend · link" }] : []),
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
          <div className="opp-row">
            <span className="opp-row__text">
              <span className="dim">{useLadderNow ? "Next opponent" : "Opponent"}</span>
              <b className="ink-b">{exactDepth ? `Stockfish · depth ${exactDepth}` : S.beginner ? S.name : `Stockfish ${S.name}`}</b>
              <span className="dim opp-row__hint">{exactDepth ? "full strength" : S.hint}</span>
              {exactDepth ? null : <span className="sr-only">. {difficultyWords(step)}</span>}
            </span>
            {exactDepth ? null : <DifficultyMark kind="bar" step={step} />}
            <button type="button" className="opp-row__go" aria-expanded={pickOpen} aria-controls="play-levels" onClick={() => setPickOpen(!pickOpen)}>
              {pickOpen ? "Close ▴" : "Change ›"}
            </button>
          </div>
          {pickOpen ? (
            <div id="play-levels">
              {ladder.on ? <p className="dim">Picking an opponent turns the ladder off.</p> : null}
              <LevelPicker
                step={shownStep}
                onPick={(n) => {
                  if (ladder.on) setLadderOn(false);
                  setManualStep(n);
                  setExactDepth(0);
                  setPickOpen(false);
                }}
              />
            </div>
          ) : null}
          <button
            type="button"
            role="switch"
            aria-checked={ladder.on}
            className={`toggle toggle--compact${ladder.on ? " toggle--on" : ""}`}
            onClick={() => {
              setLadderOn(!ladder.on);
              if (!ladder.on) setExactDepth(0);
            }}
          >
            <span className="toggle__text">
              <b>Climb the ladder</b>
              <span className="dim">
                {ladder.on
                  ? `Step ${ladder.state.step + 1} of ${STEPS.length} · win to move up, lose to step down${ladder.state.step >= TWO_WINS_FROM ? " (two wins from Level V)" : ""}`
                  : "Off: you choose the opponent"}
              </span>
            </span>
            <span className="toggle__knob" aria-hidden="true" />
          </button>
          {startFrom === "standard" ? (
            <>
              <span className="field-label">Odds · Stockfish starts without its…</span>
              <Seg label="Odds: Stockfish starts without a piece" value={odds} onChange={setOdds} options={ODDS.map((o) => ({ id: o.id, label: o.label }))} />
              {oddsOn ? <p className="dim odds-note">Not normal chess: Stockfish starts without its {oddsShort.replace("no ", "")}. Odds games earn half the XP and don't move the ladder.</p> : null}
            </>
          ) : null}
          {ladder.on ? null : (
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
          )}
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
      <ScreenHead title={friend ? "Play a friend" : "Play"} extra={
          started && !friend ? (
            <span className="dim">
              {exactDepth ? `Depth ${exactDepth}` : S.beginner ? S.name : `Level ${level}/10`}
            </span>
          ) : null
        } />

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
      {started && oddsOn ? (
        <p className="odds-line">
          <span className="odds-chip">Odds game</span> Not normal chess: {oppName} started without its {oddsShort.replace("no ", "")}.
        </p>
      ) : null}

      {!started ? (
        <>
          {settingsPanel}
          <div className="edit-go">
            <button type="button" className="btn btn--primary" onClick={online ? startOnline : start} disabled={creating === "Creating the game…"}>
              <span>{online ? "Create a game link" : friend ? "Start (2 players)" : "Start the game"}</span> <span aria-hidden="true">→</span>
            </button>
          </div>
          {creating ? <p className="note-line">{creating}</p> : null}
        </>
      ) : over ? (
        <>
          {ladderLine ? <p className="note-line ladder-line">{ladderLine}</p> : null}
          <button type="button" className="btn btn--primary" onClick={start}>
            <span>{useLadderNow && !friend ? `New game · vs ${STEPS[ladder.state.step].name}` : "New game"}</span> <span aria-hidden="true">→</span>
          </button>
          <div className="actions">
            <button
              type="button"
              className="btn"
              onClick={() => {
                newGame();
                setStarted(false);
                setGameStep(null);
              }}
            >
              Change settings
            </button>
            {onBack && startFrom === "battle" ? (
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
                {onBack && startFrom === "battle" ? (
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
      <div className="toast-region" role="status" aria-live="polite">
        {toast ? (
          <div className="toast">
            <SideFlag a />
            <span>{toast}</span>
          </div>
        ) : null}
      </div>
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
