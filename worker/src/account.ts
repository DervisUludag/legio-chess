// Optional sign-in, cloud save (docs/AUTH_PLAN.md). Firebase Auth proves who the user is; we keep the
// progress in our own D1. Every request carries a Firebase ID token (RS256 JWT), which is checked here
// against Google's public keys: no server secret.
import { guestName } from "./names";
import { judge, storeTitles } from "./titles";

export type AccountEnv = { DB: D1Database; FIREBASE_PROJECT_ID: string; AUTH_EMULATOR?: string; /** new guests per IP per day (default 5) */ GUESTS_PER_IP_DAY?: string };

/** The current Terms of Use / Privacy Policy version the app asks players to accept. */
export const TERMS_VERSION = "2026-12-27";

/** Monday of the week (UTC) as YYYY-MM-DD: the weekly board's key. */
export function weekOf(t = Date.now()): string {
  const d = new Date(t);
  const day = (d.getUTCDay() + 6) % 7; // Monday = 0
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - day)).toISOString().slice(0, 10);
}

const MAX_DATA = 32 * 1024;
const JWKS = "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com";

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });

const b64urlBytes = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4)), (c) => c.charCodeAt(0));
const b64urlJson = (s: string) => JSON.parse(new TextDecoder().decode(b64urlBytes(s)));

let keys: { at: number; byKid: Record<string, CryptoKey> } | null = null;
async function googleKey(kid: string): Promise<CryptoKey | null> {
  if (!keys || Date.now() - keys.at > 3600_000 || !keys.byKid[kid]) {
    const res = await fetch(JWKS);
    if (!res.ok) return null;
    const { keys: list } = (await res.json()) as { keys: (JsonWebKey & { kid: string })[] };
    const byKid: Record<string, CryptoKey> = {};
    for (const k of list) byKid[k.kid] = await crypto.subtle.importKey("jwk", k, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
    keys = { at: Date.now(), byKid };
  }
  return keys.byKid[kid] ?? null;
}

/** Returns the Firebase uid for a valid ID token, or null. */
export async function verifyIdToken(token: string, env: AccountEnv): Promise<string | null> {
  return (await verifyToken(token, env))?.uid ?? null;
}

/** The uid and sign-in provider of a valid token. */
export async function verifyToken(token: string, env: AccountEnv): Promise<{ uid: string; provider: string } | null> {
  const pid = env.FIREBASE_PROJECT_ID;
  if (!pid || pid.startsWith("PASTE")) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  let header: { alg?: string; kid?: string },
    claims: { iss?: string; aud?: string; sub?: string; exp?: number; iat?: number; auth_time?: number; firebase?: { sign_in_provider?: string } };
  try {
    header = b64urlJson(parts[0]);
    claims = b64urlJson(parts[1]);
  } catch {
    return null;
  }
  const now = Math.floor(Date.now() / 1000);
  if (claims.aud !== pid || claims.iss !== `https://securetoken.google.com/${pid}`) return null;
  if (!claims.sub || claims.sub.length > 128 || !claims.exp || claims.exp < now || (claims.iat ?? 0) > now + 60 || (claims.auth_time ?? 0) > now + 60)
    return null;
  // The local Firebase Auth emulator issues unsigned tokens. Accepted only when wrangler dev runs with
  // --var AUTH_EMULATOR:1 (npm run rooms:auth); never set in production.
  const who = { uid: claims.sub, provider: claims.firebase?.sign_in_provider ?? "unknown" };
  if (env.AUTH_EMULATOR === "1" && header.alg === "none") return who;
  if (header.alg !== "RS256" || !header.kid) return null;
  const key = await googleKey(header.kid);
  if (!key) return null;
  const ok = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, b64urlBytes(parts[2]), new TextEncoder().encode(`${parts[0]}.${parts[1]}`));
  return ok ? who : null;
}

