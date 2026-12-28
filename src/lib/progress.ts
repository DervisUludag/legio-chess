// Learn progress: Signifer's March (docs/design/PUZZLES_RANKS.md §1). Local only.
// A stop is done when its stitches reach the pass mark (real completion, not "opened").
import { award, notifyProgress } from "./xp";
import { XP_RULES } from "./xpRules";

/**
 * The march (docs/MARCH_PLAN.md): five chapters of ten stops, in a fixed order. Stops 1–6 are the original six (same
 * ids and storage, so earlier progress carries over). `ready: false` marks a stop that is planned but not built yet:
 * it shows under fog and stays locked (all 50 are built since 28 Dec 2026). A boss pays its chapter's XP once (5 for the stitch + `bonus`).
 */
export const CHAPTERS = [
  { n: 1, name: "Italia", sub: "The training camp" },
  { n: 2, name: "Gallia", sub: "Caesar's war" },
  { n: 3, name: "Britannia", sub: "Across the sea" },
  { n: 4, name: "Aegyptus", sub: "The Alexandrian war" },
  { n: 5, name: "Germania", sub: "The lost eagles" },
] as const;

type Stop = { id: string; chapter: number; stop: string; title: string; task: string; pass: number; max: number; short?: string; boss?: boolean; bonus?: number; ready?: boolean };

