// "New version available" (Derviş, 28 Dec 2026: the phone kept showing the old build). The service worker of a new
// release installs and waits; the app checks for one on start and whenever it comes back to the screen (at most
// every 30 min, so an iOS home-screen app resumed from memory still finds it), shows a toast, and only on a tap
// tells the waiting worker to take over, then reloads. The Play game is saved, so the reload loses nothing.
import { useSyncExternalStore } from "react";

/** 30 min between checks (a test can shorten it for one tab: sessionStorage legio.updateEvery, in ms). */
const CHECK_EVERY = Number(sessionStorage.getItem("legio.updateEvery")) || 30 * 60 * 1000;
let waiting: ServiceWorker | null = null;
let reg: ServiceWorkerRegistration | null = null;
let lastCheck = 0;
let reloading = false;
const listeners = new Set<() => void>();
const set = (w: ServiceWorker | null) => {
  waiting = w;
  listeners.forEach((l) => l());
};
export const useUpdate = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => waiting,
  );

/** Asks the browser for a newer sw.js (throttled unless forced). */
export function checkForUpdate(force = false) {
  if (!reg || (!force && Date.now() - lastCheck < CHECK_EVERY)) return;
  lastCheck = Date.now();
  reg.update().catch(() => undefined);
}

function watch(r: ServiceWorkerRegistration) {
  reg = r;
  // a worker already waiting (installed while this page was away)
  if (r.waiting && navigator.serviceWorker.controller) set(r.waiting);
  r.addEventListener("updatefound", () => {
    const w = r.installing;
    if (!w) return;
    w.addEventListener("statechange", () => {
      // only an update: the very first install has no page to replace
      if (w.state === "installed" && navigator.serviceWorker.controller) set(w);
    });
  });
}

/** The tap on Reload: the waiting worker takes over, then the page reloads once. */
export function applyUpdate() {
  if (!waiting) return window.location.reload();
  reloading = true;
  waiting.postMessage({ type: "skip-waiting" });
  // if the worker is gone or slow, reload anyway
  setTimeout(() => window.location.reload(), 3000);
}

export function startUpdates() {
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (reloading) window.location.reload();
  });
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("/sw.js", { updateViaCache: "none" })
      .then((r) => {
        watch(r);
        lastCheck = Date.now(); // register() just checked
      })
      .catch(() => undefined);
  });
  const back = () => document.visibilityState === "visible" && checkForUpdate();
  document.addEventListener("visibilitychange", back);
  window.addEventListener("focus", back);
  window.addEventListener("pageshow", back);
}
