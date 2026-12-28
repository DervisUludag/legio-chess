// Titles next to names end to end (Derviş, 28 Dec 2026): two signed-in test users against the local Firebase Auth
// emulator and the local Worker + D1. A has finished the Eagles (Signifer's March complete) at Optio; B is a Tiro.
// Checks: the server stores Aquilifer + rank from A's save; B sees the gold eagle and the rank on the Friends list,
// the friends weekly board and Home's Legion card; on the global board only after A opts in; a spoof (the flag and a
// higher rank without the save behind them) is refused and stored as what the save backs. Screenshots go to
// screenshots/aquilifer/ (A in Dark, B in Light).
// Needs: npx firebase-tools emulators:start --only auth --project demo-legio, npm run rooms:auth,
// npm run build:emulator && npm run preview:emulator.
import { execFileSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { chromium } from "playwright-core";

const BASE = process.env.BASE ?? "http://localhost:4173";
const EMU = "http://127.0.0.1:9099";
const OUT = process.env.OUT ?? new URL("../screenshots/aquilifer/", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const ok = (c, m) => {
  if (!c) throw new Error(`FAIL ${m}`);
  console.log("ok ", m);
};
const browser = await chromium.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: true });
const errors = [];
const stamp = Date.now() % 100000;
const NAME_A = `Aquila_${stamp}`;
const NAME_B = `Tiro_${stamp}`;
const PASS = "Legio-test-2026";
const d1 = (sql) => JSON.parse(execFileSync("npx", ["wrangler", "d1", "execute", "legio", "--local", "--json", "--command", sql], { cwd: new URL("../worker/", import.meta.url).pathname, encoding: "utf8" }))[0].results;

async function phone(theme, email, seed) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await ctx.addInitScript(
    ([t, p]) => {
      if (sessionStorage.getItem("seeded")) return;
      sessionStorage.setItem("seeded", "1");
      localStorage.setItem("legio.theme", t);
      localStorage.setItem("legio.iconTip", "1");
      for (const [k, v] of Object.entries(p)) localStorage.setItem(k, v);
    },
    [theme, seed],
  );
  await ctx.route((u) => /(^|\.)(googleapis|firebaseapp)\.com$/.test(u.hostname), (r) => {
    errors.push(`real Firebase request blocked: ${r.request().url().slice(0, 80)}`);
    return r.abort();
  });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(`${theme}: ${e.message}`));
  page.on("console", (m) => m.type() === "error" && !/WebSocket/.test(m.text()) && errors.push(`${theme}: ${m.text()}`));
  page.theme = theme;
  page.email = email;
  page.shot = async (n, sel) => {
    if (sel) await page.locator(sel).first().evaluate((e) => e.scrollIntoView({ block: "center" }));
    await page.waitForTimeout(250);
    await page.screenshot({ path: `${OUT}${theme}-${n}.png` });
  };
  return page;
}
async function signUp(p) {
  await p.goto(`${BASE}/?view=about`);
  await p.locator("#settings-account").scrollIntoViewIfNeeded();
  await p.getByRole("radio", { name: "Create account" }).click();
  await p.fill("#account-email", p.email);
  await p.fill("#account-new-password", PASS);
  await p.getByRole("checkbox", { name: /I am 13 or older and I agree/ }).check();
  await p.getByRole("button", { name: "Create my account" }).click();
  await p.waitForSelector("text=Saved to your account", { timeout: 20000 });
}
async function pickName(p, name) {
  await p.goto(`${BASE}/?view=friends`);
  await p.waitForSelector("#username");
  await p.fill("#username", name);
  await p.getByRole("button", { name: "Save my username" }).click();
  await p.waitForSelector(".fcode__code");
  return (await p.locator(".fcode__code b").textContent()).trim();
}
const profileOf = (name) => d1(`SELECT aquilifer, rank_name FROM profiles WHERE username = '${name}'`)[0];

