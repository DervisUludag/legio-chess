// Daily (correspondence) games between friends (CC / Derviş, 28 Dec 2026). The game lives in D1, not in a room:
// either player may be away for days. Every move is checked here with chess.js (a player's own game, their turn,
// the game open, a legal move, the ply they saw); the side to move loses when move_deadline passes (settled when
// the game is read, and by the hourly cron). Results go to online_results through recordGame, with the same
// anti-farm rules as live online games; Daily games give no XP. Notes: Web Push (src/push.ts) to the player whose
// turn it is, and a live nudge on the presence socket.
import { Chess } from "chess.js";
import { caller, type AccountEnv } from "./account";
import { ratingOf, recordGame, shownName, type BoardEnv } from "./global";
import { provisional } from "./glicko";
import type { Hub } from "./hub";
import { okEndpoint, pushReady, pushTo, type PushEnv } from "./push";
import { pubTitles } from "./titles";

export type DailyEnv = AccountEnv & BoardEnv & PushEnv & { HUB: DurableObjectNamespace<Hub> };

/** The limits in one place (raise maxActive to 10 later here). */
export const DAILY = {
  maxActive: 5,
  maxPerPair: 1,
  maxPendingSent: 5,
  inviteDays: 7,
  keepDays: 30,
  warnHours: 12,
  days: [1, 3, 7],
  /** Random Daily opponent (design pack 1): time per move, the rating window, the notes */
  randomDays: [1, 2, 3],
  window: 150,
  windowStep: 100,
  windowEveryHours: 6,
  nudgeHours: 24,
  seekHours: 72,
  /** rate limits per player */
  movesPerMinute: 30,
  invitesPerHour: 20,
  actionsPerMinute: 30,
  maxPlies: 600,
  maxDevices: 5,
} as const;
const DAY = 86400_000;

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });
/** An ordinary refusal for the player to read: HTTP 200 + {error, code} (as in social.ts). */
const no = (error: string, code: number, extra: Record<string, unknown> = {}) => json({ error, code, ...extra });
const hub = (env: DailyEnv) => env.HUB.get(env.HUB.idFromName("hub"));
const pair = (x: string, y: string) => (x < y ? [x, y] : [y, x]);

type GameRow = {
  id: string;
  white_id: string;
  black_id: string;
  start_fen: string;
  moves: string;
  plies: number;
  fen: string;
  turn: "w" | "b";
  days: number;
  move_deadline: number;
  status: "active" | "over";
  winner: "w" | "b" | null;
  reason: string | null;
  draw_offer: "w" | "b" | null;
  warned: number;
  created_at: number;
  updated_at: number;
  ended_at: number | null;
  rated: number;
  random: number;
};
type Prof = { id: string; username: string; code: string; aquilifer: number; rank_name: string | null; avatar: string | null; hidden: number };
/** The opponent card (random games and the game screen): rating, games, joined, guest. */
type Card = { rating: number; provisional: boolean; games: number; joined: number; guest: boolean };

/** Counts one hit against a per-player window; false when the window is full. */
export async function allow(db: D1Database, key: string, max: number, windowMs: number): Promise<boolean> {
  const now = Date.now();
  const row = await db
    .prepare(
      `INSERT INTO rate_limits (key, n, reset) VALUES (?1, 1, ?2) ON CONFLICT(key) DO UPDATE SET
       n = CASE WHEN reset < ?3 THEN 1 ELSE n + 1 END, reset = CASE WHEN reset < ?3 THEN ?2 ELSE reset END RETURNING n`,
    )
    .bind(key, now + windowMs, now)
    .first<{ n: number }>();
  return (row?.n ?? 0) <= max;
}

async function profiles(db: D1Database, ids: string[]): Promise<Map<string, Prof>> {
  if (!ids.length) return new Map();
  const uniq = [...new Set(ids)];
  const rows = (
    await db
      .prepare(`SELECT user_id AS id, username, friend_code AS code, aquilifer, rank_name, avatar, hidden FROM profiles WHERE user_id IN (${uniq.map(() => "?").join(",")})`)
      .bind(...uniq)
      .all<Prof>()
  ).results;
  return new Map(rows.map((r) => [r.id, r]));
}
/** What the other player sees. A random opponent never gets the friend code (no friend request from a stranger). */
const pubProf = (p: Prof | undefined, random = false) =>
  p ? { username: shownName(p), code: random ? "" : p.code, ...pubTitles(p) } : { username: "A former player", code: "" };

async function cards(db: D1Database, ids: string[]): Promise<Map<string, Card>> {
  const out = new Map<string, Card>();
  for (const id of [...new Set(ids)]) {
    const r = await ratingOf(db, id);
    const u = await db.prepare("SELECT created_at, guest FROM users WHERE id = ?").bind(id).first<{ created_at: number; guest: number }>();
    out.set(id, { rating: Math.round(r.rating), provisional: provisional(r), games: r.games, joined: u?.created_at ?? 0, guest: Boolean(u?.guest) });
  }
  return out;
}

