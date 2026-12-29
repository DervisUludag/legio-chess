// Player avatars end to end (CC / Derviş, 28 Dec 2026): two signed-in test users on the local Firebase Auth emulator
// + the local Worker and D1. A is an Optio (1400 XP, 15 avatars open), B a Tiro. Checks: the profile (rank sheet)
// shows the 96 px portrait and the one-time "new avatars" dot; the picker lists 31 (15 open, 15 locked + the
// Aquilifer), locked ones are greyed with a lock and "Unlock at …", the choice gets the gold check and is saved
// (device + cloud save; the server stores it after checking it against the save); a locked avatar sent straight to
// the API is refused (stored as none); B sees A's avatar on the friends list and the weekly board; the drawer footer
// and the Play plate show your own; 360 px and desktop. Screenshots for CC.
// Needs: firebase auth emulator (9099), npm run rooms:auth (8787), npm run build:emulator + preview on 4173.
//   OUT=… node scripts/avatars-e2e.mjs
import { execFileSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { chromium } from "playwright-core";

const BASE = process.env.BASE ?? "http://localhost:4173";
const EMU = "http://127.0.0.1:9099";
const OUT = process.env.OUT ?? new URL("../screenshots/avatars/", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: true });
const errors = [];
let passed = 0;
const ok = (c, m) => {
  if (!c) throw new Error(`FAIL ${m}`);
  passed++;
  console.log("ok ", m);
};
const stamp = Date.now() % 100000;
const PASS = "Legio-test-2026";
const d1 = (sql) => JSON.parse(execFileSync("npx", ["wrangler", "d1", "execute", "legio", "--local", "--json", "--command", sql], { cwd: new URL("../worker/", import.meta.url).pathname, encoding: "utf8" }))[0].results;

