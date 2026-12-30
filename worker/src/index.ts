// Legio Chess rooms (docs/MULTIPLAYER_PLAN.md). One Durable Object per room is the single source of
// truth: it validates every move with chess.js, keeps the move list, and deletes itself 24 h after the
// last move. Two seats (White, Black); each seat has a secret kept in the player's localStorage, so a
// dropped phone reconnects to its own seat. WebSocket hibernation: an idle room costs nothing.
import { DurableObject } from "cloudflare:workers";
import { Chess } from "chess.js";
import { account, cleanGuests, verifyToken } from "./account";
import { recordGame, seedGlicko, type BoardEnv } from "./global";
import { social, type SocialEnv } from "./social";
import { daily, dailyCron, type DailyEnv } from "./daily";
export { Hub } from "./hub";

type Env = { ROOMS: DurableObjectNamespace<Room> } & SocialEnv & BoardEnv & DailyEnv;
type Seat = "w" | "b";
type Result = { winner: Seat | null; reason: string } | null;
type State = {
  code: string;
  fen: string;
  title: string;
  moves: string[];
  secrets: { w: string | null; b: string | null };
  result: Result;
  drawOffer: Seat | null;
  last: number;
  /** Signed-in players' user ids per seat (never sent to the other player): online results for the board. */
  users?: { w?: string; b?: string };
  recorded?: boolean;
  /** Optional clock (live friend games): ms left per side; `at` = when the side to move's time started running. */
  clock?: Clock | null;
  /** A rematch offer after the end: the offering seat; `next` = the new room once accepted. */
  rematch?: Seat | null;
  next?: string | null;
};
export type Clock = { base: number; inc: number; w: number; b: number; at: number | null };

const TTL = 24 * 60 * 60 * 1000;
const CODE_CHARS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // no 0/O, 1/I/L
const MAX_MSG = 4096; // a hello may carry a Firebase ID token (about 1 KB)
const MAX_PLIES = 600;
/** The clocks a game may have: minutes + increment seconds. */
export const CLOCKS: Record<string, { base: number; inc: number }> = {
  "3+2": { base: 180_000, inc: 2_000 },
  "5+0": { base: 300_000, inc: 0 },
  "10+0": { base: 600_000, inc: 0 },
  "15+10": { base: 900_000, inc: 10_000 },
};
/** Local tests only (npm run rooms:auth sets AUTH_EMULATOR): a 3-second clock with a 1 s increment. */
const TEST_CLOCK = { base: 3_000, inc: 1_000 };
export const clockOf = (id: unknown, dev = false): Clock | null => {
  const c = typeof id === "string" ? (dev && id === "test-3s" ? TEST_CLOCK : CLOCKS[id]) : undefined;
  return c ? { base: c.base, inc: c.inc, w: c.base, b: c.base, at: null } : null;
};

/** Can this side still mate with what it has (else a flag is a draw)? Bare king, or king + one minor piece: no. */
function canMate(game: Chess, side: Seat): boolean {
  const mine = game
    .board()
    .flat()
    .filter((p) => p && p.color === side && p.type !== "k");
  if (!mine.length) return false;
  if (mine.length === 1 && (mine[0]!.type === "n" || mine[0]!.type === "b")) return false;
  return true;
}

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });

const randomCode = (n = 6) => {
  const b = crypto.getRandomValues(new Uint8Array(n));
  return Array.from(b, (x) => CODE_CHARS[x % CODE_CHARS.length]).join("");
};
const randomSecret = () => {
  const b = crypto.getRandomValues(new Uint8Array(18));
  return btoa(String.fromCharCode(...b)).replace(/[+/=]/g, "");
};