async function friendsOk(db: D1Database, x: string, y: string) {
  const [a, b] = pair(x, y);
  const f = await db.prepare("SELECT 1 FROM friendships WHERE a = ? AND b = ?").bind(a, b).first();
  const bl = await db.prepare("SELECT 1 FROM blocks WHERE (blocker = ?1 AND blocked = ?2) OR (blocker = ?2 AND blocked = ?1)").bind(x, y).first();
  return Boolean(f) && !bl;
}
const activeCount = async (db: D1Database, id: string) =>
  (await db.prepare("SELECT COUNT(*) AS n FROM daily_games WHERE status = 'active' AND (white_id = ?1 OR black_id = ?1)").bind(id).first<{ n: number }>())?.n ?? 0;
const pairActive = async (db: D1Database, x: string, y: string) =>
  (await db
    .prepare("SELECT COUNT(*) AS n FROM daily_games WHERE status = 'active' AND ((white_id = ?1 AND black_id = ?2) OR (white_id = ?2 AND black_id = ?1))")
    .bind(x, y)
    .first<{ n: number }>())?.n ?? 0;
const liveInvite = (now: number) => now - DAILY.inviteDays * DAY;

/** The game replayed from its start (null if the stored moves no longer replay, which should never happen). */
function replay(g: GameRow): Chess | null {
  try {
    const c = new Chess(g.start_fen);
    for (const m of g.moves ? g.moves.split(" ") : []) c.move({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] });
    return c;
  } catch {
    return null;
  }
}

/** Ends a game once (status 'active' → 'over'), records it for the boards and notes both players. */
async function finish(env: DailyEnv, g: GameRow, winner: "w" | "b" | null, reason: string, extra: { moves?: string; plies?: number; fen?: string; turn?: string } = {}) {
  const now = Date.now();
  const r = await env.DB.prepare(
    `UPDATE daily_games SET status = 'over', winner = ?, reason = ?, draw_offer = NULL, ended_at = ?, updated_at = ?,
     moves = COALESCE(?, moves), plies = COALESCE(?, plies), fen = COALESCE(?, fen), turn = COALESCE(?, turn)
     WHERE id = ? AND status = 'active' AND plies = ?`,
  )
    .bind(winner, reason, now, now, extra.moves ?? null, extra.plies ?? null, extra.fen ?? null, extra.turn ?? null, g.id, g.plies)
    .run();
  if (!r.meta.changes) return false;
  try {
    await recordGame(env, { room: `daily-${g.id}`, w: g.white_id, b: g.black_id, winner, reason, plies: extra.plies ?? g.plies, rated: g.rated !== 0 });
  } catch {
    /* the board misses one game; the game is fine */
  }
  return true;
}

/** The side to move ran out of time: settle it now (on read and in the cron). */
async function settle(env: DailyEnv, g: GameRow): Promise<GameRow> {
  if (g.status !== "active" || Date.now() <= g.move_deadline) return g;
  const winner = g.turn === "w" ? "b" : "w";
  if (await finish(env, g, winner, "timeout")) {
    const names = await profiles(env.DB, [g.white_id, g.black_id]);
    const loser = g.turn === "w" ? g.white_id : g.black_id;
    const won = g.turn === "w" ? g.black_id : g.white_id;
    const url = `/?view=daily&game=${g.id}`;
    await pushTo(env, loser, { title: "Time ran out", body: `Your Daily game with ${names.get(won)?.username ?? "your friend"} ended: you ran out of time.`, url, tag: `daily-${g.id}` });
    await pushTo(env, won, { title: "You won on time", body: `${names.get(loser)?.username ?? "Your friend"} ran out of time in your Daily game.`, url, tag: `daily-${g.id}` });
    await hub(env).deliver(loser, { t: "daily", id: g.id });
    await hub(env).deliver(won, { t: "daily", id: g.id });
  }
  return (await env.DB.prepare("SELECT * FROM daily_games WHERE id = ?").bind(g.id).first<GameRow>()) ?? g;
}

function gameOut(g: GameRow, me: string, names: Map<string, Prof>, card?: Map<string, Card>) {
  const you: "w" | "b" = g.white_id === me ? "w" : "b";
  const opp = you === "w" ? g.black_id : g.white_id;
  return {
    id: g.id,
    you,
    opp: pubProf(names.get(opp), g.random === 1),
    rated: g.rated !== 0,
    random: g.random === 1,
    ...(card?.get(opp) ? { card: card.get(opp) } : {}),
    startFen: g.start_fen,
    moves: g.moves ? g.moves.split(" ") : [],
    fen: g.fen,
    turn: g.turn,
    days: g.days,
    deadline: g.move_deadline,
    status: g.status,
    result: g.status === "over" ? { winner: g.winner, reason: g.reason ?? "" } : null,
    drawOffer: g.draw_offer,
    updated: g.updated_at,
    ended: g.ended_at,
  };
}

async function myGames(env: DailyEnv, me: string) {
  const db = env.DB;
  const rows = (
    await db
      .prepare("SELECT * FROM daily_games WHERE (white_id = ?1 OR black_id = ?1) AND (status = 'active' OR ended_at > ?2) ORDER BY updated_at DESC")
      .bind(me, Date.now() - DAILY.keepDays * DAY)
      .all<GameRow>()
  ).results;
  const settled: GameRow[] = [];
  for (const g of rows) settled.push(await settle(env, g));
  return settled;
}

