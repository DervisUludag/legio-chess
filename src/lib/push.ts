// "Your friend moved" notes for Daily games (CC / Derviş, 28 Dec 2026): Web Push straight from our Worker (VAPID,
// worker/src/push.ts), no third-party push service. We ask only after the player starts or accepts their first
// Daily game, with our own sheet first (PushSheet); the browser's prompt comes only after "Turn on notifications".
// iOS: Web Push works only for the app added to the Home Screen.
import { apiCall } from "./cloud";

const ASKED = "legio.pushAsked";
export type PushState = "unsupported" | "ios-install" | "denied" | "on" | "off";

const ios = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const standalone = () => window.matchMedia?.("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;

export async function pushState(): Promise<PushState> {
  if (ios() && !standalone()) return "ios-install";
  if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) return "unsupported";
  if (Notification.permission === "denied") return "denied";
  const reg = await navigator.serviceWorker.getRegistration();
  const sub = await reg?.pushManager.getSubscription();
  return sub && Notification.permission === "granted" ? "on" : "off";
}

/** Shown once: after the first Daily game is started or accepted. */
export const pushAsked = () => localStorage.getItem(ASKED) === "1";
export const markPushAsked = () => localStorage.setItem(ASKED, "1");

const keyBytes = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4)), (c) => c.charCodeAt(0));

/** The browser's prompt, then the subscription goes to our server. */
export async function turnOnPush(): Promise<PushState> {
  markPushAsked();
  if ((await pushState()) === "ios-install") return "ios-install";
  const perm = await Notification.requestPermission();
  if (perm !== "granted") return perm === "denied" ? "denied" : "off";
  const key = await apiCall<{ key: string | null }>("daily/vapid");
  if (!key.ok || !key.data.key) return "unsupported";
  const reg = await navigator.serviceWorker.ready;
  const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(key.data.key) }));
  const j = sub.toJSON() as { endpoint: string; keys: { p256dh: string; auth: string } };
  const r = await apiCall("daily/push", "POST", { endpoint: j.endpoint, keys: j.keys });
  return r.ok ? "on" : "off";
}

export async function turnOffPush(): Promise<PushState> {
  const reg = await navigator.serviceWorker?.getRegistration();
  const sub = await reg?.pushManager.getSubscription();
  if (sub) {
    await apiCall("daily/push/off", "POST", { endpoint: sub.endpoint }).catch(() => undefined);
    await sub.unsubscribe().catch(() => undefined);
  }
  return "off";
}
