// Random Daily opponent in the app, end to end (design pack 1): two phones, both signed out (Chrome Pixel 7 and
// WebKit iPhone 13), on the local Auth emulator + Worker + D1. A opens Friends → "Find a Daily opponent" → the sheet
// (1/2/3 days, Rated, 13+ and the terms) → "Play as a guest" → "Looking for your opponent" (never a count, never
// "online"); B does the same and is paired at once: the game opens with the opponent card (guest name, "Guest · no
// account yet", rating "1500?"). A's list shows the game; A moves; Report sends; Block asks first (cancelled here);
// Settings shows "Playing as a guest" with the account form. Shots at 360 and 390.
// Needs: the auth emulator (9099), npm run rooms:auth (8787), npm run build:emulator + preview on 4173.
//   OUT=… node scripts/random-daily-e2e.mjs
import { execFileSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { chromium, devices, webkit } from "playwright-core";

const BASE = (process.env.BASE ?? "http://localhost:4173").replace(/\/$/, "");
const OUT = process.env.OUT ?? new URL("../screenshots/random-daily/", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const d1 = (sql) => JSON.parse(execFileSync("npx", ["wrangler", "d1", "execute", "legio", "--local", "--json", "--command", sql], { cwd: new URL("../worker/", import.meta.url).pathname, encoding: "utf8" }))[0].results;
let passed = 0;
const errors = [];
const ok = (c, m) => {
  if (!c) throw new Error(`FAIL ${m}`);
  passed++;
  console.log("ok ", m);
};

async function phone(browser, device, w, tag) {
  const ctx = await browser.newContext({ ...device, viewport: { width: w, height: w === 390 ? 844 : 740 }, serviceWorkers: "block" });
  await ctx.addInitScript(() => {
    if (sessionStorage.getItem("seeded")) return;
    sessionStorage.setItem("seeded", "1");
    localStorage.setItem("legio.iconTip", "1");
    localStorage.setItem("legio.coachOffered", "1");
    localStorage.setItem("legio.pushAsked", "1");
  });
  await ctx.route((u) => /(^|\.)(googleapis|firebaseapp)\.com$/.test(u.hostname), (r) => (errors.push(`${tag}: real Firebase request`), r.abort()));
  // each phone is its own network (the Worker allows 5 new guests a day per address; dev passes this header through)
  const ip = `198.51.100.${Math.floor(Math.random() * 250) + 1}-${Math.random().toString(36).slice(2, 8)}`;
  await ctx.route("**/api/**", (r) => r.continue({ headers: { ...r.request().headers(), "cf-connecting-ip": ip } }));
  const p = await ctx.newPage();
  p.on("pageerror", (e) => errors.push(`${tag}: ${e.message}`));
  p.on("console", (m) => m.type() === "error" && !/WebSocket|Failed to fetch|net::|ERR_/.test(m.text()) && errors.push(`${tag}: ${m.text()}`));
  p.shot = (n) => p.waitForTimeout(400).then(() => p.screenshot({ path: `${OUT}${tag}-${n}.png` }));
  return { ctx, p };
}
const noCount = async (p) => !(await p.locator("main").innerText()).match(/\b\d+\s+(online|looking|waiting|players? (online|looking))\b|0 online/i);

async function guestSeek(p, tag, days) {
  await p.goto(`${BASE}/?view=friends`);
  await p.getByRole("button", { name: /Find a Daily opponent/ }).waitFor();
  ok(await noCount(p), `${tag}: Friends shows the Random Daily panel and no "online" count`);
  await p.shot("1-friends");
  await p.getByRole("button", { name: /Find a Daily opponent/ }).click();
  const sheet = p.getByRole("dialog", { name: "Random Daily opponent" });
  await sheet.waitFor();
  const go = sheet.getByRole("button", { name: /Play as a guest · find an opponent/ });
  ok(await go.isDisabled(), `${tag}: the guest button waits for the 13+ / terms box`);
  await sheet.getByRole("radio", { name: `${days} ${days === 1 ? "day" : "days"}` }).click();
  ok((await sheet.getByRole("switch", { name: /Rated/ }).getAttribute("aria-checked")) === "true", `${tag}: Rated is on by default`);
  await sheet.getByRole("checkbox").check();
  await p.shot("2-sheet");
  await go.click();
}

async function run(name, launch, device, w) {
  d1("DELETE FROM daily_seeks");
  const browser = await launch();
  const A = await phone(browser, device, w, `${name}-${w}-A`);
  const B = await phone(browser, device, w, `${name}-${w}-B`);
  const tag = `${name} ${w}`;
  await guestSeek(A.p, `${tag} A`, 2);
  await A.p.getByRole("heading", { name: "Looking for your opponent" }).waitFor({ timeout: 20000 });
  ok(await noCount(A.p), `${tag} A: "Looking for your opponent", no count anywhere`);
  ok((await A.p.locator(".rdaily").innerText()).includes("2 days a move · rated"), `${tag} A: the search line says 2 days a move · rated`);
  await A.p.shot("3-looking");
  await guestSeek(B.p, `${tag} B`, 1);
  await B.p.waitForSelector(".view.daily-game .oppcard", { timeout: 20000 });
  const card = await B.p.locator(".oppcard").innerText();
  ok(/Legionary_[A-Z0-9]{4}/.test(card) && /Guest · no account yet/.test(card) && /Rating 1500\?/.test(card), `${tag} B: paired at once; the card shows the guest name, "Guest · no account yet" and "Rating 1500?"`);
  ok((await B.p.locator(".online-meta").innerText()).includes("2 days a move") && (await B.p.locator(".online-meta").innerText()).includes("rated"), `${tag} B: 2 days a move (A's older search), rated`);
  await B.p.shot("4-game-card");
  // A: the list shows the game (the socket nudge or a refresh)
  await A.p.reload();
  await A.p.waitForSelector(".dlist", { timeout: 20000 });
  ok((await A.p.locator(".rdaily").count()) === 1 && !(await A.p.getByRole("heading", { name: "Looking for your opponent" }).count()), `${tag} A: the search is over, the panel offers a new one`);
  await A.p.locator(".dlist .drow").first().click();
  await A.p.waitForSelector(".view.daily-game .oppcard");
  ok(/Legionary_[A-Z0-9]{4}/.test(await A.p.locator(".oppcard").innerText()), `${tag} A: the game opens with B's card`);
  // Report: name / cheating / other, sent; Block asks first
  await A.p.getByRole("button", { name: "Report" }).click();
  const rep = A.p.getByRole("dialog", { name: /^Report / });
  await rep.waitFor();
  await rep.getByRole("radio", { name: "Cheating" }).click();
  await A.p.shot("5-report");
  await rep.getByRole("button", { name: "Send report" }).click();
  await A.p.waitForTimeout(500);
  ok(d1("SELECT COUNT(*) AS n FROM reports WHERE reason = 'cheating' AND note LIKE '[daily %'")[0].n >= 1, `${tag} A: the report is stored (cheating)`);
  await A.p.getByRole("button", { name: "Block" }).click();
  const blk = A.p.getByRole("dialog", { name: /^Block / });
  await blk.waitFor();
  ok(/never be matched again/.test(await blk.innerText()), `${tag} A: Block explains first ("never be matched again")`);
  await A.p.shot("6-block");
  await blk.getByRole("button", { name: "Cancel" }).click();
  // Settings: the guest line and the account form
  await A.p.goto(`${BASE}/?view=about`);
  await A.p.waitForSelector("#guest-account");
  // the profile (the guest name) may arrive just after the panel
  const said = await A.p.waitForFunction(() => /Playing as a guest: Legionary_/.test(document.querySelector("#guest-account")?.textContent ?? ""), null, { timeout: 10000 }).then(() => true, () => false);
  ok(said, `${tag} A: Settings says "Playing as a guest: Legionary_…"`);
  await A.p.locator("#guest-account").scrollIntoViewIfNeeded();
  await A.p.shot("7-settings-guest");
  for (const p of [A.p, B.p]) ok(!(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)), `${tag}: no horizontal overflow`);
  await A.ctx.close();
  await B.ctx.close();
  await browser.close();
}

await run("chrome", () => chromium.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" }), devices["Pixel 7"], 360);
await run("webkit", () => webkit.launch(), devices["iPhone 13"], 390);
// the per-network guest limit, as the player sees it: the message, and no guest left signed in
{
  const browser = await chromium.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" });
  const C = await phone(browser, devices["Pixel 7"], 360, "chrome-360-C");
  const ip = `203.0.113.${Math.floor(Math.random() * 250) + 1}-${Date.now().toString(36)}`;
  await C.ctx.route("**/api/**", (r) => r.continue({ headers: { ...r.request().headers(), "cf-connecting-ip": ip } }));
  const EMU = "http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=fake";
  for (let i = 0; i < 5; i++) {
    const t = (await (await fetch(EMU, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ returnSecureToken: true }) })).json()).idToken;
    await fetch("http://127.0.0.1:8787/api/me/register", { method: "POST", headers: { authorization: `Bearer ${t}`, "CF-Connecting-IP": ip, "content-type": "application/json" }, body: JSON.stringify({ age: "13+", terms: "2026-12-27" }) });
  }
  await guestSeek(C.p, "chrome 360 C", 1);
  await C.p.getByText(/Too many guest games were started from this network today/).waitFor({ timeout: 15000 }).catch(async (e) => {
    await C.p.shot("8-guest-limit-FAIL");
    console.log("sheet text:", (await C.p.locator(".modal").innerText().catch(() => "")).slice(-300));
    throw e;
  });
  const still = await C.p.evaluate(() => Object.keys(localStorage).some((k) => k.startsWith("firebase:authUser")));
  ok(!still, "the 6th guest from one network: the sheet says so, and no guest sign-in is left behind");
  await C.p.shot("8-guest-limit");
  await browser.close();
}
d1("DELETE FROM daily_seeks");
if (errors.length) {
  console.log(`FAIL page errors: ${errors.join("; ")}`);
  process.exit(1);
}
console.log(`Random Daily e2e: all ${passed} checks passed`);
