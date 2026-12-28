// A march boss played out against a bot (docs/MARCH_PLAN.md §4, task P): a set start, a goal (checkmate) and a
// move limit. Three tries a day until it is beaten; replays after that are free. The bot is one of the beginner
// bots (src/lib/bot.ts), scored by Stockfish at a low depth like in Play.
import { useEffect, useRef, useState } from "react";
import { Chess, type Square } from "chess.js";
import { Board } from "./Board";
import { Engine } from "../lib/engine";
import { BEGINNERS, LINES_MAX, pickMove, type Beginner } from "../lib/bot";
import { applyUci } from "../lib/sim";
import { fromFen } from "../lib/position";
import { bossTriesLeft, earnStitch, stitchesOf, spendBossTry, type LessonId } from "../lib/progress";

type Props = {
  id: LessonId;
  fen: string;
  /** Your moves allowed before the try is lost. */
  limit: number;
  bot?: Beginner;
  /** Tries are counted by the caller (a boss in two parts). */
  free?: boolean;
  /** Start at once (the second part of a boss). */
  autostart?: boolean;
  /** Your colour (default: the side to move in `fen`; the bot moves first otherwise). */
  side?: "w" | "b";
  /** The line shown on a win (after "Checkmate in N moves."). */
  winText?: string;
  /** The line after "A draw: stalemate or a repetition." */
  drawText?: string;
  /** A stop, not a boss (XXVI · The Shore Road): no tries, the start button says Start. */
  practice?: boolean;
  /**
   * The goal: checkmate (default); promote a pawn to a queen the other side can't take at once (V · Germania's pawn
   * and rook endings); or hold: survive `limit` of your moves without being mated, losing a piece or letting the
   * other side queen (a draw by the rules counts as held).
   */
  goal?: "mate" | "promote" | "hold";
  /** Play Stockfish instead of a beginner bot (search time per move, and its skill 0–20). */
  stockfish?: { movetime: number; skill?: number; name: string };
  /** The line on a loss (after "Checkmated." or the piece / queen that fell). */
  loseText?: string;
  /** With `free`: what "Try again" does after a lost game (back to the boss's start). */
  onRetry?: () => void;
  onChange: () => void;
};
type Result = "win" | "draw" | "limit" | "lost" | "gaveup" | null;

