// Fight settings: number of games, engine strength (or an exact depth) and watch speed.
// One store for the editor's settings row and the battle screen, saved on this device. The watch speed and
// depth keep their old keys (legio.watch, legio.depth) so earlier choices carry over.
import { useSyncExternalStore } from "react";
import { DEPTHS, SIM_SPEEDS, WATCH_SPEEDS } from "./engine";

export type SpeedId = (typeof SIM_SPEEDS)[number]["id"] | "depth";
export type Fight = { count: number; speed: SpeedId; depth: number; watch: number };

export const GAME_COUNTS = [2, 4, 6, 10, 20] as const;
const KEY = "legio.fight";
const WATCH_KEY = "legio.watch";
const DEPTH_KEY = "legio.depth";

function load(): Fight {
  const read = (k: string) => {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  };
  let saved: Partial<Fight> = {};
  try {
    saved = JSON.parse(read(KEY) ?? "{}") ?? {};
  } catch {
    /* broken value: defaults */
  }
  const speeds: SpeedId[] = [...SIM_SPEEDS.map((s) => s.id), "depth"];
  const watch = Number(read(WATCH_KEY));
  const depth = Number(read(DEPTH_KEY));
  return {
    // the editor's Watch the fight used to start 2 fast games: those stay the defaults
    count: (GAME_COUNTS as readonly number[]).includes(Number(saved.count)) ? Number(saved.count) : 2,
    speed: speeds.includes(saved.speed as SpeedId) ? (saved.speed as SpeedId) : "fast",
    depth: (DEPTHS as readonly number[]).includes(depth) ? depth : 12,
    watch: (WATCH_SPEEDS as readonly number[]).includes(watch) ? watch : 250,
  };
}

let current = load();
const listeners = new Set<() => void>();

export const fightSettings = () => current;
export function setFight(patch: Partial<Fight>) {
  current = { ...current, ...patch };
  try {
    localStorage.setItem(KEY, JSON.stringify({ count: current.count, speed: current.speed }));
    localStorage.setItem(WATCH_KEY, String(current.watch));
    localStorage.setItem(DEPTH_KEY, String(current.depth));
  } catch {
    /* private mode: this visit only */
  }
  for (const l of listeners) l();
}
export function useFight(): Fight {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => current,
  );
}

export const speedLabel = (f: Pick<Fight, "speed" | "depth">) => (f.speed === "depth" ? `depth ${f.depth}` : SIM_SPEEDS.find((x) => x.id === f.speed)!.label.toLowerCase());
/** "2 games · fast · 0.25 s" */
export const fightSummary = (f: Fight) => `${f.count} game${f.count === 1 ? "" : "s"} · ${speedLabel(f)} · ${f.watch / 1000} s`;