export const LESSONS = [
  { id: "moves", chapter: 1, stop: "The March", title: "How the pieces move", task: "Where can each piece land?", pass: 4, max: 5, short: "CAR-01" },
  { id: "castling", chapter: 1, stop: "The Camp", title: "Castling", task: "Castle short, long, and spot the blocked side.", pass: 2, max: 3, short: "EXP-03" },
  { id: "notation", chapter: 1, stop: "The Signal", title: "Squares and notation", task: "Find the named squares, three in a row.", pass: 2, max: 3, short: "CAR-01" },
  { id: "values", chapter: 1, stop: "The Pay", title: "Piece values", task: "Which army has more points?", pass: 2, max: 3, short: "CHS-016" },
  { id: "engine", chapter: 1, stop: "The Augur", title: "Reading the engine", task: "Read the evaluation: who is ahead?", pass: 2, max: 3, short: "EXP-02" },
  { id: "tactics", chapter: 1, stop: "The Battle", title: "Tactics", task: "Five puzzles, checked by Stockfish.", pass: 3, max: 5, short: "CHS-015" },
  { id: "forum", chapter: 1, stop: "The Forum", title: "Captures and hanging pieces", task: "Take what is free. Leave what is guarded.", pass: 2, max: 3 },
  { id: "gate", chapter: 1, stop: "The Gate", title: "Check and the three ways out", task: "Move, block or capture: pick the escape that keeps you safe.", pass: 2, max: 3 },
  { id: "oath", chapter: 1, stop: "The Oath", title: "Checkmate in one", task: "Three positions, one mating move each.", pass: 2, max: 3 },
  { id: "alps", chapter: 1, stop: "The Alpine Pass", title: "Boss · convert a queen", task: "You have an extra queen. Checkmate the Tiro bot within 40 moves.", pass: 1, max: 1, boss: true, bonus: 95 },
  { id: "rhone", chapter: 2, stop: "The Rhone", title: "Knight forks", task: "The knight jumps where nobody expects. Hit two targets at once.", pass: 2, max: 3 },
  { id: "bibracte", chapter: 2, stop: "Bibracte", title: "Queen and pawn forks", task: "Even a pawn can fork. Three positions.", pass: 2, max: 3 },
  { id: "aedui", chapter: 2, stop: "The Aedui", title: "Absolute pins", task: "Pin a piece to its king and it can't move.", pass: 2, max: 3 },
  { id: "sequani", chapter: 2, stop: "The Sequani", title: "Relative pins", task: "Some pins are only polite requests. Use them, or break them.", pass: 2, max: 3 },
  { id: "belgae", chapter: 2, stop: "The Belgae", title: "Skewers", task: "Check the front piece and take what stands behind it.", pass: 2, max: 3 },
  { id: "veneti", chapter: 2, stop: "The Veneti", title: "Removing the defender", task: "Take the guard, and the gate is open.", pass: 2, max: 3 },
  { id: "rhine-bridge", chapter: 2, stop: "The Rhine Bridge", title: "Counting attackers", task: "Count attackers and defenders, then capture with the right piece.", pass: 2, max: 3 },
  { id: "avaricum", chapter: 2, stop: "Avaricum", title: "Trapped pieces", task: "A piece with no squares left is already lost.", pass: 2, max: 3 },
  { id: "gergovia", chapter: 2, stop: "Gergovia", title: "Mixed drill", task: "Five positions, one tactic each, and no label telling you which.", pass: 3, max: 5 },
  { id: "alesia", chapter: 2, stop: "Alesia", title: "Boss · break the ring", task: "Find the combination, then win the game against the Miles bot within 40 moves.", pass: 1, max: 1, boss: true, bonus: 145 },
  { id: "crossing", chapter: 3, stop: "The Crossing", title: "Forcing moves first", task: "Scan the shore: checks, captures, threats, in that order. Three positions.", pass: 2, max: 3 },
  { id: "cliffs", chapter: 3, stop: "The Cliffs", title: "Discovered attacks", task: "Move one piece and reveal the one behind it.", pass: 2, max: 3 },
  { id: "dubris", chapter: 3, stop: "Dubris", title: "Discovered and double check", task: "Two arrows, one target: against a double check the king must run.", pass: 2, max: 3 },
  { id: "surf", chapter: 3, stop: "The Surf", title: "Back-rank mate", task: "A king behind his own pawns has no exit. The tide comes in along the last rank.", pass: 2, max: 3 },
  { id: "fog", chapter: 3, stop: "The Fog", title: "Smothered mate", task: "The king is boxed in by his own men. One knight finds the gap.", pass: 2, max: 3 },
  { id: "shore-road", chapter: 3, stop: "The Shore Road", title: "Ladder mate", task: "Two rooks against a lone king: walk him to the edge and mate the Tiro bot within 12 moves.", pass: 1, max: 1 },
  { id: "cassivellaunus", chapter: 3, stop: "Cassivellaunus", title: "Mating nets", task: "Anastasia's mate and the Arabian mate: the traps that work even in a forest.", pass: 2, max: 3 },
  { id: "chariots", chapter: 3, stop: "The Chariots", title: "Queen mates", task: "The queen mates right next to the king when another piece guards her.", pass: 2, max: 3 },
  { id: "ford", chapter: 3, stop: "The Ford", title: "Mate in 2 drill", task: "Five positions. Two moves, and the second one is mate.", pass: 3, max: 5 },
  { id: "thames", chapter: 3, stop: "The Thames", title: "Boss · two checks at once", task: "Réti–Tartakower, Vienna 1910. Give up the queen, then mate with a double check: mate in three.", pass: 1, max: 1, boss: true, bonus: 195 },
  { id: "harbour", chapter: 4, stop: "The Harbour", title: "Defence", task: "Before any attack, ask what the other side threatens. Then find the only move.", pass: 2, max: 3 },
  { id: "palace", chapter: 4, stop: "The Palace", title: "The in-between move", task: "Nobody answers the question you asked. They answer a better one first.", pass: 2, max: 3 },
  { id: "canal", chapter: 4, stop: "The Canal", title: "Deflection", task: "Pull the defender away, and the water goes where you want it.", pass: 2, max: 3 },
  { id: "library", chapter: 4, stop: "The Library", title: "Decoy", task: "Invite a piece to a square, then close the door.", pass: 2, max: 3 },
  { id: "causeway", chapter: 4, stop: "The Causeway", title: "Clearance and interference", task: "Clear your own piece out of the road, or block the enemy's.", pass: 2, max: 3 },
  { id: "granary", chapter: 4, stop: "The Granary", title: "The overloaded defender", task: "One guard, two granaries. Make him choose, and take the one he leaves.", pass: 2, max: 3 },
  { id: "greek-gift", chapter: 4, stop: "The Greek Gift", title: "The bishop sacrifice on h7", task: "Beware Greeks bearing gifts, and bishops on h7. Three games where the gift works.", pass: 2, max: 3 },
  { id: "siege-lines", chapter: 4, stop: "The Siege Lines", title: "Saving a lost game", task: "You are lost. Find the move that holds the draw: a perpetual check or a stalemate.", pass: 2, max: 3 },
  { id: "nile", chapter: 4, stop: "The Nile", title: "Mixed drill", task: "Five positions: some ask you to attack, some to survive.", pass: 3, max: 5 },
  { id: "pharos", chapter: 4, stop: "The Pharos", title: "Boss · the Immortal Game", task: "Anderssen–Kieseritzky, London 1851. Down two rooks and a bishop: mate in three.", pass: 1, max: 1, boss: true, bonus: 245 },
  { id: "rhine", chapter: 5, stop: "The Rhine", title: "King and queen mate", task: "The simplest mate you must never miss: queen and king against a lone king. Mate the Tiro bot within 10 moves.", pass: 1, max: 1 },
  { id: "vetera", chapter: 5, stop: "Castra Vetera", title: "King and rook mate", task: "Build a box with the rook and shrink it one row at a time. Mate the Tiro bot within 16 moves.", pass: 1, max: 1 },
  { id: "square", chapter: 5, stop: "The Square", title: "Pawn races", task: "Draw the pawn's square: can the king catch it? Three positions.", pass: 2, max: 3 },
  { id: "clearing", chapter: 5, stop: "The Clearing", title: "The opposition", task: "Kings face to face, one square apart: whoever has to step aside loses the path.", pass: 2, max: 3 },
  { id: "ems", chapter: 5, stop: "The Ford of the Ems", title: "Key squares", task: "Lead the pawn across with your king in front. Queen it against the Tiro bot within 20 moves.", pass: 1, max: 1 },
  { id: "watchtower", chapter: 5, stop: "The Watchtower", title: "Rook endings", task: "From the watchtower the rook sees the whole file. Three rook endings.", pass: 2, max: 3 },
  { id: "philidor", chapter: 5, stop: "Philidor's Line", title: "Holding the draw", task: "Philidor's line (1777): keep the rook on your third rank. Hold 20 moves against Stockfish.", pass: 1, max: 1 },
  { id: "breakthrough", chapter: 5, stop: "The Breakthrough", title: "Pawn endings", task: "Pawns frozen against pawns: one sacrifice, and one of yours runs free.", pass: 2, max: 3 },
  { id: "weser", chapter: 5, stop: "The Weser", title: "Converting an extra piece", task: "A knight up. Trade, push the pawns, and mate Stockfish (level 3) within 80 moves.", pass: 1, max: 1 },
  { id: "eagles", chapter: 5, stop: "The Eagles", title: "Boss · the Lucena position", task: "Salvio, 1634: build the bridge with your rook and queen the pawn against full-strength Stockfish.", pass: 1, max: 1, boss: true, bonus: 295 },
] as const satisfies readonly Stop[];

