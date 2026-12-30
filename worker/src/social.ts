// Friends, invites and the weekly board (docs/SOCIAL_PLAN.md). Signed-in players who accepted the terms (13+).
// Friends know each other by friend code; our user ids never leave the server.
import { caller, weekOf, type AccountEnv } from "./account";
import { nameProblem } from "./names";
import { dropBoardCache, globalBoard, type BoardEnv } from "./global";
import { afterReport } from "./daily";
import type { Hub } from "./hub";
import { pubTitles, storeTitles, titlesFromSave } from "./titles";

export type SocialEnv = AccountEnv & BoardEnv & { HUB: DurableObjectNamespace<Hub> };
type MakeRoom = (fen: string | undefined, title: string, color: "w" | "b", clock?: string) => Promise<{ code: string; secret: string; seat: "w" | "b" } | null>;

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });
/**
 * A refusal the player should read ("That name is taken.", "offline"): HTTP 200 with {error, code}, so the browser
 * logs no console error for an ordinary answer. Real failures (sign-in, server) keep their status codes.
 */
const no = (error: string, code: number, extra: Record<string, unknown> = {}) => json({ error, code, ...extra });
const CODE_CHARS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const CODE_RE = /^LEGIO-[A-Z2-9]{4,6}$/;
const NAME_COOLDOWN = 30 * 86400_000;
const MAX_FRIENDS = 200;
const INVITE_TTL = 120_000;
const REASONS = ["insults", "cheating", "offensive name", "spam", "other"];

const hub = (env: SocialEnv) => env.HUB.get(env.HUB.idFromName("hub"));
const pair = (x: string, y: string) => (x < y ? [x, y] : [y, x]);

/** Friends of a user, minus anyone blocked either way. */
export async function friendIds(db: D1Database, id: string): Promise<string[]> {
  const { results } = await db
    .prepare(
      `SELECT CASE WHEN a = ?1 THEN b ELSE a END AS f FROM friendships WHERE (a = ?1 OR b = ?1)
       AND NOT EXISTS (SELECT 1 FROM blocks WHERE (blocker = ?1 AND blocked = CASE WHEN a = ?1 THEN b ELSE a END)
                                             OR (blocked = ?1 AND blocker = CASE WHEN a = ?1 THEN b ELSE a END))`,
    )
    .bind(id)
    .all<{ f: string }>();
  return results.map((r) => r.f);
}

async function byCode(db: D1Database, code: string) {
  return db.prepare("SELECT p.user_id AS id, p.username, p.friend_code AS code FROM profiles p WHERE p.friend_code = ?").bind(code).first<{ id: string; username: string; code: string }>();
}
async function blockedEither(db: D1Database, x: string, y: string) {
  return Boolean(await db.prepare("SELECT 1 FROM blocks WHERE (blocker = ?1 AND blocked = ?2) OR (blocker = ?2 AND blocked = ?1)").bind(x, y).first());
}
async function areFriends(db: D1Database, x: string, y: string) {
  const [a, b] = pair(x, y);
  return Boolean(await db.prepare("SELECT 1 FROM friendships WHERE a = ? AND b = ?").bind(a, b).first());
}
const newCode = () => "LEGIO-" + Array.from(crypto.getRandomValues(new Uint8Array(4)), (x) => CODE_CHARS[x % CODE_CHARS.length]).join("");

