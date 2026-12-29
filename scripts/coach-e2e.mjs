// The Coach in the app (CC / Derviş, 28 Dec 2026), on the production build with the real Stockfish WASM:
// a sacrifice that is the only mate (Qg8+!! then Nf7#) → "Brilliant!", then "Checkmate", then the one-time offer;
// a hanging queen (Qd5??) → "Blunder" in Quiet, gone after about 4 s; a quiet good move in Quiet says nothing;
// the helmet button (Off / Quiet / Chatty); never in a game against a friend on this phone (no button, no bubble);
// Settings › Coach; 390 and 360 screenshots.   BASE=http://localhost:4174 OUT=… node scripts/coach-e2e.mjs
import { mkdirSync } from "node:fs";
import { chromium } from "playwright-core";

const BASE = process.env.BASE ?? "http://localhost:4174";
const OUT = process.env.OUT ?? new URL("../screenshots/coach/", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: true });
const errors = [];
let passed = 0;
const ok = (c, m) => {
  if (!c) throw new Error(`FAIL ${m}`);
  passed++;
  console.log("ok ", m);
};
// only the sacrifice mates: 1.Qg8+!! Rxg8 2.Nf7#
const BRILLIANT = "5r1k/pp2b1pp/7N/3Q4/8/8/1q3PPP/6K1";
// the queen is attacked by the knight; Qd5?? drops it to the pawn
const BLUNDER = "4k3/8/2n1p3/8/3Q4/8/8/4K3";

// as on a first visit to legiochess.com: the coach's own engine is still downloading when the bot has already
// answered (no service worker, and the engine files slow once the game has started)
const SLOW = process.env.SLOW_ENGINE !== "0";
async function open(seed, w = 390, h = 844) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, serviceWorkers: SLOW ? "block" : "allow" });
  ctx.slow = false;
  if (SLOW)
    await ctx.route("**/engine/**", async (r) => {
      if (ctx.slow) await new Promise((res) => setTimeout(res, 3000));
      await r.continue();
    });
  await ctx.route((u) => /(^|\.)(googleapis|firebaseapp)\.com$/.test(u.hostname), (r) => r.abort());
  await ctx.addInitScript((s) => {
    if (sessionStorage.getItem("seeded")) return;
    sessionStorage.setItem("seeded", "1");
    localStorage.setItem("legio.theme", "dark");
    localStorage.setItem("legio.iconTip", "1");
    localStorage.setItem("legio.playSide", "w");
    for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v);
  }, seed);
  const p = await ctx.newPage();
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => m.type() === "error" && !/502|ERR_FAILED|net::/.test(m.text()) && errors.push(m.text()));
  p.ctx = ctx;
  return p;
}
const sq = (p, s) => p.locator(`.board [data-sq="${s}"]`);
const move = async (p, a, b) => {
  await sq(p, a).click();
  await sq(p, b).click();
};
const start = async (p, fen, friend = false) => {
  // a fresh game each time (Play resumes a saved one otherwise)
  if (p.url().startsWith(BASE)) await p.evaluate(() => localStorage.removeItem("legio.playGame"));
  await p.goto(fen ? `${BASE}/?fen=${encodeURIComponent(fen)}&view=play` : `${BASE}/?view=play`);
  await p.getByRole("button", { name: friend ? /Play a friend · same phone/ : /Start the game/ }).click();
  await p.waitForSelector(".board--interactive");
  await p.waitForTimeout(300);
  // the bot's engine is loaded; from now on (the coach's engine) the files come slowly
  p.ctx.slow = true;
};
// (after the 0.22 s fade-in, so the screenshots show it settled)
const bubble = (p, ms = 15000) => p.waitForSelector(".coach-bubble:not(.coach-bubble--sample)", { timeout: ms }).then(async (e) => (await p.waitForTimeout(450), { kind: await e.$eval(".coach-bubble__kind", (x) => x.textContent), text: await e.$eval(".coach-bubble__text", (x) => x.textContent) }));

