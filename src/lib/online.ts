// Two-phone games by link (docs/MULTIPLAYER_PLAN.md). The rooms Worker (worker/) is the referee;
// this file creates rooms, keeps each seat's secret on the device, and holds a reconnecting socket.

import { idToken } from "./cloud";

export type Seat = "w" | "b";
export type Result = { winner: Seat | null; reason: string } | null;
export type RoomState = {
  code: string;
  title: string;
  fen: string;
  moves: string[];
  you: Seat | null;
  online: { w: boolean; b: boolean };
  seats: { w: boolean; b: boolean };
  result: Result;
  drawOffer: Seat | null;
  /** The optional clock: ms left per side as the server sent it, the side running; null = no clock. */
  clock: ClockView | null;
  /** After the end: the seat that offered a rematch. */
  rematch: Seat | null;
};
export type ClockView = { base: number; inc: number; w: number; b: number; running: Seat | null; now: number; got?: number };

/** The clocks a live friend game may have (minutes + increment seconds); "none" = no clock (default). */
export const CLOCK_IDS = ["none", "3+2", "5+0", "10+0", "15+10"] as const;
export type ClockId = (typeof CLOCK_IDS)[number];
const CLOCK_KEY = "legio.clock";
export const savedClock = (): ClockId => {
  const v = localStorage.getItem(CLOCK_KEY) as ClockId | null;
  return v && (CLOCK_IDS as readonly string[]).includes(v) ? v : "none";
};
export const saveClock = (c: ClockId) => localStorage.setItem(CLOCK_KEY, c);
export const clockLabel = (c: ClockId) => (c === "none" ? "None" : c);
/** Time left now for one side (counting down locally from when the state arrived). */
export function clockLeft(c: ClockView, side: Seat, now = Date.now()): number {
  return c.running === side ? Math.max(0, c[side] - (now - (c.got ?? now))) : c[side];
}
/** "4:59", "0:19", "9.4" (tenths under 10 s). */
export function clockText(ms: number): string {
  if (ms < 10_000) return (Math.max(0, ms) / 1000).toFixed(1);
  const s = Math.ceil(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

const API = "/api";
const KEY = "legio.rooms";

type Saved = Record<string, { secret: string; seat: Seat; at: number }>;
function saved(): Saved {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    return v && typeof v === "object" ? v : {};
  } catch {
    return {};
  }
}
export function remember(code: string, secret: string, seat: Seat) {
  // Keep the last 20 rooms; rooms expire on the server 24 h after the last move anyway.
  const all = Object.entries({ ...saved(), [code]: { secret, seat, at: Date.now() } })
    .sort((a, b) => b[1].at - a[1].at)
    .slice(0, 20);
  localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(all)));
}
export const mySeat = (code: string) => saved()[code] ?? null;

export async function createRoom(fen: string, title: string, color: Seat | "random", clock: ClockId = savedClock()): Promise<{ code: string; seat: Seat }> {
  const res = await fetch(`${API}/room`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ fen, title, color, ...(clock !== "none" ? { clock } : {}) }) });
  if (!res.ok) throw new Error(`The game server answered ${res.status}.`);
  const r = (await res.json()) as { code: string; seat: Seat; secret: string };
  remember(r.code, r.secret, r.seat);
  return { code: r.code, seat: r.seat };
}

export type RoomEvents = {
  state: (s: RoomState) => void;
  status: (s: "connecting" | "open" | "reconnecting" | "gone") => void;
  /** Draw offers, declines and rejected moves, as short notes for the status line. */
  note: (text: string) => void;
  /** A rematch was accepted: the new room (this device's seat there is already remembered). */
  rematch?: (code: string) => void;
};

