// Which lessons the viewer has opened (for the Learn progress bar on Home). Local only.
export const LESSONS = [
  { id: "moves", title: "How the pieces move", blurb: "Tap a piece and see every square it reaches.", short: "CAR-01" },
  { id: "castling", title: "Castling", blurb: "The one move with two pieces. Try both sides.", short: "EXP-03" },
  { id: "notation", title: "Chess notation", blurb: "Read moves like Nf3, exd5 and O-O.", short: "CAR-01" },
  { id: "values", title: "Piece values: classic vs Kaufman", blurb: "Why a queen is worth 9, and why 9 vs 9 isn't always equal.", short: "CHS-016" },
  { id: "engine", title: "Stockfish: depth and eval", blurb: "What depth 12 and +2.7 really mean.", short: "EXP-02" },
  { id: "tactics", title: "Tactics: fork, pin, skewer, discovery", blurb: "Five puzzles, checked by Stockfish.", short: "CHS-015" },
] as const;

export type LessonId = (typeof LESSONS)[number]["id"];
export const LESSON_COUNT = LESSONS.length;

const KEY = "legio.lessons";

export function lessonsDone(): LessonId[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((x) => LESSONS.some((l) => l.id === x)) : [];
  } catch {
    return [];
  }
}

export function markLesson(id: LessonId) {
  const done = lessonsDone();
  if (!done.includes(id)) localStorage.setItem(KEY, JSON.stringify([...done, id]));
}

export function nextLesson(): string | null {
  const done = lessonsDone();
  const l = LESSONS.find((x) => !done.includes(x.id));
  return l ? l.title : null;
}
