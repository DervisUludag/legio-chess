import { useEffect, useRef, useState, useCallback } from "react";
import { isDesktop } from "../lib/desktop";
import { ScreenHead } from "./ScreenHead";
import { Chess, type Square } from "chess.js";
import { Board } from "./Board";
import { EngineInfo } from "./EngineInfo";
import { Icon, IconBtn, IconTip } from "./Icon";
import type { IconId } from "../lib/icons";
import { Seg, SideFlag } from "./Ui";
import { BoardStage, type PlateInfo } from "./Plates";
import { plateCaps } from "../lib/captures";
import { myAvatar } from "../lib/avatars";
import { DifficultyMark } from "./Difficulty";
import { LevelPicker } from "./LevelPicker";
import { DEPTHS, Engine } from "../lib/engine";
import { LINES_MAX, pickMove } from "../lib/bot";
import { difficultyWords, ladderWords, recordLadder, setLadderOn, setManualStep, STEPS, stepOfLevel, useLadder } from "../lib/ladder";
import { ODDS, oddsFen, saveOdds, savedOdds, type OddsId } from "../lib/odds";
import { fromFen, STANDARD_FEN, toFen } from "../lib/position";
import { applyUci, endOf } from "../lib/sim";
import { award } from "../lib/xp";
import { createRoom, onlineAvailable } from "../lib/online";
import { useCloud } from "../lib/cloud";
import { useSocial } from "../lib/social";
import type { Battle } from "../state";
import { clearGame, GAME_KEY, loadGame, saveGame } from "../lib/playGame";
import { XP_RULES } from "../lib/xpRules";
import { Coach, coachOffered, useCoachMode, type Verdict } from "../lib/coach";
import { CoachBubble, CoachButton, CoachOffer, CoachOptions } from "./Coach";
import { EnPassantNote } from "./EnPassantNote";
import { PromotionPicker } from "./PromotionPicker";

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
  /** Friends (invite one who is online); the row shows only when signed in with a username. */
  onFriends?: () => void;
  /** The army editor, to play your own armies (Play it yourself). */
  onCustom?: () => void;
};
type Outcome = { text: string; winner?: "w" | "b" } | null;
type Mode = "engine" | "friend" | "online";

const MODE_KEY = "legio.playMode";
const FLIP_KEY = "legio.autoFlip";
const PDEPTH_KEY = "legio.playDepth";
const SIDE_KEY = "legio.playSide";

/**
 * Play: against the opponent ladder (four beginner bots, then Stockfish levels I-X, or an exact depth under
 * Advanced) or a friend on the same device (pass & play, optional board flip every turn). Odds games: Stockfish
 * starts without its queen, a rook or a knight. Board first; settings in a compact panel.
 * The game in progress is saved (src/lib/playGame.ts) and resumed when Play opens again: tab switches and reloads
 * never end it; only New game / Change settings (or confirming a new game elsewhere) do.
 */
