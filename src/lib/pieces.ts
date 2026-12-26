// Piece sets: "legion" (Fable's P2 Legion set, K3 laurel king, default) and "classic" (cburnett).
import { useSyncExternalStore } from "react";

export type PieceSet = "legion" | "classic";
export const PIECE_SETS: { id: PieceSet; label: string; note: string }[] = [
  { id: "legion", label: "Legion", note: "Polished metal, laurel king (default)" },
  { id: "classic", label: "Classic", note: "cburnett, the familiar flat set" },
];

const KEY = "legio.pieces";
const listeners = new Set<() => void>();
let current: PieceSet = localStorage.getItem(KEY) === "classic" ? "classic" : "legion";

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