/** The signed-in caller: Firebase uid, provider and our user row (null before the first save / register). */
export async function caller(req: Request, env: AccountEnv) {
  const auth = req.headers.get("authorization") ?? "";
  const who = auth.startsWith("Bearer ") ? await verifyToken(auth.slice(7), env) : null;
  if (!who) return null;
  const user = await env.DB.prepare("SELECT u.id, u.terms_version, u.guest, u.last_seen, u.random_at FROM logins l JOIN users u ON u.id = l.user_id WHERE l.provider = 'firebase' AND l.subject = ?")
    .bind(who.uid)
    .first<{ id: string; terms_version: string | null; guest: number; last_seen: number | null; random_at: number | null }>();
  if (user) {
    const now = Date.now();
    // a guest who linked an email (same Firebase uid, another provider) is a full account from now on; last_seen
    // (the 30-day guest clean-up) is written for guests only, at most once an hour: nothing new for members
    const upgrade = user.guest === 1 && who.provider !== "anonymous";
    if (upgrade || (user.guest === 1 && (!user.last_seen || now - user.last_seen > 3600_000))) {
      await env.DB.prepare(`UPDATE users SET last_seen = ?${upgrade ? ", guest = 0" : ""} WHERE id = ?`).bind(now, user.id).run();
      if (upgrade) user.guest = 0;
      user.last_seen = now;
    }
  }
  return { ...who, user };
}

/**
 * New guests per IP address: at most GUESTS_PER_IP_DAY (5) a day. The address is never stored: only a one-way
 * SHA-256 of the day, the address and the project id, as a rate_limits key that the hourly cron removes once its
 * day is over (CC, 30 Dec 2026). On top of Firebase's own limit (100 new accounts an hour per IP).
 */