async function phone(theme, email, seed = {}, w = 390, h = 844, desk = false) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: !desk, hasTouch: !desk });
  await ctx.addInitScript(
    ([t, s]) => {
      if (sessionStorage.getItem("seeded")) return;
      sessionStorage.setItem("seeded", "1");
      localStorage.setItem("legio.theme", t);
      localStorage.setItem("legio.iconTip", "1");
      for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v);
    },
    [theme, seed],
  );
  await ctx.route((u) => /(^|\.)(googleapis|firebaseapp)\.com$/.test(u.hostname), (r) => r.abort());
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(`${theme}: ${e.message}`));
  page.on("console", (m) => m.type() === "error" && !/WebSocket|net::/.test(m.text()) && errors.push(`${theme}: ${m.text()}`));
  page.ctx = ctx;
  page.email = email;
  page.shot = async (n, sel) => {
    if (sel) await page.locator(sel).first().evaluate((e) => e.scrollIntoView({ block: "center" }));
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${OUT}${n}.png` });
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
const avatarOf = (name) => d1(`SELECT avatar FROM profiles WHERE username = '${name}'`)[0]?.avatar ?? null;
const noOverflow = (p) => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);
const waitFor = async (fn, ms = 10000) => {
  for (let t = 0; t < ms; t += 250) {
    if (await fn()) return true;
    await new Promise((r) => setTimeout(r, 250));
  }
  return false;
};

const NAME_A = `Cassia_${stamp}`;
const NAME_B = `Rufus_${stamp}`;
const A = await phone("dark", `ava${stamp}@example.com`, { "legio.xp": "1760" });
const B = await phone("light", `avb${stamp}@example.com`, { "legio.xp": "40" });
try {
  await signUp(A);
  await signUp(B);
  const codeA = await pickName(A, NAME_A);
  await pickName(B, NAME_B);
  await B.fill("#add-friend", codeA);
  await B.getByRole("button", { name: "Send a friend request" }).click();
  await A.goto(`${BASE}/?view=friends`);
  await A.getByRole("button", { name: "Accept" }).first().click();
  await A.waitForSelector(`text=You and ${NAME_B} are friends`);
  ok(true, "A (Optio, 1760 XP) and B (Tiro) are friends");

  // 1. the profile: 96 px portrait, the new-avatars dot
  await A.goto(`${BASE}/`);
  await A.locator(".masthead .rank-btn").click();
  await A.waitForSelector(".rank-sheet__avatar");
  const big = await A.locator(".rank-sheet__avatar .avatar").evaluate((e) => ({ w: e.getBoundingClientRect().width, src: e.querySelector("img").getAttribute("src") }));
  ok(big.w === 96 && big.src === "/avatars/256/tiro-recruit.webp", `profile: 96 px, default Tiro Recruit from the 256 file (${JSON.stringify(big)})`);
  ok(await A.locator(".rank-sheet__avatar .new-dot").count(), "profile: the one-time dot for new avatars (an Optio has 15 open)");
  await A.shot("1-profile-96");

  // 2. the picker
  await A.getByRole("button", { name: /Change avatar/ }).click();
  await A.waitForSelector(".av-picker");
  const tiles = await A.locator(".av-tile").evaluateAll((els) => els.map((e) => ({ label: e.getAttribute("aria-label"), locked: e.getAttribute("aria-disabled") === "true", on: e.getAttribute("aria-checked") === "true" })));
  ok(tiles.length === 31, `picker: 31 portraits (${tiles.length})`);
  ok(tiles.filter((t) => !t.locked).length === 15, `picker: 15 open for an Optio (${tiles.filter((t) => !t.locked).length})`);
  ok(tiles.find((t) => t.label.startsWith("Disc standard, Signifer"))?.label.includes("locked: unlock at signifer"), "picker: a locked one says \"Unlock at Signifer\" to assistive tech");
  ok(tiles.find((t) => t.label.startsWith("Eagle-bearer"))?.locked, "picker: the Aquilifer is locked without the 50 stops");
  ok(tiles.find((t) => t.on)?.label === "Recruit, Tiro", "picker: the gold check on the current one");
  await A.shot("2-picker-390", ".av-group:nth-child(4)");
  ok(await noOverflow(A), "picker: no overflow at 390");
  // a locked tap does nothing
  await A.getByRole("radio", { name: /^Laurel, Legatus/ }).click({ force: true });
  ok((await A.evaluate(() => localStorage.getItem("legio.avatar"))) === null, "a locked avatar can't be chosen");
  await A.getByRole("radio", { name: "Escort, Optio" }).click();
  ok(JSON.parse(await A.evaluate(() => localStorage.getItem("legio.avatar"))).id === "optio-escort", "Escort chosen, saved on the device");
  ok((await A.getByRole("radio", { name: "Escort, Optio" }).getAttribute("aria-checked")) === "true", "the gold check moves to Escort");
  await A.shot("3-picker-escort-chosen", ".av-tile--on");
  await A.getByRole("button", { name: "Done" }).click();
  ok(!(await A.locator(".rank-sheet__avatar .new-dot").count()), "the dot is gone after the picker was opened");
  ok(await waitFor(() => avatarOf(NAME_A) === "optio-escort"), "the cloud save carried it; the server stored optio-escort");

  // 3. a locked avatar straight to the API is refused
  const tok = await fetch(`${EMU}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=fake`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: B.email, password: PASS, returnSecureToken: true }),
  }).then((r) => r.json());
  const api = (method, body) => fetch("http://127.0.0.1:8787/api/me/progress", { method, headers: { authorization: `Bearer ${tok.idToken}`, "content-type": "application/json" }, body: body ? JSON.stringify(body) : undefined }).then((r) => r.json());
  const cur = await api("GET");
  const put = await api("PUT", { data: { ...(cur.data ?? { xp: 40 }), avatar: { id: "legatus-laurel", at: Date.now() } }, version: cur.version, titles: { aquilifer: false, rank: "Tiro", avatar: "legatus-laurel" } });
  ok(put.titles?.refused?.includes("avatar") && put.titles.avatar === null, `spoof: a Tiro sending legatus-laurel is refused (${JSON.stringify(put.titles)})`);
  ok(avatarOf(NAME_B) === null, "spoof: nothing stored, friends see the default");
  const put2 = await api("PUT", { data: { ...(cur.data ?? { xp: 40 }), avatar: { id: "tiro-slinger", at: Date.now() } }, version: put.version, titles: { aquilifer: false, rank: "Tiro", avatar: "tiro-slinger" } });
  ok(put2.titles?.avatar === "tiro-slinger" && avatarOf(NAME_B) === "tiro-slinger", "an unlocked one (Tiro Slinger) is stored");

  // 4. B sees A's avatar on the friends list and the board
  await B.goto(`${BASE}/?view=friends`);
  await B.waitForSelector(`.frow:has-text("${NAME_A}") .avatar img`);
  ok((await B.locator(`.frow:has-text("${NAME_A}") .avatar img`).first().getAttribute("src")) === "/avatars/128/optio-escort.webp", "B's friends list: A's Escort (128 file)");
  ok(await B.locator(`.frow:has-text("${NAME_A}") .name-coin`).count(), "the rank coin stays next to the name");
  await B.shot("4-friends-list-light", "#f-list");
  await B.waitForSelector(".fboard");
  ok(await B.locator(`.fboard tr:has-text("${NAME_A}") .avatar img[src$="optio-escort.webp"]`).count(), "B's weekly board: A's avatar in the row");
  await B.shot("5-weekly-board-light", ".fboard");
  await B.goto(`${BASE}/`);
  await B.waitForSelector(".legion-friend .avatar");
  ok((await B.locator(".legion-friend .avatar img").first().getAttribute("src")).endsWith("optio-escort.webp"), "B's Home Legion card: A's avatar on the chip");
  await B.shot("6-home-legion-light", ".legion-card");

  // 5. your own: the drawer footer and the Play plate (Army A ring)
  await A.goto(`${BASE}/`);
  // a tap, as on a phone (a mouse click leaves the pointer over the drawer's X, which then shows its hover tip)
  await A.locator(".menu-btn").tap();
  await A.waitForTimeout(400);
  ok(!(await A.locator(".tip").evaluateAll((els) => els.filter((e) => e.getBoundingClientRect().width > 0 && getComputedStyle(e).visibility !== "hidden").length)), "drawer opened by a tap: no tooltip over the header");
  ok((await A.locator(".drawer__avatar .avatar img").getAttribute("src")).endsWith("optio-escort.webp"), "drawer footer: your avatar");
  await A.shot("7-drawer-footer");
  await A.keyboard.press("Escape");
  await A.goto(`${BASE}/?view=play`);
  await A.getByRole("button", { name: /Start the game/ }).click();
  await A.waitForSelector(".plate--bottom .plate__avatar");
  const ring = await A.locator(".plate--bottom .plate__avatar").evaluate((e) => getComputedStyle(e).color);
  ok(ring === "rgb(197, 37, 62)", `Play: your plate has your avatar in the Army A ring (${ring})`);
  ok((await A.locator(".plate--top .plate__avatar").count()) === 0, "the bot keeps its flag");
  await A.shot("8-play-plate");

  // 6. 360 and desktop
  await A.setViewportSize({ width: 360, height: 780 });
  await A.goto(`${BASE}/?view=friends`);
  await A.waitForSelector(".frow .avatar");
  ok(await noOverflow(A), "Friends at 360: no overflow");
  await A.shot("9-friends-360", "#f-list");
  const D = await phone("dark", "", { "legio.xp": "13000", "legio.stitches": JSON.stringify({ eagles: ["eagles-1"] }), "legio.avatar": JSON.stringify({ id: "aquilifer", at: 1 }) }, 1440, 900, true);
  await D.goto(`${BASE}/`);
  await D.locator(".rank-btn").first().click();
  await D.getByRole("button", { name: /Change avatar/ }).click();
  await D.waitForSelector(".av-picker");
  const open = await D.locator(".av-tile:not(.av-tile--locked)").count();
  ok(open === 31, `a Legatus with the 50 stops: all 31 open (${open}), the Aquilifer chosen`);
  await D.shot("10-desktop-picker-all-open");
  await D.ctx.close();
  if (errors.length) throw new Error("console/page errors:\n" + errors.join("\n"));
  console.log(`Avatars e2e: ${passed} checks passed`);
} finally {
  await browser.close();
}