export async function social(req: Request, env: SocialEnv, path: string[], makeRoom: MakeRoom): Promise<Response> {
  // the presence socket authenticates inside (its first message carries the token)
  if (path[1] === "ws") {
    if (req.headers.get("Upgrade") !== "websocket") return json({ error: "expected websocket" }, 426);
    return hub(env).fetch(req);
  }
  const me = await caller(req, env);
  if (!me) return json({ error: "sign in again" }, 401);
  if (!me.user?.terms_version) return json({ error: "register first" }, 403);
  const id = me.user.id;
  const db = env.DB;
  const route = path.slice(1).join("/");
  let body: Record<string, unknown> = {};
  if (req.method === "POST") {
    try {
      body = await req.json();
    } catch {
      /* empty */
    }
  }
  const profile = await db
    .prepare("SELECT username, friend_code, name_at, aquilifer, rank_name, avatar FROM profiles WHERE user_id = ?")
    .bind(id)
    .first<{ username: string; friend_code: string; name_at: number; aquilifer: number; rank_name: string | null; avatar: string | null }>();

  if (route === "username" && req.method === "POST") {
    const name = String(body.name ?? "").trim();
    const problem = nameProblem(name);
    if (problem) return no(problem, 400);
    if (profile && profile.username === name) return json({ username: name, friendCode: profile.friend_code });
    if (profile && Date.now() < profile.name_at + NAME_COOLDOWN && profile.username.toLowerCase() !== name.toLowerCase())
      return no(`You can change your name again on ${new Date(profile.name_at + NAME_COOLDOWN).toISOString().slice(0, 10)}.`, 429);
    const taken = await db.prepare("SELECT user_id FROM profiles WHERE username_lc = ?").bind(name.toLowerCase()).first<{ user_id: string }>();
    if (taken && taken.user_id !== id) return no("That name is taken.", 409);
    if (profile) {
      await db.prepare("UPDATE profiles SET username = ?, username_lc = ?, name_at = ? WHERE user_id = ?").bind(name, name.toLowerCase(), Date.now(), id).run();
      return json({ username: name, friendCode: profile.friend_code });
    }
    for (let i = 0; i < 6; i++) {
      const code = newCode();
      try {
        await db.prepare("INSERT INTO profiles (user_id, username, username_lc, friend_code, name_at) VALUES (?, ?, ?, ?, ?)").bind(id, name, name.toLowerCase(), code, Date.now()).run();
        await storeTitles(env, id, await titlesFromSave(env, id));
        return json({ username: name, friendCode: code });
      } catch (e) {
        if (String(e).includes("username_lc")) return no("That name is taken.", 409);
      }
    }
    return json({ error: "busy, try again" }, 503);
  }

  if (!profile) return json({ error: "choose a username first" }, 403);

  if (route === "friends" && req.method === "GET") {
    const ids = await friendIds(db, id);
    const on = new Set(ids.length ? await hub(env).online(ids) : []);
    const rows = async (sql: string) => (await db.prepare(sql).bind(id).all<{ id: string; username: string; code: string }>()).results;
    const friends = ids.length
      ? (
          await db
            .prepare(`SELECT user_id AS id, username, friend_code AS code, aquilifer, rank_name, avatar FROM profiles WHERE user_id IN (${ids.map(() => "?").join(",")})`)
            .bind(...ids)
            .all<{ id: string; username: string; code: string; aquilifer: number; rank_name: string | null; avatar: string | null }>()
        ).results
      : [];
    const incoming = await rows("SELECT p.user_id AS id, p.username, p.friend_code AS code FROM friend_requests r JOIN profiles p ON p.user_id = r.from_id WHERE r.to_id = ? AND r.status = 'pending' ORDER BY r.at DESC");
    // your sent requests: waiting, or declined in the last 7 days (the sender always sees a decline)
    const outgoing = (
      await db
        .prepare(
          "SELECT p.user_id AS id, p.username, p.friend_code AS code, r.status, r.declined_at FROM friend_requests r JOIN profiles p ON p.user_id = r.to_id WHERE r.from_id = ? AND (r.status = 'pending' OR r.declined_at > ?) ORDER BY r.at DESC",
        )
        .bind(id, Date.now() - 7 * 86400_000)
        .all<{ id: string; username: string; code: string; status: string; declined_at: number | null }>()
    ).results;
    const blocked = await rows("SELECT p.user_id AS id, p.username, p.friend_code AS code FROM blocks b JOIN profiles p ON p.user_id = b.blocked WHERE b.blocker = ?");
    const pub = (r: { id: string; username: string; code: string }) => ({ username: r.username, code: r.code });
    return json({
      me: { username: profile.username, code: profile.friend_code, ...pubTitles(profile) },
      // titles only for friends (not for open requests or blocked players)
      friends: friends.map((f) => ({ ...pub(f), ...pubTitles(f), online: on.has(f.id) })).sort((a, b) => Number(b.online) - Number(a.online) || a.username.localeCompare(b.username)),
      incoming: incoming.map(pub),
      outgoing: outgoing.map((r) => (r.status === "declined" ? { ...pub(r), declined: true, declinedAt: r.declined_at } : pub(r))),
      blocked: blocked.map(pub),
    });
  }

  if (route === "board" && req.method === "GET") {
    const ids = [id, ...(await friendIds(db, id))];
    const week = weekOf();
    const q = ids.map(() => "?").join(",");
    const names = (
      await db
        .prepare(`SELECT user_id AS id, username, friend_code AS code, aquilifer, rank_name, avatar FROM profiles WHERE user_id IN (${q})`)
        .bind(...ids)
        .all<{ id: string; username: string; code: string; aquilifer: number; rank_name: string | null; avatar: string | null }>()
    ).results;
    const weekly = (await db.prepare(`SELECT user_id AS id, xp, puzzles FROM weekly WHERE week = ? AND user_id IN (${q})`).bind(week, ...ids).all<{ id: string; xp: number; puzzles: number }>()).results;
    // online wins from the server: never against the same account, at most 3 against one opponent a week
    const wins = (
      await db
        .prepare(
          `SELECT winner_id AS id, SUM(MIN(n, 3)) AS wins FROM (SELECT winner_id, loser_id, COUNT(*) AS n FROM online_results
           WHERE week = ? AND draw = 0 AND loser_id IS NOT NULL AND winner_id != loser_id AND winner_id IN (${q}) GROUP BY winner_id, loser_id) GROUP BY winner_id`,
        )
        .bind(week, ...ids)
        .all<{ id: string; wins: number }>()
    ).results;
    const rows = names.map((n) => {
      const w = weekly.find((x) => x.id === n.id);
      return { username: n.username, code: n.code, ...pubTitles(n), me: n.id === id, xp: w?.xp ?? 0, puzzles: w?.puzzles ?? 0, wins: wins.find((x) => x.id === n.id)?.wins ?? 0 };
    });
    rows.sort((a, b) => b.xp - a.xp || b.wins - a.wins || b.puzzles - a.puzzles || a.username.localeCompare(b.username));
    const end = new Date(Date.parse(week + "T00:00:00Z") + 7 * 86400_000).toISOString();
    return json({ week, ends: end, rows });
  }

  // the global board: GET ?board=week|all
  if (route === "global" && req.method === "GET") {
    const board = new URL(req.url).searchParams.get("board") === "all" ? "all" : "week";
    return json(await globalBoard(env, id, board));
  }

  if (req.method !== "POST") return no("not found", 404);

  // "Show me on the global board" (off by default); the opaque board_ref is made on the first opt-in
  if (route === "global/optin") {
    const on = body.on === true;
    const ref = [...crypto.getRandomValues(new Uint8Array(9))].map((b) => b.toString(16).padStart(2, "0")).join("");
    await db.prepare("UPDATE profiles SET global = ?, board_ref = COALESCE(board_ref, ?) WHERE user_id = ?").bind(on ? 1 : 0, ref, id).run();
    // either way the cached tops are stale now: off leaves the board at once, on appears at once
    await dropBoardCache();
    return json({ shown: on });
  }
  // a report from a global board row (no friend code there: the row's opaque ref)
  if (route === "report" && typeof body.ref === "string") {
    const target = await db.prepare("SELECT user_id FROM profiles WHERE board_ref = ? AND global = 1").bind(body.ref).first<{ user_id: string }>();
    if (!target) return no("That player is no longer on the board.", 404);
    if (target.user_id === id) return no("That's you.", 400);
    const reason = String(body.reason ?? "");
    if (!REASONS.includes(reason)) return no("Pick a reason.", 400);
    const recent = await db.prepare("SELECT COUNT(*) AS n FROM reports WHERE reporter = ? AND at > ?").bind(id, Date.now() - 86400_000).first<{ n: number }>();
    if ((recent?.n ?? 0) >= 10) return no("Too many reports today.", 429);
    await db.prepare("INSERT INTO reports (reporter, reported, reason, note, at) VALUES (?, ?, ?, ?, ?)").bind(id, target.user_id, reason, `[global board] ${String(body.note ?? "")}`.slice(0, 300), Date.now()).run();
    await afterReport(db, target.user_id);
    await dropBoardCache();
    return json({ reported: true });
  }

  const code = String(body.code ?? "").toUpperCase().trim();

  if (route === "invite/answer") {
    const inv = await db.prepare("SELECT * FROM invites WHERE id = ? AND to_id = ?").bind(String(body.id ?? ""), id).first<{ id: string; from_id: string; room: string; at: number; status: string }>();
    if (!inv || inv.status !== "pending") return no("This invite is no longer open.", 410);
    if (Date.now() - inv.at > INVITE_TTL) return no("This invite has expired.", 410);
    const accept = body.accept === true;
    await db.prepare("UPDATE invites SET status = ? WHERE id = ?").bind(accept ? "accepted" : "declined", inv.id).run();
    await hub(env).deliver(inv.from_id, { t: "invite-answer", id: inv.id, accept, name: profile.username });
    return json(accept ? { room: inv.room } : { declined: true });
  }

  if (!CODE_RE.test(code)) return no("That friend code doesn't look right (LEGIO-XXXX).", 400);
  const other = await byCode(db, code);
  if (!other) return no("No player has that friend code.", 404);
  if (other.id === id) return no("That's your own code.", 400);

  if (route === "request") {
    if (await blockedEither(db, id, other.id)) return no("You can't add this player.", 403);
    if (await areFriends(db, id, other.id)) return json({ friends: true });
    const today = await db.prepare("SELECT COUNT(*) AS n FROM friend_requests WHERE from_id = ? AND at > ?").bind(id, Date.now() - 86400_000).first<{ n: number }>();
    if ((today?.n ?? 0) >= 20) return no("That's 20 requests today. Try again tomorrow.", 429);
    // they already asked you: this makes you friends
    if (await db.prepare("SELECT 1 FROM friend_requests WHERE from_id = ? AND to_id = ? AND status = 'pending'").bind(other.id, id).first()) return befriend(env, id, other.id);
    // a new request after a decline starts again as pending
    await db
      .prepare("INSERT INTO friend_requests (from_id, to_id, at) VALUES (?, ?, ?) ON CONFLICT(from_id, to_id) DO UPDATE SET status = 'pending', declined_at = NULL, at = excluded.at")
      .bind(id, other.id, Date.now())
      .run();
    await hub(env).deliver(other.id, { t: "request", name: profile.username, code: profile.friend_code });
    return json({ sent: true, username: other.username });
  }
  if (route === "respond") {
    const req2 = await db.prepare("SELECT 1 FROM friend_requests WHERE from_id = ? AND to_id = ? AND status = 'pending'").bind(other.id, id).first();
    if (!req2) return no("No request from this player.", 404);
    if (body.accept === true) return befriend(env, id, other.id);
    // kept as declined for the sender (7 days), and told at once if they have the app open
    await db.prepare("UPDATE friend_requests SET status = 'declined', declined_at = ? WHERE from_id = ? AND to_id = ?").bind(Date.now(), other.id, id).run();
    await hub(env).deliver(other.id, { t: "request-declined", name: profile.username });
    return json({ declined: true });
  }
  if (route === "remove") {
    const [a, b] = pair(id, other.id);
    await db.batch([
      db.prepare("DELETE FROM friendships WHERE a = ? AND b = ?").bind(a, b),
      db.prepare("DELETE FROM friend_requests WHERE (from_id = ?1 AND to_id = ?2) OR (from_id = ?2 AND to_id = ?1)").bind(id, other.id),
    ]);
    await hub(env).changed([id, other.id]);
    return json({ removed: true });
  }
  if (route === "block") {
    const [a, b] = pair(id, other.id);
    await db.batch([
      db.prepare("INSERT OR IGNORE INTO blocks (blocker, blocked, at) VALUES (?, ?, ?)").bind(id, other.id, Date.now()),
      db.prepare("DELETE FROM friendships WHERE a = ? AND b = ?").bind(a, b),
      db.prepare("DELETE FROM friend_requests WHERE (from_id = ?1 AND to_id = ?2) OR (from_id = ?2 AND to_id = ?1)").bind(id, other.id),
      db.prepare("UPDATE invites SET status = 'declined' WHERE status = 'pending' AND ((from_id = ?1 AND to_id = ?2) OR (from_id = ?2 AND to_id = ?1))").bind(id, other.id),
    ]);
    await hub(env).changed([id, other.id]);
    return json({ blocked: true });
  }
  if (route === "unblock") {
    await db.prepare("DELETE FROM blocks WHERE blocker = ? AND blocked = ?").bind(id, other.id).run();
    return json({ unblocked: true });
  }
  if (route === "report") {
    const reason = String(body.reason ?? "");
    if (!REASONS.includes(reason)) return no("Pick a reason.", 400);
    const recent = await db.prepare("SELECT COUNT(*) AS n FROM reports WHERE reporter = ? AND at > ?").bind(id, Date.now() - 86400_000).first<{ n: number }>();
    if ((recent?.n ?? 0) >= 10) return no("Too many reports today.", 429);
    await db.prepare("INSERT INTO reports (reporter, reported, reason, note, at) VALUES (?, ?, ?, ?, ?)").bind(id, other.id, reason, String(body.note ?? "").slice(0, 300) || null, Date.now()).run();
    await afterReport(db, other.id);
    return json({ reported: true });
  }
  if (route === "invite") {
    if (!(await areFriends(db, id, other.id)) || (await blockedEither(db, id, other.id))) return no("You can invite only your friends.", 403);
    if (!(await hub(env).online([other.id])).length) return no("offline", 409, { offline: true });
    const now = Date.now();
    const pending = await db.prepare("SELECT 1 FROM invites WHERE from_id = ? AND to_id = ? AND status = 'pending' AND at > ?").bind(id, other.id, now - INVITE_TTL).first();
    if (pending) return no(`You already invited ${other.username}. Wait for an answer.`, 429);
    const hour = await db.prepare("SELECT COUNT(*) AS n FROM invites WHERE from_id = ? AND at > ?").bind(id, now - 3600_000).first<{ n: number }>();
    if ((hour?.n ?? 0) >= 10) return no("That's 10 invites this hour. Try again later.", 429);
    const clock = typeof body.clock === "string" && body.clock !== "none" ? body.clock : undefined;
    const room = await makeRoom(undefined, "Normal chess", Math.random() < 0.5 ? "w" : "b", clock);
    if (!room) return json({ error: "busy, try again" }, 503);
    const inviteId = crypto.randomUUID();
    await db.batch([
      db.prepare("INSERT INTO invites (id, from_id, to_id, room, at, status) VALUES (?, ?, ?, ?, ?, 'pending')").bind(inviteId, id, other.id, room.code, now),
      db.prepare("DELETE FROM invites WHERE at < ?").bind(now - 86400_000),
    ]);
    const delivered = await hub(env).deliver(other.id, { t: "invite", id: inviteId, name: profile.username, code: profile.friend_code, ttl: INVITE_TTL, clock: clock ?? null });
    return json({ id: inviteId, room: room.code, secret: room.secret, seat: room.seat, delivered, to: other.username });
  }
  return no("not found", 404);
}

async function befriend(env: SocialEnv, x: string, y: string): Promise<Response> {
  const db = env.DB;
  const n = await db.prepare("SELECT COUNT(*) AS n FROM friendships WHERE a = ?1 OR b = ?1").bind(x).first<{ n: number }>();
  if ((n?.n ?? 0) >= MAX_FRIENDS) return no(`You have ${MAX_FRIENDS} friends, the most allowed.`, 429);
  const [a, b] = pair(x, y);
  await db.batch([
    db.prepare("INSERT OR IGNORE INTO friendships (a, b, at) VALUES (?, ?, ?)").bind(a, b, Date.now()),
    db.prepare("DELETE FROM friend_requests WHERE (from_id = ?1 AND to_id = ?2) OR (from_id = ?2 AND to_id = ?1)").bind(x, y),
  ]);
  await hub(env).changed([x, y]);
  return json({ friends: true });
}