export function BossPlay({ id, fen, limit, bot = BEGINNERS[0], free = false, autostart = false, side: mySide, winText = "The pass is yours.", drawText = "A draw doesn't cross the pass.", practice = false, goal = "mate", stockfish, loseText, onRetry, onChange }: Props) {
  const beaten = free || practice || stitchesOf(id).length > 0;
  const [tries, setTries] = useState(() => bossTriesLeft(id));
  const [started, setStarted] = useState(autostart);
  const [uci, setUci] = useState<string[]>([]);
  const [sel, setSel] = useState<string | null>(null);
  const [gaveUp, setGaveUp] = useState(false);
  const [thinking, setThinking] = useState(false);
  const engine = useRef<Engine | null>(null);
  useEffect(() => {
    engine.current = new Engine();
    return () => engine.current?.terminate();
  }, []);

  const game = new Chess(fen);
  for (const m of uci) applyUci(game, m);
  const side = mySide ?? new Chess(fen).turn();
  const turn = game.turn();
  // your moves so far (the bot may move first)
  const yourMoves = new Chess(fen).turn() === side ? Math.ceil(uci.length / 2) : Math.floor(uci.length / 2);
  const last = uci.length ? ([uci[uci.length - 1].slice(0, 2), uci[uci.length - 1].slice(2, 4)] as [string, string]) : null;
  const check = game.inCheck() ? (Object.entries(fromFen(game.fen())).find(([, p]) => p === `${turn}K`)?.[0] ?? null) : null;
  const targets = sel ? game.moves({ square: sel as Square, verbose: true }).map((m) => m.to as string) : [];

  // the result, from the position (or giving up)
  let result: Result = null;
  let fell = ""; // hold: what went wrong
  if (started) {
    const start = new Chess(fen);
    const count = (c: Chess, color: "w" | "b", t: string) => c.board().flat().filter((x) => x && x.color === color && x.type === t).length;
    const other = side === "w" ? "b" : "w";
    const lastUci = uci[uci.length - 1] ?? "";
    // promote: your last move queened, and nothing can take the new queen now
    const queened = goal === "promote" && turn !== side && lastUci.length === 5 && !game.moves({ verbose: true }).some((m) => m.to === lastUci.slice(2, 4));
    if (goal === "hold") {
      if (count(game, other, "q") > count(start, other, "q")) fell = "The pawn queened.";
      else if (["r", "b", "n", "q"].some((t) => count(game, side, t) < count(start, side, t))) fell = "A piece fell.";
    }
    if (game.isCheckmate()) result = turn === side ? "lost" : "win";
    else if (fell) result = "lost";
    else if (queened) result = "win";
    else if (game.isDraw()) result = goal === "hold" ? "win" : "draw";
    else if (turn === side && yourMoves >= limit) result = goal === "hold" ? "win" : "limit";
    else if (gaveUp) result = "gaveup";
  }
  const won = result === "win";
  useEffect(() => {
    if (won && earnStitch(id, "win")) onChange();
  }, [won, id, onChange]);

  // the bot's reply
  useEffect(() => {
    if (!started || result || turn === side || !engine.current) return;
    let cancelled = false;
    setThinking(true);
    const pos = new Chess(game.fen());
    const legal = pos.moves({ verbose: true });
    const wait = new Promise((r) => setTimeout(r, 400 + Math.random() * 300));
    const reply = stockfish
      ? engine.current.bestMove(fen, uci, { movetime: stockfish.movetime, skill: stockfish.skill })
      : engine.current.lines(fen, uci, bot.depth, Math.min(LINES_MAX, legal.length)).then((lines) => pickMove(lines, bot, (sq) => pos.get(sq as Square)));
    reply
      .then((m) => {
        if (m && legal.some((x) => `${x.from}${x.to}` === m.slice(0, 4))) return m;
        const r = legal[Math.floor(Math.random() * legal.length)];
        return r ? `${r.from}${r.to}${r.promotion ?? ""}` : null;
      })
      .then(async (m) => {
        await wait;
        if (!cancelled && m) setUci((u) => [...u, m]);
      })
      .finally(() => !cancelled && setThinking(false));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uci, started, result]);

  const begin = () => {
    if (free && onRetry && started && result !== "win") return onRetry();
    if (!beaten) {
      if (tries <= 0) return;
      spendBossTry(id);
      setTries(bossTriesLeft(id));
    }
    setUci([]);
    setSel(null);
    setGaveUp(false);
    setStarted(true);
  };
  const tap = (sq: string) => {
    if (!started || result || turn !== side || thinking) return;
    if (sel && targets.includes(sq)) {
      const mv = game.moves({ square: sel as Square, verbose: true }).find((m) => m.to === sq);
      setSel(null);
      if (mv) setUci((u) => [...u, `${mv.from}${mv.to}${mv.promotion ? "q" : ""}`]);
      return;
    }
    const p = game.get(sq as Square);
    setSel(p && p.color === side ? sq : null);
  };

  const left = Math.max(0, limit - yourMoves);
  const who = stockfish ? stockfish.name : bot.name;
  const aim = goal === "promote" ? "Promote the pawn" : goal === "hold" ? "Hold the position" : "Checkmate";
  const status = !started
    ? practice
      ? stitchesOf(id).length
        ? "Done. Play it again any time."
        : goal === "hold"
          ? `${aim} for ${limit} moves against ${who}.`
          : `${aim} within ${limit} moves. You move ${new Chess(fen).turn() === side ? "first" : "second"}.`
      : beaten
        ? "Beaten. Replay it any time."
        : tries > 0
          ? `${tries} of 3 tries left today.`
          : "No tries left today. Come back tomorrow."
    : result === "win"
      ? goal === "hold"
        ? `Held for ${Math.min(yourMoves, limit)} moves. ${winText}`
        : goal === "promote" && !game.isCheckmate()
          ? `Promoted in ${yourMoves} moves. ${winText}`
          : `Checkmate in ${yourMoves} moves. ${winText}`
      : result === "draw"
        ? `A draw: stalemate or a repetition. ${drawText}`
        : result === "limit"
          ? `${limit} moves gone and no ${goal === "promote" ? "queen" : "mate"} yet.`
          : result === "lost"
            ? `${fell || "Checkmated."} ${loseText ?? "Keep your king out of trouble while the queen works."}`
            : result === "gaveup"
              ? "Try ended."
              : thinking
                ? `${who} is thinking… · ${goal === "hold" ? `${left} moves to hold` : `${left} moves left`}`
                : `Your move · ${goal === "hold" ? `${left} moves to hold` : `${left} moves left`}`;

  return (
    <div className="lesson boss" data-fen={game.fen()}>
      <Board board={fromFen(game.fen())} orientation={side} onSquare={tap} selected={sel} targets={targets} lastMove={last} check={check} />
      <p className={`status${result ? " status--end" : ""}`} aria-live="polite">
        {status}
      </p>
      {!started || result ? (
        <button type="button" className="btn btn--primary" onClick={begin} disabled={!beaten && tries <= 0 && result !== "win"}>
          <span>{!started ? (practice ? "Start" : beaten ? "Replay the boss" : "Start the boss") : result === "win" ? "Play it again" : free ? "Try again" : beaten ? "Replay" : tries > 0 ? "Try again" : "No tries left today"}</span>{" "}
          <span aria-hidden="true">→</span>
        </button>
      ) : (
        <button type="button" className="btn" onClick={() => setGaveUp(true)}>
          Give up this try
        </button>
      )}
    </div>
  );
}