/** FEN check: legal for chess.js, both kings present. */
function validFen(fen: string): boolean {
  if (typeof fen !== "string" || fen.length > 100) return false;
  try {
    new Chess(fen);
    return true;
  } catch {
    return false;
  }
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    const parts = url.pathname
      .replace(/^\/api\/?/, "")
      .split("/")
      .filter(Boolean);
    // a new room: the fen (checked), title and the creator's seat
    const makeRoom = async (fenIn: string | undefined, titleIn: string, seat: Seat, clock?: string) => {
      const fen = fenIn && validFen(fenIn) ? fenIn : new Chess().fen();
      const title = String(titleIn ?? "Normal chess").slice(0, 60);
      for (let i = 0; i < 5; i++) {
        const code = randomCode();
        const stub = env.ROOMS.get(env.ROOMS.idFromName(code));
        const made = await stub.create(code, fen, title, seat, clockOf(clock, env.AUTH_EMULATOR === "1"));
        if (made) return { code, seat, secret: made };
      }
      return null;
    };
    if (parts[0] === "me") return account(req, env, parts);
    if (parts[0] === "social") return social(req, env, parts, makeRoom);
    if (parts[0] === "daily") return daily(req, env, parts);
    if (parts[0] !== "room") return json({ error: "not found" }, 404);

    // POST /api/room {fen, title, color: "w" | "b" | "random"} → {code, secret, seat}
    if (parts.length === 1 && req.method === "POST") {
      let body: { fen?: string; title?: string; color?: string; clock?: string } = {};
      try {
        body = await req.json();
      } catch {
        /* defaults */
      }
      const seat: Seat = body.color === "w" || body.color === "b" ? body.color : Math.random() < 0.5 ? "w" : "b";
      const made = await makeRoom(body.fen, String(body.title ?? "Normal chess"), seat, body.clock);
      return made ? json(made) : json({ error: "busy, try again" }, 503);
    }

    const code = (parts[1] ?? "").toUpperCase();
    if (!/^[A-Z2-9]{6}$/.test(code)) return json({ error: "bad code" }, 400);
    const stub = env.ROOMS.get(env.ROOMS.idFromName(code));
    // GET /api/room/<code>/ws (WebSocket upgrade) → the room
    if (parts[2] === "ws") {
      if (req.headers.get("Upgrade") !== "websocket") return json({ error: "expected websocket" }, 426);
      return stub.fetch(req);
    }
    // GET /api/room/<code> → {exists, open seats}
    if (parts.length === 2 && req.method === "GET") return json(await stub.info());
    return json({ error: "not found" }, 404);
  },

  /**
   * Hourly: Daily games (timeouts, the "time nearly up" note, ended games after 30 days, invites after 7 days).
   * Once a day as well (privacy.html retention): invites 1 day, weekly totals 12 weeks, results and reports 1 year.
   */
  async scheduled(ev, env) {
    // once after the Glicko-2 release: ratings replayed from the history (a no-op after that)
    await seedGlicko(env);
    await dailyCron(env);
    if (ev.cron !== "17 3 * * *") return;
    const now = Date.now();
    const day = 86400_000;
    await cleanGuests(env, now - 30 * day);
    await env.DB.batch([
      env.DB.prepare("DELETE FROM invites WHERE at < ?").bind(now - day),
      // a declined friend request is shown to the sender for 7 days
      env.DB.prepare("DELETE FROM friend_requests WHERE status = 'declined' AND declined_at < ?").bind(now - 7 * day),
      env.DB.prepare("DELETE FROM weekly WHERE week < ?").bind(new Date(now - 84 * day).toISOString().slice(0, 10)),
      env.DB.prepare("DELETE FROM global_week WHERE week < ?").bind(new Date(now - 84 * day).toISOString().slice(0, 10)),
      env.DB.prepare("DELETE FROM online_results WHERE at < ?").bind(now - 365 * day),
      env.DB.prepare("DELETE FROM reports WHERE at < ?").bind(now - 365 * day),
    ]);
  },
} satisfies ExportedHandler<Env>;

