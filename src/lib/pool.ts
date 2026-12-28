// The rated puzzle pool (docs/PUZZLE_POOL_PLAN.md): a curated Lichess subset (CC0) in public/puzzles/v1/, built by
// scripts/pool-build.mjs. Nothing loads until the training is opened: index.json first (counts per band and pack),
// then only the band the player needs. The player's rating, the puzzles already rated and the last results are
// stored on this device (legio.puzzleRating, synced with the cloud save).
import { useSyncExternalStore } from "react";
import { Chess } from "chess.js";
import { RD_START, START, update, type Rating, type Score } from "./puzzleRating";
import { awardCapped, subscribeProgress } from "./xp";
import { XP_RULES } from "./xpRules";

export const POOL_BASE = "/puzzles/v1/";
/** [id, fen before the opponent's move, uci moves (the first is the opponent's), rating, pack] */
export type PoolRow = [string, string, string, number, number];
export type PoolIndex = {
  version: number;
  source: string;
  sourceDate: string;
  packs: { id: string; name: string }[];
  bands: { n: number; name: string; min: number; max: number | null; count: number; perPack: Record<string, number> }[];
  total: number;
};
export type PoolPuzzle = {
  id: string;
  rating: number;
  pack: number;
  /** The position the player sees (after the opponent's move). */
  fen: string;
  /** The opponent's move that led here (shown as the last move). */
  lead: string;
  /** The player's moves and the replies in between, from `fen`. */
  line: string[];
  mateIn1: boolean;
};

let indexP: Promise<PoolIndex> | null = null;
const bandP = new Map<number, Promise<PoolRow[]>>();
/** For tests: how many band files this page has fetched. */
export const fetchedBands = () => [...bandP.keys()];

export function loadIndex(): Promise<PoolIndex> {
  indexP ??= fetch(`${POOL_BASE}index.json`).then((r) => {
    if (!r.ok) throw new Error(`pool index ${r.status}`);
    return r.json() as Promise<PoolIndex>;
  });
  return indexP;
}
export function loadBand(n: number): Promise<PoolRow[]> {
  let p = bandP.get(n);
  if (!p) {
    p = fetch(`${POOL_BASE}band-${n}.json`).then((r) => {
      if (!r.ok) throw new Error(`pool band ${n} ${r.status}`);
      return r.json() as Promise<PoolRow[]>;
    });
    bandP.set(n, p);
  }
  return p;
}

/** The band a rating falls in. */
export const bandFor = (ix: PoolIndex, rating: number) => ix.bands.find((b) => rating >= b.min && (b.max === null || rating <= b.max)) ?? (rating < ix.bands[0].min ? ix.bands[0] : ix.bands[ix.bands.length - 1]);

export function toPuzzle(row: PoolRow): PoolPuzzle {
  const [id, fen, moves, rating, pack] = row;
  const m = moves.split(" ");
  const c = new Chess(fen);
  c.move({ from: m[0].slice(0, 2), to: m[0].slice(2, 4), promotion: m[0][4] });
  return { id, rating, pack, fen: c.fen(), lead: m[0], line: m.slice(1), mateIn1: m.length === 2 };
}

// ---- the player's state

const KEY = "legio.puzzleRating";
export type Training = Rating & { /** puzzle ids already rated */ seen: string[]; /** last 30 scores, oldest first */ last: Score[]; n: number };
const fresh = (): Training => ({ r: START, rd: RD_START, at: Date.now(), seen: [], last: [], n: 0 });

function read(): Training {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (!v || typeof v.r !== "number") return fresh();
    return { r: v.r, rd: Number(v.rd) || RD_START, at: Number(v.at) || Date.now(), seen: Array.isArray(v.seen) ? v.seen : [], last: Array.isArray(v.last) ? v.last : [], n: Number(v.n) || 0 };
  } catch {
    return fresh();
  }
}
let state = read();
const listeners = new Set<() => void>();
export const useTraining = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
  );
/** Another tab, a backup code or the cloud save changed it. */
export function reloadTraining() {
  const next = read();
  if (JSON.stringify(next) === JSON.stringify(state)) return;
  state = next;
  listeners.forEach((l) => l());
}
subscribeProgress(reloadTraining);

/**
 * Records the first attempt at a pool puzzle: updates the rating (once per puzzle) and pays 5 XP for a solve
 * (with or without a hint), at most 3 a day (15 XP). Returns the new state.
 */
export function recordAttempt(p: Pick<PoolPuzzle, "id" | "rating">, s: Score): Training {
  if (state.seen.includes(p.id)) return state;
  const r = update(state, p.rating, s);
  state = { ...r, seen: [...state.seen, p.id].slice(-5000), last: [...state.last, s].slice(-30), n: state.n + 1 };
  localStorage.setItem(KEY, JSON.stringify(state));
  if (s > 0) awardCapped("pool", "Training puzzle", XP_RULES.training, XP_RULES.trainingPerDay);
  listeners.forEach((l) => l());
  return state;
}

export { pickNext } from "./puzzleRating";
