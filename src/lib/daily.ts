// Daily (correspondence) games with friends in the app (CC / Derviş, 28 Dec 2026; server: worker/src/daily.ts).
// One store: the list (games, invites both ways, "your move" count), fetched when Friends, Home or a Daily game
// needs it and again when the presence socket says something changed ({t:"daily"}) or the app comes back to the
// front. An invite that arrives while the app is open shows as a sheet (DailyIncoming).
import { useSyncExternalStore } from "react";
import { apiCall } from "./cloud";
import type { Titled } from "../components/NameTitle";

export type Who = { username: string; code: string } & Titled;
export type DailyGame = {
  id: string;
  you: "w" | "b";
  opp: Who;
  startFen: string;
  moves: string[];
  fen: string;
  turn: "w" | "b";
  days: number;
  deadline: number;
  status: "active" | "over";
  result: { winner: "w" | "b" | null; reason: string } | null;
  drawOffer: "w" | "b" | null;
  updated: number;
  ended: number | null;
  /** rated: counts on the boards (Glicko-2); random: matched by the server (Random Daily opponent) */
  rated?: boolean;
  random?: boolean;
  /** the opponent card: rating ("1500?" while provisional), rated games, joined, guest */
  card?: OppCard;
};
export type OppCard = { rating: number; provisional: boolean; games: number; joined: number; guest: boolean };
export type DailySeek = { days: number; rated: boolean; at: number };
export type DailyInvite = { id: string; from?: Who; to?: Who; days: number; expires: number; rematchOf?: string | null; declined?: boolean; declinedAt?: number | null };
export type DailyData = {
  games: DailyGame[];
  incoming: DailyInvite[];
  outgoing: DailyInvite[];
  yourMove: number;
  /** your own open search for a random opponent (never a count of others) */
  seek?: DailySeek | null;
  /** your last search ran 3 days with nobody: said once on Friends, then dismissed */
  seekEnded?: boolean;
  guest?: boolean;
  /** the Random Daily notice was accepted once (members: on the first search; guests: with the terms) */
  randomOk?: boolean;
  limits: { maxActive: number; maxPendingSent: number; inviteDays: number; keepDays: number; days: number[] };
  push: boolean;
};
export type IncomingNote = { id: string; name: string; days: number; rematch?: boolean };

type State = { data: DailyData | null; failed: boolean; version: number; incoming: IncomingNote | null; askPush: boolean };
let state: State = { data: null, failed: false, version: 0, incoming: null, askPush: false };
const listeners = new Set<() => void>();
const set = (s: Partial<State>) => {
  state = { ...state, ...s };
  listeners.forEach((f) => f());
};
export const useDaily = () =>
  useSyncExternalStore(
    (f) => {
      listeners.add(f);
      return () => listeners.delete(f);
    },
    () => state,
  );

type R<T> = Promise<{ ok: boolean; status: number; data: T & { error?: string; limit?: string; game?: DailyGame } }>;
let inflight: Promise<void> | null = null;
/** Fetches the list (one request at a time). */
export function refreshDaily(): Promise<void> {
  if (inflight) return inflight;
  inflight = (apiCall<DailyData>("daily") as R<DailyData>)
    .then((r) => set(r.ok ? { data: r.data, failed: false } : { failed: true }))
    .catch(() => set({ failed: true }))
    .finally(() => {
      inflight = null;
    });
  return inflight;
}
/** The presence socket's nudges (src/lib/social.ts). */
export function dailyNudge(m: { t: string; id?: string; name?: string; days?: number; declined?: string; rematch?: boolean }) {
  if (m.t === "daily" && m.declined) void import("./social").then((s) => s.showNote(`${m.declined} declined your ${m.rematch ? "Daily rematch" : "Daily game"}.`));
  if (m.t === "daily-invite" && m.id) set({ incoming: { id: m.id, name: String(m.name ?? "A friend"), days: Number(m.days) || 3, rematch: (m as { rematch?: boolean }).rematch === true } });
  set({ version: state.version + 1 });
  void refreshDaily();
}
export const dismissIncoming = () => set({ incoming: null });
/** After a Daily game starts or an invite goes out: our own notification sheet, once (src/lib/push.ts). */
export const askForPush = (on: boolean) => set({ askPush: on });
export const clearDaily = () => set({ data: null, failed: false, incoming: null });

export const dailyInvite = (code: string, days: number, rematchOf?: string) =>
  apiCall<{ id: string; to: string; rematch?: boolean }>("daily/invite", "POST", { code, days, ...(rematchOf ? { rematchOf } : {}) }) as R<{ id: string; to: string; rematch?: boolean }>;
