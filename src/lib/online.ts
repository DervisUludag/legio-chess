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
};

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

export async function createRoom(fen: string, title: string, color: Seat | "random"): Promise<{ code: string; seat: Seat }> {
  const res = await fetch(`${API}/room`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ fen, title, color }) });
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
        state = m as unknown as RoomState;
        if (m.t === "rejected") on.note("That move was not accepted. The board shows the real position.");
        emit();
      } else if (m.t === "move" && state) {
        if (state.moves.length === Number(m.ply) - 1) state.moves.push(String(m.uci));
        state.result = (m.result as Result) ?? null;
        state.drawOffer = null;
        emit();
      } else if (m.t === "presence" && state) {
        state.online = m.online as RoomState["online"];
        state.seats = m.seats as RoomState["seats"];
        emit();
      } else if (m.t === "end" && state) {
        state.result = m.result as Result;
        state.drawOffer = null;
        emit();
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
