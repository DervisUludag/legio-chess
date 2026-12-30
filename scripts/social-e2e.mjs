// Friends end to end (docs/SOCIAL_PLAN.md) with two signed-in test users against the local Firebase Auth emulator
// and the local Worker + D1: the terms checkbox, usernames (with the filter), friend code and link, request and
// accept, presence, invite → game → result on the weekly board, self-reported XP, block, and account deletion
// wiping the social rows. A runs in Dark, B in Light; screenshots go to screenshots/social/.
// Needs: npx firebase-tools emulators:start --only auth --project demo-legio, npm run rooms:auth,
// npm run build:emulator && npm run preview:emulator (a separate dist-emulator/, never the production dist/).
import { execFileSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { chromium } from "playwright-core";

const BASE = process.env.BASE ?? "http://localhost:4173";
const EMU = "http://127.0.0.1:9099";
const OUT = new URL("../screenshots/social/", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const ok = (c, m) => {
  if (!c) throw new Error(`FAIL ${m}`);
  console.log("ok ", m);
};
const browser = await chromium.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: true });
const errors = [];
const stamp = Date.now() % 100000;
const NAME_A = `Marcus_${stamp}`;
const NAME_B = `Livia_${stamp}`;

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
  // a test must never reach the real Firebase project: anything but the local emulator fails the run
  await ctx.route((u) => /(^|\.)(googleapis|firebaseapp)\.com$/.test(u.hostname), (r) => {
    errors.push(`real Firebase request blocked: ${r.request().url().slice(0, 80)} (build with npm run build:emulator, serve with npm run preview:emulator)`);
    return r.abort();
  });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(`${theme}: ${e.message}`));
  page.on("console", (m) => m.type() === "error" && !/WebSocket/.test(m.text()) && errors.push(`${theme}: ${m.text()}`));
  page.theme = theme;
  page.email = email;
  page.shot = async (n, sel) => {
    if (sel) {
      // centre the target: the bottom tab bar would cover an element scrolled only to the edge
      await page.locator(sel).first().evaluate((e) => e.scrollIntoView({ block: "center" }));
    }
    await page.waitForTimeout(250);
    const vw = page.viewportSize().width;
    const w = await page.evaluate(() => document.documentElement.scrollWidth);
    if (w > vw) errors.push(`${theme} ${n}: page ${w} px wide at ${vw}`);
    await page.screenshot({ path: `${OUT}${theme}-${n}.png` });
  };
  return page;
}
const lastLink = async (email) => {
  const { oobCodes } = await (await fetch(`${EMU}/emulator/v1/projects/demo-legio/oobCodes`)).json();
  const c = oobCodes.filter((x) => x.email === email && x.requestType === "EMAIL_SIGNIN").pop();
  return `${BASE}/?signin=1&mode=signIn&oobCode=${c.oobCode}&apiKey=fake-api-key&lang=en`;
};
const d1 = (sql) => {
  const out = execFileSync("npx", ["wrangler", "d1", "execute", "legio", "--local", "--json", "--command", sql], { cwd: new URL("../worker/", import.meta.url).pathname, encoding: "utf8" });
  return JSON.parse(out)[0].results;
};

async function signUp(p) {
  await p.goto(`${BASE}/?view=about`);
  await p.locator("#settings-account").scrollIntoViewIfNeeded();
  await p.getByRole("radio", { name: "Create account" }).click();
  await p.fill("#account-email", p.email);
  await p.fill("#account-new-password", "Legio-test-2026");
  const create = p.getByRole("button", { name: "Create my account" });
  ok(await create.isDisabled(), `${p.theme}: the account waits for the terms checkbox`);
  await p.shot("terms-checkbox", ".terms-sum");
  await p.getByRole("checkbox", { name: /I am 13 or older and I agree/ }).check();
  await create.click();
  await p.waitForSelector("text=Saved to your account", { timeout: 20000 });
  ok(true, `${p.theme}: signed up with a password and saving`);
}