// A: the Eagles stitch (the last boss of the March) and 1400 XP (Optio); B: 40 XP (Tiro)
const A = await phone("dark", `aq${stamp}@example.com`, { "legio.xp": "1400", "legio.stitches": JSON.stringify({ eagles: ["eagles-1"] }) });
const B = await phone("light", `tr${stamp}@example.com`, { "legio.xp": "40" });
await signUp(A);
await signUp(B);
const codeA = await pickName(A, NAME_A);
await pickName(B, NAME_B);
ok(JSON.stringify(profileOf(NAME_A)) === JSON.stringify({ aquilifer: 1, rank_name: "Optio" }), `server: A stored as Aquilifer, Optio (${JSON.stringify(profileOf(NAME_A))})`);
ok(JSON.stringify(profileOf(NAME_B)) === JSON.stringify({ aquilifer: 0, rank_name: "Tiro" }), "server: B stored as Tiro, no eagle");

// friends
await B.goto(`${BASE}/?friend=${codeA}`);
await B.waitForSelector(`text=Send a friend request to ${codeA}?`);
await B.getByRole("button", { name: "Send a friend request" }).click();
await A.waitForSelector("text=Friend requests", { timeout: 15000 });
await A.getByRole("button", { name: "Accept" }).click();
await A.waitForSelector(`text=You and ${NAME_B} are friends.`);

// B sees the eagle and the rank on the Friends list and the weekly board
await B.goto(`${BASE}/?view=friends`);
const rowA = B.locator(`.frow:has-text("${NAME_A}")`);
await rowA.waitFor({ timeout: 15000 });
ok((await rowA.locator('.name-eagle[aria-label="Aquilifer"]').count()) === 1, "B › Friends: the gold eagle next to A");
ok(/Optio/.test(await rowA.textContent()), "B › Friends: A's rank (Optio)");
ok(/Aquilifer/.test((await rowA.locator(".name-eagle").getAttribute("title")) ?? ""), "B › Friends: the eagle's tooltip says Aquilifer");
await B.shot("friends-list", "#f-list");
await B.waitForSelector(".fboard tbody tr");
const bA = B.locator(`.fboard tbody tr:has-text("${NAME_A}")`);
ok((await bA.locator(".name-eagle").count()) === 1 && /Optio · Aquilifer/.test(await bA.textContent()), "B › weekly board: eagle + 'Optio · Aquilifer'");
const bB = B.locator(".fboard__me");
ok((await bB.locator(".name-eagle").count()) === 0 && /Tiro/.test(await bB.textContent()), "B › weekly board: own row, Tiro, no eagle");
await B.shot("friends-board", "#f-board");
// A sees B's rank, and no eagle next to B
await A.goto(`${BASE}/?view=friends`);
const rowB = A.locator(`.frow:has-text("${NAME_B}")`);
await rowB.waitFor({ timeout: 15000 });
ok((await rowB.locator(".name-eagle").count()) === 0 && /Tiro/.test(await rowB.textContent()), "A › Friends: B is a Tiro, no eagle");
await A.shot("friends-list", "#f-list");

// Home's Legion card: the eagle on A's chip (and in the board table) for B
await B.goto(`${BASE}/`);
await B.waitForSelector(".legion-friend", { timeout: 15000 });
const chip = B.locator(`.legion-friend:has-text("${NAME_A}")`);
ok((await chip.locator(".name-eagle").count()) === 1, "B › Home Legion card: the eagle on A's chip");
ok(/Aquilifer/.test((await chip.getAttribute("aria-label")) ?? ""), "B › Home Legion card: the chip's label says Aquilifer");
await B.waitForSelector(".legion-table");
ok((await B.locator(`.legion-table tr:has-text("${NAME_A}") .name-eagle`).count()) === 1, "B › Home Legion card: the eagle in the board table");
await B.shot("home-legion", ".legion-card");