/** A socket that reconnects (1 s, 2 s, 4 s … up to 15 s) and always resyncs the full state. */
export function joinRoom(code: string, on: RoomEvents) {
  let ws: WebSocket | null = null;
  let state: RoomState | null = null;
  let closed = false;
  let tries = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const url = () => `${location.protocol === "https:" ? "wss" : "ws"}://${location.host}${API}/room/${code}/ws`;
  const emit = () => state && on.state({ ...state, moves: [...state.moves] });
  const stamp = (c: unknown) => (c ? { ...(c as ClockView), got: Date.now() } : null);

  const connect = () => {
    on.status(tries ? "reconnecting" : "connecting");
    ws = new WebSocket(url());
    ws.onopen = async () => {
      tries = 0;
      on.status("open");
      // signed in: the token links this seat to the account (online wins on the friends' weekly board)
      const token = await idToken().catch(() => null);
      ws?.send(JSON.stringify({ t: "hello", secret: mySeat(code)?.secret, ...(token ? { token } : {}) }));
    };
    ws.onmessage = (e) => {
      let m: Record<string, unknown>;
      try {
        m = JSON.parse(String(e.data));
      } catch {
        return;
      }
      if (m.t === "seat") remember(code, String(m.secret), m.seat as Seat);
      else if (m.t === "state" || m.t === "rejected") {
        state = { ...(m as unknown as RoomState), clock: stamp(m.clock), rematch: (m.rematch as Seat | null) ?? null };
        if (m.t === "rejected") on.note("That move was not accepted. The board shows the real position.");
        emit();
      } else if (m.t === "move" && state) {
        if (state.moves.length === Number(m.ply) - 1) state.moves.push(String(m.uci));
        state.result = (m.result as Result) ?? null;
        state.drawOffer = null;
        if (m.clock !== undefined) state.clock = stamp(m.clock);
        emit();
      } else if (m.t === "presence" && state) {
        state.online = m.online as RoomState["online"];
        state.seats = m.seats as RoomState["seats"];
        emit();
      } else if (m.t === "end" && state) {
        state.result = m.result as Result;
        state.drawOffer = null;
        if (m.clock !== undefined) state.clock = stamp(m.clock);
        emit();
      } else if (m.t === "rematch-offer" && state) {
        state.rematch = m.by as Seat;
        emit();
      } else if (m.t === "rematch-declined" && state) {
        state.rematch = null;
        on.note("Your friend declined the rematch.");
        emit();
      } else if (m.t === "rematch") {
        remember(String(m.code), String(m.secret), m.seat as Seat);
        on.rematch?.(String(m.code));
      } else if (m.t === "draw-offer" && state) {
        state.drawOffer = m.by as Seat;
        emit();
      } else if (m.t === "draw-declined" && state) {
        state.drawOffer = null;
        on.note("The draw offer was declined.");
        emit();
      } else if (m.t === "gone") {
        closed = true;
        on.status("gone");
      }
    };
    ws.onclose = (e) => {
      if (closed) return;
      if (e.code === 4404) {
        closed = true;
        return on.status("gone");
      }
      if (e.code === 4000) return; // this seat was opened on another tab or phone
      tries++;
      on.status("reconnecting");
      timer = setTimeout(connect, Math.min(15000, 1000 * 2 ** Math.min(tries - 1, 4)));
    };
  };
  connect();

  const send = (m: unknown) => {
    if (ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify(m));
  };
  return {
    move: (uci: string) => {
      if (!state) return;
      // Shown at once; the server confirms (or rejects and resyncs).
      send({ t: "move", uci, ply: state.moves.length });
    },
    resign: () => send({ t: "resign" }),
    offerDraw: () => send({ t: "draw-offer" }),
    answerDraw: (yes: boolean) => send({ t: "draw-answer", yes }),
    setClock: (clock: ClockId) => send({ t: "clock", clock }),
    offerRematch: () => send({ t: "rematch-offer" }),
    answerRematch: (yes: boolean) => send({ t: "rematch-answer", yes }),
    close: () => {
      closed = true;
      clearTimeout(timer);
      ws?.close();
    },
  };
}

/**
 * Is the game server reachable? Until the rooms Worker is deployed, legiochess.com/api/* is the
 * static site, so the "A friend online" option stays hidden instead of failing.
 */
let probe: Promise<boolean> | null = null;
export function onlineAvailable(): Promise<boolean> {
  probe ??= fetch(`${API}/room/AAAAAA`, { cache: "no-store" })
    .then((r) => (r.ok ? r.json() : null))
    .then((j) => Boolean(j && typeof j === "object" && "exists" in j))
    .catch(() => false);
  return probe;
}