export class Room extends DurableObject<Env> {
  private async load(): Promise<State | null> {
    return (await this.ctx.storage.get<State>("s")) ?? null;
  }
  private async save(s: State) {
    await this.ctx.storage.put("s", s);
    // a running clock: wake up when the side to move would flag (else the 24 h clean-up)
    const flagAt = this.flagAt(s);
    await this.ctx.storage.setAlarm(flagAt !== null ? Math.min(flagAt + 50, s.last + TTL) : s.last + TTL);
  }
  /** When the side to move runs out of time (null: no clock, not running, or the game is over). */
  private flagAt(s: State): number | null {
    if (!s.clock || s.clock.at === null || s.result) return null;
    const turn = this.turnOf(s);
    return s.clock.at + s.clock[turn];
  }
  private turnOf(s: State): Seat {
    const parts = s.fen.split(" ");
    const startTurn = (parts[1] === "b" ? "b" : "w") as Seat;
    return s.moves.length % 2 === 0 ? startTurn : startTurn === "w" ? "b" : "w";
  }
  /** The clock as sent to the players: ms left now for each side, the side running, the server time. */
  private clockView(s: State) {
    if (!s.clock) return null;
    const c = s.clock;
    const turn = this.turnOf(s);
    const running = c.at !== null && !s.result ? turn : null;
    const left = { w: c.w, b: c.b };
    if (running) left[running] = Math.max(0, c[running] - (Date.now() - c.at!));
    return { base: c.base, inc: c.inc, w: left.w, b: left.b, running, now: Date.now() };
  }
  /** Ends the game on time if the side to move has flagged. Returns true when it did. */
  private async checkFlag(s: State): Promise<boolean> {
    const at = this.flagAt(s);
    if (at === null || Date.now() < at) return false;
    const turn = this.turnOf(s);
    const game = new Chess(s.fen);
    for (const m of s.moves) game.move({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] });
    const other: Seat = turn === "w" ? "b" : "w";
    s.clock![turn] = 0;
    s.clock!.at = null;
    s.result = canMate(game, other) ? { winner: other, reason: "timeout" } : { winner: null, reason: "timeout vs insufficient material" };
    s.drawOffer = null;
    s.last = Date.now();
    await this.save(s);
    await this.record(s);
    this.broadcast({ t: "end", result: s.result, clock: this.clockView(s) });
    return true;
  }

  /** Creates the room. Returns the creator's secret, or null when the code is taken. */
  async create(code: string, fen: string, title: string, seat: Seat, clock: Clock | null = null): Promise<string | null> {
    if (await this.load()) return null;
    const secret = randomSecret();
    const s: State = { code, fen, title, moves: [], secrets: { w: null, b: null }, result: null, drawOffer: null, last: Date.now(), clock };
    s.secrets[seat] = secret;
    await this.save(s);
    return secret;
  }

  /** A rematch room: both seats taken at once (secrets for both players), the accounts carried over. */
  async createPair(code: string, fen: string, title: string, clock: Clock | null, users: State["users"]): Promise<{ w: string; b: string } | null> {
    if (await this.load()) return null;
    const w = randomSecret();
    const b = randomSecret();
    await this.save({ code, fen, title, moves: [], secrets: { w, b }, result: null, drawOffer: null, last: Date.now(), clock, users });
    return { w, b };
  }

  async info() {
    const s = await this.load();
    if (!s) return { exists: false };
    return { exists: true, title: s.title, open: !s.secrets.w || !s.secrets.b, started: s.moves.length > 0, over: Boolean(s.result) };
  }

  async fetch(req: Request): Promise<Response> {
    const pair = new WebSocketPair();
    const [client, server] = [pair[0], pair[1]];
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ seat: null });
    void req;
    return new Response(null, { status: 101, webSocket: client });
  }

  private seatOf(ws: WebSocket): Seat | null {
    return (ws.deserializeAttachment() as { seat: Seat | null } | null)?.seat ?? null;
  }
  private online(): { w: boolean; b: boolean } {
    const on = { w: false, b: false };
    for (const ws of this.ctx.getWebSockets()) {
      const seat = this.seatOf(ws);
      if (seat) on[seat] = true;
    }
    return on;
  }
  private send(ws: WebSocket, msg: unknown) {
    try {
      ws.send(JSON.stringify(msg));
    } catch {
      /* closed */
    }
  }
  private broadcast(msg: unknown) {
    for (const ws of this.ctx.getWebSockets()) this.send(ws, msg);
  }
  private snapshot(s: State, seat: Seat | null) {
    return {
      t: "state",
      code: s.code,
      title: s.title,
      fen: s.fen,
      moves: s.moves,
      you: seat,
      online: this.online(),
      seats: { w: Boolean(s.secrets.w), b: Boolean(s.secrets.b) },
      result: s.result,
      drawOffer: s.drawOffer,
      clock: this.clockView(s),
      rematch: s.rematch ?? null,
    };
  }

  async webSocketMessage(ws: WebSocket, raw: string | ArrayBuffer) {
    if (typeof raw !== "string" || raw.length > MAX_MSG) return this.send(ws, { t: "error", error: "bad message" });
    let msg: { t?: string; secret?: string; uci?: string; ply?: number; token?: string };
    try {
      msg = JSON.parse(raw);
    } catch {
      return this.send(ws, { t: "error", error: "bad message" });
    }
    const s = await this.load();
    if (!s) {
      this.send(ws, { t: "gone" });
      return ws.close(4404, "room gone");
    }

    // hello: reconnect with a secret, or take the free seat (the friend opening the link).
    if (msg.t === "hello") {
      let seat: Seat | null = null;
      if (msg.secret && msg.secret === s.secrets.w) seat = "w";
      else if (msg.secret && msg.secret === s.secrets.b) seat = "b";
      let secret: string | undefined;
      if (!seat) {
        const free: Seat | null = !s.secrets.w ? "w" : !s.secrets.b ? "b" : null;
        if (free) {
          seat = free;
          secret = randomSecret();
          s.secrets[free] = secret;
          s.last = Date.now();
          await this.save(s);
        }
      }
      // A seat holds one live socket: a new one (a reconnect) replaces the old one.
      if (seat) for (const other of this.ctx.getWebSockets()) if (other !== ws && this.seatOf(other) === seat) other.close(4000, "replaced");
      ws.serializeAttachment({ seat });
      if (secret) this.send(ws, { t: "seat", seat, secret });
      // a signed-in player: link the seat to the account (for the weekly board's online wins)
      if (seat && msg.token && !s.users?.[seat]) {
        const who = await verifyToken(msg.token, this.env).catch(() => null);
        const row = who
          ? await this.env.DB.prepare("SELECT user_id FROM logins WHERE provider = 'firebase' AND subject = ?").bind(who.uid).first<{ user_id: string }>()
          : null;
        if (row) {
          s.users = { ...(s.users ?? {}), [seat]: row.user_id };
          await this.save(s);
        }
      }
      this.send(ws, this.snapshot(s, seat));
      // Everyone else learns who is online.
      for (const other of this.ctx.getWebSockets())
        if (other !== ws) this.send(other, { t: "presence", online: this.online(), seats: { w: Boolean(s.secrets.w), b: Boolean(s.secrets.b) } });
      return;
    }

    const seat = this.seatOf(ws);
    if (!seat) return this.send(ws, { t: "error", error: "watching only" });
    // a flag that the alarm has not caught yet
    if (await this.checkFlag(s)) return;
    // after the end: a rematch (same settings, colours swapped)
    if (s.result) {
      if (msg.t === "rematch-offer") {
        if (s.next) return this.send(ws, { t: "rematch", code: s.next, ...(await this.nextSeat(s, seat)) });
        s.rematch = seat;
        await this.save(s);
        return this.broadcast({ t: "rematch-offer", by: seat });
      }
      if (msg.t === "rematch-answer") {
        if (!s.rematch || s.rematch === seat) return;
        const yes = (msg as { yes?: boolean }).yes === true;
        if (!yes) {
          s.rematch = null;
          await this.save(s);
          return this.broadcast({ t: "rematch-declined", by: seat });
        }
        const clock = s.clock ? { base: s.clock.base, inc: s.clock.inc, w: s.clock.base, b: s.clock.base, at: null } : null;
        // colours swapped: this room's White plays Black there; the accounts follow their players
        const users = s.users ? { w: s.users.b, b: s.users.w } : undefined;
        let made: { code: string; secrets: { w: string; b: string } } | null = null;
        for (let i = 0; i < 5 && !made; i++) {
          const code = randomCode();
          const r = await this.env.ROOMS.get(this.env.ROOMS.idFromName(code)).createPair(code, s.fen, s.title, clock, users);
          if (r) made = { code, secrets: r };
        }
        if (!made) return this.send(ws, { t: "error", error: "busy, try again" });
        s.next = made.code;
        s.rematch = null;
        await this.ctx.storage.put("next-secrets", made.secrets);
        await this.save(s);
        for (const other of this.ctx.getWebSockets()) {
          const st = this.seatOf(other);
          if (st) this.send(other, { t: "rematch", code: made.code, ...(await this.nextSeat(s, st)) });
        }
        return;
      }
      return this.send(ws, { t: "error", error: "game over" });
    }
    // the clock can be set (or changed) by a seated player until the first move
    if (msg.t === "clock") {
      if (s.moves.length) return this.send(ws, { t: "error", error: "the game has started" });
      const id = (msg as { clock?: string }).clock;
      s.clock = id === "none" ? null : (clockOf(id, this.env.AUTH_EMULATOR === "1") ?? s.clock ?? null);
      await this.save(s);
      this.snapshotAll(s);
      return;
    }

    if (msg.t === "move") {
      const game = new Chess(s.fen);
      for (const m of s.moves) game.move({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] });
      if (game.turn() !== seat) return this.send(ws, { ...this.snapshot(s, seat), t: "rejected", error: "not your turn" });
      if (typeof msg.ply === "number" && msg.ply !== s.moves.length) return this.send(ws, this.snapshot(s, seat));
      const uci = String(msg.uci ?? "");
      if (!/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(uci)) return this.send(ws, { t: "error", error: "bad move" });
      let san: string;
      try {
        san = game.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }).san;
      } catch {
        // Illegal: tell the sender the true position.
        return this.send(ws, { ...this.snapshot(s, seat), t: "rejected", error: "illegal move" });
      }
      s.moves.push(uci);
      s.drawOffer = null;
      s.last = Date.now();
      // the clock: White's first move starts Black's clock; after that the mover pays the time used, gets the increment
      if (s.clock) {
        const now = Date.now();
        if (s.clock.at !== null) s.clock[seat] = Math.max(0, s.clock[seat] - (now - s.clock.at)) + s.clock.inc;
        s.clock.at = now;
      }
      if (game.isCheckmate()) s.result = { winner: seat, reason: "checkmate" };
      else if (game.isStalemate()) s.result = { winner: null, reason: "stalemate" };
      else if (game.isThreefoldRepetition()) s.result = { winner: null, reason: "repetition" };
      else if (game.isInsufficientMaterial()) s.result = { winner: null, reason: "insufficient material" };
      else if (game.isDrawByFiftyMoves()) s.result = { winner: null, reason: "50-move rule" };
      else if (s.moves.length >= MAX_PLIES) s.result = { winner: null, reason: "move limit" };
      await this.save(s);
      await this.record(s);
      if (s.result && s.clock) s.clock.at = null;
      this.broadcast({ t: "move", uci, san, ply: s.moves.length, result: s.result, clock: this.clockView(s) });
      return;
    }
    if (msg.t === "resign") {
      if (s.clock) s.clock = { ...s.clock, ...this.frozen(s) };
      s.result = { winner: seat === "w" ? "b" : "w", reason: "resignation" };
      s.last = Date.now();
      await this.save(s);
      await this.record(s);
      return this.broadcast({ t: "end", result: s.result });
    }
    if (msg.t === "draw-offer") {
      s.drawOffer = seat;
      await this.save(s);
      return this.broadcast({ t: "draw-offer", by: seat });
    }
    if (msg.t === "draw-answer") {
      if (!s.drawOffer || s.drawOffer === seat) return;
      const yes = (msg as { yes?: boolean }).yes === true;
      s.drawOffer = null;
      if (yes && s.clock) s.clock = { ...s.clock, ...this.frozen(s) };
      if (yes) s.result = { winner: null, reason: "agreement" };
      s.last = Date.now();
      await this.save(s);
      await this.record(s);
      return this.broadcast(yes ? { t: "end", result: s.result } : { t: "draw-declined" });
    }
    this.send(ws, { t: "error", error: "unknown" });
  }

  /** A finished game between two signed-in accounts goes to online_results once (the weekly board). */
  private async record(s: State) {
    const u = s.users;
    if (!s.result || s.recorded || !u?.w || !u?.b || u.w === u.b || !this.env.DB) return;
    try {
      // the global board counts it only when it passes the anti-farming rules (src/global.ts)
      await recordGame(this.env, { room: s.code, w: u.w, b: u.b, winner: s.result.winner, reason: s.result.reason, plies: s.moves.length });
      s.recorded = true;
      await this.save(s);
    } catch {
      /* the board misses one game; the game itself is fine */
    }
  }

  async webSocketClose(ws: WebSocket) {
    try {
      ws.serializeAttachment({ seat: null });
    } catch {
      /* already gone */
    }
    const s = await this.load();
    if (!s) return;
    for (const other of this.ctx.getWebSockets())
      if (other !== ws) this.send(other, { t: "presence", online: this.online(), seats: { w: Boolean(s.secrets.w), b: Boolean(s.secrets.b) } });
  }

  /** The clock stopped now (the side to move pays the running time). */
  private frozen(s: State): Partial<Clock> {
    const c = s.clock!;
    if (c.at === null) return {};
    const turn = this.turnOf(s);
    return { [turn]: Math.max(0, c[turn] - (Date.now() - c.at)), at: null } as Partial<Clock>;
  }
  /** Everyone's own snapshot (each socket sees its own seat). */
  private snapshotAll(s: State) {
    for (const ws of this.ctx.getWebSockets()) this.send(ws, this.snapshot(s, this.seatOf(ws)));
  }
  /** A player's seat and secret in the rematch room (colours swapped). */
  private async nextSeat(_s: State, seat: Seat) {
    const sec = (await this.ctx.storage.get<{ w: string; b: string }>("next-secrets")) ?? null;
    const there: Seat = seat === "w" ? "b" : "w";
    return { seat: there, secret: sec ? sec[there] : "" };
  }

  /** A flag on a running clock, or 24 h after the last move (or creation) the room deletes itself. */
  async alarm() {
    const s0 = await this.load();
    if (s0 && (await this.checkFlag(s0))) return;
    const s = await this.load();
    if (s && Date.now() < s.last + TTL) {
      const flagAt = this.flagAt(s);
      return void (await this.ctx.storage.setAlarm(flagAt !== null ? Math.min(flagAt + 50, s.last + TTL) : s.last + TTL));
    }
    for (const ws of this.ctx.getWebSockets()) ws.close(4404, "room expired");
    await this.ctx.storage.deleteAll();
  }
}
