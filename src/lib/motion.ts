// "Animated banners" (Derviş: "dalgalansın"): the Vexilla banners' cloth waves (wave v2, src/components/ClothLayer.tsx).
// On by default, stored on this device. Reduced motion always means still banners. html[data-wave] / [data-hidden]
// mirror the setting and the tab state for CSS; the cloth itself pauses off screen and while the tab is hidden.
import { useSyncExternalStore } from "react";

const KEY = "legio.wave";
const listeners = new Set<() => void>();

export function waveOn(): boolean {
  try {
    return localStorage.getItem(KEY) !== "0";
  } catch {
    return true;
  }
}

export function applyWave() {
  const html = document.documentElement;
  if (waveOn()) html.dataset.wave = "";
  else delete html.dataset.wave;
}

export function setWave(on: boolean) {
  try {
    localStorage.setItem(KEY, on ? "1" : "0");
  } catch {
    /* this visit only */
  }
  applyWave();
  listeners.forEach((f) => f());
}

/** The VS medallion animates: the "Animated banners & medallion" toggle on and motion allowed (VsMedal.tsx). */
export const vsMotion = () => waveOn() && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export const useWave = () =>
  useSyncExternalStore(
    (f) => {
      listeners.add(f);
      return () => listeners.delete(f);
    },
    waveOn,
  );

/** Call once at start-up: the setting, and a pause while the tab is hidden. */
export function initMotion() {
  applyWave();
  const sync = () => {
    if (document.hidden) document.documentElement.dataset.hidden = "";
    else delete document.documentElement.dataset.hidden;
  };
  document.addEventListener("visibilitychange", sync);
  sync();
}
