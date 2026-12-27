// Piece sets: "legion" (Fable's P2 Legion set, K3 laurel king, default), "vexilla" (the Legion pieces recoloured
// in the army colours: White red-gold enamel, Black blue-silver; scripts/pieces-vexilla.mjs) and "classic" (cburnett).
import { useSyncExternalStore } from "react";

export type PieceSet = "legion" | "vexilla" | "classic";
export const PIECE_SETS: { id: PieceSet; label: string; note: string }[] = [
  { id: "legion", label: "Legion", note: "Polished metal, laurel king (default)" },
  { id: "vexilla", label: "Vexilla", note: "Legion in the army colours: red-gold and blue-silver" },
  { id: "classic", label: "Classic", note: "cburnett, the familiar flat set" },
];

const KEY = "legio.pieces";
const listeners = new Set<() => void>();
const saved = localStorage.getItem(KEY);
let current: PieceSet = saved === "classic" || saved === "vexilla" ? saved : "legion";

export const pieceSet = () => current;
export function setPieceSet(s: PieceSet) {
  current = s;
  localStorage.setItem(KEY, s);
  for (const l of listeners) l();
}
export function usePieceSet(): PieceSet {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => current,
  );
}

/** URL of a piece image, e.g. pieceUrl("wK"). */
export const pieceUrl = (code: string, set: PieceSet = current) => `/pieces/${set}/${code}.svg`;
