// Read-only smoke test of a deployed site (default https://legiochess.com), run after every deploy (npm run test:prod).
// A first visit (no service worker, the engine files slow): every view at 360 / 390 / 1440 opens with its heading,
// no horizontal overflow, no page errors; Play vs the computer for a few moves (taps and a finger drag); the coach in
// Quiet says "Blunder" to Qd5??; Battle › Edit armies keeps the page still; the offline strip; avatars load; Friends,
// Daily and online are reachable signed out. Nothing is written to the server (no sign-in, no rooms, no invites).
//   BASE=https://legiochess.com OUT=… node scripts/prod-smoke.mjs
import { mkdirSync } from "node:fs";
import { chromium } from "playwright-core";

const BASE = (process.env.BASE ?? "https://legiochess.com").replace(/\/$/, "");
const OUT = process.env.OUT ?? new URL("../screenshots/prod-smoke/", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: true });
const errors = [];
const rows = [];
const check = (c, what) => {
  rows.push([c ? "ok" : "FAIL", what]);
  if (!c) errors.push(what);
};
// third-party noise that is not ours (Cloudflare's beacon, blocked trackers, favicon probes)
const NOISE = /cloudflareinsights|beacon\.min\.js|ERR_BLOCKED_BY_CLIENT|favicon|net::ERR_ABORTED/;

async function open(w, h, { mobile = true, slow = true, seed = {} } = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: mobile, hasTouch: mobile, serviceWorkers: "block" });
  if (slow)
    await ctx.route("**/engine/**", async (r) => {
      await new Promise((res) => setTimeout(res, 1500));
      await r.continue();
    });
  await ctx.addInitScript((s) => {
    if (sessionStorage.getItem("seeded")) return;
    sessionStorage.setItem("seeded", "1");
    localStorage.setItem("legio.iconTip", "1");
    localStorage.setItem("legio.coachOffered", "1");
    for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v);
  }, seed);
  const p = await ctx.newPage();
  p.on("pageerror", (e) => errors.push(`page error (${w}): ${e.message}`));
  p.on("console", (m) => m.type() === "error" && !NOISE.test(m.text()) && !NOISE.test(m.location()?.url ?? "") && errors.push(`console (${w}): ${m.text().slice(0, 160)}`));
  p.ctx = ctx;
  return p;
}
const noOverflow = (p) => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);

// 1. every view at three widths
const VIEWS = [
  ["home", "/", ".featured"],
  ["play", "/?view=play", ".stage .board, .play-setup, .board"],
  ["battle editor", "/?battle=queen-vs-2-rooks", ".board--interactive"],
  ["learn › march", "/?view=learn&sec=march", ".view.learn"],
  ["learn › puzzles", "/?view=learn&sec=puzzles", ".view.learn"],
  ["learn › lessons", "/?view=learn&sec=lessons", ".learn--lessons"],
  ["friends (signed out)", "/?view=friends", ".view.friends"],
  ["daily link (signed out → Friends)", "/?view=daily&game=00000000-0000-0000-0000-000000000000", ".view"],
  ["settings", "/?view=about", "#settings-pieces"],
  ["xp guide", "/?view=xp", ".xp-guide"],
  ["online room (gone)", "/?room=AAAAAA", ".view.play"],
];
for (const [w, h, mobile] of [[360, 780, true], [390, 844, true], [1440, 900, false]]) {
  const p = await open(w, h, { mobile, slow: false });
  for (const [name, path, sel] of VIEWS) {
    const t0 = Date.now();
    await p.goto(BASE + path, { waitUntil: "domcontentloaded" });
    const seen = await p.waitForSelector(sel, { timeout: 15000 }).then(() => true, () => false);
    check(seen && (await noOverflow(p)), `${w}px ${name}: opens${seen ? "" : " (no " + sel + ")"}, no overflow (${Date.now() - t0} ms)`);
  }
  await p.screenshot({ path: `${OUT}views-${w}.png` });
  await p.ctx.close();
}

// 2. Play vs the computer: taps, a finger drag, the bot answers (first visit: the engine downloads slowly)
{
  const p = await open(390, 844);
  await p.goto(`${BASE}/?view=play`);
  await p.getByRole("button", { name: /Start the game/ }).click();
  await p.waitForSelector(".board--interactive");
  const sq = (s) => p.locator(`.board [data-sq="${s}"]`);
  await sq("e2").click();
  await sq("e4").click();
  const replied = await p.waitForFunction(() => /Your move/.test(document.querySelector(".status")?.textContent ?? ""), null, { timeout: 30000 }).then(() => true, () => false);
  check(replied, "Play: 1.e4 by taps, the bot answers");
  const cdp = await p.ctx.newCDPSession(p);
  const c = async (s) => {
    const b = await sq(s).boundingBox();
    return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
  };
  const a = await c("d2");
  const z = await c("d4");
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: a.x, y: a.y, id: 1 }] });
  for (let i = 1; i <= 8; i++) await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: a.x, y: a.y + ((z.y - a.y) * i) / 8, id: 1 }] });
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await p.waitForTimeout(400);
  check((await sq("d4").getAttribute("data-label")) === "d4 wP", "Play: 2.d4 by a finger drag");
  await p.screenshot({ path: `${OUT}play-390.png` });
  await p.ctx.close();
}