async function guestAllowed(env: AccountEnv, req: Request): Promise<boolean> {
  const max = Number(env.GUESTS_PER_IP_DAY ?? 5) || 5;
  const ip = req.headers.get("CF-Connecting-IP") ?? "no-ip";
  const day = new Date().toISOString().slice(0, 10);
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${day}|${ip}|${env.FIREBASE_PROJECT_ID}`));
  const key = "guestip:" + [...new Uint8Array(digest)].slice(0, 16).map((b) => b.toString(16).padStart(2, "0")).join("");
  const now = Date.now();
  const end = Date.parse(day + "T00:00:00Z") + 86400_000;
  const row = await env.DB.prepare(
    `INSERT INTO rate_limits (key, n, reset) VALUES (?1, 1, ?2) ON CONFLICT(key) DO UPDATE SET
     n = CASE WHEN reset < ?3 THEN 1 ELSE n + 1 END, reset = CASE WHEN reset < ?3 THEN ?2 ELSE reset END RETURNING n`,
  )
    .bind(key, end, now)
    .first<{ n: number }>();
  return (row?.n ?? 0) <= max;
}

/** A guest's profile: the automatic name and a friend code (kept private: random opponents never see it). */
export async function guestProfile(env: AccountEnv, id: string): Promise<void> {
  const CODE = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  for (let i = 0; i < 8; i++) {
    const name = guestName();
    const code = "LEGIO-" + Array.from(crypto.getRandomValues(new Uint8Array(4)), (x) => CODE[x % CODE.length]).join("");
    try {
      // name_at 0: a guest may pick its own name at once (no 30-day wait for the automatic one)
      await env.DB.prepare("INSERT INTO profiles (user_id, username, username_lc, friend_code, name_at) VALUES (?, ?, ?, ?, 0)").bind(id, name, name.toLowerCase(), code).run();
      return;
    } catch {
      /* a name or code clash: draw again */
    }
  }
}

/** Deletes a user and every row that belongs to them (progress, social rows, links in results). */
export async function deleteUser(env: AccountEnv, id: string) {
  const d = env.DB;
  await d.batch([
    d.prepare("DELETE FROM progress WHERE user_id = ?").bind(id),
    d.prepare("DELETE FROM profiles WHERE user_id = ?").bind(id),
    d.prepare("DELETE FROM friend_requests WHERE from_id = ?1 OR to_id = ?1").bind(id),
    d.prepare("DELETE FROM friendships WHERE a = ?1 OR b = ?1").bind(id),
    d.prepare("DELETE FROM blocks WHERE blocker = ?1 OR blocked = ?1").bind(id),
    d.prepare("DELETE FROM invites WHERE from_id = ?1 OR to_id = ?1").bind(id),
    d.prepare("DELETE FROM daily_games WHERE white_id = ?1 OR black_id = ?1").bind(id),
    d.prepare("DELETE FROM daily_invites WHERE from_id = ?1 OR to_id = ?1").bind(id),
    d.prepare("DELETE FROM daily_seeks WHERE user_id = ?").bind(id),
    d.prepare("DELETE FROM push_subs WHERE user_id = ?").bind(id),
    d.prepare("DELETE FROM rate_limits WHERE key LIKE '%:' || ?").bind(id),
    d.prepare("DELETE FROM reports WHERE reporter = ?1 OR reported = ?1").bind(id),
    d.prepare("DELETE FROM weekly WHERE user_id = ?").bind(id),
    d.prepare("DELETE FROM global_week WHERE user_id = ?").bind(id),
    d.prepare("DELETE FROM ratings WHERE user_id = ?").bind(id),
    d.prepare("UPDATE online_results SET winner_id = NULL WHERE winner_id = ?").bind(id),
    d.prepare("UPDATE online_results SET loser_id = NULL WHERE loser_id = ?").bind(id),
    d.prepare("DELETE FROM logins WHERE user_id = ?").bind(id),
    d.prepare("DELETE FROM users WHERE id = ?").bind(id),
  ]);
}

/**
 * The nightly guest clean-up: a guest (anonymous account) not seen for 30 days is deleted with its games. A game
 * still running against it ends as an unrated draw ("abandoned"); the other player keeps it on their list.
 */
export async function cleanGuests(env: AccountEnv, before: number): Promise<number> {
  const db = env.DB;
  const gone = (await db.prepare("SELECT id FROM users WHERE guest = 1 AND COALESCE(last_seen, created_at) < ? LIMIT 200").bind(before).all<{ id: string }>()).results;
  for (const g of gone) await removeGuest(env, g.id);
  return gone.length;
}

/**
 * Removes one guest: a game still running against it ends as an unrated draw ("abandoned"); the other player keeps
 * it on their list ("A former player"), the guest's side points nowhere; then every row of the guest goes. Used by the
 * nightly clean-up and by a guest who signs in to an existing account instead (POST /api/me/guest/leave).
 */
export async function removeGuest(env: AccountEnv, id: string): Promise<void> {
  const db = env.DB;
  await db
    .prepare("UPDATE daily_games SET status = 'over', winner = NULL, reason = 'abandoned', rated = 0, draw_offer = NULL, ended_at = ?2, updated_at = ?2 WHERE status = 'active' AND (white_id = ?1 OR black_id = ?1)")
    .bind(id, Date.now())
    .run();
  await db.batch([
    db.prepare("UPDATE daily_games SET white_id = 'gone' WHERE white_id = ?").bind(id),
    db.prepare("UPDATE daily_games SET black_id = 'gone' WHERE black_id = ?").bind(id),
  ]);
  await deleteUser(env, id);
}

export async function userFor(env: AccountEnv, uid: string, create: boolean, terms = false): Promise<string | null> {
  const row = await env.DB.prepare("SELECT user_id FROM logins WHERE provider = 'firebase' AND subject = ?").bind(uid).first<{ user_id: string }>();
  if (row) return row.user_id;
  if (!create) return null;
  const id = crypto.randomUUID();
  await env.DB.batch([
    env.DB.prepare("INSERT INTO users (id, created_at, terms_at, terms_version) VALUES (?, ?, ?, ?)").bind(id, Date.now(), terms ? Date.now() : null, terms ? TERMS_VERSION : null),
    env.DB.prepare("INSERT INTO logins (provider, subject, user_id) VALUES ('firebase', ?, ?)").bind(uid, id),
  ]);
  return id;
}

/** XP and solved-puzzle counts in a saved progress object (for the weekly board's self-reported gains). */
function counts(data: unknown): { xp: number; puzzles: number } {
  const d = (data ?? {}) as { xp?: unknown; puzzles?: unknown };
  return { xp: Math.max(0, Math.floor(Number(d.xp) || 0)), puzzles: Array.isArray(d.puzzles) ? d.puzzles.length : 0 };
}

/** /api/me/progress (GET, PUT), /api/me/profile, /api/me/register and /api/me (DELETE). */
export async function account(req: Request, env: AccountEnv, path: string[]): Promise<Response> {
  // Public check for the app (no token, always 200, so the browser logs no error): is cloud save on?
  if (path[1] === "status" && path.length === 2 && req.method === "GET")
    return json({ cloud: Boolean(env.DB && env.FIREBASE_PROJECT_ID && !env.FIREBASE_PROJECT_ID.startsWith("PASTE")) });
  const me = await caller(req, env);
  if (!me) return json({ error: "sign in again" }, 401);
  const uid = me.uid;

  if (path.length === 1 && req.method === "DELETE") {
    if (me.user) await deleteUser(env, me.user.id);
    return json({ deleted: true });
  }

  // A guest that signs in to an account it already has (Google or email already in use): the guest's games can't be
  // moved to another account. GET /api/me/guest says what it leaves (games running, games in all); POST
  // /api/me/guest/leave, after the player said yes, ends the running ones as unrated draws and removes the guest.
  if (path[1] === "guest" && (path.length === 2 || (path.length === 3 && path[2] === "leave"))) {
    if (!me.user || me.user.guest !== 1 || me.provider !== "anonymous") return json({ error: "Only a guest can do that.", code: 403 });
    if (path.length === 2 && req.method === "GET") {
      const r = await env.DB.prepare("SELECT COUNT(*) AS games, COALESCE(SUM(status = 'active'), 0) AS active FROM daily_games WHERE white_id = ?1 OR black_id = ?1")
        .bind(me.user.id)
        .first<{ games: number; active: number }>();
      return json({ games: r?.games ?? 0, active: r?.active ?? 0 });
    }
    if (path.length === 3 && req.method === "POST") {
      await removeGuest(env, me.user.id);
      return json({ left: true });
    }
    return json({ error: "not found" }, 404);
  }

  // GET /api/me/profile: who am I to the server (nothing is created)
  if (path[1] === "profile" && path.length === 2 && req.method === "GET") {
    const p = me.user
      ? await env.DB.prepare("SELECT username, friend_code, name_at FROM profiles WHERE user_id = ?").bind(me.user.id).first<{ username: string; friend_code: string; name_at: number }>()
      : null;
    return json({
      registered: Boolean(me.user),
      needsTerms: !me.user || me.user.terms_version !== TERMS_VERSION,
      termsVersion: TERMS_VERSION,
      username: p?.username ?? null,
      guest: Boolean(me.user?.guest),
      friendCode: p?.friend_code ?? null,
      nameChangeAt: p ? p.name_at + 30 * 86400_000 : null,
    });
  }

  // POST /api/me/register {age: "13+", terms}: the one checkbox "I am 13 or older and I agree to the Terms…"
  if (path[1] === "register" && path.length === 2 && req.method === "POST") {
    let body: { age?: string; terms?: string; guest?: boolean } = {};
    try {
      body = await req.json();
    } catch {
      /* checked below */
    }
    if (body.age !== "13+") return json({ error: "age" }, 400);
    if (body.terms !== TERMS_VERSION) return json({ error: "terms", termsVersion: TERMS_VERSION }, 400);
    // a new guest (never one that already exists): a few a day per network
    if (me.provider === "anonymous" && !me.user && !(await guestAllowed(env, req)))
      return json({ error: "Too many guest games were started from this network today. Sign in, or try again tomorrow.", code: 429, guestLimit: true });
    if (me.user) await env.DB.prepare("UPDATE users SET terms_at = ?, terms_version = ? WHERE id = ?").bind(Date.now(), TERMS_VERSION, me.user.id).run();
    else await userFor(env, uid, true, true);
    // a guest (Firebase anonymous sign-in, Random Daily): marked, and an automatic name so it can play at once
    if (me.provider === "anonymous") {
      const id = (await userFor(env, uid, false))!;
      // the guest's terms box covered the Random Daily notice too
      await env.DB.prepare("UPDATE users SET guest = 1, last_seen = ?1, random_at = COALESCE(random_at, ?1) WHERE id = ?2").bind(Date.now(), id).run();
      if (!(await env.DB.prepare("SELECT 1 FROM profiles WHERE user_id = ?").bind(id).first())) await guestProfile(env, id);
    }
    return json({ ok: true, guest: me.provider === "anonymous" });
  }

  if (path[1] !== "progress" || path.length !== 2) return json({ error: "not found" }, 404);
  if (req.method === "GET") {
    const id = await userFor(env, uid, false);
    const row = id
      ? await env.DB.prepare("SELECT data, version, updated_at FROM progress WHERE user_id = ?")
          .bind(id)
          .first<{ data: string; version: number; updated_at: number }>()
      : null;
    return json(row ? { data: JSON.parse(row.data), version: row.version, updatedAt: row.updated_at } : { data: null, version: 0 });
  }
  if (req.method === "PUT") {
    const text = await req.text();
    if (text.length > MAX_DATA + 64) return json({ error: "too large" }, 413);
    let body: { data?: unknown; version?: number; titles?: unknown; soft?: boolean };
    try {
      body = JSON.parse(text);
    } catch {
      return json({ error: "bad json" }, 400);
    }
    if (!body.data || typeof body.data !== "object" || typeof body.version !== "number") return json({ error: "bad body" }, 400);
    const data = JSON.stringify(body.data);
    if (data.length > MAX_DATA) return json({ error: "too large" }, 413);
    const id = (await userFor(env, uid, true))!;
    const now = Date.now();
    const before = await env.DB.prepare("SELECT data FROM progress WHERE user_id = ?").bind(id).first<{ data: string }>();
    // Optimistic concurrency: the write wins only if the device saw the latest version.
    const res = await env.DB.prepare(
      "INSERT INTO progress (user_id, data, version, updated_at) VALUES (?1, ?2, 1, ?3) ON CONFLICT(user_id) DO UPDATE SET data = ?2, version = version + 1, updated_at = ?3 WHERE progress.version = ?4",
    )
      .bind(id, data, now, body.version)
      .run();
    const row = await env.DB.prepare("SELECT data, version FROM progress WHERE user_id = ?").bind(id).first<{ data: string; version: number }>();
    // another device saved first: 409 for older apps; an app that says soft gets 200 + {conflict} (no console error
    // for an ordinary merge)
    if (!res.meta.changes) return json({ conflict: true, data: JSON.parse(row!.data), version: row!.version }, body.soft === true ? 200 : 409);
    // weekly board (self-reported): only increases count, the first save of an account counts nothing
    if (before) {
      const a = counts(JSON.parse(before.data));
      const b = counts(body.data);
      const xp = Math.min(5000, Math.max(0, b.xp - a.xp));
      const pz = Math.min(200, Math.max(0, b.puzzles - a.puzzles));
      if (xp || pz)
        await env.DB.prepare(
          "INSERT INTO weekly (user_id, week, xp, puzzles) VALUES (?1, ?2, ?3, ?4) ON CONFLICT(user_id, week) DO UPDATE SET xp = xp + ?3, puzzles = puzzles + ?4",
        )
          .bind(id, weekOf(now), xp, pz)
          .run();
    }
    // the titles next to the name (titles.ts): only what the saved progress backs is stored
    const t = judge(body.data, body.titles);
    await storeTitles(env, id, t);
    return json({ version: row!.version, titles: { aquilifer: t.aquilifer, rank: t.rank, avatar: t.avatar, refused: t.refused } });
  }
  return json({ error: "method" }, 405);
}