export function Play({ battle, startFrom: initialStart, resume = false, autostart = false, onBack, initialLevel, onOnline, onIcons, onFriends, onCustom }: Props) {
  const [saved] = useState(() => (resume ? loadGame() : null));
  const [startFrom, setStartFrom] = useState<"standard" | "battle">(saved?.startFrom ?? (battle ? initialStart : "standard"));
  const [side, setSide] = useState<"w" | "b">(saved?.side ?? (localStorage.getItem("legio.playSide") === "b" ? "b" : "w"));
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
      // the game moved on (New game, resign, undo, a new position) before the reply: nobody is thinking now. A next
      // run of this effect sets it again when it is the bot's turn.
      setThinking(false);
    };
  }, [started, friend, over, turn, side, startFen, fen, uci, step, exactDepth]);

  // The Coach: only against the computer (never a friend on this phone; online games are another screen). Its own
  // engine, made on the first move it judges; it looks at each of the player's moves once.
  const coachMode = useCoachMode();
  const coach = useRef<Coach | null>(null);
  const judged = useRef(uci.length);
  // bumped on an undo or a new game: a verdict that arrives after that is dropped (the bot's reply is not a reason:
  // on a first visit the coach's engine still downloads while the bot has answered, legiochess.com 28 Dec 2026)
  const coachGame = useRef(0);
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const dismissVerdict = useCallback(() => setVerdict(null), []);
  const [coachOpen, setCoachOpen] = useState(false);
  const [offer, setOffer] = useState(false);
  useEffect(
    () => () => {
      coach.current?.dispose();
      coach.current = null;
    },
    [],
  );
  useEffect(() => {
    const n = uci.length;
    const prev = judged.current;
    judged.current = n;
    if (n <= prev) {
      // an undo or a new game: nothing to say about it, and nothing still on its way may show
      coachGame.current++;
      setVerdict(null);
      if (n === 0) coach.current?.reset();
      return;
    }
    if (friend || !started || coachMode === "off" || n !== prev + 1) return;
    // the player's own move (the side to move before it was yours)
    const before = new Chess(startFen);
    for (const u of uci.slice(0, -1)) before.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
    if (before.turn() !== side) return;
    coach.current ??= new Coach();
    const game = coachGame.current;
    void coach.current.judge(startFen, uci.slice(0, -1), uci[n - 1]).then((v) => {
      if (v && game === coachGame.current && coach.current) setVerdict(v);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uci.length]);
  // the one-time offer, after the first finished game against the computer
  useEffect(() => {
    if (over && started && !friend && uci.length && !coachOffered()) {
      const t = setTimeout(() => setOffer(true), 1200);
      return () => clearTimeout(t);
    }
  }, [over, started, friend, uci.length]);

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
    if (undos.current > XP_RULES.maxUndos) {
      if (ladderGame.current) say("More than 3 undos: this game doesn't move the ladder.");
      return;
    }
    const st = STEPS[step];
    const lv = exactDepth ? Math.min(10, Math.max(1, Math.round(exactDepth / 2))) : (st.level?.level ?? 0);
    const who = exactDepth || st.level ? `Stockfish · level ${lv}` : st.name;
    const base = exactDepth || st.level ? XP_RULES.stockfishPerLevel * lv : st.beginner!.xp;
    const k = oddsOn ? XP_RULES.oddsShare : 1;
    const tag = oddsOn ? ` · odds (${oddsShort})` : "";
    if (result === "win") award(`Win vs ${who}${tag}`, Math.max(1, Math.round(base * k)));
    else if (result === "draw") award(`Draw vs ${who}${tag}`, Math.max(1, Math.round(base * XP_RULES.drawShare * k)));
    if (ladderGame.current) {
      const words = ladderWords(recordLadder(result));
      say(words.line, words.toast);
    } else if (oddsOn && ladder.on && !exactDepth) say("Odds game: the ladder doesn't move.");
    else if (startFrom === "battle" && ladder.on && !exactDepth && !friend) say("Custom armies: the ladder doesn't move. Normal chess moves it.");
  }, [started, friend, end, outcome, exactDepth, step, turn, side, oddsOn, oddsShort, ladder.on, startFrom]);

  // another tab of the app changed the saved game: this tab is stale. It stops saving (so it can't overwrite the
  // newer game) and asks to reload (Codex QA L04: two tabs overwrote each other's moves)
  const [stale, setStale] = useState(false);
  const lastSaved = useRef<unknown>(null);
  useEffect(() => {
    const on = (e: StorageEvent) => {
      if (e.key === GAME_KEY && e.newValue !== JSON.stringify(lastSaved.current)) setStale(true);
    };
    window.addEventListener("storage", on);
    return () => window.removeEventListener("storage", on);
  }, []);
  // keep the game (vs the computer or a friend here) for the next time Play opens; the setup screen has none
  useEffect(() => {
    if (stale) return;
    if (!started || online || !gameFen) {
      if (!started) clearGame();
      return;
    }
    const g = {
      v: 1 as const,
      mode: (friend ? "friend" : "engine") as "friend" | "engine",
      startFen: gameFen,
      startFrom,
      nameW,
      nameB,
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
    };
    lastSaved.current = g;
    saveGame(g);
  }, [stale, started, online, gameFen, startFrom, nameW, nameB, friend, side, odds, exactDepth, gameStep, uci, evals, outcome, ladderLine, hint, evalText, flipped]);

  const targets = selected ? game.moves({ square: selected as Square, verbose: true }).map((m) => m.to as string) : [];

  // a pawn reaching the last rank waits for the player's choice (PromotionPicker)
  const [promoAsk, setPromoAsk] = useState<{ from: string; to: string } | null>(null);
  const play = (uciMove: string) => {
    setUci((u) => [...u, uciMove]);
    setSelected(null);
    setHint(null);
    setNote("");
    setEvalText("");
    setDrawOffer(null);
    setConfirm(null);
  };
  const tap = (sq: string) => {
    if (!started || over || !myTurn || thinking || stale) return;
    if (selected && targets.includes(sq)) {
      const promo = game.moves({ square: selected as Square, verbose: true }).some((m) => m.to === sq && m.promotion);
      if (promo) return setPromoAsk({ from: selected, to: sq });
      setUci((u) => [...u, `${selected}${sq}`]);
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
  const capMoves = game.history({ verbose: true });
  const capBoard = fromFen(game.fen());
  const plateOf = (c: "w" | "b"): PlateInfo => ({ ...plateBase(c), caps: started ? plateCaps(c, capMoves, capBoard) : undefined });
  const plateBase = (c: "w" | "b"): PlateInfo => {
    const colour = c === "w" ? "White" : "Black";
    const tag = winnerColor === c ? "Winner" : live && turn === c ? (friend ? "To move" : c === side ? "Your move" : thinking ? "Thinking…" : "To move") : undefined;
    if (friend) {
      const name = c === "w" ? nameW : nameB;
      return { a: c === "w", name, sub: name === colour ? undefined : colour, active: live && turn === c, tag };
    }
    if (c === side) return { a: true, name: "You", avatar: myAvatar(), sub: (c === "w" ? nameW : nameB) === colour ? colour : `${c === "w" ? nameW : nameB} · ${colour}`, active: live && turn === c, tag };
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

  // The Play menu (Derviş, 27 Dec 2026): the opponent selector and one big Start on top, then full-width option rows
  // (a friend on this phone, a game link, friends online, the ladder, custom armies, odds, More). The chosen values
  // show on the rows; every choice is saved on the device.
  const cloud = useCloud();
  const social = useSocial();
  const [pickOpen, setPickOpen] = useState(false);
  const [panel, setPanel] = useState<"odds" | "more" | null>(null);
  const [sidePref, setSidePrefState] = useState<"w" | "b" | "random">(() => {
    const v = localStorage.getItem(SIDE_KEY);
    return v === "b" || v === "random" ? v : "w";
  });
  const setSidePref = (v: "w" | "b" | "random") => {
    setSidePrefState(v);
    localStorage.setItem(SIDE_KEY, v);
    if (v !== "random") setSide(v);
    setOnlineColor(v);
  };
  // a row's game starts once its mode is set (start() reads the mode of the render it runs in)
  const [launch, setLaunch] = useState<Mode | null>(null);
  const go = (m: Mode) => {
    if (m !== "friend") {
      const s2 = sidePref === "random" ? (Math.random() < 0.5 ? "w" : "b") : sidePref;
      setSide(s2);
      setOnlineColor(sidePref);
    }
    setMode(m);
    setLaunch(m);
  };
  useEffect(() => {
    if (!launch || launch !== mode) return;
    setLaunch(null);
    if (launch === "online") void startOnline();
    else start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [launch, mode]);
  // Home's friends icon opens Play on the friend rows
  const friendRows = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!started && mode !== "engine") friendRows.current?.scrollIntoView({ block: "center" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const shownStep = useLadderNow ? ladder.state.step : ladder.on ? ladder.state.step : ladder.manual;
  const named = cloud.status === "signed-in" && Boolean(cloud.profile?.username);
  const oddsLabel = ODDS.find((o) => o.id === odds)?.label ?? "None";
  const sideWord = sidePref === "random" ? "Random colour" : sidePref === "w" ? "White" : "Black";
  const oppWord = exactDepth ? `Stockfish · depth ${exactDepth}` : S.beginner ? S.name : `Stockfish ${S.name}`;
  const row = (icon: IconId, title: string, hint: string, onClick: () => void, extra: { open?: boolean; ctrl?: string; switchOn?: boolean } = {}) => (
    <button
      type="button"
      className={`pm-row${extra.switchOn !== undefined ? " pm-row--switch" : ""}`}
      onClick={onClick}
      {...(extra.switchOn !== undefined ? { role: "switch", "aria-checked": extra.switchOn } : {})}
      {...(extra.open !== undefined ? { "aria-expanded": extra.open, "aria-controls": extra.ctrl } : {})}
    >
      <Icon id={icon} size={28} />
      <span className="pm-row__text">
        <b>{title}</b>
        <span className="dim">{hint}</span>
      </span>
      {extra.switchOn !== undefined ? (
        <span className={`toggle__knob${extra.switchOn ? " toggle__knob--on" : ""}`} aria-hidden="true" />
      ) : (
        <span className="pm-row__go" aria-hidden="true">
          {extra.open === undefined ? "›" : extra.open ? "▴" : "▾"}
        </span>
      )}
    </button>
  );
  const settingsPanel = (
    <div className="play-menu">
      <div className="opp-row">
        <span className="opp-row__text">
          <span className="dim">{useLadderNow ? "Next opponent" : "Opponent"}</span>
          <b className="ink-b">{oppWord}</b>
          <span className="dim opp-row__hint">{exactDepth ? "full strength" : S.hint}</span>
          {exactDepth ? null : <span className="sr-only">. {difficultyWords(step)}</span>}
        </span>
        {exactDepth ? null : <DifficultyMark kind="dial" step={step} />}
        <button type="button" className="opp-row__go" aria-expanded={pickOpen} aria-controls="play-levels" onClick={() => setPickOpen(!pickOpen)}>
          {pickOpen ? "Close ▴" : "Change ▾"}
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
      <button type="button" className="btn btn--primary pm-start" onClick={() => go("engine")} disabled={creating === "Creating the game…"}>
        <span>Start the game</span> <span aria-hidden="true">→</span>
      </button>
      {creating ? <p className="note-line">{creating}</p> : null}
      <div className={`pm-rows${mode !== "engine" ? " pm-rows--friend" : ""}`} ref={friendRows}>
        {row("tab-play", "Play a friend · same phone", `Pass the phone after each move${autoFlip ? " · the board turns" : ""}`, () => go("friend"))}
        {canOnline ? row("copy-link", "Play a friend · send a link", `You get a link for WhatsApp or any app · ${sideWord}`, () => go("online")) : null}
        {named && onFriends ? row("drawer-friends", "Friends online", `${social.online.length} online · invite one to a game`, onFriends) : null}
      </div>
      <div className="pm-rows">
        {row(
          "drawer-march",
          "Climb the ladder",
          ladder.on ? `Step ${ladder.state.step + 1} of ${STEPS.length} · win to move up` : "Off · you choose the opponent",
          () => {
            setLadderOn(!ladder.on);
            if (!ladder.on) setExactDepth(0);
          },
          { switchOn: ladder.on },
        )}
        {onCustom ? row("edit", "Custom armies", "Build your own armies, then Play it yourself", onCustom) : null}
        {startFrom === "standard"
          ? row("remove-piece", "Odds game", `Odds: ${oddsLabel === "None" ? "none" : `Stockfish without its ${oddsLabel.toLowerCase()}`}`, () => setPanel(panel === "odds" ? null : "odds"), { open: panel === "odds", ctrl: "pm-odds" })
          : null}
        {panel === "odds" && startFrom === "standard" ? (
          <div className="pm-panel" id="pm-odds">
            <Seg label="Odds: Stockfish starts without a piece" value={odds} onChange={setOdds} options={ODDS.map((o) => ({ id: o.id, label: o.label }))} />
            <p className="dim odds-note">{oddsOn ? `Not normal chess: Stockfish starts without its ${oddsShort.replace("no ", "")}. Odds games earn half the XP and don't move the ladder.` : "Give Stockfish a handicap: it starts without a piece."}</p>
          </div>
        ) : null}
        {row("more", "More", `${sideWord}${battle ? ` · ${startFrom === "battle" ? "this battle" : "normal chess"}` : ""}${exactDepth ? ` · depth ${exactDepth}` : ""}`, () => setPanel(panel === "more" ? null : "more"), {
          open: panel === "more",
          ctrl: "pm-more",
        })}
        {panel === "more" ? (
          <div className="pm-panel" id="pm-more">
            <span className="field-label">You play</span>
            <Seg
              label="Your colour"
              value={sidePref}
              onChange={setSidePref}
              options={[
                { id: "w", label: nameW === "White" ? "White" : `${nameW} (W)` },
                { id: "b", label: nameB === "Black" ? "Black" : `${nameB} (B)` },
                { id: "random", label: "Random" },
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
            {flipToggle}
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
            <EngineInfo />
          </div>
        ) : null}
      </div>
    </div>
  );

  // Promotion is explained only when the side to move can promote right now.
  const canPromote = started && !over && game.moves({ verbose: true }).some((m) => m.promotion);
  const turnName = turn === "w" ? nameW : nameB;
  const moreOpen = useRef<HTMLDetailsElement>(null);
  // desktop: the side panel shows the move list (and draw / resign) from the start
  useEffect(() => {
    if (isDesktop() && moreOpen.current) moreOpen.current.open = true;
  }, [started]);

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
          {promoAsk ? (
            <PromotionPicker
              color={turn}
              onPick={(k) => {
                const m = promoAsk;
                setPromoAsk(null);
                play(`${m.from}${m.to}${k}`);
              }}
              onCancel={() => {
                setPromoAsk(null);
                setSelected(null);
              }}
            />
          ) : null}
        </BoardStage>
      </div>
      {started ? (
        <p className={`status${over ? " status--end" : ""}`} aria-live="polite">
          {mark ? <SideFlag a={mark === "a"} /> : null}
          {status}
        </p>
      ) : null}
      {stale ? (
        <div className="offer" role="alert">
          <p>This game changed in another tab of Legio Chess. Reload to continue the newer game here.</p>
          <div className="actions">
            <button type="button" className="btn btn--primary" onClick={() => location.reload()}>
              <span>Reload</span>
            </button>
          </div>
        </div>
      ) : null}
      {started && !friend ? <CoachBubble v={verdict} onDone={dismissVerdict} /> : null}
      {started ? <EnPassantNote flags={history[history.length - 1]?.flags} /> : null}
      {offer ? <CoachOffer onClose={() => setOffer(false)} /> : null}
      {started && oddsOn ? (
        <p className="odds-line">
          <span className="odds-chip">Odds game</span> Not normal chess: {oppName} started without its {oddsShort.replace("no ", "")}.
        </p>
      ) : null}

      {!started ? (
        settingsPanel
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
          {canPromote ? <p className="dim">A pawn can promote: you choose the new piece (queen first).</p> : null}
          <IconTip onGuide={onIcons} />
          <div className={`toolbar ${friend ? "toolbar--3" : "toolbar--4"} toolbar--icons`}>
            <IconBtn icon="undo" label="Take back the last move" tip="Undo" onClick={undo} disabled={thinking || !uci.length} />
            {friend ? (
              <IconBtn icon="flip-board" onClick={() => setFlipped((f) => !f)} />
            ) : (
              <IconBtn icon="hint" onClick={askHint} disabled={thinking || !myTurn} />
            )}
            {friend ? null : <CoachButton open={coachOpen} onToggle={() => setCoachOpen((o) => !o)} />}
            <IconBtn
              icon="more"
              label="More: moves, draw, resign"
              onClick={() => {
                const d = moreOpen.current;
                if (!d) return;
                d.open = !d.open;
                // the actions (draw, resign, new game) come first in the panel; bring them clear of the tab bar
                // (scroll-margin), under the sticky board they sit right below the toolbar (monkey, 29 Dec 2026)
                if (d.open) (d.querySelector(".more-acts") ?? d).scrollIntoView({ block: "nearest", behavior: "smooth" });
              }}
              aria-controls="play-more"
            />
          </div>
          {coachOpen && !friend ? <CoachOptions onPick={() => setCoachOpen(false)} /> : null}
          <details className="sheet sheet--more" id="play-more" ref={moreOpen}>
            <summary>
              <Icon id="more" /> More: moves, draw, resign ▾
            </summary>
            <div className="panel">
              <div className="more-acts">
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
              </div>
              {friend ? flipToggle : null}
              {evalText ? (
                <p className="dim">
                  Engine: <b className="lab">{evalText}</b> · Above 0 = White side better
                </p>
              ) : null}
              {sanList.length ? <MoveList san={sanList} /> : <p className="dim">No moves yet.</p>}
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
