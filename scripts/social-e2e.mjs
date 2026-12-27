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
      await page.locator(sel).first().scrollIntoViewIfNeeded();
      await page.evaluate(() => window.scrollBy(0, -70));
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
  const send = p.getByRole("button", { name: "Email me a sign-in link" });
  await p.fill("#account-email", p.email);
  ok(await send.isDisabled(), `${p.theme}: the link waits for the terms checkbox`);
  await p.shot("terms-checkbox", ".terms-sum");
  await p.getByRole("checkbox", { name: /I am 13 or older and I agree/ }).check();
  await send.click();
  await p.waitForSelector("text=Check your inbox");
  await p.goto(await lastLink(p.email));
  await p.waitForSelector("text=Saved to your account", { timeout: 20000 });
  ok(true, `${p.theme}: signed up and saving`);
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
await A.waitForURL(/room=/);
await B.waitForSelector(".invite-modal", { timeout: 15000 });
ok(/invites you to a game/.test(await B.locator(".invite-modal").textContent()), "B: invite modal");
await B.shot("invite-modal");
await B.getByRole("button", { name: "Decline" }).click();
// invite B → A: A (Dark, on the game screen) sees the modal and accepts → both in the same room
await A.goto(`${BASE}/?view=friends`);
await A.waitForSelector(`.frow:has-text("${NAME_B}") .dot--on`, { timeout: 15000 });
await B.getByRole("button", { name: `Invite ${NAME_A} to a game` }).click();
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
await white.getByRole("button", { name: /^e2( |$)/ }).click();
await white.getByRole("button", { name: /^e4( |$)/ }).click();
await black.waitForFunction(() => /Your move/.test(document.querySelector(".status")?.textContent ?? ""), null, { timeout: 20000 });
await black.getByRole("button", { name: "Resign" }).click();
await black.getByRole("button", { name: /Tap again/ }).click();
await white.waitForSelector(".status--end", { timeout: 20000 });
await white.waitForTimeout(600);
const res = d1(`SELECT COUNT(*) AS n FROM online_results WHERE room = '${roomA}' AND draw = 0 AND winner_id IS NOT NULL AND loser_id IS NOT NULL`);
ok(res[0].n === 1, "the room recorded the result for the board");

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
  `SELECT (SELECT COUNT(*) FROM profiles WHERE username_lc = '${NAME_B.toLowerCase()}') AS p, (SELECT COUNT(*) FROM blocks WHERE blocker NOT IN (SELECT id FROM users) OR blocked NOT IN (SELECT id FROM users)) AS b, (SELECT COUNT(*) FROM friendships WHERE a NOT IN (SELECT id FROM users) OR b NOT IN (SELECT id FROM users)) AS f, (SELECT COUNT(*) FROM friend_requests WHERE from_id NOT IN (SELECT id FROM users) OR to_id NOT IN (SELECT id FROM users)) AS r, (SELECT COUNT(*) FROM reports WHERE reporter NOT IN (SELECT id FROM users) OR reported NOT IN (SELECT id FROM users)) AS rp, (SELECT COUNT(*) FROM invites WHERE from_id NOT IN (SELECT id FROM users) OR to_id NOT IN (SELECT id FROM users)) AS i, (SELECT COUNT(*) FROM weekly WHERE user_id NOT IN (SELECT id FROM users)) AS w, (SELECT COUNT(*) FROM online_results WHERE (winner_id IS NOT NULL AND winner_id NOT IN (SELECT id FROM users)) OR (loser_id IS NOT NULL AND loser_id NOT IN (SELECT id FROM users))) AS o`,
)[0];
ok(left.p === 0 && left.b === 0 && left.f === 0 && left.r === 0 && left.rp === 0 && left.i === 0 && left.w === 0 && left.o === 0, `deletion wiped B's social rows ${JSON.stringify(left)}`);

await browser.close();
if (errors.length) throw new Error(`problems:\n${errors.join("\n")}`);
console.log("Social e2e: all passed · no console errors · no overflow");
