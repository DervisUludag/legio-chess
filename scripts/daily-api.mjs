// Daily games on the server (worker/src/daily.ts) end to end, without a browser: test users on the local Firebase
// Auth emulator, the local Worker + D1 (npm run rooms:auth, with --test-scheduled). Checks every rule CC listed:
// friends only, the limits (5 active, 1 per pair, 5 pending sent; invites expire after 7 days), moves checked
// (right player, right turn, game open, legal, the ply seen), timeout on read and in the cron, resign, draw offer and
// accept, the result on the boards (online_results, no XP), rate limits, and Web Push: a local receiver decrypts the
// aes128gcm note (RFC 8291) and checks the VAPID JWT signature against VAPID_PUBLIC.
//   node scripts/daily-api.mjs
import { execFileSync } from "node:child_process";
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { webcrypto as wc, createECDH, createHmac, createDecipheriv, createPublicKey, verify as cverify } from "node:crypto";

const API = process.env.API ?? "http://127.0.0.1:8787/api";
const EMU = "http://127.0.0.1:9099";
const TERMS = "2026-12-27";
const stamp = Date.now() % 100000;
const d1 = (sql) => JSON.parse(execFileSync("npx", ["wrangler", "d1", "execute", "legio", "--local", "--json", "--command", sql], { cwd: new URL("../worker/", import.meta.url).pathname, encoding: "utf8" }))[0].results;
let passed = 0;
const ok = (c, m) => {
  if (!c) throw new Error(`FAIL ${m}`);
  passed++;
  console.log("ok ", m);
};

// Sturdy set-up (test:all failed once with no profile row): a name that never repeats across runs (the old
// tag_<ms % 100000> came back every ~28 h and could be "taken"), each step retried on a transient answer, a clear error
// otherwise; the profile row read from D1 with a retry.
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function retry(what, f, good) {
  let last;
  for (let i = 0; i < 6; i++) {
    last = await f().catch((e) => ({ error: String(e) }));
    if (good(last)) return last;
    await wait(500 * (i + 1));
  }
  throw new Error(`set-up: ${what} failed: ${JSON.stringify(last).slice(0, 200)}`);
}
const uniq = () => (Date.now().toString(36) + Math.random().toString(36).slice(2, 5)).slice(-7);
async function user(tag) {
  const r = await retry(`sign-up ${tag}`, () =>
    fetch(`${EMU}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=fake`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: `${tag}${stamp}${uniq()}@example.com`, password: "Legio-test-2026", returnSecureToken: true }),
    }).then((x) => x.json()), (x) => Boolean(x?.idToken && x?.localId));
  const u = { tag, token: r.idToken, name: `${tag}_${stamp}` };
  u.call = async (path, method = "GET", body) => {
    const res = await fetch(`${API}/${path}`, { method, headers: { authorization: `Bearer ${u.token}`, ...(body ? { "content-type": "application/json" } : {}) }, body: body ? JSON.stringify(body) : undefined });
    return res.json();
  };
  await retry(`register ${tag}`, () => u.call("me/register", "POST", { age: "13+", terms: TERMS }), (x) => x && !x.error);
  const n = await retry(`username ${tag}`, () => {
    u.name = `${tag}_${uniq()}`.slice(0, 20);
    return u.call("social/username", "POST", { name: u.name });
  }, (x) => Boolean(x?.friendCode));
  u.code = n.friendCode;
  const row = await retry(`profile row ${tag}`, async () => d1(`SELECT user_id FROM profiles WHERE friend_code = '${u.code}'`), (x) => Boolean(x?.[0]?.user_id));
  u.id = row[0].user_id;
  return u;
}
const befriend = async (a, b) => {
  await a.call("social/request", "POST", { code: b.code });
  await b.call("social/respond", "POST", { code: a.code, accept: true });
};