// 1. Chatty: the brilliant sacrifice, the mate, then the one-time offer
{
  const p = await open({ "legio.coach": "chatty" });
  await start(p, BRILLIANT);
  ok((await p.locator(".coach-btn").getAttribute("aria-label")) === "Coach: Chatty", "the helmet button under the board says Chatty");
  await move(p, "d5", "g8");
  const b = await bubble(p);
  ok(b.kind === "Brilliant!", `Qg8+!!: "${b.kind} ${b.text}"`);
  await p.screenshot({ path: `${OUT}1-brilliant-390.png` });
  // the bot takes (Rxg8); then Nf7#
  await p.waitForSelector(".status:has-text('Your move')", { timeout: 20000 });
  await move(p, "h6", "f7");
  const m = await p.waitForFunction(() => document.querySelector(".coach-bubble__kind")?.textContent === "Checkmate", null, { timeout: 15000 }).then(() => true, () => false);
  ok(m, "Nf7#: \"Checkmate\"");
  await p.waitForTimeout(450);
  await p.screenshot({ path: `${OUT}2-mate-390.png` });
  await p.waitForSelector(".coach-offer", { timeout: 6000 });
  ok(/Want a coach\?/.test(await p.locator(".coach-offer").textContent()), "after the first finished bot game: the one-time offer");
  await p.screenshot({ path: `${OUT}3-offer-390.png` });
  await p.getByRole("button", { name: "Yes, quietly" }).click();
  ok((await p.evaluate(() => [localStorage.getItem("legio.coach"), localStorage.getItem("legio.coachOffered")])).join() === "quiet,1", "Yes, quietly → Quiet, offered once");
  await p.ctx.close();
}

// 2. Quiet: the blunder speaks, then hides by itself; a good move says nothing
{
  const p = await open({ "legio.coach": "quiet", "legio.coachOffered": "1" });
  await start(p, BLUNDER);
  await move(p, "d4", "d5");
  const b = await bubble(p);
  ok(b.kind === "Blunder", `Qd5??: "${b.kind} ${b.text}"`);
  const box = await p.locator(".coach-bubble").boundingBox();
  const board = await p.locator(".stage").boundingBox();
  ok(box.y >= board.y + board.height, "the bubble sits under the board (never over it)");
  await p.screenshot({ path: `${OUT}4-blunder-390.png` });
  await p.waitForSelector(".coach-bubble", { state: "detached", timeout: 7000 });
  ok(true, "it hides after about 4 s");
  await start(p, null);
  await move(p, "e2", "e4");
  await p.waitForTimeout(4000);
  ok(!(await p.locator(".coach-bubble").count()), "Quiet: 1.e4 (a good move) says nothing");
  // the helmet: Off
  await p.locator(".coach-btn").click();
  await p.waitForSelector(".coach-opts");
  await p.screenshot({ path: `${OUT}5-toggle-390.png` });
  await p.locator(".coach-opts").getByRole("radio", { name: /Off/ }).click();
  ok((await p.locator(".coach-btn").getAttribute("aria-label")) === "Coach: Off", "the helmet: Off");
  await start(p, BLUNDER);
  await move(p, "d4", "d5");
  await p.waitForTimeout(4000);
  ok(!(await p.locator(".coach-bubble").count()), "Off: the blunder says nothing");
  await p.ctx.close();
}

// 3. never against a friend on this phone
{
  const p = await open({ "legio.coach": "chatty", "legio.coachOffered": "1", "legio.playMode": "friend" });
  await start(p, BLUNDER, true);
  ok(!(await p.locator(".coach-btn").count()), "a friend on this phone: no helmet button");
  await move(p, "d4", "d5");
  await p.waitForTimeout(4000);
  ok(!(await p.locator(".coach-bubble").count()), "and no bubble (fair play)");
  await p.ctx.close();
}

// 4. 360 and Settings
{
  const p = await open({ "legio.coach": "quiet", "legio.coachOffered": "1" }, 360, 780);
  await start(p, BLUNDER);
  await move(p, "d4", "d5");
  await bubble(p);
  ok(!(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth)), "360: the bubble fits, no overflow");
  await p.screenshot({ path: `${OUT}6-blunder-360.png` });
  await p.goto(`${BASE}/?view=about`);
  const seg = p.getByRole("radiogroup", { name: "Coach" });
  await seg.evaluate((e) => e.scrollIntoView({ block: "center" }));
  await p.waitForTimeout(500);
  ok((await seg.getByRole("radio", { checked: true }).textContent()) === "Quiet", "Settings › Coach shows Quiet");
  await p.screenshot({ path: `${OUT}7-settings-360.png` });
  await p.ctx.close();
}

await browser.close();
if (errors.length) {
  console.log("FAIL\n" + errors.join("\n"));
  process.exit(1);
}
console.log(`Coach e2e: ${passed} checks passed`);