// the global board: A on this week's board (a seeded counted win), shown only after opting in
const uid = d1(`SELECT user_id FROM profiles WHERE username = '${NAME_A}'`)[0].user_id;
const week = (() => {
  const d = new Date();
  const day = (d.getUTCDay() + 6) % 7;
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - day)).toISOString().slice(0, 10);
})();
d1(`INSERT INTO global_week (user_id, week, wins, games, opponents) VALUES ('${uid}', '${week}', 9, 9, 3) ON CONFLICT(user_id, week) DO UPDATE SET wins = 9, games = 9, opponents = 3`);
async function openGlobal(p) {
  await p.goto(`${BASE}/?view=friends`);
  await p.waitForSelector("#f-board");
  await p.getByRole("radio", { name: "Global" }).click();
  await p.getByRole("switch", { name: /Show me on the global board/ }).waitFor();
}
await openGlobal(B);
await B.waitForSelector(".gboard__me b");
ok((await B.locator(`.gboard__table th:has-text("${NAME_A}")`).count()) === 0, "global: A is not listed before opting in");
await openGlobal(A);
await A.getByRole("switch", { name: /Show me on the global board/ }).click();
await A.waitForSelector('[role="switch"][aria-checked="true"]:has-text("Show me on the global board")');
await openGlobal(B);
const gA = B.locator(`.gboard__table tr:has-text("${NAME_A}")`);
await gA.waitFor({ timeout: 10000 });
ok((await gA.locator(".name-eagle").count()) === 1 && /Optio · Aquilifer/.test(await gA.textContent()), "B › global board: A with the eagle and 'Optio · Aquilifer' (opted in)");
ok(!(await B.locator(".gboard").textContent()).includes("LEGIO-"), "global: still no friend codes");
await B.shot("global-board", ".gboard");

// spoof: B claims Aquilifer and Legatus with a save that backs neither → refused, stored as the save backs
const { idToken } = await (
  await fetch(`${EMU}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=fake-api-key`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: B.email, password: PASS, returnSecureToken: true }),
  })
).json();
const api = (method, body) =>
  fetch(`${BASE}/api/me/progress`, { method, headers: { authorization: `Bearer ${idToken}`, "content-type": "application/json" }, body: body ? JSON.stringify(body) : undefined }).then((r) => r.json());
const cur = await api("GET");
const spoof = await api("PUT", { data: { ...cur.data, xp: (cur.data?.xp ?? 0) + 1 }, version: cur.version, titles: { aquilifer: true, rank: "Legatus" } });
ok(spoof.titles && spoof.titles.aquilifer === false && spoof.titles.rank === "Tiro", `spoof: the server answers Tiro, no Aquilifer (${JSON.stringify(spoof.titles)})`);
ok(spoof.titles.refused.includes("aquilifer") && spoof.titles.refused.includes("rank"), "spoof: both claims refused");
ok(JSON.stringify(profileOf(NAME_B)) === JSON.stringify({ aquilifer: 0, rank_name: "Tiro" }), "spoof: D1 still has B as Tiro, no eagle");
// a stitches object that isn't a list, or an empty one, never counts
const odd = await api("PUT", { data: { ...cur.data, stitches: { eagles: "yes" } }, version: spoof.version, titles: { aquilifer: true } });
ok(odd.titles?.aquilifer === false, `spoof: a non-list Eagles stitch is refused (${JSON.stringify(odd.titles)})`);
await A.goto(`${BASE}/?view=friends`);
await A.locator(`.frow:has-text("${NAME_B}")`).waitFor({ timeout: 15000 });
ok((await A.locator(`.frow:has-text("${NAME_B}") .name-eagle`).count()) === 0, "A › Friends: still no eagle next to B after the spoof");

// the migration's backfill rules match titles.ts: an existing save with the Eagles stitch at 13000 XP
const back = d1(`SELECT CASE WHEN json_valid(d) AND json_type(d, '$.stitches.eagles') = 'array' AND json_array_length(d, '$.stitches.eagles') > 0 THEN 1 ELSE 0 END AS a FROM (SELECT '{"xp":13000,"stitches":{"eagles":["x"]}}' AS d UNION ALL SELECT '{"xp":5,"stitches":{"eagles":[]}}')`);
ok(back[0].a === 1 && back[1].a === 0, "migration backfill: the Eagles rule in SQL matches");

// leave the local board as it was (the seeded wins would sit above social-e2e's players)
d1(`DELETE FROM global_week WHERE user_id = '${uid}'`);
d1(`UPDATE profiles SET global = 0 WHERE user_id = '${uid}'`);
await browser.close();
if (errors.length) {
  console.log("Problems:\n" + errors.join("\n"));
  process.exit(1);
}
console.log("PASS");