export async function daily(req: Request, env: DailyEnv, path: string[]): Promise<Response> {
  const me = await caller(req, env);
  if (!me) return json({ error: "sign in again" }, 401);
  if (!me.user?.terms_version) return json({ error: "register first" }, 403);
  const id = me.user.id;
  const db = env.DB;
  const profile = await db.prepare("SELECT username FROM profiles WHERE user_id = ?").bind(id).first<{ username: string }>();
  if (!profile) return json({ error: "choose a username first" }, 403);
  let body: Record<string, unknown> = {};
  if (req.method === "POST") {
    try {
      body = await req.json();
    } catch {
      /* empty */
    }
  }
  const route = path.slice(1).join("/");
  const now = Date.now();

  // GET /api/daily → your games (active, and ended in the last 30 days), invites both ways, the limits
  if (route === "" && req.method === "GET") {
    const games = await myGames(env, id);
    const incoming = (
      await db.prepare("SELECT id, from_id, days, at, rematch_of FROM daily_invites WHERE to_id = ? AND status = 'pending' AND at > ? ORDER BY at DESC").bind(id, liveInvite(now)).all<{ id: string; from_id: string; days: number; at: number; rematch_of: string | null }>()
    ).results;
    const outgoing = (
      await db
        .prepare(
          "SELECT id, to_id, days, at, rematch_of, status, declined_at FROM daily_invites WHERE from_id = ? AND ((status = 'pending' AND at > ?) OR (status = 'declined' AND dismissed = 0 AND declined_at > ?)) ORDER BY at DESC",
        )
        .bind(id, liveInvite(now), now - DAILY.inviteDays * DAY)
        .all<{ id: string; to_id: string; days: number; at: number; rematch_of: string | null; status: string; declined_at: number | null }>()
    ).results;
    const names = await profiles(db, [...games.flatMap((g) => [g.white_id, g.black_id]), ...incoming.map((i) => i.from_id), ...outgoing.map((i) => i.to_id)]);
    const card = await cards(db, games.filter((g) => g.status === "active").map((g) => (g.white_id === id ? g.black_id : g.white_id)));
    const out = games.map((g) => gameOut(g, id, names, card));
    // the open search: only your own (never how many others are looking)
    const seek = await db.prepare("SELECT days, rated, at, ended FROM daily_seeks WHERE user_id = ?").bind(id).first<{ days: number; rated: number; at: number; ended: number }>();
    return json({
      seek: seek && !seek.ended ? { days: seek.days, rated: seek.rated === 1, at: seek.at } : null,
      // the search ran 3 days with nobody: the app says so once (Dismiss = seek/cancel)
      seekEnded: Boolean(seek?.ended),
      randomOk: Boolean(me.user.random_at),
      guest: Boolean(me.user.guest),
      games: out,
      incoming: incoming.map((i) => ({ id: i.id, from: pubProf(names.get(i.from_id)), days: i.days, expires: i.at + DAILY.inviteDays * DAY, rematchOf: i.rematch_of })),
      outgoing: outgoing.map((i) => ({ id: i.id, to: pubProf(names.get(i.to_id)), days: i.days, expires: i.at + DAILY.inviteDays * DAY, rematchOf: i.rematch_of, ...(i.status === "declined" ? { declined: true, declinedAt: i.declined_at } : {}) })),
      yourMove: out.filter((g) => g.status === "active" && g.turn === g.you).length,
      limits: { maxActive: DAILY.maxActive, maxPendingSent: DAILY.maxPendingSent, inviteDays: DAILY.inviteDays, keepDays: DAILY.keepDays, days: DAILY.days },
      push: pushReady(env),
    });
  }
  if (route === "vapid" && req.method === "GET") return json({ key: pushReady(env) ? env.VAPID_PUBLIC : null });

  // GET /api/daily/<id> → one game
  if (path.length === 2 && req.method === "GET") {
    const g = await db.prepare("SELECT * FROM daily_games WHERE id = ? AND (white_id = ?2 OR black_id = ?2)").bind(path[1], id).first<GameRow>();
    if (!g) return no("This game is not available.", 404);
    const s = await settle(env, g);
    return json(gameOut(s, id, await profiles(db, [s.white_id, s.black_id]), await cards(db, [s.white_id === id ? s.black_id : s.white_id])));
  }

  if (req.method !== "POST") return no("not found", 404);
  if (!(await allow(db, `act:${id}`, DAILY.actionsPerMinute + DAILY.movesPerMinute, 60_000))) return no("Slow down a little and try again.", 429);

  // push subscriptions: only after "Turn on notifications"
  if (route === "push") {
    const endpoint = String(body.endpoint ?? "");
    const keys = (body.keys ?? {}) as { p256dh?: string; auth?: string };
    if (!okEndpoint(env, endpoint) || !/^[A-Za-z0-9_-]{80,100}$/.test(keys.p256dh ?? "") || !/^[A-Za-z0-9_-]{16,32}$/.test(keys.auth ?? "")) return no("That notification address doesn't look right.", 400);
    await db.batch([
      db.prepare("INSERT INTO push_subs (endpoint, user_id, p256dh, auth, at) VALUES (?, ?, ?, ?, ?) ON CONFLICT(endpoint) DO UPDATE SET user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth, at = excluded.at").bind(endpoint, id, keys.p256dh, keys.auth, now),
      db.prepare(`DELETE FROM push_subs WHERE user_id = ?1 AND endpoint NOT IN (SELECT endpoint FROM push_subs WHERE user_id = ?1 ORDER BY at DESC LIMIT ${DAILY.maxDevices})`).bind(id),
    ]);
    return json({ on: true });
  }
  if (route === "push/off") {
    await db.prepare("DELETE FROM push_subs WHERE endpoint = ? AND user_id = ?").bind(String(body.endpoint ?? ""), id).run();
    return json({ on: false });
  }

  // POST /api/daily/seek {days, rated}: a random opponent, matched now or by the hourly cron (never a queue count)
  if (route === "seek") {
    const days = Number(body.days);
    if (!DAILY.randomDays.includes(days as 1 | 2 | 3)) return no("Choose 1, 2 or 3 days for each move.", 400);
    const rated = body.rated !== false;
    // opt-in: the first search asks to accept the notice once (stored as users.random_at)
    if (!me.user.random_at) {
      if (body.accept !== true) return no("Accept the Random Daily notice first.", 428, { needsAccept: true });
      await db.prepare("UPDATE users SET random_at = ? WHERE id = ?").bind(now, id).run();
    }
    if ((await activeCount(db, id)) >= DAILY.maxActive) return no(`You have ${DAILY.maxActive} games going. Finish one to start another.`, 429, { limit: "games" });
    const r = await ratingOf(db, id);
    await db
      .prepare(
        `INSERT INTO daily_seeks (user_id, rating, days, rated, at) VALUES (?1, ?2, ?3, ?4, ?5) ON CONFLICT(user_id) DO UPDATE SET days = ?3, rated = ?4,
         rating = CASE WHEN ended = 1 THEN ?2 ELSE rating END, at = CASE WHEN ended = 1 THEN ?5 ELSE at END, nudged = CASE WHEN ended = 1 THEN 0 ELSE nudged END, ended = 0`,
      )
      .bind(id, r.rating, days, rated ? 1 : 0, now)
      .run();
    const game = await matchSeeks(env, id);
    if (game) return json({ game });
    const seek = await db.prepare("SELECT days, rated, at FROM daily_seeks WHERE user_id = ? AND ended = 0").bind(id).first<{ days: number; rated: number; at: number }>();
    return json({ seek: seek ? { days: seek.days, rated: seek.rated === 1, at: seek.at } : null });
  }
  if (route === "seek/cancel") {
    await db.prepare("DELETE FROM daily_seeks WHERE user_id = ?").bind(id).run();
    return json({ seek: null });
  }

  // POST /api/daily/invite {code, days}
  if (route === "invite") {
    if (!(await allow(db, `inv:${id}`, DAILY.invitesPerHour, 3600_000))) return no(`That's ${DAILY.invitesPerHour} Daily invites this hour. Try again later.`, 429);
    const days = Number(body.days);
    if (!DAILY.days.includes(days as 1 | 3 | 7)) return no("Choose 1, 3 or 7 days for each move.", 400);
    const code = String(body.code ?? "").toUpperCase().trim();
    const other = await db.prepare("SELECT user_id AS id, username FROM profiles WHERE friend_code = ?").bind(code).first<{ id: string; username: string }>();
    if (!other || other.id === id) return no("No friend has that code.", 404);
    if (!(await friendsOk(db, id, other.id))) return no("You can invite only your friends.", 403);
    if ((await activeCount(db, id)) >= DAILY.maxActive) return no(`You have ${DAILY.maxActive} games going. Finish one to start another.`, 429, { limit: "games" });
    const pendingPair = await db
      .prepare("SELECT 1 FROM daily_invites WHERE status = 'pending' AND at > ?3 AND ((from_id = ?1 AND to_id = ?2) OR (from_id = ?2 AND to_id = ?1))")
      .bind(id, other.id, liveInvite(now))
      .first();
    if ((await pairActive(db, id, other.id)) >= DAILY.maxPerPair || pendingPair)
      return no(`You and ${other.username} already have a Daily game${pendingPair ? " invite" : ""}. ${pendingPair ? "Wait for the answer." : "Finish it to start another."}`, 429, { limit: "pair" });
    const sent = await db.prepare("SELECT COUNT(*) AS n FROM daily_invites WHERE from_id = ? AND status = 'pending' AND at > ?").bind(id, liveInvite(now)).first<{ n: number }>();
    if ((sent?.n ?? 0) >= DAILY.maxPendingSent) return no(`You have ${DAILY.maxPendingSent} invites waiting for an answer. Cancel one or wait for an answer.`, 429, { limit: "sent" });
    // a rematch: from an ended game of this pair, colours swapped
    let rematchOf: string | null = null;
    let fromColour: "w" | "b" | null = null;
    if (typeof body.rematchOf === "string") {
      const old = await db
        .prepare("SELECT white_id, black_id FROM daily_games WHERE id = ? AND status = 'over' AND ((white_id = ?2 AND black_id = ?3) OR (white_id = ?3 AND black_id = ?2))")
        .bind(body.rematchOf, id, other.id)
        .first<{ white_id: string; black_id: string }>();
      if (old) {
        rematchOf = String(body.rematchOf);
        fromColour = old.white_id === id ? "b" : "w";
      }
    }
    const inv = crypto.randomUUID();
    await db.prepare("INSERT INTO daily_invites (id, from_id, to_id, days, at, status, rematch_of, from_colour) VALUES (?, ?, ?, ?, ?, 'pending', ?, ?)").bind(inv, id, other.id, days, now, rematchOf, fromColour).run();
    await hub(env).deliver(other.id, { t: "daily-invite", id: inv, name: profile.username, days, rematch: Boolean(rematchOf) });
    await pushTo(env, other.id, { title: rematchOf ? "Rematch?" : "A Daily game", body: rematchOf ? `${profile.username} wants a rematch (Daily, ${days} ${days === 1 ? "day" : "days"} a move).` : `${profile.username} invites you to a Daily game (${days} ${days === 1 ? "day" : "days"} a move).`, url: "/?view=friends", tag: `daily-inv-${inv}` });
    return json({ id: inv, to: other.username, rematch: Boolean(rematchOf) });
  }

  if (route === "invite/answer") {
    const inv = await db.prepare("SELECT * FROM daily_invites WHERE id = ? AND to_id = ?").bind(String(body.id ?? ""), id).first<{ id: string; from_id: string; days: number; at: number; status: string; from_colour: "w" | "b" | null }>();
    if (!inv || inv.status !== "pending" || inv.at <= liveInvite(now)) return no("This invite is no longer open.", 410);
    if (body.accept !== true) {
      await db.prepare("UPDATE daily_invites SET status = 'declined', declined_at = ? WHERE id = ?").bind(now, inv.id).run();
      // the sender always learns it: live on the socket, a note if notifications are on, and on the list for 7 days
      await hub(env).deliver(inv.from_id, { t: "daily", invite: inv.id, declined: profile.username, rematch: Boolean((inv as { rematch_of?: string | null }).rematch_of) });
      await pushTo(env, inv.from_id, { title: "Invite declined", body: `${profile.username} declined your Daily game.`, url: "/?view=friends", tag: `daily-inv-${inv.id}` });
      return json({ declined: true });
    }
    if (!(await friendsOk(db, id, inv.from_id))) return no("This invite is no longer open.", 410);
    if ((await activeCount(db, id)) >= DAILY.maxActive) return no(`You have ${DAILY.maxActive} games going. Finish one to start another.`, 429, { limit: "games" });
    const names = await profiles(db, [inv.from_id]);
    const from = names.get(inv.from_id)?.username ?? "Your friend";
    if ((await activeCount(db, inv.from_id)) >= DAILY.maxActive) return no(`${from} has ${DAILY.maxActive} games going right now. Try again when one ends.`, 429, { limit: "theirs" });
    if ((await pairActive(db, id, inv.from_id)) >= DAILY.maxPerPair) return no(`You and ${from} already have a Daily game. Finish it to start another.`, 429, { limit: "pair" });
    const gid = crypto.randomUUID();
    // a rematch keeps the swapped colours; otherwise they are drawn
    const white = inv.from_colour === "w" ? inv.from_id : inv.from_colour === "b" ? id : Math.random() < 0.5 ? id : inv.from_id;
    const black = white === id ? inv.from_id : id;
    const start = new Chess().fen();
    const claim = await db.prepare("UPDATE daily_invites SET status = 'accepted', game_id = ? WHERE id = ? AND status = 'pending'").bind(gid, inv.id).run();
    if (!claim.meta.changes) return no("This invite is no longer open.", 410);
    await db
      .prepare("INSERT INTO daily_games (id, white_id, black_id, start_fen, fen, turn, days, move_deadline, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, 'w', ?, ?, 'active', ?, ?)")
      .bind(gid, white, black, start, start, inv.days, now + inv.days * DAY, now, now)
      .run();
    await hub(env).deliver(inv.from_id, { t: "daily", id: gid, accepted: profile.username });
    const url = `/?view=daily&game=${gid}`;
    if (white === inv.from_id) await pushTo(env, inv.from_id, { title: "Your move", body: `${profile.username} accepted your Daily game. You play White: your move.`, url, tag: `daily-${gid}` });
    else await pushTo(env, inv.from_id, { title: "Daily game on", body: `${profile.username} accepted your Daily game. You play Black.`, url, tag: `daily-${gid}` });
    return json({ game: gid, you: white === id ? "w" : "b" });
  }

  // the sender's "Declined by …" row: dismissed once read
  if (route === "invite/dismiss") {
    await db.prepare("UPDATE daily_invites SET dismissed = 1 WHERE id = ? AND from_id = ? AND status = 'declined'").bind(String(body.id ?? ""), id).run();
    return json({ dismissed: true });
  }

  if (route === "invite/cancel") {
    const r = await db.prepare("UPDATE daily_invites SET status = 'cancelled' WHERE id = ? AND from_id = ? AND status = 'pending'").bind(String(body.id ?? ""), id).run();
    if (!r.meta.changes) return no("This invite is no longer open.", 410);
    return json({ cancelled: true });
  }

  // POST /api/daily/<id>/<action>
  if (path.length === 3) {
    const g0 = await db.prepare("SELECT * FROM daily_games WHERE id = ? AND (white_id = ?2 OR black_id = ?2)").bind(path[1], id).first<GameRow>();
    if (!g0) return no("This game is not available.", 404);
    const g = await settle(env, g0);
    const seat: "w" | "b" = g.white_id === id ? "w" : "b";
    const oppId = seat === "w" ? g.black_id : g.white_id;
    const names = await profiles(db, [g.white_id, g.black_id]);
    const state = async () => gameOut((await db.prepare("SELECT * FROM daily_games WHERE id = ?").bind(g.id).first<GameRow>())!, id, names);
    // Block (from the game, any state): never matched again; a running random game ends and doesn't count
    if (path[2] === "block") {
      await db.batch([
        db.prepare("INSERT OR IGNORE INTO blocks (blocker, blocked, at) VALUES (?, ?, ?)").bind(id, oppId, now),
        db.prepare("DELETE FROM friendships WHERE a = ? AND b = ?").bind(...pair(id, oppId)),
      ]);
      if (g.status === "active") await finish(env, { ...g, rated: 0 }, null, "blocked");
      await hub(env).deliver(oppId, { t: "daily", id: g.id });
      return json({ blocked: true, game: await state() });
    }
    if (g.status !== "active") return no(g.reason === "timeout" ? "Time ran out in this game." : "This game is over.", 409, { game: gameOut(g, id, names) });
    const url = `/?view=daily&game=${g.id}`;
    const tag = `daily-${g.id}`;
    const nudge = () => hub(env).deliver(oppId, { t: "daily", id: g.id });

    // a report from the game (a random opponent has no friend code): name, cheating, other
    if (path[2] === "report") {
      const why = ({ name: "offensive name", cheating: "cheating", other: "other" } as Record<string, string>)[String(body.reason ?? "")];
      if (!why) return no("Pick a reason.", 400);
      const recent = await db.prepare("SELECT COUNT(*) AS n FROM reports WHERE reporter = ? AND at > ?").bind(id, now - DAY).first<{ n: number }>();
      if ((recent?.n ?? 0) >= 10) return no("Too many reports today.", 429);
      await db.prepare("INSERT INTO reports (reporter, reported, reason, note, at) VALUES (?, ?, ?, ?, ?)").bind(id, oppId, why, `[daily ${g.id}] ${String(body.note ?? "")}`.slice(0, 300), now).run();
      await afterReport(db, oppId);
      return json({ reported: true });
    }

    if (path[2] === "move") {
      if (!(await allow(db, `mv:${id}`, DAILY.movesPerMinute, 60_000))) return no("Slow down a little and try again.", 429);
      if (g.turn !== seat) return no("It's not your move.", 409, { game: gameOut(g, id, names) });
      if (typeof body.ply === "number" && body.ply !== g.plies) return no("The game moved on. Here is the position now.", 409, { game: gameOut(g, id, names) });
      const uci = String(body.uci ?? "");
      if (!/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(uci)) return no("That move doesn't look right.", 400);
      const c = replay(g);
      if (!c) return json({ error: "this game can't be replayed" }, 500);
      let san: string;
      try {
        san = c.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }).san;
      } catch {
        return no("That move is not legal here.", 400, { game: gameOut(g, id, names) });
      }
      const moves = g.moves ? `${g.moves} ${uci}` : uci;
      const plies = g.plies + 1;
      const fen = c.fen();
      const turn = c.turn();
      let end: { winner: "w" | "b" | null; reason: string } | null = null;
      if (c.isCheckmate()) end = { winner: seat, reason: "checkmate" };
      else if (c.isStalemate()) end = { winner: null, reason: "stalemate" };
      else if (c.isThreefoldRepetition()) end = { winner: null, reason: "repetition" };
      else if (c.isInsufficientMaterial()) end = { winner: null, reason: "insufficient material" };
      else if (c.isDrawByFiftyMoves()) end = { winner: null, reason: "50-move rule" };
      else if (plies >= DAILY.maxPlies) end = { winner: null, reason: "move limit" };
      if (end) {
        if (!(await finish(env, g, end.winner, end.reason, { moves, plies, fen, turn }))) return no("The game moved on. Here is the position now.", 409, { game: await state() });
        await pushTo(env, oppId, { title: "Daily game over", body: `${profile.username} played ${san}. ${end.reason === "checkmate" ? "Checkmate." : `Draw: ${end.reason}.`}`, url, tag });
      } else {
        const r = await db
          .prepare("UPDATE daily_games SET moves = ?, plies = ?, fen = ?, turn = ?, move_deadline = ?, draw_offer = NULL, warned = 0, updated_at = ? WHERE id = ? AND status = 'active' AND plies = ?")
          .bind(moves, plies, fen, turn, now + g.days * DAY, now, g.id, g.plies)
          .run();
        if (!r.meta.changes) return no("The game moved on. Here is the position now.", 409, { game: await state() });
        await pushTo(env, oppId, { title: "Your move", body: `${profile.username} played ${san}. Your move.`, url, tag });
      }
      await nudge();
      return json({ game: await state(), san });
    }
    if (path[2] === "resign") {
      if (!(await finish(env, g, seat === "w" ? "b" : "w", "resignation"))) return no("The game moved on. Here is the position now.", 409, { game: await state() });
      await pushTo(env, oppId, { title: "You won", body: `${profile.username} resigned your Daily game.`, url, tag });
      await nudge();
      return json({ game: await state() });
    }
    if (path[2] === "draw") {
      if (g.draw_offer === seat) return json({ game: gameOut(g, id, names) });
      if (g.draw_offer && g.draw_offer !== seat) {
        // they already offered: offering back accepts
        if (!(await finish(env, g, null, "agreement"))) return no("The game moved on.", 409, { game: await state() });
        await nudge();
        return json({ game: await state() });
      }
      await db.prepare("UPDATE daily_games SET draw_offer = ?, updated_at = ? WHERE id = ? AND status = 'active' AND plies = ?").bind(seat, now, g.id, g.plies).run();
      await pushTo(env, oppId, { title: "A draw offer", body: `${profile.username} offers a draw in your Daily game.`, url, tag });
      await nudge();
      return json({ game: await state() });
    }
    if (path[2] === "draw-answer") {
      if (!g.draw_offer || g.draw_offer === seat) return no("There is no draw offer to answer.", 409, { game: gameOut(g, id, names) });
      if (body.accept === true) {
        if (!(await finish(env, g, null, "agreement"))) return no("The game moved on.", 409, { game: await state() });
        await pushTo(env, oppId, { title: "Draw agreed", body: `${profile.username} accepted your draw offer.`, url, tag });
      } else await db.prepare("UPDATE daily_games SET draw_offer = NULL, updated_at = ? WHERE id = ?").bind(now, g.id).run();
      await nudge();
      return json({ game: await state() });
    }
  }
  return no("not found", 404);
}

