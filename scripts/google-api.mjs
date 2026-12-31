// "Continue with Google" on the server, without a browser: Google sign-ins come from the Auth emulator's fake IdP
// (accounts:signInWithIdp with an unsigned id_token, provider google.com), the local Worker + D1 (npm run rooms:auth).
//   - a Google token is accepted like any other: profile, the terms step, a username, cloud save
//   - nothing from Google reaches D1: the email, Google's name and photo URL appear in no row we keep
//   - a guest links Google (same Firebase uid): it is a member from the next call (users.guest 0), same name, same
//     games and rating, still searching
//   - a guest picks a Google account that already exists: Firebase refuses the link (credential already in use);
//     GET me/guest says what the guest leaves (games, running); POST me/guest/leave ends the running game as an
//     unrated draw ("abandoned"), the opponent keeps it, and no row of the guest is left
//   - a member with email + password adds Google: same account either way; a Google account that already has its
//     own Legio account can't be linked to another one (no merge)
//   - me/guest is for guests only (a member and a Google account get a refusal)
//   node scripts/google-api.mjs
import { execFileSync } from "node:child_process";

const API = process.env.API ?? "http://127.0.0.1:8787/api";
const EMU = "http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1";
const TERMS = "2026-12-27";
const stamp = Date.now().toString(36).slice(-5) + Math.random().toString(36).slice(2, 5);
const d1 = (sql) => JSON.parse(execFileSync("npx", ["wrangler", "d1", "execute", "legio", "--local", "--json", "--command", sql], { cwd: new URL("../worker/", import.meta.url).pathname, encoding: "utf8" }))[0].results;
let passed = 0;
const ok = (c, m) => {
  if (!c) throw new Error(`FAIL ${m}`);
  passed++;
  console.log("ok ", m);
};
const jwt = (t) => JSON.parse(Buffer.from(t.split(".")[1], "base64url").toString());
// the emulator now and then drops a connection: try again (a refusal is an answer, not retried)
async function emu(path, body) {
  for (let i = 0; ; i++) {
    try {
      return await (await fetch(`${EMU}/${path}?key=fake`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) })).json();
    } catch (e) {
      if (i >= 4) throw e;
      await new Promise((r) => setTimeout(r, 400 * (i + 1)));
    }
  }
}
const fakeIp = () => `198.51.100.${Math.floor(Math.random() * 250) + 1}-${Math.random().toString(36).slice(2, 8)}`;
function client(token) {
  const u = { token, ip: fakeIp() };
  u.call = async (path, method = "GET", body) =>
    (await fetch(`${API}/${path}`, { method, headers: { authorization: `Bearer ${u.token}`, "CF-Connecting-IP": u.ip, ...(body ? { "content-type": "application/json" } : {}) }, body: body ? JSON.stringify(body) : undefined })).json();
  return u;
}
const googleBody = (g, idToken) => ({
  postBody: `id_token=${encodeURIComponent(JSON.stringify({ sub: g.sub, email: g.email, email_verified: true, name: g.name, picture: g.picture }))}&providerId=google.com`,
  requestUri: "http://localhost",
  returnSecureToken: true,
  returnIdpCredential: true,
  ...(idToken ? { idToken } : {}),
});
const gAccount = (tag) => ({ sub: `g-${tag}-${stamp}`, email: `g${tag}${stamp}@example.com`, name: `Real Name ${tag}${stamp}`, picture: `https://lh3.example.com/photo-${tag}-${stamp}.jpg` });
const idFor = (uid) => d1(`SELECT user_id AS id FROM logins WHERE subject = '${uid}'`)[0]?.id ?? null;
/** every value in our rows for this user, as one string (to look for Google's email, name and photo) */
const rowsOf = (id) =>
  JSON.stringify(
    ["users WHERE id", "profiles WHERE user_id", "progress WHERE user_id", "ratings WHERE user_id", "daily_seeks WHERE user_id", "push_subs WHERE user_id"].map((t) =>
      d1(`SELECT * FROM ${t} = '${id}'`),
    ),
  ) + JSON.stringify(d1(`SELECT * FROM logins WHERE user_id = '${id}'`));
