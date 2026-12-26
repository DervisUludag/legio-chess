// Learn progress: Signifer's March (docs/design/PUZZLES_RANKS.md §1). Local only.
// A stop is done when its stitches reach the pass mark (real completion, not "opened").
import { award, notifyProgress } from "./xp";

export const LESSONS = [
  { id: "moves", stop: "The March", title: "How the pieces move", task: "Where can each piece land?", pass: 4, max: 5, short: "CAR-01" },
  { id: "castling", stop: "The Camp", title: "Castling", task: "Castle short, long, and spot the blocked side.", pass: 2, max: 3, short: "EXP-03" },
  { id: "notation", stop: "The Signal", title: "Squares and notation", task: "Find the named squares, three in a row.", pass: 2, max: 3, short: "CAR-01" },
  { id: "values", stop: "The Pay", title: "Piece values", task: "Which army has more points?", pass: 2, max: 3, short: "CHS-016" },
  { id: "engine", stop: "The Augur", title: "Reading the engine", task: "Read the evaluation: who is ahead?", pass: 2, max: 3, short: "EXP-02" },
  { id: "tactics", stop: "The Battle", title: "Tactics", task: "Five puzzles, checked by Stockfish.", pass: 3, max: 5, short: "CHS-015" },
] as const;

export type LessonId = (typeof LESSONS)[number]["id"];
export const LESSON_COUNT = LESSONS.length;
export const STITCH_TOTAL = LESSONS.reduce((n, l) => n + l.max, 0); // 22

const SKEY = "legio.stitches";
const PKEY = "legio.puzzles";

type Stitches = Partial<Record<LessonId, string[]>>;

function readStitches(): Stitches {
  try {
    const v = JSON.parse(localStorage.getItem(SKEY) ?? "{}");
    return v && typeof v === "object" && !Array.isArray(v) ? v : {};
  } catch {
    return {};
  }
}

/** Earned stitch ids for one stop. Tactics also counts puzzles solved before stitches existed. */
export function stitchesOf(id: LessonId): string[] {
  const own = readStitches()[id];
  const list = Array.isArray(own) ? own.filter((x) => typeof x === "string") : [];
  if (id === "tactics") for (const p of puzzlesSolved()) if (!list.includes(p)) list.push(p);
  const max = LESSONS.find((l) => l.id === id)!.max;
  return list.slice(0, max);
}

export const stitchCount = () => LESSONS.reduce((n, l) => n + stitchesOf(l.id).length, 0);

/**
 * Records one stitch (an exercise passed). New stitches earn 5 XP; reaching the stop's pass mark
 * for the first time earns +25. Returns true when the stitch is new.
 */
export function earnStitch(id: LessonId, item: string): boolean {
  const lesson = LESSONS.find((l) => l.id === id)!;
  const have = stitchesOf(id);
  if (have.includes(item) || have.length >= lesson.max) return false;
  const all = readStitches();
  all[id] = [...have, item];
  localStorage.setItem(SKEY, JSON.stringify(all));
  award(`Stitch · ${lesson.stop}`, 5);
  if (have.length + 1 === lesson.pass) award(`Stop done · ${lesson.stop}`, 25);
  notifyProgress();
  return true;
}

export function puzzlesSolved(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(PKEY) ?? "[]");
    return Array.isArray(v) ? v.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}
export function markPuzzle(id: string) {
  const s = puzzlesSolved();
  if (!s.includes(id)) localStorage.setItem(PKEY, JSON.stringify([...s, id]));
}

export type LessonState = "done" | "current" | "locked";

/** Per stop: done (pass mark reached), current (the first not done) or locked (after it). */
export function marchState(): { id: LessonId; state: LessonState; stitches: number }[] {
  let current = false;
  return LESSONS.map((l) => {
    const n = stitchesOf(l.id).length;
    if (n >= l.pass) return { id: l.id, state: "done" as const, stitches: n };
    if (!current) {
      current = true;
      return { id: l.id, state: "current" as const, stitches: n };
    }
    return { id: l.id, state: "locked" as const, stitches: n };
  });
}