/**
 * Three different players reporting a name hide it ("Legionary_XXXX") until it is reviewed (reports.reviewed;
 * scripts/reports.mjs). A guest's report is stored either way, but counts toward the three only when that guest
 * finished a game against the reported player (CC, 30 Dec 2026: one person could make three guests and hide
 * anyone's name).
 */
export async function afterReport(db: D1Database, reported: string) {
  const n = await db
    .prepare(
      `SELECT COUNT(DISTINCT r.reporter) AS n FROM reports r JOIN users u ON u.id = r.reporter
       WHERE r.reported = ?1 AND r.reason = 'offensive name' AND r.reviewed = 0
         AND (u.guest = 0 OR EXISTS (SELECT 1 FROM daily_games g WHERE g.status = 'over'
               AND ((g.white_id = r.reporter AND g.black_id = ?1) OR (g.black_id = r.reporter AND g.white_id = ?1))))`,
    )
    .bind(reported)
    .first<{ n: number }>();
  if ((n?.n ?? 0) >= 3) await db.prepare("UPDATE profiles SET hidden = 1 WHERE user_id = ?").bind(reported).run();
}

type Seek = { user_id: string; rating: number; days: number; rated: number; at: number; nudged: number };
/** The rating window of a search: ±150, wider by 100 every 6 hours it has waited. */
export const windowFor = (at: number, now = Date.now()) => DAILY.window + DAILY.windowStep * Math.floor(Math.max(0, now - at) / (DAILY.windowEveryHours * 3600_000));