const leftOf = (id) =>
  d1(
    `SELECT (SELECT COUNT(*) FROM users WHERE id = '${id}') + (SELECT COUNT(*) FROM logins WHERE user_id = '${id}') + (SELECT COUNT(*) FROM profiles WHERE user_id = '${id}')
     + (SELECT COUNT(*) FROM ratings WHERE user_id = '${id}') + (SELECT COUNT(*) FROM daily_seeks WHERE user_id = '${id}')
     + (SELECT COUNT(*) FROM daily_games WHERE white_id = '${id}' OR black_id = '${id}') AS n`,
  )[0].n;
async function guest() {
  const r = await emu("accounts:signUp", { returnSecureToken: true });
  const u = client(r.idToken);
  u.uid = r.localId;
  await u.call("me/register", "POST", { age: "13+", terms: TERMS });
  u.prof = await u.call("me/profile");
  u.id = idFor(u.uid);
  return u;
}

d1("DELETE FROM daily_seeks");

// 1. a new Google account: accepted, terms step, a name, cloud save; nothing from Google kept in D1
const g1 = gAccount("one");
const s1 = await emu("accounts:signInWithIdp", googleBody(g1));
ok(s1.idToken && jwt(s1.idToken).firebase.sign_in_provider === "google.com", "a Google sign-in on the emulator (provider google.com)");
const G = client(s1.idToken);
let p = await G.call("me/profile");
ok(p.registered === false && p.needsTerms === true && p.guest === false, "a new Google account: not registered yet, the terms step, not a guest");
ok((await G.call("me/register", "POST", { age: "13+", terms: TERMS })).ok === true, "the terms step is accepted");
const gname = `goo${stamp}`.slice(0, 16);
const named = await G.call("social/username", "POST", { name: gname });
ok(!named.error, `a username of its own (${gname}); Google's name is not used`);
const put = await fetch(`${API}/me/progress`, { method: "PUT", headers: { authorization: `Bearer ${G.token}`, "content-type": "application/json" }, body: JSON.stringify({ data: { xp: 40, puzzles: [] }, version: 0 }) });
ok(put.ok, "cloud save works for a Google account");
const gid = idFor(s1.localId);
const kept = rowsOf(gid);
ok(!kept.includes(g1.email) && !kept.includes(g1.name) && !kept.includes(g1.picture) && !kept.includes(g1.sub), "D1 keeps none of Google's email, name, photo URL or Google id (only the Firebase uid)");

// 2. a guest links Google: same uid, a member from the next call, same name, still searching
const A = await guest();
ok(A.prof.guest === true && /^Legionary_/.test(A.prof.username), `a guest (${A.prof.username})`);
const seek = await A.call("daily/seek", "POST", { days: 2, rated: true });
ok(seek.seek, "the guest is searching");
const g2 = gAccount("two");
const l2 = await emu("accounts:signInWithIdp", googleBody(g2, A.token));
ok(l2.localId === A.uid && jwt(l2.idToken).firebase.sign_in_provider === "google.com", "linking Google keeps the same Firebase uid");
A.token = l2.idToken;
p = await A.call("me/profile");
ok(p.guest === false && p.username === A.prof.username && p.registered && !p.needsTerms, "after the link: a member, same name, no new terms step");
ok(d1(`SELECT guest FROM users WHERE id = '${A.id}'`)[0].guest === 0, "users.guest is 0");
const list = await A.call("daily");
ok(list.seek && list.seek.days === 2, "the search is still on");
const keptA = rowsOf(A.id);
ok(!keptA.includes(g2.email) && !keptA.includes(g2.picture) && !keptA.includes(g2.name), "D1 keeps nothing from Google for the linked guest either");
await A.call("daily/seek/cancel", "POST", {});

