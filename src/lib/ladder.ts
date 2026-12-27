// The opponent ladder (Derviş, levels round): four beginner bots (Tiro, Miles, Decurio, Centurio), then
// Stockfish levels I-X. With the ladder on (the default for new players), a win moves you up one step, a loss
// down one, a draw keeps you where you are. From Level V up, moving up takes two wins in a row: up there a
// single win is often one lucky blunder by the engine, and two in a row keeps players from bouncing between
// a level they can't hold and the one below. Saved on this device (legio.ladder) and in the cloud save.
import { useSyncExternalStore } from "react";
import { BEGINNERS, type Beginner } from "./bot";
import { LEVELS } from "./engine";
import { notifyProgress, subscribeProgress } from "./xp";

const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];

export type Step = {
  step: number;
  /** "Decurio", "Level V". */
  name: string;
  hint: string;
  beginner?: Beginner;
  level?: (typeof LEVELS)[number];
};

export const STEPS: readonly Step[] = [
  ...BEGINNERS.map((b, i) => ({ step: i, name: b.name, hint: b.hint, beginner: b })),
  // Level I is "Stockfish's easiest": "beginner" belongs to the four beginner bots only
  ...LEVELS.map((l, i) => ({ step: BEGINNERS.length + i, name: `Level ${ROMAN[i]}`, hint: i === 0 ? "Stockfish's easiest" : l.label.toLowerCase(), level: l })),
];
export const TOP = STEPS.length - 1;
/** From this step (Level V) up, two wins in a row move you up. */
export const TWO_WINS_FROM = BEGINNERS.length + 4;
/** "Difficulty 9 of 14": the words for the difficulty marks (the images themselves are decorative). */
export const difficultyWords = (step: number) => `Difficulty ${step + 1} of ${STEPS.length}`;
/** A Stockfish level 1-10 as a ladder step. */
export const stepOfLevel = (level: number) => BEGINNERS.length + Math.min(10, Math.max(1, level)) - 1;

export type LadderState = { step: number; best: number; streak: number; at: number };

const KEY = "legio.ladder";
const ON_KEY = "legio.ladderOn";
const STEP_KEY = "legio.step";
const FRESH: LadderState = { step: 0, best: 0, streak: 0, at: 0 };

const clampStep = (n: unknown) => (Number.isInteger(n) && (n as number) >= 0 && (n as number) <= TOP ? (n as number) : 0);

export function parseLadder(raw: unknown): LadderState | null {
  if (!raw || typeof raw !== "object") return null;
  const v = raw as Partial<LadderState>;
  const step = clampStep(v.step);
  return { step, best: Math.max(step, clampStep(v.best)), streak: Math.max(0, Math.floor(Number(v.streak) || 0)), at: Number(v.at) || 0 };
}

let raw: string | null = null;
let cached: LadderState = FRESH;
/** The saved ladder (new players start at Tiro). */
export function ladderState(): LadderState {
  let r: string | null = null;
  try {
    r = localStorage.getItem(KEY);
  } catch {
    /* private mode */
  }
  if (r !== raw) {
    raw = r;
    try {
      cached = parseLadder(JSON.parse(r ?? "null")) ?? FRESH;
    } catch {
      cached = FRESH;
    }
  }
  return cached;
}

function save(s: LadderState) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* this visit only */
  }
  notifyProgress();
}

/** On by default for new players; players who had already picked a level keep picking (they can switch it on). */
export function ladderOn(): boolean {
  try {
    const v = localStorage.getItem(ON_KEY);
    if (v === "1" || v === "0") return v === "1";
    return localStorage.getItem("legio.level") === null;
  } catch {
    return true;
  }
}
export function setLadderOn(on: boolean) {
  try {
    localStorage.setItem(ON_KEY, on ? "1" : "0");
  } catch {
    /* this visit only */
  }
  notifyProgress();
}

/** The opponent picked by hand (ladder off): legio.step, else the old Stockfish level, else the ladder's step. */
export function manualStep(): number {
  try {
    const s = localStorage.getItem(STEP_KEY);
    if (s !== null && Number.isInteger(Number(s))) return clampStep(Number(s));
    const lv = Number(localStorage.getItem("legio.level"));
    if (lv >= 1 && lv <= 10) return stepOfLevel(lv);
  } catch {
    /* defaults */
  }
  return ladderState().step;
}
export function setManualStep(n: number) {
  try {
    localStorage.setItem(STEP_KEY, String(clampStep(n)));
    const lv = STEPS[clampStep(n)].level?.level;
    if (lv) localStorage.setItem("legio.level", String(lv));
  } catch {
    /* this visit only */
  }
  notifyProgress();
}

export type LadderMove = { from: number; to: number; unlocked: boolean; streak: number; need: number; result: "win" | "loss" | "draw" };

/** Records one finished game against the ladder's opponent and moves the ladder. */
export function recordLadder(result: "win" | "loss" | "draw"): LadderMove {
  const s = ladderState();
  const from = s.step;
  const need = from >= TWO_WINS_FROM ? 2 : 1;
  let to = from;
  let streak = 0;
  if (result === "win") {
    streak = s.streak + 1;
    if (from < TOP && streak >= need) {
      to = from + 1;
      streak = 0;
    }
  } else if (result === "loss") to = Math.max(0, from - 1);
  const best = Math.max(s.best, to);
  save({ step: to, best, streak, at: Date.now() });
  return { from, to, unlocked: to > s.best, streak, need, result };
}

/** The words for a ladder move: the toast (moving up) and the line under the result. */
export function ladderWords(m: LadderMove): { toast: string | null; line: string } {
  const a = STEPS[m.from].name;
  const b = STEPS[m.to].name;
  if (m.to > m.from) {
    const toast = m.unlocked ? `${a} defeated — ${b} unlocked` : `${a} defeated — next: ${b}`;
    return { toast, line: `Next opponent: ${b}.` };
  }
  if (m.result === "win" && m.from === TOP) return { toast: `${a} defeated — the top of the ladder`, line: "You beat the strongest level. Play it again any time." };
  if (m.result === "win") return { toast: null, line: `One win against ${a}. Win once more in a row to move up.` };
  if (m.to < m.from) return { toast: null, line: `Next opponent: ${b}. Win to climb back to ${a}.` };
  return { toast: null, line: m.result === "draw" ? `A draw: you face ${a} again.` : `Next opponent: ${a} again.` };
}

/** Re-renders on ladder changes (and any other progress change, e.g. a cloud merge). */
export function useLadder() {
  const state = useSyncExternalStore(subscribeProgress, ladderState);
  const on = useSyncExternalStore(subscribeProgress, ladderOn);
  const manual = useSyncExternalStore(subscribeProgress, manualStep);
  return { state, on, manual };
}