async function pickName(p, name) {
  await p.goto(`${BASE}/?view=friends`);
  await p.waitForSelector("#username");
  await p.fill("#username", "fuck_off");
  await p.getByRole("button", { name: "Save my username" }).click();
  await p.waitForSelector("text=Please choose another name.");
  ok(true, `${p.theme}: the filter refuses an offensive name`);
  await p.fill("#username", name);
  await p.shot("username-pick", "#username");
  await p.getByRole("button", { name: "Save my username" }).click();
  await p.waitForSelector(".fcode__code");
  const code = (await p.locator(".fcode__code b").textContent()).trim();
  ok(/^LEGIO-[A-Z2-9]{4}$/.test(code), `${p.theme}: friend code ${code}`);
  await p.shot("friend-code");
  return code;
}

const A = await phone("dark", `a${stamp}@example.com`, { "legio.xp": "150" });
const B = await phone("light", `b${stamp}@example.com`, { "legio.xp": "40" });
await signUp(A);
await signUp(B);
const codeA = await pickName(A, NAME_A);
await pickName(B, NAME_B);

// B opens A's friend link and sends a request; A (on Friends) sees it live and accepts
await B.goto(`${BASE}/?friend=${codeA}`);
await B.waitForSelector(`text=Send a friend request to ${codeA}?`);
ok((await B.inputValue("#add-friend")) === codeA, "B: the link fills in A's code");
await B.getByRole("button", { name: "Send a friend request" }).click();
await B.waitForSelector(`text=Request sent to ${NAME_A}.`);
await A.waitForSelector("text=Friend requests", { timeout: 15000 });
ok(true, "A: the request arrived live");
await A.getByRole("button", { name: "Accept" }).click();
await A.waitForSelector(`text=You and ${NAME_B} are friends.`);

// presence: both see a green dot
await A.waitForSelector(`.frow:has-text("${NAME_B}") .dot--on`, { timeout: 15000 });
await B.waitForSelector(`.frow:has-text("${NAME_A}") .dot--on`, { timeout: 15000 });
ok(true, "presence: both friends online");
await A.shot("friends-presence", "#f-list");
await B.shot("friends-presence", "#f-list");

// invite A → B: B (Light) sees the modal and declines
await A.getByRole("button", { name: `Invite ${NAME_B} to a game` }).click();
// the Live | Daily sheet (28 Dec 2026): the friend is online, so Live is picked; send it
await A.locator(".invite-modal").getByRole("button", { name: /Send invite/ }).click();
await A.waitForURL(/room=/);
await B.waitForSelector(".invite-modal", { timeout: 15000 });
ok(/invites you to a game/.test(await B.locator(".invite-modal").textContent()), "B: invite modal");
await B.shot("invite-modal");
await B.getByRole("button", { name: "Decline" }).click();
// invite B → A: A (Dark, on the game screen) sees the modal and accepts → both in the same room
await A.goto(`${BASE}/?view=friends`);
await A.waitForSelector(`.frow:has-text("${NAME_B}") .dot--on`, { timeout: 15000 });
await B.getByRole("button", { name: `Invite ${NAME_A} to a game` }).click();
// the Live | Daily sheet (28 Dec 2026): the friend is online, so Live is picked; send it
await B.locator(".invite-modal").getByRole("button", { name: /Send invite/ }).click();
await B.waitForURL(/room=/);
await A.waitForSelector(".invite-modal", { timeout: 15000 });
await A.shot("invite-modal");
await A.getByRole("button", { name: "Accept" }).click();
await A.waitForURL(/room=/);
const roomA = new URL(A.url()).searchParams.get("room");
ok(roomA === new URL(B.url()).searchParams.get("room"), `invite → both in room ${roomA}`);

// play: White moves, Black resigns → an online win for White on the board
const status = (p) => p.evaluate(() => document.querySelector(".status")?.textContent ?? "");
await A.waitForFunction(() => /Your move|thinking/.test(document.querySelector(".status")?.textContent ?? ""), null, { timeout: 20000 });
const aWhite = /Your move/.test(await status(A));
const white = aWhite ? A : B;
const black = aWhite ? B : A;
await white.getByRole("button", { name: /^e2(,|$)/ }).click();
await white.getByRole("button", { name: /^e4(,|$)/ }).click();
await black.waitForFunction(() => /Your move/.test(document.querySelector(".status")?.textContent ?? ""), null, { timeout: 20000 });
await black.getByRole("button", { name: "Resign" }).click();
await black.getByRole("button", { name: /Tap again/ }).click();
await white.waitForSelector(".status--end", { timeout: 20000 });
await white.waitForTimeout(600);
const res = d1(`SELECT COUNT(*) AS n FROM online_results WHERE room = '${roomA}' AND draw = 0 AND winner_id IS NOT NULL AND loser_id IS NOT NULL`);
ok(res[0].n === 1, "the room recorded the result for the board");
ok(d1(`SELECT counted FROM online_results WHERE room = '${roomA}'`)[0].counted === 0, "global: a 1-ply resignation does not count");

