// "Animated banners" (Derviş: "dalgalansın"): the Vexilla banners wave gently. On by default, stored on this device.
// The CSS runs only under html[data-wave] and prefers-reduced-motion: no-preference; it pauses while the tab is
// hidden (html[data-hidden]) and, per banner, while the banner is off screen (src/components/Vexillum.tsx).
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