/**
 * Pairs open searches (oldest first; `only`: just that player's, right after they asked). Two searches match when
 * both are rated or both casual, the ratings are inside the older search's window, neither blocked the other, they
 * were not each other's last random opponent, they have no game going together and both have room for a game.
 * The closest rating wins; the time per move is the older search's; White goes to whoever had White less often.
 */
export async function matchSeeks(env: DailyEnv, only?: string): Promise<string | null> {
  const db = env.DB;
  const now = Date.now();
  const all = (await db.prepare("SELECT * FROM daily_seeks WHERE ended = 0 ORDER BY at").all<Seek>()).results;
  let made: string | null = null;
  const used = new Set<string>();
  for (const s of only ? all.filter((x) => x.user_id === only) : all) {
    if (used.has(s.user_id)) continue;
    const lastOpp = async (u: string) =>
      (await db
        .prepare("SELECT CASE WHEN white_id = ?1 THEN black_id ELSE white_id END AS o FROM daily_games WHERE random = 1 AND (white_id = ?1 OR black_id = ?1) ORDER BY created_at DESC LIMIT 1")
        .bind(u)
        .first<{ o: string }>())?.o ?? null;
    const cands = all.filter((t) => t.user_id !== s.user_id && !used.has(t.user_id) && t.rated === s.rated);
    const older = (t: Seek) => (t.at < s.at ? t : s);
    let best: Seek | null = null;
    for (const t of cands.sort((a, b) => Math.abs(a.rating - s.rating) - Math.abs(b.rating - s.rating))) {
      if (Math.abs(t.rating - s.rating) > windowFor(older(t).at, now)) continue;
      if (await db.prepare("SELECT 1 FROM blocks WHERE (blocker = ?1 AND blocked = ?2) OR (blocker = ?2 AND blocked = ?1)").bind(s.user_id, t.user_id).first()) continue;
      if ((await lastOpp(s.user_id)) === t.user_id || (await lastOpp(t.user_id)) === s.user_id) continue;
      if (await pairActive(db, s.user_id, t.user_id)) continue;
      if ((await activeCount(db, s.user_id)) >= DAILY.maxActive || (await activeCount(db, t.user_id)) >= DAILY.maxActive) continue;
      best = t;
      break;
    }
    if (!best) continue;
    const whites = async (u: string) =>
      (await db.prepare("SELECT SUM(CASE WHEN white_id = ?1 THEN 1 ELSE -1 END) AS n FROM daily_games WHERE white_id = ?1 OR black_id = ?1").bind(u).first<{ n: number | null }>())?.n ?? 0;
    const [ws, wt] = [await whites(s.user_id), await whites(best.user_id)];
    const white = ws < wt ? s.user_id : wt < ws ? best.user_id : Math.random() < 0.5 ? s.user_id : best.user_id;
    const black = white === s.user_id ? best.user_id : s.user_id;
    const days = older(best).days;
    // claim both searches first: a second matcher running at the same time finds them gone
    const claim = await db.prepare("DELETE FROM daily_seeks WHERE user_id IN (?, ?) RETURNING user_id").bind(s.user_id, best.user_id).all<{ user_id: string }>();
    if (claim.results.length !== 2) continue;
    const gid = crypto.randomUUID();
    const start = new Chess().fen();
    await db
      .prepare("INSERT INTO daily_games (id, white_id, black_id, start_fen, fen, turn, days, move_deadline, status, created_at, updated_at, rated, random) VALUES (?, ?, ?, ?, ?, 'w', ?, ?, 'active', ?, ?, ?, 1)")
      .bind(gid, white, black, start, start, days, now + days * DAY, now, now, s.rated)
      .run();
    used.add(s.user_id).add(best.user_id);
    const names = await profiles(db, [white, black]);
    const url = `/?view=daily&game=${gid}`;
    for (const [u, o, mine] of [[white, black, true], [black, white, false]] as const) {
      const on = shownName(names.get(o) ?? { username: "your opponent" });
      await pushTo(env, u, { title: mine ? "Your move" : "Daily game on", body: mine ? `Your Daily opponent is ${on}. You play White: your move.` : `Your Daily opponent is ${on}. You play Black.`, url, tag: `daily-${gid}` });
      await hub(env).deliver(u, { t: "daily", id: gid, matched: true });
    }
    if (only) made = gid;
  }
  return made;
}

