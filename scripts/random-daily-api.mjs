// Random Daily opponent, guests, Glicko-2, block / report and the guest clean-up on the server (design pack 1,
// worker/src/daily.ts matchSeeks, account.ts guests, global.ts Glicko-2), end to end without a browser: two guests
// (Firebase anonymous sign-ins on the Auth emulator) and members, the local Worker + D1 (npm run rooms:auth, with
// --test-scheduled). Checks:
//   - a guest registers (13+ / terms) → an automatic name Legionary_XXXX, profile.guest, no cloud save needed
//   - a search answers {seek} and never a count; the second search pairs at once; the card (rating "1500?" as
//     provisional, guest, no friend code); colours, days from the older search
//   - rated and casual never mix; a rated game moves Glicko-2 ratings (and the week's delta), a casual one doesn't
//   - the rating window (±150, +100 every 6 h waited, the cron pairs it), last opponent not again, blocks never
//   - block from the game: it ends ("blocked"), doesn't count, never matched again
//   - reports: three players reporting a name hide it (Legionary_ + 4 of the code); the game's report route
//   - guests are never on the global board (opted in or not); a member is, with rating + delta
//   - a guest who adds an email is a member (same account, games kept); a guest idle 30 days is removed by the
//     nightly cron, its running game ends "abandoned" (unrated) and stays on the other player's list
//   - Glicko-2 was seeded once (meta glicko_seeded) by the cron; the seek ends after 72 h with nothing left behind
//   node scripts/random-daily-api.mjs
import { execFileSync } from "node:child_process";
import { Chess } from "chess.js";

