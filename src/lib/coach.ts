// The Coach (design-lab/coach/NOTES.md, approved by Derviş 28 Dec 2026): after the player's move against the computer,
// one quick check on its own Stockfish (never the bot's engine, so the bot's strength is unchanged) classes the move
// by how much it lost against the best line, plus what happened on the board (capture, check, castle, promotion, a
// hanging piece, a missed mate, mate). One line from the library, never repeated in a game. Rule-based, on the
// device, offline. Never used in games against friends (live, Daily, this phone): Play only creates it vs a bot.
import { useSyncExternalStore } from "react";
import { Chess, type Color, type Square } from "chess.js";
import { Engine } from "./engine";
import { COACH_LINES, type CoachClass } from "./coachLines";

export type CoachMode = "off" | "quiet" | "chatty";
const KEY = "legio.coach";
const OFFERED = "legio.coachOffered";
const listeners = new Set<() => void>();
const saved = localStorage.getItem(KEY);
let mode: CoachMode = saved === "quiet" || saved === "chatty" ? saved : "off";
export const coachMode = () => mode;
export function setCoachMode(m: CoachMode) {
  mode = m;
  localStorage.setItem(KEY, m);
  localStorage.setItem(OFFERED, "1");
  for (const l of listeners) l();
}
export const useCoachMode = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => mode,
  );
/** The one-time offer after the first finished bot game. */
export const coachOffered = () => localStorage.getItem(OFFERED) === "1";
export const markCoachOffered = () => localStorage.setItem(OFFERED, "1");

/** The thresholds (centipawns of loss against the best line; NOTES.md). */
export const COACH_RULES = { good: 30, inaccuracy: 90, mistake: 200, greatGap: 80, brilliantGap: 150, brilliantGain: 300, depth: 10 } as const;
const MATE = 90_000;
const VALUE: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
/** Quiet speaks only for these. */
const QUIET = new Set<CoachClass>(["blunder", "brilliant", "missedMate", "mate"]);
const PRIORITY: CoachClass[] = ["mate", "missedMate", "blunder", "brilliant", "hanging", "promotion", "mistake", "castle", "check", "capture", "great", "inaccuracy", "good"];

export type Verdict = { kind: CoachClass; line: string };

/**
 * A sacrifice: the piece that moved (worth 3 or more) stands where the enemy can take it, undefended or for a
 * cheaper piece (a capture that already won as much back doesn't count).
 */
function sacrifice(after: Chess, to: Square, captured: string | undefined): boolean {
  const p = after.get(to);
  if (!p || VALUE[p.type] < 3 || (captured && VALUE[captured] >= VALUE[p.type])) return false;
  const opp: Color = p.color === "w" ? "b" : "w";
  const attackers = after.attackers(to, opp);
  if (!attackers.length) return false;
  const cheapest = Math.min(...attackers.map((sq) => VALUE[after.get(sq)!.type] || 10));
  return !after.isAttacked(to, p.color) || cheapest < VALUE[p.type];
}

/** A piece of ours worth 3 or more, attacked and not defended after the move. */
function hangs(after: Chess, side: Color): boolean {
  const opp: Color = side === "w" ? "b" : "w";
  for (const row of after.board())
    for (const p of row) if (p && p.color === side && VALUE[p.type] >= 3 && after.isAttacked(p.square as Square, opp) && !after.isAttacked(p.square as Square, side)) return true;
  return false;
}

/**
 * The class of one move. best/second: the engine's two best lines before the move (cp for the mover); played: the
 * score after the move, for the mover. Pure: tested on its own (scripts/coach-test.mjs).
 */
export function classify(a: { best: number; second: number | null; played: number; isBest: boolean; gaveMaterial: boolean }): CoachClass {
  const loss = Math.max(0, a.best - a.played);
  const gap = a.second === null ? 0 : a.best - a.second;
  if (a.best >= MATE && a.played < MATE) return "missedMate";
  if (a.played <= -MATE && a.best > -MATE) return "blunder";
  if (loss > COACH_RULES.mistake) return "blunder";
  // brilliant: the only good move, and a sacrifice (even into a mate) or a big win that isn't simply a mate already on
  if (a.isBest && gap >= COACH_RULES.brilliantGap && (a.gaveMaterial || (a.best >= COACH_RULES.brilliantGain && a.best < MATE))) return "brilliant";
  if (a.isBest && gap >= COACH_RULES.greatGap) return "great";
  if (loss <= COACH_RULES.good) return "good";
  if (loss <= COACH_RULES.inaccuracy) return "inaccuracy";
  return "mistake";
}

/** The one line for a move: events and the class by priority, then the mode (quiet / chatty) and repeats. */
export function pick(kinds: CoachClass[], used: Set<string>, m: CoachMode, rnd = Math.random): Verdict | null {
  if (m === "off") return null;
  for (const k of PRIORITY) {
    if (!kinds.includes(k)) continue;
    if (m === "quiet" && !QUIET.has(k)) continue;
    // chatty: a plain good move gets a word about 1 in 3, so the coach doesn't chatter
    if (m === "chatty" && k === "good" && rnd() > 0.34) return null;
    const left = COACH_LINES[k].filter((l) => !used.has(l));
    if (!left.length) continue;
    const line = left[Math.floor(rnd() * left.length)];
    used.add(line);
    return { kind: k, line };
  }
  return null;
}

/** The coach for one game: its own engine (made on the first move it judges), the lines already used. */
export class Coach {
  private engine: Engine | null = null;
  private used = new Set<string>();
  private busy: Promise<unknown> = Promise.resolve();

  /** Judges the player's move `move` played after `moves` from `startFen`. */
  judge(startFen: string, moves: string[], move: string): Promise<Verdict | null> {
    const run = async () => {
      if (mode === "off") return null;
      const before = new Chess(startFen);
      for (const u of moves) before.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
      const side = before.turn();
      const after = new Chess(before.fen());
      let mv;
      try {
        mv = after.move({ from: move.slice(0, 2), to: move.slice(2, 4), promotion: move[4] });
      } catch {
        return null;
      }
      const kinds: CoachClass[] = [];
      if (after.isCheckmate()) kinds.push("mate");
      if (mv.captured) kinds.push("capture");
      if (mv.san.includes("+")) kinds.push("check");
      if (mv.flags.includes("k") || mv.flags.includes("q")) kinds.push("castle");
      if (mv.promotion) kinds.push("promotion");
      if (hangs(after, side)) kinds.push("hanging");
      if (!after.isCheckmate() && !after.isGameOver()) {
        this.engine ??= new Engine();
        const pre = await this.engine.lines(startFen, moves, COACH_RULES.depth, 2);
        if (pre.length) {
          const isBest = pre[0].move === move;
          let played = pre[0].cp;
          if (!isBest) {
            const post = await this.engine.lines(startFen, [...moves, move], COACH_RULES.depth, 1);
            played = post.length ? -post[0].cp : pre[0].cp;
          }
          const gaveMaterial = sacrifice(after, mv.to as Square, mv.captured);
          kinds.push(classify({ best: pre[0].cp, second: pre[1]?.cp ?? null, played, isBest, gaveMaterial }));
        }
      }
      return pick(kinds, this.used, mode);
    };
    const next = this.busy.then(run, run);
    this.busy = next.catch(() => undefined);
    return next.catch(() => null);
  }

  /** A new game: the lines may come again. */
  reset() {
    this.used.clear();
  }

  dispose() {
    this.engine?.terminate();
    this.engine = null;
  }
}
