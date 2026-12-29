// How a move is made on the play boards (CC / Derviş, 28 Dec 2026): tap a piece then a square, drag the piece, or
// both (default). Saved on this device. The keyboard path (Tab + Enter on the squares) always works.
import { useSyncExternalStore } from "react";

export type MoveBy = "tap" | "drag" | "both";
export const MOVE_BY: { id: MoveBy; label: string }[] = [
  { id: "tap", label: "Tap" },
  { id: "drag", label: "Drag" },
  { id: "both", label: "Both" },
];

const KEY = "legio.moveBy";
const listeners = new Set<() => void>();
const saved = localStorage.getItem(KEY);
let current: MoveBy = saved === "tap" || saved === "drag" ? saved : "both";

export const moveBy = () => current;
export function setMoveBy(m: MoveBy) {
  current = m;
  localStorage.setItem(KEY, m);
  for (const l of listeners) l();
}
export function useMoveBy(): MoveBy {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => current,
  );
}