const API = process.env.API ?? "http://127.0.0.1:8787/api";
const CRON = (c) => fetch(`http://127.0.0.1:8787/cdn-cgi/handler/scheduled?cron=${encodeURIComponent(c).replace(/%20/g, "+")}`);
const EMU = "http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1";
const TERMS = "2026-12-27";
const stamp = Date.now().toString(36).slice(-5);
const d1 = (sql) => JSON.parse(execFileSync("npx", ["wrangler", "d1", "execute", "legio", "--local", "--json", "--command", sql], { cwd: new URL("../worker/", import.meta.url).pathname, encoding: "utf8" }))[0].results;
let passed = 0;
const ok = (c, m) => {
  if (!c) throw new Error(`FAIL ${m}`);
  passed++;
  console.log("ok ", m);
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function emu(path, body) {
  for (let i = 0; i < 5; i++) {
    const r = await fetch(`${EMU}/${path}?key=fake`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).then((x) => x.json()).catch(() => null);
    if (r?.idToken) return r;
    await wait(400 * (i + 1));
  }
  throw new Error(`set-up: emulator ${path} failed`);
}
// each test guest comes from its own made-up address (the Worker allows 5 new guests a day per address)
const fakeIp = () => `198.51.100.${Math.floor(Math.random() * 250) + 1}-${Math.random().toString(36).slice(2, 8)}`;
function client(token, ip = fakeIp()) {
  const u = { token, ip };
  u.call = async (path, method = "GET", body) => {
    const go = () => fetch(`${API}/${path}`, { method, headers: { authorization: `Bearer ${u.token}`, "CF-Connecting-IP": u.ip, ...(body ? { "content-type": "application/json" } : {}) }, body: body ? JSON.stringify(body) : undefined });
    // the slow reports.mjs calls (wrangler, seconds each) leave the kept-alive socket idle and the dev server closes
    // it; the next request on it fails before reaching the Worker ("other side closed"): send it once more
    const res = await go().catch((e) => (e?.cause?.code === "UND_ERR_SOCKET" ? go() : Promise.reject(e)));
    return res.json();
  };
  return u;
}
const idOf = (u) => d1(`SELECT u.id FROM users u JOIN profiles p ON p.user_id = u.id WHERE p.friend_code = '${u.code}'`)[0].id;
async function guest(tag, ip) {
  const r = await emu("accounts:signUp", { returnSecureToken: true });
  const u = client(r.idToken, ip);
  u.tag = tag;
  const reg = await u.call("me/register", "POST", { age: "13+", terms: TERMS });
  const prof = await u.call("me/profile");
  u.name = prof.username;
  u.code = prof.friendCode;
  u.reg = reg;
  u.prof = prof;
  u.id = idOf(u);
  return u;
}
async function member(tag) {
  const r = await emu("accounts:signUp", { email: `rd${tag}${stamp}@example.com`, password: "Legio-test-2026", returnSecureToken: true });
  const u = client(r.idToken);
  u.tag = tag;
  await u.call("me/register", "POST", { age: "13+", terms: TERMS });
  u.name = `rd${tag}_${stamp}`;
  const n = await u.call("social/username", "POST", { name: u.name });
  u.code = n.friendCode;
  u.id = idOf(u);
  return u;
}
/** n plies of a quiet game that never repeats a position (so it can't end early), then the last mover's game id */
async function play(game, w, b, n) {
  const c = new Chess();
  const seen = new Set([c.fen().split(" ").slice(0, 4).join(" ")]);
  for (let i = 0; i < n; i++) {
    const ms = c.moves({ verbose: true }).filter((m) => {
      c.move(m);
      const k = c.fen().split(" ").slice(0, 4).join(" ");
      const good = !c.isGameOver() && !seen.has(k) && !m.captured;
      c.undo();
      return good;
    });
    const m = ms[(i * 7) % ms.length];
    c.move(m);
    seen.add(c.fen().split(" ").slice(0, 4).join(" "));
    const who = c.turn() === "b" ? w : b; // the side that just moved
    const r = await who.call(`daily/${game}/move`, "POST", { uci: m.from + m.to + (m.promotion ?? ""), ply: i });
    if (r.error) throw new Error(`move ${i}: ${r.error}`);
  }
}
const seats = (gid) => d1(`SELECT white_id, black_id, days, rated, random, status, reason FROM daily_games WHERE id = '${gid}'`)[0];
const byId = (us, id) => us.find((u) => u.id === id);
const rating = (u) => d1(`SELECT rating, rd, games FROM ratings WHERE user_id = '${u.id}'`)[0] ?? null;
const NO_COUNTS = (o) => !/"(count|online|waiting|queue|players|others)"/.test(JSON.stringify(o));

d1("DELETE FROM daily_seeks");
// ——— guests
const A = await guest("A");
const B = await guest("B");
ok(/^Legionary_[A-HJ-NP-Z2-9]{4}$/.test(A.name) && A.prof.guest === true && A.reg.guest === true, `a guest registers: automatic name ${A.name}, guest: true`);
ok(d1(`SELECT guest FROM users WHERE id = '${A.id}'`)[0].guest === 1, "users.guest = 1 on the server");
const named = await A.call("social/username", "POST", { name: "Legionary_ABCD" });
ok(named.error === "That name is reserved.", "nobody can pick a Legionary_ name (the server's own)");

// ——— a search never says how many; the second one pairs at once
const s1 = await A.call("daily/seek", "POST", { days: 2, rated: true, accept: true });
ok(s1.seek && s1.seek.days === 2 && s1.seek.rated === true && !s1.game, "guest A searches (2 days, rated): {seek}, no game yet");
const listA = await A.call("daily");
ok(listA.seek?.days === 2 && listA.guest === true && NO_COUNTS(listA) && Object.keys(listA.seek).sort().join() === "at,days,rated", "the list shows only A's own search: no count, no 'online' number");
ok((await A.call("daily/seek", "POST", { days: 5, rated: true, accept: true })).error === "Choose 1, 2 or 3 days for each move.", "time per move: 1, 2 or 3 days only");
await wait(20);
const s2 = await B.call("daily/seek", "POST", { days: 1, rated: true, accept: true });
ok(typeof s2.game === "string", "guest B searches: paired with A at once ({game})");
const g1 = s2.game;
const row1 = seats(g1);
ok(row1.random === 1 && row1.rated === 1 && row1.days === 2 && row1.status === "active", "a random rated game, 2 days a move (the older search's)");
ok(d1(`SELECT COUNT(*) AS n FROM daily_seeks WHERE user_id IN ('${A.id}', '${B.id}')`)[0].n === 0, "both searches are gone once paired");
const W = byId([A, B], row1.white_id);
const Bk = byId([A, B], row1.black_id);
const gW = await W.call(`daily/${g1}`);
ok(gW.random === true && gW.rated === true && gW.opp.username === Bk.name && gW.opp.code === "", "the game: random, rated, the opponent's name and no friend code");
ok(gW.card && gW.card.rating === 1500 && gW.card.provisional === true && gW.card.guest === true && gW.card.games === 0 && gW.card.joined > 0, `the opponent card: 1500?, provisional, guest, 0 games, joined (${JSON.stringify(gW.card)})`);
ok((await W.call(`daily/${g1}/move`, "POST", { uci: "e2e4", ply: 0 })).game, "White moves");
await W.call(`daily/${g1}/resign`, "POST", {});

// ——— rated vs casual; ratings move only for rated games
const C = await member("C");
const D = await member("D");
const first = await C.call("daily/seek", "POST", { days: 1, rated: false });
ok(first.needsAccept === true && first.code === 428 && d1(`SELECT COUNT(*) AS n FROM daily_seeks WHERE user_id = '${C.id}'`)[0].n === 0, "a member's first search asks to accept the Random Daily notice (no search yet)");
ok((await C.call("daily")).randomOk === false && (await A.call("daily")).randomOk === true, "members: randomOk false until then; guests accepted it with the terms");
ok(d1(`SELECT last_seen FROM users WHERE id = '${C.id}'`)[0].last_seen === null, "nothing new is stored for members: last_seen is for guests only");
await C.call("daily/seek", "POST", { days: 1, rated: false, accept: true });
const d1s = await D.call("daily/seek", "POST", { days: 1, rated: true, accept: true });
ok(d1s.seek && !d1s.game, "a rated search never pairs with a casual one");
await D.call("daily/seek/cancel", "POST", {});
ok((await D.call("daily")).seek === null, "Cancel ends the search");
const d2s = await D.call("daily/seek", "POST", { days: 3, rated: false, accept: true });
ok(typeof d2s.game === "string", "two casual searches pair");
const g2 = d2s.game;
const r2 = seats(g2);
ok(r2.rated === 0 && r2.days === 1, "a casual game, 1 day a move (C's older search)");
const cw = byId([C, D], r2.white_id);
const cb = byId([C, D], r2.black_id);
await play(g2, cw, cb, 22);
await cb.call(`daily/${g2}/resign`, "POST", {});
ok(!rating(cw) && !rating(cb), "the casual game (22 plies, resigned) moved no rating");
ok(d1(`SELECT counted FROM online_results WHERE room = 'daily-${g2}'`)[0]?.counted === 0, "it is recorded, not counted");

// ——— the last random opponent is not paired again at once (C and D just played)
await C.call("daily/seek", "POST", { days: 1, rated: false, accept: true });
ok((await D.call("daily/seek", "POST", { days: 1, rated: false, accept: true })).seek, "the last random opponent is not paired again at once");
await D.call("daily/seek/cancel", "POST", {});
await C.call("daily/seek/cancel", "POST", {});

// a rated game between two members: 22 plies, then a resign → Glicko-2 moves both, the week's delta too
const K = await member("K");
await C.call("daily/seek", "POST", { days: 1, rated: true, accept: true });
const g3 = (await K.call("daily/seek", "POST", { days: 1, rated: true, accept: true })).game;
ok(typeof g3 === "string", "C and K pair (rated)");
const r3 = seats(g3);
const mw = byId([C, K], r3.white_id);
const mb = byId([C, K], r3.black_id);
await play(g3, mw, mb, 22);
await mb.call(`daily/${g3}/resign`, "POST", {});
const rw = rating(mw);
const rb = rating(mb);
ok(rw && rb && rw.rating > 1600 && rb.rating < 1400 && rw.rd < 350 && rw.games === 1, `rated game: Glicko-2 moves both (${Math.round(rw?.rating)} / ${Math.round(rb?.rating)}, RD ${Math.round(rw?.rd)})`);
const wk = d1(`SELECT delta FROM global_week WHERE user_id = '${mw.id}' ORDER BY week DESC LIMIT 1`)[0];
ok(wk && Math.round(wk.delta) === Math.round(rw.rating - 1500), `the week's rating change: +${Math.round(wk?.delta)}`);


// ——— the rating window: ±150, wider by 100 every 6 hours; the hourly cron pairs it
const E = await member("E");
const F = await member("F");
await E.call("daily/seek", "POST", { days: 1, rated: true, accept: true });
d1(`UPDATE daily_seeks SET rating = 1500 WHERE user_id = '${E.id}'`);
d1(`INSERT INTO ratings (user_id, rating, rd, vol, games, opponents, updated_at) VALUES ('${F.id}', 1920, 80, 0.06, 30, 10, ${Date.now()}) ON CONFLICT(user_id) DO UPDATE SET rating = 1920, rd = 80`);
const fs = await F.call("daily/seek", "POST", { days: 1, rated: true, accept: true });
ok(fs.seek && !fs.game, "420 points apart: not paired");
d1(`UPDATE daily_seeks SET at = ${Date.now() - 13 * 3600_000} WHERE user_id = '${E.id}'`);
await CRON("41 * * * *");
ok((await E.call("daily")).seek, "after 13 h the window is ±350: still not paired");
d1(`UPDATE daily_seeks SET at = ${Date.now() - 19 * 3600_000} WHERE user_id = '${E.id}'`);
await CRON("41 * * * *");
const eList = await E.call("daily");
ok(!eList.seek && eList.games.some((g) => g.random && g.status === "active"), "after 19 h (±450) the hourly cron pairs them");
const g4 = eList.games.find((g) => g.random && g.status === "active").id;
ok(d1("SELECT value FROM meta WHERE key = 'glicko_seeded'").length === 1, "Glicko-2 was seeded once by the cron (meta glicko_seeded)");

// ——— block from the game: it ends, doesn't count, never matched again
const blk = await E.call(`daily/${g4}/block`, "POST", {});
ok(blk.blocked && blk.game.status === "over" && blk.game.result.reason === "blocked", "Block: the game ends (blocked)");
ok(d1(`SELECT counted FROM online_results WHERE room = 'daily-${g4}'`)[0]?.counted === 0, "a blocked game doesn't count");
d1(`DELETE FROM daily_games WHERE id = '${g4}'`); // so the last-opponent rule can't be the reason below
await E.call("daily/seek", "POST", { days: 1, rated: true, accept: true });
d1(`UPDATE daily_seeks SET at = ${Date.now() - 60 * 3600_000} WHERE user_id = '${E.id}'`);
await F.call("daily/seek", "POST", { days: 1, rated: true, accept: true });
await CRON("41 * * * *");
ok((await E.call("daily")).seek && (await F.call("daily")).seek, "blocked players are never paired (any window)");
await E.call("daily/seek/cancel", "POST", {});
await F.call("daily/seek/cancel", "POST", {});

// ——— guests' reports: stored, but count toward the three only after a finished game with that player
const V = await member("V");
const gs = [await guest("R1"), await guest("R2"), await guest("R3")];
for (const g of gs) ok((await g.call("social/report", "POST", { code: V.code, reason: "offensive name" })).reported, `guest ${g.name} reports V's name: stored`);
ok(d1(`SELECT hidden FROM profiles WHERE user_id = '${V.id}'`)[0].hidden === 0, "three guests with no game against V: V's name is not hidden (3 reports stored)");
ok(d1(`SELECT COUNT(*) AS n FROM reports WHERE reported = '${V.id}'`)[0].n === 3, "all three guest reports are kept");
// one of them plays V to the end (a paired game that is still running doesn't count)
await gs[0].call("daily/seek", "POST", { days: 1, rated: false, accept: true });
const gv = (await V.call("daily/seek", "POST", { days: 1, rated: false, accept: true })).game;
await C.call("social/report", "POST", { code: V.code, reason: "offensive name" });
await gs[0].call("social/report", "POST", { code: V.code, reason: "offensive name" });
ok(d1(`SELECT hidden FROM profiles WHERE user_id = '${V.id}'`)[0].hidden === 0, "a guest paired with V but the game still running: still not counted");
await V.call(`daily/${gv}/resign`, "POST", {});
await D.call("social/report", "POST", { code: V.code, reason: "offensive name" });
ok(d1(`SELECT hidden FROM profiles WHERE user_id = '${V.id}'`)[0].hidden === 1, "the guest's game with V finished + two members: V's name is hidden");

// ——— reports: three players report a name → hidden as Legionary_XXXX
const G = await member("G");
d1(`UPDATE ratings SET rating = 1500 WHERE user_id = '${F.id}'`);
for (const u of [C, D, E]) await u.call("social/report", "POST", { code: G.code, reason: "offensive name", note: "test" });
ok(d1(`SELECT hidden FROM profiles WHERE user_id = '${G.id}'`)[0].hidden === 1, "three players report G's name: hidden until reviewed");
await G.call("daily/seek", "POST", { days: 1, rated: true, accept: true });
const gF = (await F.call("daily/seek", "POST", { days: 1, rated: true, accept: true })).game;
const seenG = (await F.call(`daily/${gF}`)).opp.username;
ok(seenG === `Legionary_${G.code.slice(-4)}`, `the opponent sees G as ${seenG}`);
const rep = await F.call(`daily/${gF}/report`, "POST", { reason: "cheating", note: "engine?" });
ok(rep.reported && d1(`SELECT reason FROM reports WHERE reported = '${G.id}' AND reporter = '${F.id}'`)[0]?.reason === "cheating", "the game's Report: cheating, stored for review");
ok((await F.call(`daily/${gF}/report`, "POST", { reason: "rude" })).error === "Pick a reason.", "a report needs one of name / cheating / other");

// ——— the review script (scripts/reports.mjs, --local here; CC runs it --remote)
const cli = (...a) => execFileSync("node", [new URL("./reports.mjs", import.meta.url).pathname, ...a, "--local"], { encoding: "utf8" });
const listed = cli("list");
ok(listed.includes(G.name) && listed.includes("[hidden]") && /guest, no finished game: not counted/.test(listed), "reports.mjs list: the open reports, the hidden name, guests marked as not counted");
const repV = d1(`SELECT id FROM reports WHERE reported = '${V.id}' AND reason = 'offensive name' ORDER BY id LIMIT 1`)[0].id;
ok(/Cleared/.test(cli("review", String(repV), "clear")) && d1(`SELECT hidden FROM profiles WHERE user_id = '${V.id}'`)[0].hidden === 0 && d1(`SELECT COUNT(*) AS n FROM reports WHERE reported = '${V.id}' AND reviewed = 0`)[0].n === 0, "review … clear: V's name shows again, its name reports are reviewed");
const repG = d1(`SELECT id FROM reports WHERE reported = '${G.id}' AND reason = 'offensive name' ORDER BY id LIMIT 1`)[0].id;
ok(/Kept/.test(cli("review", String(repG), "keep")), "review … keep");
const gp = d1(`SELECT username, hidden FROM profiles WHERE user_id = '${G.id}'`)[0];
ok(gp.username === `Legionary_${G.code.slice(-4)}` && gp.hidden === 0 && (await F.call(`daily/${gF}`)).opp.username === gp.username, `keep: G's name is now ${gp.username} for good (shown that way, nothing hidden)`);
const repCheat = d1(`SELECT id FROM reports WHERE reported = '${G.id}' AND reason = 'cheating' LIMIT 1`)[0].id;
ok(/marked reviewed/.test(cli("review", String(repCheat), "keep")), "a cheating report: review only marks it reviewed");

// ——— new guests: 5 a day per address (hashed, never stored raw)
const ip = `203.0.113.${Math.floor(Math.random() * 250) + 1}-${stamp}`;
for (let i = 0; i < 5; i++) await guest(`L${i}`, ip);
const r6 = await emu("accounts:signUp", { returnSecureToken: true });
const sixth = await client(r6.idToken, ip).call("me/register", "POST", { age: "13+", terms: TERMS });
ok(sixth.guestLimit === true && /Too many guest games/.test(sixth.error), "the 6th new guest from one address today is refused (guestLimit)");
ok((await guest("L6")).name.startsWith("Legionary_"), "another address still gets a guest");
ok(d1(`SELECT COUNT(*) AS n FROM rate_limits WHERE key LIKE 'guestip:%' AND key LIKE '%${ip.split("-")[0]}%'`)[0].n === 0 && d1("SELECT COUNT(*) AS n FROM rate_limits WHERE key LIKE 'guestip:%'")[0].n >= 1, "the address is stored only as a hash (guestip:<sha-256>), never raw");

// ——— the global board: guests are never listed; a member is, with rating + delta
await mw.call("social/global/optin", "POST", { on: true });
await W.call("social/global/optin", "POST", { on: true });
const board = await mw.call("social/global?board=week");
const mine = board.rows.find((r) => r.username === mw.name);
ok(mine && mine.rating > 1600 && mine.provisional === true && mine.delta > 0, `the week board lists the member with rating ${mine?.rating}? and +${mine?.delta}`);
ok(!board.rows.some((r) => /^Legionary_/.test(r.username)), "no guest on the board, even opted in");
const gb = await W.call("social/global?board=week");
ok(gb.me.guest === true && gb.me.eligible === false, "the guest's own line: guest, not eligible");

// ——— a guest who adds an email is a member, games kept
const linked = await emu("accounts:update", { idToken: B.token, email: `rdB${stamp}@example.com`, password: "Legio-test-2026", returnSecureToken: true });
B.token = linked.idToken;
const bp = await B.call("me/profile");
ok(bp.guest === false && bp.username === B.name && d1(`SELECT guest FROM users WHERE id = '${B.id}'`)[0].guest === 0, "guest B adds an email: a member now, same name, same account");
ok((await B.call("daily")).games.some((g) => g.id === g1), "B keeps the game with A");

// ——— the 30-day guest clean-up (nightly cron)
const H = await guest("H");
await H.call("daily/seek", "POST", { days: 1, rated: true, accept: true });
const gH = (await D.call("daily/seek", "POST", { days: 1, rated: true, accept: true })).game;
ok(typeof gH === "string", "guest H and member D play");
d1(`UPDATE users SET last_seen = ${Date.now() - 31 * 86400_000} WHERE id = '${H.id}'`);
await CRON("17 3 * * *");
ok(d1(`SELECT COUNT(*) AS n FROM users WHERE id = '${H.id}'`)[0].n === 0 && d1(`SELECT COUNT(*) AS n FROM profiles WHERE user_id = '${H.id}'`)[0].n === 0, "the nightly cron removed guest H (31 days idle) and its profile");
const dGame = await D.call(`daily/${gH}`);
ok(dGame.status === "over" && dGame.result.reason === "abandoned" && dGame.opp.username === "A former player", "D's game ended 'abandoned' and stays on D's list (A former player)");
ok(d1(`SELECT rated FROM daily_games WHERE id = '${gH}'`)[0].rated === 0, "an abandoned game doesn't count");
ok(d1(`SELECT COUNT(*) AS n FROM users WHERE id = '${A.id}'`)[0].n === 1, "an active guest stays");

// ——— a search ends after 72 h, quietly
await A.call("daily/seek", "POST", { days: 1, rated: false, accept: true });
d1(`UPDATE daily_seeks SET at = ${Date.now() - 73 * 3600_000} WHERE user_id = '${A.id}'`);
await CRON("41 * * * *");
const ended = await A.call("daily");
ok(ended.seek === null && ended.seekEnded === true, "after 72 h the search ends, and the list says so once (seekEnded)");
await A.call("daily/seek/cancel", "POST", {});
ok((await A.call("daily")).seekEnded === false && d1(`SELECT COUNT(*) AS n FROM daily_seeks WHERE user_id = '${A.id}'`)[0].n === 0, "Dismiss removes it: nothing left behind");

d1("DELETE FROM daily_seeks");
console.log(`Random Daily API: all ${passed} checks passed`);
