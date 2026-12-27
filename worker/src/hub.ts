// Presence and invites (docs/SOCIAL_PLAN.md): one Durable Object holds a WebSocket for every signed-in adult
// with the app open. Friends learn when you come and go; invites travel on the same socket. Hibernation keeps
// an idle hub free: the 50-second "ping" is answered by setWebSocketAutoResponse without waking the object.
import { DurableObject } from "cloudflare:workers";
import { verifyToken, type AccountEnv } from "./account";
import { friendIds } from "./social";

type Tag = { id: string | null; code: string | null };
const STALE = 150_000; // no ping for 2.5 minutes: the socket is closed
const SWEEP = 120_000;

export class Hub extends DurableObject<AccountEnv> {
  constructor(ctx: DurableObjectState, env: AccountEnv) {
    super(ctx, env);
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong"));
  }

  async fetch(): Promise<Response> {
    const pair = new WebSocketPair();
    this.ctx.acceptWebSocket(pair[1]);
    pair[1].serializeAttachment({ id: null, code: null } satisfies Tag);
    if (!(await this.ctx.storage.getAlarm())) await this.ctx.storage.setAlarm(Date.now() + SWEEP);
    return new Response(null, { status: 101, webSocket: pair[0] });
  }

  private tag(ws: WebSocket): Tag {
    return (ws.deserializeAttachment() as Tag | null) ?? { id: null, code: null };
  }
  private socketsOf(id: string) {
    return this.ctx.getWebSockets().filter((ws) => this.tag(ws).id === id);
  }
  private send(ws: WebSocket, msg: unknown) {
    try {
      ws.send(JSON.stringify(msg));
    } catch {
      /* closed */
    }
  }

  /** The friends of `id` that have the app open, as {id, code}. */
  private async onlineFriends(id: string) {
    const friends = new Set(await friendIds(this.env.DB, id));
    const out = new Map<string, string>();
    for (const ws of this.ctx.getWebSockets()) {
      const t = this.tag(ws);
      if (t.id && t.code && friends.has(t.id)) out.set(t.id, t.code);
    }
    return out;
  }

  private async announce(id: string, code: string, on: boolean) {
    for (const [fid] of await this.onlineFriends(id)) for (const ws of this.socketsOf(fid)) this.send(ws, { t: "presence", code, on });
  }

  async webSocketMessage(ws: WebSocket, raw: string | ArrayBuffer) {
    if (typeof raw !== "string" || raw.length > 4096) return;
    let msg: { t?: string; token?: string };
    try {
      msg = JSON.parse(raw);
    } catch {
      return;
    }
    if (msg.t !== "hello" || !msg.token) return;
    const who = await verifyToken(msg.token, this.env);
    const row = who
      ? await this.env.DB.prepare(
          "SELECT u.id, p.friend_code FROM logins l JOIN users u ON u.id = l.user_id JOIN profiles p ON p.user_id = u.id WHERE l.provider = 'firebase' AND l.subject = ? AND u.terms_version IS NOT NULL",
        )
          .bind(who.uid)
          .first<{ id: string; friend_code: string }>()
      : null;
    if (!row) {
      this.send(ws, { t: "denied" });
      return ws.close(4401, "no profile");
    }
    const first = this.socketsOf(row.id).length === 0;
    ws.serializeAttachment({ id: row.id, code: row.friend_code } satisfies Tag);
    const online = await this.onlineFriends(row.id);
    this.send(ws, { t: "online", codes: [...online.values()] });
    if (first) await this.announce(row.id, row.friend_code, true);
  }

  async webSocketClose(ws: WebSocket) {
    const t = this.tag(ws);
    try {
      ws.serializeAttachment({ id: null, code: null } satisfies Tag);
    } catch {
      /* gone */
    }
    if (t.id && t.code && this.socketsOf(t.id).length === 0) await this.announce(t.id, t.code, false);
  }
  async webSocketError(ws: WebSocket) {
    await this.webSocketClose(ws);
  }

  /** Closes sockets that stopped pinging; runs only while sockets exist. */
  async alarm() {
    const now = Date.now();
    for (const ws of this.ctx.getWebSockets()) {
      const last = this.ctx.getWebSocketAutoResponseTimestamp(ws)?.getTime() ?? 0;
      const t = this.tag(ws);
      // a fresh socket that has not pinged yet gets a grace period through its hello
      if (t.id && last && now - last > STALE) {
        ws.close(4408, "stale");
        await this.webSocketClose(ws);
      }
    }
    if (this.ctx.getWebSockets().length) await this.ctx.storage.setAlarm(now + SWEEP);
  }

  // RPC from the Worker

  /** Which of these users have the app open. */
  async online(ids: string[]): Promise<string[]> {
    const on = new Set(this.ctx.getWebSockets().map((ws) => this.tag(ws).id));
    return ids.filter((id) => on.has(id));
  }

  /** Sends a message to every open socket of a user. Returns false when the user is offline. */
  async deliver(id: string, msg: unknown): Promise<boolean> {
    const list = this.socketsOf(id);
    for (const ws of list) this.send(ws, msg);
    return list.length > 0;
  }

  /** After a friendship or block changes: both sides refresh, and presence is resent. */
  async changed(ids: string[]) {
    for (const id of ids) {
      const online = await this.onlineFriends(id);
      for (const ws of this.socketsOf(id)) this.send(ws, { t: "friends-changed", codes: [...online.values()] });
    }
  }
}