// self-reported XP: A earns 80 XP (as the app would) and saves
await A.goto(`${BASE}/?view=friends`);
await A.evaluate(() => localStorage.setItem("legio.xp", "230"));
await A.reload();
await A.waitForTimeout(3500);
await A.reload();
await A.waitForSelector(".fboard tbody tr");
const rowA = await A.locator(".fboard__me").textContent();
ok(/80/.test(rowA), `A's board row shows +80 XP (${rowA.trim()})`);
await A.shot("board", "#f-board");
await B.goto(`${BASE}/?view=friends`);
await B.waitForSelector(".fboard tbody tr");
await B.shot("board", "#f-board");
const winsWhite = await (aWhite ? A : B).locator(".fboard__me td").last().textContent();
ok(winsWhite.trim() === "1", "the winner's board row shows 1 online win");

// global board: a full 20-ply game counts (Elo + this week); both players opt in and appear
await A.waitForSelector(`.frow:has-text("${NAME_B}") .dot--on`, { timeout: 15000 });
await A.getByRole("button", { name: `Invite ${NAME_B} to a game` }).click();
// the Live | Daily sheet (28 Dec 2026): the friend is online, so Live is picked; send it
await A.locator(".invite-modal").getByRole("button", { name: /Send invite/ }).click();
await A.waitForURL(/room=/);
await B.waitForSelector(".invite-modal", { timeout: 15000 });
await B.getByRole("button", { name: "Accept" }).click();
await B.waitForURL(/room=/);
const room2 = new URL(A.url()).searchParams.get("room");
await A.waitForFunction(() => /Your move|thinking/.test(document.querySelector(".status")?.textContent ?? ""), null, { timeout: 20000 });
const a2White = /Your move/.test(await status(A));
const W2 = a2White ? A : B;
const B2 = a2White ? B : A;
const LINE = ["e2e4", "e7e5", "g1f3", "b8c6", "f1c4", "f8c5", "c2c3", "g8f6", "d2d3", "d7d6", "e1g1", "e8g8", "f1e1", "a7a6", "a2a4", "h7h6", "h2h3", "f8e8", "b1d2", "c8e6"];
for (let i = 0; i < LINE.length; i++) {
  const p = i % 2 === 0 ? W2 : B2;
  await p.waitForFunction(() => /Your move/.test(document.querySelector(".status")?.textContent ?? ""), null, { timeout: 20000 });
  await p.getByRole("button", { name: new RegExp(`^${LINE[i].slice(0, 2)}(,|$)`) }).click();
  await p.getByRole("button", { name: new RegExp(`^${LINE[i].slice(2, 4)}(,|$)`) }).click();
}
await B2.waitForFunction(() => /Your move/.test(document.querySelector(".status")?.textContent ?? ""), null, { timeout: 20000 });
await B2.getByRole("button", { name: "Resign" }).click();
await B2.getByRole("button", { name: /Tap again/ }).click();
await W2.waitForSelector(".status--end", { timeout: 20000 });
await W2.waitForTimeout(800);
const g2 = d1(`SELECT counted, plies FROM online_results WHERE room = '${room2}'`)[0];
ok(g2.counted === 1 && g2.plies === 20, `global: the 20-ply game counts (${JSON.stringify(g2)})`);
const winnerName = a2White ? NAME_A : NAME_B;
const loserName = a2White ? NAME_B : NAME_A;
async function openGlobal(p, optIn) {
  await p.goto(`${BASE}/?view=friends`);
  await p.waitForSelector("#f-board");
  await p.getByRole("radio", { name: "Global" }).click();
  const sw = p.getByRole("switch", { name: /Show me on the global board/ });
  await sw.waitFor();
  if (optIn && (await sw.getAttribute("aria-checked")) !== "true") {
    await sw.click();
    await p.waitForSelector('[role="switch"][aria-checked="true"]:has-text("Show me on the global board")');
  }
}
// before opting in: hidden, and nobody listed
for (const p of [A, B]) {
  await openGlobal(p, false);
  await p.waitForSelector(".gboard__me b");
  ok(/hidden/.test(await p.locator(".gboard__me").textContent()), `${p.theme}: global board hidden until you opt in`);
  await p.shot("global-optin-off", ".gboard");
}
await openGlobal(W2, true);
await openGlobal(B2, true);
await W2.reload();
await W2.getByRole("radio", { name: "Global" }).click();
await W2.waitForSelector(`.gboard__table th:has-text("${winnerName}")`, { timeout: 10000 });
ok((await W2.locator(`.gboard__table th:has-text("${loserName}")`).count()) === 0, "global week: the winner is listed, the loser (no counted win) is not");
ok(/#1/.test(await W2.locator(".gboard__me").textContent()), "global week: your position #1");
for (const p of [A, B]) {
  await p.reload();
  await p.getByRole("radio", { name: "Global" }).click();
  await p.waitForSelector(".gboard__table");
  await p.shot("global-week", ".gboard");
  await p.getByRole("radio", { name: "All time" }).click();
  await p.waitForSelector(`.gboard__table th:has-text("${loserName}")`);
  await p.shot("global-alltime", ".gboard");
  await p.locator(".gboard__me").scrollIntoViewIfNeeded();
  await p.shot("global-position", ".gboard__me");
}
const rates = d1(`SELECT p.username, ROUND(r.rating) AS r FROM ratings r JOIN profiles p ON p.user_id = r.user_id WHERE p.username IN ('${NAME_A}', '${NAME_B}')`);
// Glicko-2 since design pack 1 (two new players, 1500 / RD 350, one win): 1662 / 1338 (Elo gave 1220 / 1180)
ok(rates.find((x) => x.username === winnerName)?.r === 1662 && rates.find((x) => x.username === loserName)?.r === 1338, `all time: Glicko-2 1662 / 1338 (${JSON.stringify(rates)})`);
// a report from a board row (opaque ref, no friend code on the board)
const loserPage = a2White ? B : A;
await loserPage.getByRole("button", { name: `Report ${winnerName}` }).click();
await loserPage.getByRole("radio", { name: "Spam" }).click();
await loserPage.getByRole("button", { name: "Send the report" }).click();
await loserPage.waitForSelector("text=We'll review the report.");
ok(d1("SELECT COUNT(*) AS n FROM reports WHERE note LIKE '[global board]%'")[0].n >= 1, "global: report from a board row stored");
ok(!(await A.locator(".gboard").textContent()).includes("LEGIO-"), "global: no friend codes on the board");
await A.setViewportSize({ width: 360, height: 780 });
await A.reload();
await A.getByRole("radio", { name: "Global" }).click();
await A.waitForSelector(".gboard__table");
await A.shot("360-global", ".gboard");
await A.setViewportSize({ width: 390, height: 844 });
await A.getByRole("radio", { name: "Friends" }).click();

// 360 px: the friends list and board fit
await A.setViewportSize({ width: 360, height: 780 });
await A.reload();
await A.waitForSelector(".fboard tbody tr");
await A.shot("360-friends", "#f-list");
await A.shot("360-board", "#f-board");
await A.setViewportSize({ width: 390, height: 844 });

// all nine themes: the friends list with presence and the board fit and read
for (const t of ["dark", "light", "steel", "neon", "emerald", "ice", "blossom", "mint", "lilac"]) {
  await A.evaluate((x) => localStorage.setItem("legio.theme", x), t);
  await A.reload();
  await A.waitForSelector(`.frow:has-text("${NAME_B}") .dot--on`, { timeout: 15000 });
  await A.locator("#f-list").scrollIntoViewIfNeeded();
  await A.evaluate(() => window.scrollBy(0, -70));
  await A.waitForTimeout(250);
  const w = await A.evaluate(() => document.documentElement.scrollWidth);
  if (w > 390) errors.push(`theme ${t}: page ${w} px wide`);
  await A.screenshot({ path: `${OUT}theme-${t}.png` });
}
await A.evaluate(() => localStorage.setItem("legio.theme", "dark"));
await A.reload();
await A.waitForSelector(".fboard tbody tr");
ok(true, "friends list in all nine themes");

// block: A blocks B; B loses A from the list and can't add A again; A's presence is hidden from B
await A.getByRole("button", { name: `More for ${NAME_B}: remove, block, report` }).click();
await A.shot("friend-menu", ".frow__menu");
await A.getByRole("button", { name: "Report", exact: true }).click();
await A.getByRole("radio", { name: "Offensive name" }).click();
await A.shot("report", ".report-reasons");
await A.getByRole("button", { name: "Send the report" }).click();
await A.waitForSelector("text=We'll review the report.");
ok(d1("SELECT COUNT(*) AS n FROM reports WHERE reason = 'offensive name'")[0].n >= 1, "the report is stored for the CC");
await A.getByRole("button", { name: `More for ${NAME_B}: remove, block, report` }).click();
await A.getByRole("button", { name: "Block", exact: true }).click();
await A.getByRole("button", { name: "Tap again: block" }).click();
await A.waitForSelector(`text=${NAME_B} is blocked.`);
await B.waitForFunction((n) => !document.querySelector("#f-list")?.parentElement?.textContent?.includes(n), NAME_A, { timeout: 15000 });
ok(true, "B: A is gone from the list after the block");
await B.fill("#add-friend", codeA);
await B.getByRole("button", { name: "Send a friend request" }).click();
await B.waitForSelector("text=You can't add this player.");
ok(true, "B can't send A a request after the block");
await A.shot("blocked", "#f-blocked");
// a report from A (stored for the CC)
const rep = d1("SELECT COUNT(*) AS n FROM blocks");
ok(rep[0].n >= 1, "the block is stored");

// B deletes the account: every social row of B goes
await B.goto(`${BASE}/?view=about`);
await B.locator("#settings-account").scrollIntoViewIfNeeded();
await B.getByRole("button", { name: "Delete my account" }).click();
await B.getByRole("button", { name: /Tap again/ }).click();
await B.waitForSelector("text=Your account and its saved progress are deleted");
const left = d1(
  `SELECT (SELECT COUNT(*) FROM profiles WHERE username_lc = '${NAME_B.toLowerCase()}') AS p, (SELECT COUNT(*) FROM blocks WHERE blocker NOT IN (SELECT id FROM users) OR blocked NOT IN (SELECT id FROM users)) AS b, (SELECT COUNT(*) FROM friendships WHERE a NOT IN (SELECT id FROM users) OR b NOT IN (SELECT id FROM users)) AS f, (SELECT COUNT(*) FROM friend_requests WHERE from_id NOT IN (SELECT id FROM users) OR to_id NOT IN (SELECT id FROM users)) AS r, (SELECT COUNT(*) FROM reports WHERE reporter NOT IN (SELECT id FROM users) OR reported NOT IN (SELECT id FROM users)) AS rp, (SELECT COUNT(*) FROM invites WHERE from_id NOT IN (SELECT id FROM users) OR to_id NOT IN (SELECT id FROM users)) AS i, (SELECT COUNT(*) FROM weekly WHERE user_id NOT IN (SELECT id FROM users)) AS w, (SELECT COUNT(*) FROM ratings WHERE user_id NOT IN (SELECT id FROM users)) AS rt, (SELECT COUNT(*) FROM global_week WHERE user_id NOT IN (SELECT id FROM users)) AS gw, (SELECT COUNT(*) FROM online_results WHERE (winner_id IS NOT NULL AND winner_id NOT IN (SELECT id FROM users)) OR (loser_id IS NOT NULL AND loser_id NOT IN (SELECT id FROM users))) AS o`,
)[0];
ok(left.p === 0 && left.b === 0 && left.f === 0 && left.r === 0 && left.rp === 0 && left.i === 0 && left.w === 0 && left.rt === 0 && left.gw === 0 && left.o === 0, `deletion wiped B's social rows ${JSON.stringify(left)}`);

await browser.close();
if (errors.length) throw new Error(`problems:\n${errors.join("\n")}`);
console.log("Social e2e: all passed · no console errors · no overflow");
