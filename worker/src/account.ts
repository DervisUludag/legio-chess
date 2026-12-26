// Optional sign-in, cloud save (docs/AUTH_PLAN.md). Firebase Auth proves who the user is; we keep the
// progress in our own D1. Every request carries a Firebase ID token (RS256 JWT), which is checked here
// against Google's public keys: no server secret.

export type AccountEnv = { DB: D1Database; FIREBASE_PROJECT_ID: string; AUTH_EMULATOR?: string };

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
  const pid = env.FIREBASE_PROJECT_ID;
  if (!pid || pid.startsWith("PASTE")) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  let header: { alg?: string; kid?: string }, claims: { iss?: string; aud?: string; sub?: string; exp?: number; iat?: number; auth_time?: number };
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
  if (env.AUTH_EMULATOR === "1" && header.alg === "none") return claims.sub;
  if (header.alg !== "RS256" || !header.kid) return null;
  const key = await googleKey(header.kid);
  if (!key) return null;
  const ok = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, b64urlBytes(parts[2]), new TextEncoder().encode(`${parts[0]}.${parts[1]}`));
  return ok ? claims.sub : null;
}

async function userFor(env: AccountEnv, uid: string, create: boolean): Promise<string | null> {
  const row = await env.DB.prepare("SELECT user_id FROM logins WHERE provider = 'firebase' AND subject = ?").bind(uid).first<{ user_id: string }>();
  if (row) return row.user_id;
  if (!create) return null;
  const id = crypto.randomUUID();
  await env.DB.batch([
    env.DB.prepare("INSERT INTO users (id, created_at) VALUES (?, ?)").bind(id, Date.now()),
    env.DB.prepare("INSERT INTO logins (provider, subject, user_id) VALUES ('firebase', ?, ?)").bind(uid, id),
  ]);
  return id;
}

/** /api/me/progress (GET, PUT) and /api/me (DELETE). */
export async function account(req: Request, env: AccountEnv, path: string[]): Promise<Response> {
  // Public check for the app (no token, always 200, so the browser logs no error): is cloud save on?
  if (path[1] === "status" && path.length === 2 && req.method === "GET")
    return json({ cloud: Boolean(env.DB && env.FIREBASE_PROJECT_ID && !env.FIREBASE_PROJECT_ID.startsWith("PASTE")) });
  const auth = req.headers.get("authorization") ?? "";
  const uid = auth.startsWith("Bearer ") ? await verifyIdToken(auth.slice(7), env) : null;
  if (!uid) return json({ error: "sign in again" }, 401);

  if (path.length === 1 && req.method === "DELETE") {
    const id = await userFor(env, uid, false);
    if (id)
      await env.DB.batch([
        env.DB.prepare("DELETE FROM progress WHERE user_id = ?").bind(id),
        env.DB.prepare("DELETE FROM logins WHERE user_id = ?").bind(id),
        env.DB.prepare("DELETE FROM users WHERE id = ?").bind(id),
      ]);
    return json({ deleted: true });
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
    let body: { data?: unknown; version?: number };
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
    // Optimistic concurrency: the write wins only if the device saw the latest version.
    const res = await env.DB.prepare(
      "INSERT INTO progress (user_id, data, version, updated_at) VALUES (?1, ?2, 1, ?3) ON CONFLICT(user_id) DO UPDATE SET data = ?2, version = version + 1, updated_at = ?3 WHERE progress.version = ?4",
    )
      .bind(id, data, now, body.version)
      .run();
    const row = await env.DB.prepare("SELECT data, version FROM progress WHERE user_id = ?").bind(id).first<{ data: string; version: number }>();
    if (!res.meta.changes) return json({ conflict: true, data: JSON.parse(row!.data), version: row!.version }, 409);
    return json({ version: row!.version });
  }
  return json({ error: "method" }, 405);
}
