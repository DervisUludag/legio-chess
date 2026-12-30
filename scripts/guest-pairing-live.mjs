// One live Random Daily guest pairing, then both guests deleted (CC runs it once, after Firebase Anonymous sign-in is
// turned on). Two phones (Chrome Pixel 7, separate contexts, signed out) each play as a guest; A searches, B is paired
// with A at once; both see the opponent card; then Settings › "Delete my account" (tapped twice) for both. Afterwards
// it proves nothing is left: no D1 row for either guest (users, logins, profiles, progress, ratings, daily_games,
// daily_seeks, reports, blocks, push_subs, rate_limits, weekly, global_week) and no Firebase user (accounts:lookup
// with each guest's own token says USER_NOT_FOUND).
//
// Safety:
//   * Preflight: it stops before signing anyone in when a real player has an open search (daily_seeks), so the test
//     guests can only be paired with each other; it also waits out the hourly cron minute (:41 UTC).
//   * Casual (Rated off): no rating change anywhere; guests are never on the boards.
//   * If a guest is paired with anyone but the other test guest, it does NOT delete that guest (that would delete a
//     real player's game too); it prints what to do and exits 1.
//   * Cleanup runs in `finally`: if the Settings button fails, it deletes through the same calls the app makes
//     (DELETE /api/me, then Firebase accounts:delete with the guest's own token).
//   * Left by design: the guest cap's rate_limits row `guestip:<hash>` (a one-way hash of day|ip, counts 2 of 5, gone
//     within a day). Nothing else.
//
//   node scripts/guest-pairing-live.mjs                       live: https://legiochess.com, production D1 (--remote)
//   BASE=http://localhost:4173 node scripts/guest-pairing-live.mjs --local     the local stack (emulator build)
import { execFileSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { chromium, devices } from "playwright-core";

const LOCAL = process.argv.includes("--local");
const BASE = (process.env.BASE ?? (LOCAL ? "http://localhost:4173" : "https://legiochess.com")).replace(/\/$/, "");
const OUT = process.env.OUT ?? new URL("../screenshots/guest-pairing-live/", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const d1 = (sql) =>
  JSON.parse(
    execFileSync("npx", ["wrangler", "d1", "execute", "legio", LOCAL ? "--local" : "--remote", "--json", "--command", sql], {
      cwd: new URL("../worker/", import.meta.url).pathname,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "inherit"],
    }),
  )[0].results;
const q = (s) => `'${String(s).replace(/'/g, "''")}'`;
let passed = 0;
const errors = [];
const ok = (c, m) => {
  if (!c) throw new Error(`FAIL ${m}`);
  passed++;
  console.log("ok ", m);
};
const jwt = (t) => JSON.parse(Buffer.from(t.split(".")[1], "base64url").toString());

// ---- preflight: nobody real is searching, and not the cron minute
const open = d1("SELECT COUNT(*) AS n FROM daily_seeks WHERE ended = 0")[0].n;
if (open) {
  console.log(`STOP: ${open} open Random Daily search(es) by real players right now; a test guest could be paired with them. Try again later.`);
  process.exit(2);
}
for (let m = new Date().getUTCMinutes(); m >= 39 && m <= 43; m = new Date().getUTCMinutes()) {
  console.log("waiting out the hourly matching cron (:41 UTC) …");
  await new Promise((r) => setTimeout(r, 30000));
}
console.log("preflight: no open searches");

const browser = await chromium.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" });
async function phone(tag) {
  const ctx = await browser.newContext({ ...devices["Pixel 7"], viewport: { width: 360, height: 740 }, serviceWorkers: "block" });
  await ctx.addInitScript(() => {
    if (window.top !== window) return;
    try {
      if (sessionStorage.getItem("seeded")) return;
      sessionStorage.setItem("seeded", "1");
      localStorage.setItem("legio.iconTip", "1");
      localStorage.setItem("legio.coachOffered", "1");
      localStorage.setItem("legio.pushAsked", "1");
    } catch {}
  });
  const g = { tag, ctx, token: null, uid: null, idt: null, key: null, deleted: false };
  if (LOCAL) {
    // each local phone is its own network for the guest cap (wrangler dev passes this header; Cloudflare overwrites it)
    const ip = `198.51.100.${Math.floor(Math.random() * 250) + 1}-${Math.random().toString(36).slice(2, 8)}`;
    await ctx.route("**/api/**", (r) => r.continue({ headers: { ...r.request().headers(), "cf-connecting-ip": ip } }));
  }
  const p = await ctx.newPage();
  p.on("request", (r) => {
    const a = r.headers().authorization;
    if (a?.startsWith("Bearer ") && new URL(r.url()).pathname.startsWith("/api/")) {
      g.token = a.slice(7);
      g.uid = jwt(g.token).user_id ?? jwt(g.token).sub;
    }
    const m = r.url().match(/^(.*\/identitytoolkit\.googleapis\.com)\/v1\/accounts:[a-zA-Z]+\?key=([^&]+)/);
    if (m) [g.idt, g.key] = [m[1], m[2]];
  });
  p.on("pageerror", (e) => errors.push(`${tag}: ${e.message}`));
  p.shot = (n) => p.waitForTimeout(400).then(() => p.screenshot({ path: `${OUT}${tag}-${n}.png` }));
  g.p = p;
  return g;
}
const idOf = (g) => (g.uid ? (d1(`SELECT user_id AS id FROM logins WHERE subject = ${q(g.uid)}`)[0]?.id ?? null) : null);

async function guestSeek(g) {
  const p = g.p;
  await p.goto(`${BASE}/?view=friends`);
  await p.getByRole("button", { name: /Find a Daily opponent/ }).click({ timeout: 30000 });
  const sheet = p.getByRole("dialog", { name: "Random Daily opponent" });
  await sheet.waitFor();
  await sheet.getByRole("radio", { name: "3 days" }).click();
  const rated = sheet.getByRole("switch", { name: /Rated/ });
  if ((await rated.getAttribute("aria-checked")) === "true") await rated.click();
  ok((await rated.getAttribute("aria-checked")) === "false", `${g.tag}: casual (Rated off)`);
  await sheet.getByRole("checkbox").check();
  await p.shot("1-sheet");
  await sheet.getByRole("button", { name: /Play as a guest · find an opponent/ }).click();
}

async function deleteGuest(g) {
  if (!g.token || g.deleted) return;
  const p = g.p;
  try {
    await p.goto(`${BASE}/?view=about`);
    await p.waitForSelector("#guest-account", { timeout: 20000 });
    const btn = p.locator("#guest-account").getByRole("button", { name: /Delete my account/ });
    await btn.click();
    await p.locator("#guest-account").getByRole("button", { name: "Tap again: delete my account" }).click();
    await p.getByText("Your account and its saved progress are deleted.").waitFor({ timeout: 20000 });
    await p.shot("4-deleted");
    console.log(`${g.tag}: deleted in Settings`);
  } catch (e) {
    console.log(`${g.tag}: the Settings delete did not finish (${e.message.split("\n")[0]}); deleting through the API`);
    const r = await fetch(`${BASE}/api/me`, { method: "DELETE", headers: { authorization: `Bearer ${g.token}` } });
    console.log(`${g.tag}: DELETE /api/me → ${r.status}`);
    if (g.idt && g.key)
      console.log(
        `${g.tag}: Firebase accounts:delete → ${(await fetch(`${g.idt}/v1/accounts:delete?key=${g.key}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ idToken: g.token }) })).status}`,
      );
  }
  g.deleted = true;
}

const A = await phone("A");
const B = await phone("B");
let ids = {};
let keep = false;
try {
  // A searches
  await guestSeek(A);
  await A.p.getByRole("heading", { name: "Looking for your opponent" }).waitFor({ timeout: 30000 });
  ids.A = idOf(A);
  ok(ids.A, `A: guest signed in (uid ${A.uid?.slice(0, 6)}…) and searching`);
  await A.p.shot("2-looking");
  // B searches and is paired at once
  await guestSeek(B);
  await B.p.waitForSelector(".view.daily-game .oppcard", { timeout: 30000 });
  ids.B = idOf(B);
  ok(ids.B, `B: guest signed in (uid ${B.uid?.slice(0, 6)}…)`);
  const games = d1(`SELECT id, white_id, black_id, rated, random FROM daily_games WHERE white_id IN (${q(ids.A)}, ${q(ids.B)}) OR black_id IN (${q(ids.A)}, ${q(ids.B)})`);
  const ours = games.length === 1 && [games[0].white_id, games[0].black_id].sort().join() === [ids.A, ids.B].sort().join();
  if (!ours) {
    keep = true;
    throw new Error(`a test guest was paired with someone else: ${JSON.stringify(games)}`);
  }
  ok(games[0].random === 1 && games[0].rated === 0, "the game pairs A with B: random, casual");
  const nameA = d1(`SELECT username FROM profiles WHERE user_id = ${q(ids.A)}`)[0]?.username;
  const nameB = d1(`SELECT username FROM profiles WHERE user_id = ${q(ids.B)}`)[0]?.username;
  const cardB = await B.p.locator(".oppcard").innerText();
  ok(cardB.includes(nameA) && /Guest · no account yet/.test(cardB) && /Rating 1500\?/.test(cardB), `B: the card shows A (${nameA}), "Guest · no account yet", "Rating 1500?"`);
  await B.p.shot("3-card");
  await A.p.reload();
  await A.p.locator(".dlist .drow").first().click({ timeout: 30000 });
  await A.p.waitForSelector(".view.daily-game .oppcard");
  ok((await A.p.locator(".oppcard").innerText()).includes(nameB), `A: the game opens with B's card (${nameB})`);
  await A.p.shot("3-card");
} catch (e) {
  errors.push(e.message);
} finally {
  if (keep) {
    console.log("NOT deleting: deleting a guest deletes its games, and this game has a real player. Resign it in the app, leave the guest (the nightly clean-up removes it after 30 days and keeps the game for the other player), and tell the Legio session.");
  } else {
    // the delete also ends a search still open
    for (const g of [A, B]) await deleteGuest(g);
  }
}