/** The hourly job: games out of time end, the "time nearly up" note (once a move), old rows go. */
export async function dailyCron(env: DailyEnv) {
  const db = env.DB;
  const now = Date.now();
  // Random Daily: pair what can be paired; a note at 24 h ("still looking"); a search ends quietly after 72 h
  await matchSeeks(env);
  const waiting = (await db.prepare("SELECT * FROM daily_seeks WHERE ended = 0 AND nudged = 0 AND at < ?").bind(now - DAILY.nudgeHours * 3600_000).all<Seek>()).results;
  for (const w of waiting) {
    await db.prepare("UPDATE daily_seeks SET nudged = 1 WHERE user_id = ?").bind(w.user_id).run();
    await pushTo(env, w.user_id, { title: "Still looking", body: "We're still finding you a Daily opponent. Want a ladder bot game meanwhile?", url: "/?view=friends", tag: "daily-seek" });
  }
  const old = (await db.prepare("UPDATE daily_seeks SET ended = 1 WHERE ended = 0 AND at < ? RETURNING user_id").bind(now - DAILY.seekHours * 3600_000).all<{ user_id: string }>()).results;
  await db.prepare("DELETE FROM daily_seeks WHERE ended = 1 AND at < ?").bind(now - (DAILY.seekHours * 3600_000 + 7 * DAY)).run();
  for (const o of old) {
    // the promise on the Looking card: "If nobody is found in 3 days, the search ends and we tell you"
    await pushTo(env, o.user_id, { title: "Search ended", body: "Nobody was found in 3 days, so your Random Daily search ended. Try again any time.", url: "/?view=friends", tag: "daily-seek" });
    await hub(env).deliver(o.user_id, { t: "daily" });
  }
  const late = (await db.prepare("SELECT * FROM daily_games WHERE status = 'active' AND move_deadline < ? LIMIT 200").bind(now).all<GameRow>()).results;
  for (const g of late) await settle(env, g);
  const soon = (
    await db.prepare("SELECT * FROM daily_games WHERE status = 'active' AND warned = 0 AND move_deadline < ? AND move_deadline >= ? LIMIT 200").bind(now + DAILY.warnHours * 3600_000, now).all<GameRow>()
  ).results;
  for (const g of soon) {
    const r = await db.prepare("UPDATE daily_games SET warned = 1 WHERE id = ? AND warned = 0 AND plies = ?").bind(g.id, g.plies).run();
    if (!r.meta.changes) continue;
    const mover = g.turn === "w" ? g.white_id : g.black_id;
    const opp = (await profiles(db, [g.turn === "w" ? g.black_id : g.white_id])).values().next().value;
    const hours = Math.max(1, Math.round((g.move_deadline - now) / 3600_000));
    await pushTo(env, mover, { title: "Time is nearly up", body: `${hours} ${hours === 1 ? "hour" : "hours"} left for your move against ${opp?.username ?? "your friend"}.`, url: `/?view=daily&game=${g.id}`, tag: `daily-${g.id}` });
  }
  await db.batch([
    db.prepare("DELETE FROM daily_games WHERE status = 'over' AND ended_at < ?").bind(now - DAILY.keepDays * DAY),
    db.prepare("DELETE FROM daily_invites WHERE at < ?").bind(now - DAILY.inviteDays * DAY),
    db.prepare("DELETE FROM rate_limits WHERE reset < ?").bind(now),
  ]);
}