export type LessonId = (typeof LESSONS)[number]["id"];
export type Lesson = (typeof LESSONS)[number] & Stop;
export const LESSON_LIST = LESSONS as readonly Lesson[];
export const LESSON_COUNT = LESSONS.length;
export const isReady = (l: Lesson) => l.ready !== false;
/** Chapter `n`'s stops, in order. */
export const chapterStops = (n: number) => LESSON_LIST.filter((l) => l.chapter === n);
/** Stitches in one chapter (chapter I: 22 for the first six, 32 with stops 7–10). */
export const chapterStitches = (n: number) => chapterStops(n).reduce((t, l) => t + l.max, 0);
export const STITCH_TOTAL = chapterStitches(1);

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
  const max = LESSON_LIST.find((l) => l.id === id)!.max;
  return list.slice(0, max);
}

export const stitchCount = () => LESSON_LIST.reduce((n, l) => n + stitchesOf(l.id as LessonId).length, 0);

/**
 * Records one stitch (an exercise passed). New stitches earn 5 XP; reaching the stop's pass mark
 * for the first time earns +25. Returns true when the stitch is new.
 */
export function earnStitch(id: LessonId, item: string): boolean {
  const lesson = LESSON_LIST.find((l) => l.id === id)!;
  const have = stitchesOf(id);
  if (have.includes(item) || have.length >= lesson.max) return false;
  const all = readStitches();
  all[id] = [...have, item];
  localStorage.setItem(SKEY, JSON.stringify(all));
  award(`Stitch · ${lesson.stop}`, XP_RULES.stitch);
  if (have.length + 1 === lesson.pass) award(lesson.boss ? `Boss beaten · ${lesson.stop}` : `Stop done · ${lesson.stop}`, lesson.bonus ?? XP_RULES.stopDone);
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

/** Per stop: done (pass mark reached), current (the first not done) or locked (after it, or not built yet). */
export function marchState(): { id: LessonId; state: LessonState; stitches: number }[] {
  let current = false;
  return LESSON_LIST.map((l) => {
    const id = l.id as LessonId;
    const n = stitchesOf(id).length;
    if (n >= l.pass) return { id, state: "done" as const, stitches: n };
    if (!current && isReady(l)) {
      current = true;
      return { id, state: "current" as const, stitches: n };
    }
    current = true;
    return { id, state: "locked" as const, stitches: n };
  });
}

/** A chapter is open once the previous chapter's boss is beaten (chapter I always). */
export function chapterOpen(n: number): boolean {
  if (n <= 1) return true;
  const boss = chapterStops(n - 1).find((l) => l.boss);
  return Boolean(boss && stitchesOf(boss.id as LessonId).length >= boss.pass);
}

// Boss tries: three a day (local day), then come back tomorrow. Replays after a pass are free.
const TKEY = "legio.bossTries";
export const BOSS_TRIES = 3;
export function bossTriesLeft(id: LessonId, day = new Date().toDateString()): number {
  try {
    const v = JSON.parse(localStorage.getItem(TKEY) ?? "{}");
    return v.day === day ? Math.max(0, BOSS_TRIES - (Number(v[id]) || 0)) : BOSS_TRIES;
  } catch {
    return BOSS_TRIES;
  }
}
export function spendBossTry(id: LessonId, day = new Date().toDateString()) {
  let v: Record<string, unknown> = {};
  try {
    v = JSON.parse(localStorage.getItem(TKEY) ?? "{}");
  } catch {
    /* broken: start over */
  }
  if (v.day !== day) v = { day };
  v[id] = (Number(v[id]) || 0) + 1;
  localStorage.setItem(TKEY, JSON.stringify(v));
}

/** The March's last reward (docs/MARCH_PLAN.md, chapter V): the Eagles beaten makes you an Aquilifer, the eagle-bearer.
 * Derived from the stitches, so the cloud save and the backup code carry it. */
export const AQUILIFER = "Aquilifer";
export const isAquilifer = () => stitchesOf("eagles").length > 0;