// ---- nothing left behind
if (!keep) {
  for (const [k, g] of [["A", A], ["B", B]]) {
    if (!g.uid) continue;
    const id = ids[k] ?? null;
    const left = d1(`SELECT COUNT(*) AS n FROM logins WHERE subject = ${q(g.uid)}`)[0].n;
    const rows = id
      ? d1(
          `SELECT (SELECT COUNT(*) FROM users WHERE id = ${q(id)}) + (SELECT COUNT(*) FROM profiles WHERE user_id = ${q(id)}) + (SELECT COUNT(*) FROM progress WHERE user_id = ${q(id)})
           + (SELECT COUNT(*) FROM ratings WHERE user_id = ${q(id)}) + (SELECT COUNT(*) FROM daily_games WHERE white_id = ${q(id)} OR black_id = ${q(id)})
           + (SELECT COUNT(*) FROM daily_seeks WHERE user_id = ${q(id)}) + (SELECT COUNT(*) FROM reports WHERE reporter = ${q(id)} OR reported = ${q(id)})
           + (SELECT COUNT(*) FROM blocks WHERE blocker = ${q(id)} OR blocked = ${q(id)}) + (SELECT COUNT(*) FROM push_subs WHERE user_id = ${q(id)})
           + (SELECT COUNT(*) FROM rate_limits WHERE key LIKE '%:' || ${q(id)}) + (SELECT COUNT(*) FROM weekly WHERE user_id = ${q(id)})
           + (SELECT COUNT(*) FROM global_week WHERE user_id = ${q(id)}) AS n`,
        )[0].n
      : 0;
    try {
      ok(left === 0 && rows === 0, `${k}: no D1 rows left (logins ${left}, other tables ${rows})`);
    } catch (e) {
      errors.push(e.message);
    }
    if (g.idt && g.key && g.token) {
      const r = await (await fetch(`${g.idt}/v1/accounts:lookup?key=${g.key}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ idToken: g.token }) })).json();
      try {
        ok(r.error?.message === "USER_NOT_FOUND" || (r.users ?? []).length === 0, `${k}: no Firebase user left (${r.error?.message ?? "no users"})`);
      } catch (e) {
        errors.push(e.message);
      }
    } else errors.push(`${k}: could not check Firebase (no token or key seen)`);
  }
}
await browser.close();
if (errors.length) {
  console.log(`FAIL ${errors.join("; ")}`);
  process.exit(1);
}
console.log(`Guest pairing (live-safe): all ${passed} checks passed; shots in ${OUT}`);