// 3. a guest picks a Google account that already exists: the link is refused; the guest leaves on its own say-so
const B = await guest();
const M = await guest(); // the opponent (a guest is enough to make a game)
await B.call("daily/seek", "POST", { days: 1, rated: true });
const paired = await M.call("daily/seek", "POST", { days: 1, rated: true });
ok(paired.game, "B has a game running against another player");
const gameId = paired.game;
const refused = await emu("accounts:signInWithIdp", googleBody(g1, B.token));
ok(!refused.idToken && /FEDERATED_USER_ID_ALREADY_LINKED/.test(refused.errorMessage ?? refused.error?.message ?? ""), `Firebase refuses to link an existing Google account (${refused.errorMessage ?? refused.error?.message})`);
const what = await B.call("me/guest");
ok(what.games === 1 && what.active === 1, "GET me/guest: 1 game, 1 running");
ok((await B.call("me/guest/leave", "POST")).left === true, "POST me/guest/leave");
ok(leftOf(B.id) === 0, "no row of the guest is left (users, logins, profiles, ratings, seeks, games)");
const g = d1(`SELECT status, reason, rated, white_id, black_id FROM daily_games WHERE id = '${gameId}'`)[0];
ok(g && g.status === "over" && g.reason === "abandoned" && g.rated === 0 && [g.white_id, g.black_id].includes(M.id) && [g.white_id, g.black_id].includes("gone"), "the running game ended as an unrated draw and stays on the opponent's list");
const s3 = await emu("accounts:signInWithIdp", googleBody(g1));
ok(s3.localId === s1.localId, "then the Google account signs in as itself (the existing account, untouched)");

// 4. a member with email + password adds Google: the same account either way; never another Legio account's Google
const pw = await emu("accounts:signUp", { email: `pw${stamp}@example.com`, password: "Legio-test-2026", returnSecureToken: true });
const P = client(pw.idToken);
await P.call("me/register", "POST", { age: "13+", terms: TERMS });
const pname = `pw${stamp}`.slice(0, 16);
await P.call("social/username", "POST", { name: pname });
const g4 = gAccount("four");
const l4 = await emu("accounts:signInWithIdp", googleBody(g4, P.token));
ok(l4.localId === pw.localId && jwt(l4.idToken).firebase.sign_in_provider === "google.com", "a password member links Google: same Firebase uid");
P.token = l4.idToken;
p = await P.call("me/profile");
ok(p.username === pname && p.registered && !p.needsTerms && p.guest === false, "after the link: same name, no new terms step");
const again = await emu("accounts:signInWithIdp", googleBody(g4));
ok(again.localId === pw.localId, "signing in with that Google account opens the same Legio account");
const pid = idFor(pw.localId);
const keptP = rowsOf(pid);
ok(!keptP.includes(g4.email) && !keptP.includes(g4.picture) && !keptP.includes(g4.name), "D1 keeps nothing from Google for the member either");
const taken = await emu("accounts:signInWithIdp", googleBody(g1, P.token));
ok(!taken.idToken && /FEDERATED_USER_ID_ALREADY_LINKED/.test(taken.errorMessage ?? taken.error?.message ?? ""), "a Google account that has its own Legio account can't be linked to another (no merge)");

// 5. guests only
ok((await G.call("me/guest")).code === 403 && (await G.call("me/guest/leave", "POST")).code === 403, "a Google account can't use me/guest or me/guest/leave");
ok((await A.call("me/guest/leave", "POST")).code === 403 && leftOf(A.id) > 0, "a linked former guest can't either, and keeps its rows");

// tidy up
for (const u of [G, A, M, P]) await u.call("me", "DELETE");
d1("DELETE FROM daily_seeks");
console.log(`Google sign-in API: all ${passed} checks passed`);
