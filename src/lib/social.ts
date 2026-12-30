// Friends, presence and invites in the app (docs/SOCIAL_PLAN.md). Signed-in adults with a username keep one
// WebSocket to the presence hub while the app is visible: friends see a green dot, invites arrive as a
// banner. The socket pings every 50 s (answered without waking the server) and closes after 60 s hidden.
import { useSyncExternalStore } from "react";
import { apiCall, idToken } from "./cloud";
import { dailyNudge } from "./daily";

import type { Titled } from "../components/NameTitle";

/** Friends (and your own line) carry the titles next to the name; open requests and blocked players don't. */
export type Friend = { username: string; code: string; online?: boolean; declined?: boolean; declinedAt?: number | null } & Titled;
export type FriendsData = { me: Friend; friends: Friend[]; incoming: Friend[]; outgoing: Friend[]; blocked: Friend[] };
export type BoardRow = { username: string; code: string; me: boolean; xp: number; puzzles: number; wins: number } & Titled;
export type Invite = { id: string; name: string; code: string; until: number; clock?: string | null };

type SocialState = {
  online: string[];
  invite: Invite | null;
  /** Bumped when the friends list should be fetched again (a request, a new friend, a block). */
  version: number;
  /** A short message for the screen ("Mara declined the invite"). */
  note: string;
  /** The presence socket is connected and signed in (the drawer's green dot). */
  connected: boolean;
  /** The live invite you sent (its room waits for the friend): answered = declined, or nothing until it expires. */
  sent: { id: string; name: string; room: string; until: number; declined?: boolean } | null;
};
let state: SocialState = { online: [], invite: null, version: 0, note: "", connected: false, sent: null };
const listeners = new Set<() => void>();
const set = (s: Partial<SocialState>) => {
  state = { ...state, ...s };
  listeners.forEach((f) => f());
};
export const useSocial = () =>
  useSyncExternalStore(
    (f) => {
      listeners.add(f);
      return () => listeners.delete(f);
    },
    () => state,
  );
export const clearNote = () => set({ note: "" });

let ws: WebSocket | null = null;
let want = false;
let ping: ReturnType<typeof setInterval> | undefined;
let retry: ReturnType<typeof setTimeout> | undefined;
let hidden: ReturnType<typeof setTimeout> | undefined;
let tries = 0;

function open() {
  if (!want || ws || document.visibilityState === "hidden") return;
  const proto = location.protocol === "https:" ? "wss" : "ws";
  const sock = new WebSocket(`${proto}://${location.host}/api/social/ws`);
  ws = sock;
  sock.onopen = async () => {
    tries = 0;
    const token = await idToken().catch(() => null);
    if (!token) return sock.close();
    sock.send(JSON.stringify({ t: "hello", token }));
    clearInterval(ping);
    ping = setInterval(() => sock.readyState === 1 && sock.send("ping"), 50_000);
  };
  sock.onmessage = (e) => {
    if (e.data === "pong") return;
    let m: { t?: string; codes?: string[]; code?: string; on?: boolean; id?: string; name?: string; ttl?: number; accept?: boolean; days?: number };
    try {
      m = JSON.parse(String(e.data));
    } catch {
      return;
    }
    if (m.t === "online") set({ online: m.codes ?? [], version: state.version + 1, connected: true });
    else if (m.t === "friends-changed") set({ online: m.codes ?? [], version: state.version + 1 });
    else if (m.t === "presence" && m.code) set({ online: m.on ? [...new Set([...state.online, m.code])] : state.online.filter((c) => c !== m.code) });
    else if (m.t === "request") set({ version: state.version + 1, note: `${m.name} sent you a friend request.` });
    else if (m.t === "invite" && m.id) set({ invite: { id: m.id, name: String(m.name), code: String(m.code), until: Date.now() + (m.ttl ?? 120_000), clock: (m as { clock?: string | null }).clock ?? null } });
    else if (m.t === "invite-answer")
      set({
        note: m.accept ? `${m.name} accepted. The game is starting.` : `${m.name} declined your invite.`,
        sent: state.sent && state.sent.id === m.id ? (m.accept ? null : { ...state.sent, declined: true }) : state.sent,
      });
    else if (m.t === "request-declined") set({ version: state.version + 1, note: `${m.name} declined your friend request.` });
    else if (m.t === "daily" || m.t === "daily-invite") dailyNudge(m as { t: string; id?: string; name?: string; days?: number });
    else if (m.t === "denied") want = false;
  };
  sock.onclose = () => {
    clearInterval(ping);
    if (state.connected) set({ connected: false });
    if (ws === sock) ws = null;
    if (!want) return;
    tries++;
    clearTimeout(retry);
    retry = setTimeout(open, Math.min(30_000, 1000 * 2 ** Math.min(tries, 5)));
  };
}