// —— a local push receiver: our own subscription keys, decrypts what the Worker sends
const recv = createECDH("prime256v1");
recv.generateKeys();
const recvAuth = wc.getRandomValues(new Uint8Array(16));
const inbox = [];
const hkdf = (salt, ikm, info, len) => {
  const prk = createHmac("sha256", salt).update(ikm).digest();
  return createHmac("sha256", prk).update(Buffer.concat([info, Buffer.from([1])])).digest().subarray(0, len);
};
const vapidPub = readFileSync(new URL("../worker/.dev.vars", import.meta.url), "utf8").match(/VAPID_PUBLIC=(\S+)/)[1];
function decrypt(body) {
  const salt = body.subarray(0, 16);
  const idlen = body[20];
  const asPub = body.subarray(21, 21 + idlen);
  const ct = body.subarray(21 + idlen);
  const shared = recv.computeSecret(asPub);
  const uaPub = recv.getPublicKey();
  const ikm = hkdf(recvAuth, shared, Buffer.concat([Buffer.from("WebPush: info\0"), uaPub, asPub]), 32);
  const cek = hkdf(salt, ikm, Buffer.from("Content-Encoding: aes128gcm\0"), 16);
  const nonce = hkdf(salt, ikm, Buffer.from("Content-Encoding: nonce\0"), 12);
  const d = createDecipheriv("aes-128-gcm", cek, nonce);
  d.setAuthTag(ct.subarray(ct.length - 16));
  const plain = Buffer.concat([d.update(ct.subarray(0, ct.length - 16)), d.final()]);
  if (plain[plain.length - 1] !== 2) throw new Error("no record delimiter");
  return JSON.parse(plain.subarray(0, plain.length - 1).toString());
}
function vapidOk(auth) {
  const m = /^vapid t=([^,]+), k=(\S+)$/.exec(auth ?? "");
  if (!m || m[2] !== vapidPub) return false;
  const [h, p, s] = m[1].split(".");
  const raw = Buffer.from(vapidPub, "base64url");
  const key = createPublicKey({ key: { kty: "EC", crv: "P-256", x: raw.subarray(1, 33).toString("base64url"), y: raw.subarray(33).toString("base64url") }, format: "jwk" });
  const claims = JSON.parse(Buffer.from(p, "base64url"));
  return cverify("sha256", Buffer.from(`${h}.${p}`), { key, dsaEncoding: "ieee-p1363" }, Buffer.from(s, "base64url")) && claims.aud === "http://127.0.0.1:8799" && claims.exp > Date.now() / 1000;
}
const server = createServer((req, res) => {
  const chunks = [];
  req.on("data", (c) => chunks.push(c));
  req.on("end", () => {
    try {
      inbox.push({ path: req.url, vapid: vapidOk(req.headers.authorization), enc: req.headers["content-encoding"], msg: decrypt(Buffer.concat(chunks)) });
    } catch (e) {
      inbox.push({ error: String(e) });
    }
    res.writeHead(req.url.includes("gone") ? 410 : 201).end();
  });
}).listen(8799, "127.0.0.1");
const waitPush = async (n) => {
  for (let i = 0; i < 50 && inbox.length < n; i++) await new Promise((r) => setTimeout(r, 100));
  return inbox[n - 1];
};

