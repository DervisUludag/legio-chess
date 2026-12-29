// Web Push without a third-party service (CC / Derviş, 28 Dec 2026): VAPID (RFC 8292, ES256 JWT) and the
// aes128gcm payload encryption (RFC 8291), with WebCrypto only. The push service (the browser maker's) sees only
// the encrypted bytes. Keys are Worker secrets: VAPID_PUBLIC (65-byte raw P-256 point, base64url), VAPID_PRIVATE
// (the 32-byte private scalar, base64url), VAPID_SUBJECT ("https://legiochess.com" or a mailto:).
export type PushEnv = { DB: D1Database; VAPID_PUBLIC?: string; VAPID_PRIVATE?: string; VAPID_SUBJECT?: string; AUTH_EMULATOR?: string };
export type PushSub = { endpoint: string; p256dh: string; auth: string };
export type PushMsg = { title: string; body: string; url: string; tag: string };

const enc = new TextEncoder();
export const b64u = (b: ArrayBuffer | Uint8Array) =>
  btoa(String.fromCharCode(...new Uint8Array(b)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
export const unb64u = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4)), (c) => c.charCodeAt(0));
const cat = (...parts: Uint8Array[]) => {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let o = 0;
  for (const p of parts) out.set(p, (o += p.length) - p.length);
  return out;
};
const hkdf = async (salt: Uint8Array, ikm: Uint8Array, info: Uint8Array, len: number) =>
  new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt, info }, await crypto.subtle.importKey("raw", ikm, "HKDF", false, ["deriveBits"]), len * 8));

export const pushReady = (env: PushEnv) => Boolean(env.VAPID_PUBLIC && env.VAPID_PRIVATE);

/** A push endpoint we accept: https (or a local test receiver when the auth emulator is on). */
export function okEndpoint(env: PushEnv, url: string): boolean {
  if (typeof url !== "string" || url.length > 800) return false;
  try {
    const u = new URL(url);
    if (u.protocol === "https:") return true;
    return Boolean(env.AUTH_EMULATOR) && u.protocol === "http:" && (u.hostname === "127.0.0.1" || u.hostname === "localhost");
  } catch {
    return false;
  }
}

async function vapidJwt(env: PushEnv, aud: string) {
  const pub = unb64u(env.VAPID_PUBLIC!);
  const key = await crypto.subtle.importKey(
    "jwk",
    { kty: "EC", crv: "P-256", x: b64u(pub.slice(1, 33)), y: b64u(pub.slice(33, 65)), d: env.VAPID_PRIVATE!, ext: true },
    { name: "ECDSA", namedCurve: "P-256" },
    false,
    ["sign"],
  );
  const head = b64u(enc.encode(JSON.stringify({ typ: "JWT", alg: "ES256" })));
  const body = b64u(enc.encode(JSON.stringify({ aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: env.VAPID_SUBJECT || "https://legiochess.com" })));
  const sig = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, enc.encode(`${head}.${body}`));
  return `${head}.${body}.${b64u(sig)}`;
}

/** RFC 8291: the payload encrypted for one subscription, as one aes128gcm record. */
export async function encrypt(sub: PushSub, payload: Uint8Array) {
  const ua = unb64u(sub.p256dh);
  const secret = unb64u(sub.auth);
  const eph = (await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"])) as CryptoKeyPair;
  const asPub = new Uint8Array((await crypto.subtle.exportKey("raw", eph.publicKey)) as ArrayBuffer);
  const uaKey = await crypto.subtle.importKey("raw", ua, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: uaKey } as unknown as SubtleCryptoDeriveKeyAlgorithm, eph.privateKey, 256));
  const ikm = await hkdf(secret, shared, cat(enc.encode("WebPush: info\0"), ua, asPub), 32);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(salt, ikm, enc.encode("Content-Encoding: aes128gcm\0"), 16);
  const nonce = await hkdf(salt, ikm, enc.encode("Content-Encoding: nonce\0"), 12);
  const key = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce }, key, cat(payload, new Uint8Array([2]))));
  const rs = new Uint8Array([0, 0, 16, 0]); // 4096
  return cat(salt, rs, new Uint8Array([asPub.length]), asPub, ct);
}

/** Sends one message to every device of a user; drops subscriptions the push service says are gone. */
export async function pushTo(env: PushEnv, userId: string, msg: PushMsg): Promise<number> {
  if (!pushReady(env)) return 0;
  const subs = (await env.DB.prepare("SELECT endpoint, p256dh, auth FROM push_subs WHERE user_id = ?").bind(userId).all<PushSub>()).results;
  let sent = 0;
  for (const s of subs) {
    try {
      const aud = new URL(s.endpoint).origin;
      const body = await encrypt(s, enc.encode(JSON.stringify(msg)));
      const res = await fetch(s.endpoint, {
        method: "POST",
        headers: {
          "content-encoding": "aes128gcm",
          "content-type": "application/octet-stream",
          ttl: "86400",
          urgency: "normal",
          topic: msg.tag.replace(/[^A-Za-z0-9_-]/g, "").slice(0, 32),
          authorization: `vapid t=${await vapidJwt(env, aud)}, k=${env.VAPID_PUBLIC}`,
        },
        body,
      });
      if (res.status === 404 || res.status === 410) await env.DB.prepare("DELETE FROM push_subs WHERE endpoint = ?").bind(s.endpoint).run();
      else if (res.ok) sent++;
    } catch {
      /* one device missed a note; the game itself is fine */
    }
  }
  return sent;
}