function onVisibility() {
  clearTimeout(hidden);
  if (document.visibilityState === "hidden") hidden = setTimeout(() => ws?.close(), 60_000);
  else open();
}

/** Starts (or stops) the presence socket. Call with true once the player has a username. */
export function presence(on: boolean) {
  if (on === want) return;
  want = on;
  if (on) {
    document.addEventListener("visibilitychange", onVisibility);
    open();
  } else {
    document.removeEventListener("visibilitychange", onVisibility);
    clearTimeout(retry);
    ws?.close();
    ws = null;
    set({ online: [], invite: null, connected: false });
  }
}

export const dismissInvite = () => set({ invite: null });
/** A live invite went out: its room's waiting screen follows the answer (src/components/Online.tsx). */
export const markSent = (s: { id: string; name: string; room: string; ttl?: number }) => set({ sent: { id: s.id, name: s.name, room: s.room, until: Date.now() + (s.ttl ?? 120_000) } });
export const clearSent = () => set({ sent: null });
/** A short line for the app-wide toast ("Nana_K declined your Daily game."). */
export const showNote = (note: string) => set({ note });

type R<T> = Promise<{ ok: boolean; status: number; data: T & { error?: string } }>;
export const getFriends = () => apiCall<FriendsData>("social/friends") as R<FriendsData>;
export const getBoard = () => apiCall<{ week: string; ends: string; rows: BoardRow[] }>("social/board") as R<{ week: string; ends: string; rows: BoardRow[] }>;
export const setUsername = (name: string) => apiCall<{ username: string; friendCode: string }>("social/username", "POST", { name }) as R<{ username: string; friendCode: string }>;
export const sendRequest = (code: string) => apiCall<{ sent?: boolean; friends?: boolean; username?: string }>("social/request", "POST", { code }) as R<{ sent?: boolean; friends?: boolean; username?: string }>;
export const respond = (code: string, accept: boolean) => apiCall("social/respond", "POST", { code, accept }) as R<object>;
export const friendAction = (what: "remove" | "block" | "unblock", code: string) => apiCall(`social/${what}`, "POST", { code }) as R<object>;
export const report = (code: string, reason: string, note: string) => apiCall("social/report", "POST", { code, reason, note }) as R<object>;
export const invite = (code: string, clock?: string) =>
  apiCall<{ id: string; room: string; secret: string; seat: "w" | "b"; offline?: boolean; to?: string }>("social/invite", "POST", { code, ...(clock && clock !== "none" ? { clock } : {}) }) as R<{
    id: string;
    room: string;
    secret: string;
    seat: "w" | "b";
    offline?: boolean;
    to?: string;
  }>;
export const answerInvite = (id: string, accept: boolean) => apiCall<{ room?: string }>("social/invite/answer", "POST", { id, accept }) as R<{ room?: string }>;

export type GlobalRow = { username: string; ref: string; value: number; games: number; opponents: number; rating?: number; provisional?: boolean; delta?: number } & Titled;
export type GlobalBoard = {
  board: "week" | "all";
  week: string;
  ends: string;
  rules: { minOpponents: number; minGames?: number; minPlies: number };
  rows: GlobalRow[];
  me: { shown: boolean; ref: string | null; value: number; games: number; opponents: number; eligible: boolean; rank: number | null; guest?: boolean; rating?: number; provisional?: boolean };
};
export const getGlobal = (board: "week" | "all") => apiCall<GlobalBoard>(`social/global?board=${board}`) as R<GlobalBoard>;
export const setGlobalShown = (on: boolean) => apiCall<{ shown: boolean }>("social/global/optin", "POST", { on }) as R<{ shown: boolean }>;
export const reportRow = (ref: string, reason: string, note: string) => apiCall("social/report", "POST", { ref, reason, note }) as R<object>;

/** "LEGIO-7KQ2" → the link a friend opens. */
export const friendLink = (code: string) => `${location.origin}/?friend=${code}`;
/** A friend code from what was typed or pasted: "legio-7kq2", "LEGIO7KQ2" or a whole ?friend= link. */
export function codeFrom(text: string): string {
  const m = /LEGIO-?([A-Z2-9]{4,6})/i.exec(text.trim());
  return m ? `LEGIO-${m[1].toUpperCase()}` : text.trim().toUpperCase();
}

/** Format check while typing (the server is the judge). */
export const NAME_RE = /^[A-Za-z0-9_]{3,20}$/;