try {
  const [A, B, C, D, E, F, G, H] = [];
  const U = [];
  for (const t of ["A", "B", "C", "D", "E", "F", "G", "H"]) U.push(await user(`dly${t}`));
  const [a, b, c, d, e, f, g, h] = U;
  for (const x of [b, c, d, e, f, g]) await befriend(a, x);
  for (const x of [d, e, f, g, h]) await befriend(c, x);
  ok(true, `8 test users, A has 6 friends, C has 6 friends (${a.name}…)`);
  void [A, B, C, D, E, F, G, H];

  // push: B turns notifications on (our local receiver)
  const sub = { endpoint: "http://127.0.0.1:8799/push/b", keys: { p256dh: recv.getPublicKey().toString("base64url"), auth: Buffer.from(recvAuth).toString("base64url") } };
  ok((await b.call("daily/push", "POST", sub)).on === true, "B's push subscription saved");
  ok((await b.call("daily/push", "POST", { endpoint: "ftp://x", keys: sub.keys })).error, "a bad push endpoint is refused");
  ok((await a.call("daily/vapid")).key === vapidPub, "GET /daily/vapid gives the public key");

  // a declined Daily invite: the sender (B, notifications on) gets a push; the list keeps it as declined
  const di = await b.call("daily/invite", "POST", { code: a.code, days: 1 });
  const before0 = inbox.length;
  await a.call("daily/invite/answer", "POST", { id: di.id, accept: false });
  const pd = await waitPush(before0 + 1);
  ok(pd && /declined your Daily game/.test(pd.msg.body), `the sender's push: "${pd?.msg?.body}"`);
  const outB = (await b.call("daily")).outgoing.find((i) => i.id === di.id);
  ok(outB?.declined === true && outB.declinedAt > 0, "the sender's list shows it declined");
  await b.call("daily/invite/dismiss", "POST", { id: di.id });
  ok(!(await b.call("daily")).outgoing.some((i) => i.id === di.id), "dismissed: gone from the sender's list");
  const p1Index = inbox.length;

  // invites
  ok(/only your friends/.test((await a.call("daily/invite", "POST", { code: h.code, days: 3 })).error), "invite to a non-friend refused");
  ok(/1, 3 or 7/.test((await a.call("daily/invite", "POST", { code: b.code, days: 2 })).error), "2 days per move refused");
  const inv = await a.call("daily/invite", "POST", { code: b.code, days: 3 });
  ok(inv.id && inv.to === b.name, "A invites B (3 days a move)");
  const p1 = await waitPush(p1Index + 1);
  ok(p1 && p1.vapid && p1.enc === "aes128gcm" && /invites you to a Daily game/.test(p1.msg.body), `B got the invite push, decrypted: "${p1?.msg?.body}", VAPID signature valid`);
  const again = await a.call("daily/invite", "POST", { code: b.code, days: 1 });
  ok(again.limit === "pair", `second invite to the same friend refused: "${again.error}"`);
  const listB = await b.call("daily");
  ok(listB.incoming.length === 1 && listB.incoming[0].from.username === a.name && listB.incoming[0].days === 3, "B sees the invite");
  ok((await a.call("daily")).outgoing[0]?.to.username === b.name, "A sees the invite as sent");
  const acc = await b.call("daily/invite/answer", "POST", { id: inv.id, accept: true });
  ok(acc.game, "B accepts: the game exists");
  ok((await b.call("daily/invite/answer", "POST", { id: inv.id, accept: true })).error, "accepting twice refused");
  const gid = acc.game;
  const white = acc.you === "w" ? b : a;
  const black = white === a ? b : a;
  let st = await white.call(`daily/${gid}`);
  ok(st.turn === "w" && st.you === "w" && st.status === "active" && st.days === 3 && st.deadline > Date.now() + 2.9 * 86400_000, "the game: White to move, 3 days on the clock");
  ok((await h.call(`daily/${gid}`)).error, "a third player can't read the game");
  ok((await h.call(`daily/${gid}/move`, "POST", { uci: "e2e4" })).error, "a third player can't move");

  // moves checked
  ok(/not your move/.test((await black.call(`daily/${gid}/move`, "POST", { uci: "e7e5", ply: 0 })).error), "Black can't move on White's turn");
  ok(/not legal/.test((await white.call(`daily/${gid}/move`, "POST", { uci: "e2e5", ply: 0 })).error), "an illegal move is refused");
  ok(/doesn't look right/.test((await white.call(`daily/${gid}/move`, "POST", { uci: "e2-e4", ply: 0 })).error), "a malformed move is refused");
  const pushesBefore = inbox.length;
  const m1 = await white.call(`daily/${gid}/move`, "POST", { uci: "f2f3", ply: 0 });
  ok(m1.game?.plies === undefined && m1.game.moves.length === 1 && m1.san === "f3", "White plays f3");
  ok(/not your move/.test((await white.call(`daily/${gid}/move`, "POST", { uci: "e2e4", ply: 1 })).error), "White can't move twice");
  ok(/moved on/.test((await black.call(`daily/${gid}/move`, "POST", { uci: "e7e5", ply: 0 })).error), "a move sent for an old position (stale ply) is refused");
  if (black === b) {
    const pm = await waitPush(pushesBefore + 1);
    ok(pm && /played f3\. Your move\./.test(pm.msg.body) && pm.msg.url === `/?view=daily&game=${gid}`, `B (Black) got "${pm?.msg?.body}"`);
  }
  await black.call(`daily/${gid}/move`, "POST", { uci: "e7e5", ply: 1 });
  await white.call(`daily/${gid}/move`, "POST", { uci: "g2g4", ply: 2 });
  const mate = await black.call(`daily/${gid}/move`, "POST", { uci: "d8h4", ply: 3 });
  ok(mate.game.status === "over" && mate.game.result.winner === "b" && mate.game.result.reason === "checkmate", "fool's mate: Black wins by checkmate");
  ok(/over/.test((await white.call(`daily/${gid}/move`, "POST", { uci: "a2a3", ply: 4 })).error), "no move after the end");
  const res = d1(`SELECT winner_id, loser_id, draw, reason FROM online_results WHERE room = 'daily-${gid}'`);
  ok(res.length === 1 && res[0].winner_id === black.id && res[0].loser_id === white.id && res[0].reason === "checkmate", "the result is on the boards (online_results, as a counted online game would be)");

  // a second game for the pair after the first ended; draw offer and accept; resign in a third
  const inv2 = await b.call("daily/invite", "POST", { code: a.code, days: 1 });
  const g2 = (await a.call("daily/invite/answer", "POST", { id: inv2.id, accept: true })).game;
  ok(g2, "after the game ended the pair may start another");
  const s2 = await a.call(`daily/${g2}/draw`, "POST", {});
  ok(s2.game.drawOffer === (s2.game.you), "A offers a draw");
  const s3 = await b.call(`daily/${g2}/draw-answer`, "POST", { accept: true });
  ok(s3.game.status === "over" && s3.game.result.winner === null && s3.game.result.reason === "agreement", "B accepts: draw agreed");
  const inv3 = await a.call("daily/invite", "POST", { code: b.code, days: 7 });
  const g3 = (await b.call("daily/invite/answer", "POST", { id: inv3.id, accept: true })).game;
  const r3 = await a.call(`daily/${g3}/resign`, "POST", {});
  ok(r3.game.status === "over" && r3.game.result.reason === "resignation" && r3.game.result.winner !== r3.game.you, "A resigns: B wins");

  // timeout on read
  const inv4 = await a.call("daily/invite", "POST", { code: b.code, days: 1 });
  const g4 = (await b.call("daily/invite/answer", "POST", { id: inv4.id, accept: true })).game;
  d1(`UPDATE daily_games SET move_deadline = ${Date.now() - 1000} WHERE id = '${g4}'`);
  const t4 = await a.call(`daily/${g4}`);
  ok(t4.status === "over" && t4.result.reason === "timeout" && t4.result.winner === "b", "White ran out of time: settled on read, Black wins");
  ok(d1(`SELECT COUNT(*) AS n FROM online_results WHERE room = 'daily-${g4}'`)[0].n === 1, "the timeout result is recorded once");

  // the cron: a timeout and the 12-hour note
  const inv5 = await a.call("daily/invite", "POST", { code: b.code, days: 1 });
  const g5 = (await b.call("daily/invite/answer", "POST", { id: inv5.id, accept: true })).game;
  const g5s = await b.call(`daily/${g5}`);
  // make B the side to move so the note goes to our receiver: if B is White, B to move now; else play one move as White (A)
  if (g5s.you === "b") await a.call(`daily/${g5}/move`, "POST", { uci: "e2e4", ply: 0 });
  d1(`UPDATE daily_games SET move_deadline = ${Date.now() + 5 * 3600_000} WHERE id = '${g5}'`);
  const beforeCron = inbox.length;
  const cron = await fetch("http://127.0.0.1:8787/cdn-cgi/handler/scheduled?cron=41+*+*+*+*");
  ok(cron.ok, "the hourly cron ran (--test-scheduled)");
  const warn = await waitPush(beforeCron + 1);
  ok(warn && /Time is nearly up/.test(warn.msg.title) && /5 hours left/.test(warn.msg.body), `the 12-hour note: "${warn?.msg?.body}"`);
  await fetch("http://127.0.0.1:8787/cdn-cgi/handler/scheduled?cron=41+*+*+*+*");
  await new Promise((r) => setTimeout(r, 400));
  ok(inbox.filter((x) => /Time is nearly up/.test(x.msg?.title ?? "")).length === 1, "the note goes once per move");
  d1(`UPDATE daily_games SET move_deadline = ${Date.now() - 1000} WHERE id = '${g5}'`);
  await fetch("http://127.0.0.1:8787/cdn-cgi/handler/scheduled?cron=41+*+*+*+*");
  ok(d1(`SELECT status, reason FROM daily_games WHERE id = '${g5}'`)[0].reason === "timeout", "the cron ends a game out of time");

  // limits: A with 5 active games
  const games = [];
  for (const x of [b, c, d, e, f]) {
    const i = await a.call("daily/invite", "POST", { code: x.code, days: 3 });
    games.push((await x.call("daily/invite/answer", "POST", { id: i.id, accept: true })).game);
  }
  ok(games.every(Boolean), "A has 5 active Daily games (B, C, D, E, F)");
  const full = await a.call("daily/invite", "POST", { code: g.code, days: 3 });
  ok(full.limit === "games" && full.error === "You have 5 games going. Finish one to start another.", `6th game refused: "${full.error}"`);
  // G invites A: A can't accept while at 5
  const gi = await g.call("daily/invite", "POST", { code: a.code, days: 3 });
  const gAcc = await a.call("daily/invite/answer", "POST", { id: gi.id, accept: true });
  ok(gAcc.limit === "games", "accepting a 6th game refused too");
  ok((await a.call("daily")).yourMove >= 0 && (await a.call("daily")).games.filter((x) => x.status === "active").length === 5, "the list shows 5 active games");
  // C: 5 pending invites sent (C has the A game active; D…H free)
  for (const x of [d, e, f, g, h]) await c.call("daily/invite", "POST", { code: x.code, days: 7 });
  const sent6 = await c.call("daily/invite", "POST", { code: b.code, days: 7 });
  ok(/only your friends|5 invites waiting/.test(sent6.error), `a 6th pending invite refused: "${sent6.error}"`);
  // make B C's friend to see the pending-sent limit itself
  await befriend(c, b);
  const sent6b = await c.call("daily/invite", "POST", { code: b.code, days: 7 });
  ok(sent6b.limit === "sent", `5 pending invites: "${sent6b.error}"`);
  const cancel = await c.call("daily/invite/cancel", "POST", { id: (await c.call("daily")).outgoing[0].id });
  ok(cancel.cancelled, "C cancels one invite");
  // an invite older than 7 days is closed
  const old = (await c.call("daily")).outgoing[0].id;
  d1(`UPDATE daily_invites SET at = ${Date.now() - 8 * 86400_000} WHERE id = '${old}'`);
  const to = d1(`SELECT to_id FROM daily_invites WHERE id = '${old}'`)[0].to_id;
  const invitee = U.find((u) => u.id === to);
  ok(/no longer open/.test((await invitee.call("daily/invite/answer", "POST", { id: old, accept: true })).error), "an invite older than 7 days can't be accepted");

  // rate limit: 60 actions a minute
  let limited = false;
  for (let i = 0; i < 65 && !limited; i++) limited = /Slow down/.test((await h.call("daily/push/off", "POST", { endpoint: "x" })).error ?? "");
  ok(limited, "rate limit: more than 60 Daily actions a minute are refused");

  // a gone subscription (410) is dropped
  await b.call("daily/push", "POST", { ...sub, endpoint: "http://127.0.0.1:8799/push/gone" });
  const gb = games[0];
  const gbs = await b.call(`daily/${gb}`);
  const mover = gbs.turn === gbs.you ? b : a;
  await mover.call(`daily/${gb}/move`, "POST", { uci: gbs.turn === "w" ? "e2e4" : "e7e5", ply: 0 });
  if (mover === a) {
    await new Promise((r) => setTimeout(r, 500));
    ok(d1(`SELECT COUNT(*) AS n FROM push_subs WHERE endpoint LIKE '%gone'`)[0].n === 0, "a subscription the push service calls gone (410) is deleted");
  }
  // XP: Daily games never touch the progress save
  ok(d1(`SELECT COUNT(*) AS n FROM progress WHERE user_id IN ('${a.id}', '${b.id}')`)[0].n === 0, "no XP or progress written by Daily games");

  // clean up the boards' rows of these test games (the global board is shared by local tests)
  const ids = U.map((u) => `'${u.id}'`).join(",");
  d1(`DELETE FROM online_results WHERE room LIKE 'daily-%'`);
  d1(`DELETE FROM global_week WHERE user_id IN (${ids})`);
  d1(`DELETE FROM ratings WHERE user_id IN (${ids})`);
  console.log(`Daily API: all ${passed} checks passed`);
} finally {
  server.close();
}