export const answerDaily = (id: string, accept: boolean) => apiCall<{ game?: string; you?: "w" | "b" }>("daily/invite/answer", "POST", { id, accept }) as R<{ game?: string; you?: "w" | "b" }>;
export const cancelDaily = (id: string) => apiCall("daily/invite/cancel", "POST", { id }) as R<object>;
export const dismissDeclined = (id: string) => apiCall("daily/invite/dismiss", "POST", { id }) as R<object>;
/** Random Daily opponent: start a search (matched at once → {game}, else {seek}), or stop it. */
export const seekDaily = (days: number, rated: boolean, accept = false) =>
  apiCall<{ game?: string; seek?: DailySeek | null; needsAccept?: boolean }>("daily/seek", "POST", { days, rated, ...(accept ? { accept: true } : {}) }) as R<{ game?: string; seek?: DailySeek | null; needsAccept?: boolean }>;
export const cancelSeek = () => apiCall<{ seek: null }>("daily/seek/cancel", "POST", {}) as R<{ seek: null }>;
export const blockDaily = (id: string) => apiCall<{ blocked: boolean; game: DailyGame }>(`daily/${id}/block`, "POST", {}) as R<{ blocked: boolean; game: DailyGame }>;
export const reportDaily = (id: string, reason: "name" | "cheating" | "other", note = "") => apiCall<{ reported: boolean }>(`daily/${id}/report`, "POST", { reason, note }) as R<{ reported: boolean }>;
/** "1532" or "1500?" (provisional: the first ~10 rated games). */
export const ratingText = (c: { rating: number; provisional: boolean }) => `${c.rating}${c.provisional ? "?" : ""}`;
export const getDailyGame = (id: string) => apiCall<DailyGame>(`daily/${id}`) as R<DailyGame>;
export const dailyMove = (id: string, uci: string, ply: number) => apiCall<{ game: DailyGame; san: string }>(`daily/${id}/move`, "POST", { uci, ply }) as R<{ game: DailyGame; san: string }>;
export const dailyResign = (id: string) => apiCall<{ game: DailyGame }>(`daily/${id}/resign`, "POST", {}) as R<{ game: DailyGame }>;
export const dailyDraw = (id: string) => apiCall<{ game: DailyGame }>(`daily/${id}/draw`, "POST", {}) as R<{ game: DailyGame }>;
export const dailyDrawAnswer = (id: string, accept: boolean) => apiCall<{ game: DailyGame }>(`daily/${id}/draw-answer`, "POST", { accept }) as R<{ game: DailyGame }>;

/** "2d 4h left", "5h left", "38 min left", "time's up". */
export function leftText(deadline: number, now = Date.now()): string {
  const ms = deadline - now;
  if (ms <= 0) return "time's up";
  const h = Math.floor(ms / 3600_000);
  if (h >= 24) return `${Math.floor(h / 24)}d ${h % 24}h left`;
  if (h >= 1) return `${h}h left`;
  return `${Math.max(1, Math.floor(ms / 60_000))} min left`;
}
/** Under 12 hours on your own move: the red state. */
export const isLate = (g: DailyGame, now = Date.now()) => g.status === "active" && g.turn === g.you && g.deadline - now < 12 * 3600_000;
/** "2 Daily games waiting for your move" (the badges' spoken text). */
export const yourMoveText = (n: number) => `${n} Daily game${n === 1 ? "" : "s"} waiting for your move`;
export const myTurn = (g: DailyGame) => g.status === "active" && g.turn === g.you;
/** Your move first (least time left first), then theirs, then ended games (newest first). */
export function sortGames(list: DailyGame[]): DailyGame[] {
  const rank = (g: DailyGame) => (g.status !== "active" ? 2 : myTurn(g) ? 0 : 1);
  return [...list].sort((a, b) => rank(a) - rank(b) || (rank(a) < 2 ? a.deadline - b.deadline : (b.ended ?? 0) - (a.ended ?? 0)));
}
export const REASON: Record<string, string> = {
  checkmate: "Checkmate",
  resignation: "Resigned",
  agreement: "Draw agreed",
  stalemate: "Draw: stalemate",
  repetition: "Draw: repetition",
  "insufficient material": "Draw: insufficient material",
  "50-move rule": "Draw: 50-move rule",
  "move limit": "Draw: move limit",
  timeout: "Time ran out",
  blocked: "Ended: blocked, doesn't count",
  abandoned: "Ended: the guest left, doesn't count",
};
/** "You won · Checkmate", "Nana_K won · Time ran out", "Draw agreed". */
export function resultText(g: DailyGame): string {
  if (!g.result) return "";
  const why = REASON[g.result.reason] ?? g.result.reason;
  if (!g.result.winner) return why;
  return `${g.result.winner === g.you ? "You won" : `${g.opp.username} won`} · ${why}`;
}
