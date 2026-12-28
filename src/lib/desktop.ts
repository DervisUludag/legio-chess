// The desktop layout (Derviş, 28 Dec 2026): ≥ 1024 px wide, or a tablet in landscape ≥ 900 px. The same query is in
// src/styles/desktop.css; below it the phone layout is untouched.
import { useSyncExternalStore } from "react";

export const DESKTOP_QUERY = "(min-width: 1024px), (min-width: 900px) and (orientation: landscape)";

const mq = () => window.matchMedia(DESKTOP_QUERY);
const subscribe = (cb: () => void) => {
  const m = mq();
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};
export const isDesktop = () => mq().matches;
/** True while the desktop layout is on (follows resizes and rotation). */
export const useDesktop = () => useSyncExternalStore(subscribe, isDesktop, () => false);
