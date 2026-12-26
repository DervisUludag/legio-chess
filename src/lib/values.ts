// Piece values for the army flags, the ruler and the result.
// Classic: 1-3-3-5-9. Kaufman 1999: P 1, N 3¼, B 3¼, R 5, Q 9¾, plus ½ for the bishop pair
// (Larry Kaufman, "The Evaluation of Material Imbalances", Chess Life, March 1999).
// The choice is kept in localStorage and shared by every screen through a tiny store.
import { useSyncExternalStore } from "react";
import { counts, type Board, type Color, type Kind } from "./position";

export type PointsSystem = "classic" | "kaufman";

export const VALUES: Record<PointsSystem, Record<Kind, number>> = {
  classic: { K: 0, Q: 9, R: 5, B: 3, N: 3, P: 1 },
  kaufman: { K: 0, Q: 9.75, R: 5, B: 3.25, N: 3.25, P: 1 },
};
export const BISHOP_PAIR = 0.5;

const KEY = "legio.points";
const listeners = new Set<() => void>();
let current: PointsSystem = localStorage.getItem(KEY) === "kaufman" ? "kaufman" : "classic";

export const pointsSystem = () => current;
export function setPointsSystem(s: PointsSystem) {
  current = s;
  localStorage.setItem(KEY, s);
  for (const l of listeners) l();
}
export function usePointsSystem(): PointsSystem {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => current,
  );
}

/** Value of n pieces of one kind, with the bishop pair bonus folded into the bishops. */
export function stripeValue(k: Kind, n: number, s: PointsSystem = current) {
  return VALUES[s][k] * n + (s === "kaufman" && k === "B" && n >= 2 ? BISHOP_PAIR : 0);
}

export function armyValue(board: Board, side: Color, s: PointsSystem = current) {
  const c = counts(board, side);
  return (["Q", "R", "B", "N", "P"] as Kind[]).reduce((t, k) => t + stripeValue(k, c[k], s), 0);
}

/** 10.25 → "10¼", 9.5 → "9½". */
export function fmtPts(v: number) {
  const whole = Math.floor(v + 1e-9);
  const frac = Math.round((v - whole) * 4);
  return `${whole || frac === 0 ? whole : ""}${["", "¼", "½", "¾"][frac]}`;
}