// 3. the coach in Quiet: a blunder
{
  const p = await open(390, 844, { seed: { "legio.coach": "quiet", "legio.playSide": "w" } });
  await p.goto(`${BASE}/?fen=${encodeURIComponent("4k3/8/2n1p3/8/3Q4/8/8/4K3")}&view=play`);
  await p.getByRole("button", { name: /Start the game/ }).click();
  await p.waitForSelector(".board--interactive");
  await p.locator('.board [data-sq="d4"]').click();
  await p.locator('.board [data-sq="d5"]').click();
  const kind = await p.waitForSelector(".coach-bubble__kind", { timeout: 25000 }).then((e) => e.textContent(), () => null);
  check(kind === "Blunder", `coach (Quiet, first visit): Qd5?? → "${kind}"`);
  await p.screenshot({ path: `${OUT}coach-390.png` });
  await p.ctx.close();
}

// 4. Battle › Edit armies: the page stays still
{
  const p = await open(390, 844, { slow: false });
  await p.goto(`${BASE}/?battle=queen-vs-2-rooks`);
  await p.waitForSelector(".board--interactive");
  await p.locator(".edit-hint").evaluate((e) => e.scrollIntoView({ block: "start" }));
  await p.waitForTimeout(400);
  const y0 = await p.evaluate(() => scrollY);
  const w = await p.$$eval(".board [data-sq]", (els) => els.map((e) => e.getAttribute("data-label")).filter((l) => / w[QRBN]$/.test(l)).map((l) => l.split(" ")[0]));
  const tap = async (loc) => {
    const b = await loc.boundingBox();
    await p.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2);
    await p.waitForTimeout(300);
  };
  await tap(p.locator(`.board [data-sq="${w[0]}"]`));
  await tap(p.locator(".edit-acts .ibtn").first());
  await tap(p.locator(".edit-acts .ibtn").nth(2));
  const y1 = await p.evaluate(() => scrollY);
  check(Math.abs(y1 - y0) <= 2, `Battle editor: select, remove, undo keep the page still (${y0} → ${y1})`);
  await p.ctx.close();
}

// 5. offline strip, avatars, signed-out social screens
{
  const p = await open(390, 844, { slow: false });
  await p.goto(`${BASE}/`);
  await p.waitForSelector(".featured");
  const av = await p.evaluate(async () => (await fetch("/avatars/128/tiro-recruit.webp")).status);
  check(av === 200, `avatars: /avatars/128/tiro-recruit.webp → ${av}`);
  await p.locator(".rank-btn").first().click();
  const loaded = await p.waitForFunction(() => {
    const i = document.querySelector(".rank-sheet__avatar img");
    return i && i.complete && i.naturalWidth > 0;
  }, null, { timeout: 10000 }).then(() => true, () => false);
  check(loaded, "avatars: the profile's portrait loads");
  await p.keyboard.press("Escape");
  await p.goto(`${BASE}/?view=friends`);
  const signIn = await p.getByRole("button", { name: /^Sign in/ }).first().waitFor({ timeout: 10000 }).then(() => true, () => false);
  check(signIn, "Friends signed out: the sign-in prompt (Daily and online live behind it)");
  await p.ctx.setOffline(true);
  await p.evaluate(() => window.dispatchEvent(new Event("offline")));
  const strip = await p.waitForSelector(".offline-strip", { timeout: 5000 }).then((e) => e.textContent(), () => "");
  check(/Offline: bots, Battle, puzzles and the March still work\./.test(strip), "offline: the strip");
  check(await p.locator(".need-net").count() > 0, "offline: Friends shows the calm 'needs the internet' state");
  await p.screenshot({ path: `${OUT}offline-390.png` });
  await p.ctx.setOffline(false);
  await p.ctx.close();
}

await browser.close();
const pad = (s, n) => (s + " ".repeat(n)).slice(0, n);
console.log(`\nprod smoke · ${BASE}\n`);
for (const [r, w] of rows) console.log(`${pad(r, 5)} ${w}`);
if (errors.length) {
  console.log(`\nFAIL (${errors.length}):\n` + [...new Set(errors)].join("\n"));
  process.exit(1);
}
console.log(`\nPASS · ${rows.length} checks`);
