// The Play game (vs the computer or a friend on the same device) is kept in localStorage, so it survives tab
// switches, a reload and the PWA being killed (Derviş, 27 Dec 2026). It ends only when the player starts a new game
// (New game, Change settings, Rematch) or confirms leaving it for a new one. Online games live in their room.
import { Chess } from "chess.js";
import { applyUci, endOf } from "./sim";

export const GAME_KEY = "legio.playGame";

export type SavedGame = {
  v: 1;
  /** The position the game started from (army, odds already applied), so later edits in the editor don't change it. */
  startFen: string;
  startFrom: "standard" | "battle";
  nameW: string;
  nameB: string;
  mode: "engine" | "friend";
  side: "w" | "b";
  odds: string;
  exactDepth: number;
  /** The ladder step the opponent was fixed at, at Start. */
  gameStep: number | null;
  ladderGame: boolean;
  uci: string[];
  evals: Record<number, number>;
  outcome: { text: string; winner?: "w" | "b" } | null;
  undos: number;
  /** XP and the ladder were already settled for this game. */
  paid: boolean;
  ladderLine: string;
  hint: [string, string] | null;
  evalText: string;
  flipped: boolean;
};

/** The saved game, or null when there is none or it no longer replays. */
export function loadGame(): SavedGame | null {
  try {
    const g = JSON.parse(localStorage.getItem(GAME_KEY) ?? "null") as SavedGame | null;
    if (!g || g.v !== 1 || typeof g.startFen !== "string" || !Array.isArray(g.uci)) return null;
    const c = new Chess(g.startFen);
    for (const m of g.uci) if (applyUci(c, m) === null) return null;
    return g;
  } catch {
    return null;
  }
}

export const saveGame = (g: SavedGame) => localStorage.setItem(GAME_KEY, JSON.stringify(g));
export const clearGame = () => localStorage.removeItem(GAME_KEY);

/** A game is going on (started, not finished): starting another one asks first. */
export function gameInProgress(): boolean {
  const g = loadGame();
  if (!g || g.outcome) return false;
  const c = new Chess(g.startFen);
  for (const m of g.uci) applyUci(c, m);
  return !endOf(c, g.uci.length);
}
