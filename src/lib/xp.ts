// XP and Roman ranks (docs/design/PUZZLES_RANKS.md §3). Local only: legio.xp, legio.xpLog.
import { useSyncExternalStore } from "react";

export const RANKS = [
  { name: "Tiro", xp: 0, note: "recruit" },
  { name: "Miles", xp: 100, note: "soldier" },
  { name: "Immunis", xp: 300, note: "skilled soldier" },
  { name: "Tesserarius", xp: 700, note: "watch officer" },
  { name: "Optio", xp: 1300, note: "second in command" },
  { name: "Signifer", xp: 2200, note: "standard-bearer" },
  { name: "Centurio", xp: 3500, note: "centurion" },
  { name: "Primus Pilus", xp: 5500, note: "first centurion" },
  { name: "Tribunus", xp: 8500, note: "tribune" },
  { name: "Legatus", xp: 13000, note: "legion commander" },
] as const;

export type XpEvent = { t: string; xp: number; at: number };

const KEY = "legio.xp";
const LOG = "legio.xpLog";
const DAYCAP = "legio.xpDay";

const listeners = new Set<() => void>();
const emit = () => listeners.forEach((f) => f());
const subscribe = (f: () => void) => {
  listeners.add(f);
  return () => listeners.delete(f);
};

export function xpTotal(): number {
  const n = Number(localStorage.getItem(KEY));
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
}

export function xpLog(): XpEvent[] {
  try {
    const v = JSON.parse(localStorage.getItem(LOG) ?? "[]");
    return Array.isArray(v) ? v.filter((e) => e && typeof e.t === "string" && typeof e.xp === "number") : [];
  } catch {
    return [];
  }
}

/** Index into RANKS for an XP total. */
export const rankIndex = (xp: number) => {
  let i = 0;
  for (let n = 0; n < RANKS.length; n++) if (xp >= RANKS[n].xp) i = n;
  return i;
};

/** Progress within the current rank: 0..1, and the XP still needed (null at Legatus). */
export function rankProgress(xp: number) {
  const i = rankIndex(xp);
  const floor = RANKS[i].xp;
  const next = RANKS[i + 1];
  if (!next) return { i, p: 1, left: null as number | null, next: null as string | null };
  return { i, p: (xp - floor) / (next.xp - floor), left: next.xp - xp, next: next.name as string };
}

/** Told about each award (the "+N XP" toast). */
const awardListeners = new Set<(t: string, xp: number) => void>();
export function onAward(f: (t: string, xp: number) => void) {
  awardListeners.add(f);
  return () => {
    awardListeners.delete(f);
  };
}

/** A promotion waiting to be shown (set by award, cleared by the modal). */
let promoted: number | null = null;
export const pendingPromotion = () => promoted;
export function clearPromotion() {
  promoted = null;
  emit();
}

/**
 * Adds XP for one event. The rank is compared before and after this event only, so reopening a
 * screen can never trigger a second promotion.
 */
export function award(t: string, xp: number) {
  if (!(xp > 0)) return;
  const before = xpTotal();
  const after = before + Math.round(xp);
  localStorage.setItem(KEY, String(after));
  const log = [{ t, xp: Math.round(xp), at: Date.now() }, ...xpLog()].slice(0, 50);
  localStorage.setItem(LOG, JSON.stringify(log));
  if (rankIndex(after) > rankIndex(before)) promoted = rankIndex(after);
  emit();
  awardListeners.forEach((f) => f(t, Math.round(xp)));
}

/** An award that may be earned at most `max` times per local day (e.g. battles watched: 5). */
export function awardCapped(kind: string, t: string, xp: number, max: number) {
  const day = localDay();
  let rec: Record<string, number> = {};
  try {
    const v = JSON.parse(localStorage.getItem(DAYCAP) ?? "{}");
    if (v && v.day === day && v.counts) rec = v.counts;
  } catch {
    /* fresh day */
  }
  if ((rec[kind] ?? 0) >= max) return false;
  rec[kind] = (rec[kind] ?? 0) + 1;
  localStorage.setItem(DAYCAP, JSON.stringify({ day, counts: rec }));
  award(t, xp);
  return true;
}

/** Local calendar day as YYYY-MM-DD. */
export function localDay(d = new Date()) {
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

/** Re-render on any XP change. */
export function useXp() {
  const xp = useSyncExternalStore(subscribe, xpTotal);
  const promo = useSyncExternalStore(subscribe, pendingPromotion);
  return { xp, promo };
}

/** Other stores (lamps, stitches, backup) call this so XP-aware screens refresh too. */
export const notifyProgress = emit;
export const subscribeProgress = subscribe;

export const rankImg = (i: number) => `/game/rank-${i + 1}.webp`;
