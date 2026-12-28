// The VS medallion in motion (Astra, design-lab/astra-vs/; src/components/VsMedal.tsx). Checks:
//   A idle on Home, the editor and the result (the ring's orbit runs, no idle spin on the result);
//   D tension on Home only while nothing is picked, gone after a pick;
//   B a pick flips once to that army's face (red / blue), re-picking the other side flips again, the burst comes once;
//   C Watch the fight plays the heartbeat once, then the fight opens within ~280 ms (Home and the editor);
//   E the result: the winner's face (or the split face) and the glow stay;
//   reduced motion and the toggle off: no animation at all, no flip on a pick, no wait before the fight, E static;
//   paused while the tab is hidden; no layout shift of the medallion or the banners; no overflow at 360 / 390 / 1440;
//   13 themes. Videos: Home (idle → tension → pick → fight) and the result (E).
//   BASE=http://localhost:4173 OUT=… node scripts/vs-motion.mjs
import { execFileSync } from "node:child_process";
import { mkdirSync, readdirSync, rmSync } from "node:fs";
import { chromium } from "playwright-core";

const BASE = process.env.BASE ?? "http://localhost:4173";
const OUT = process.env.OUT ?? new URL("../screenshots/vs-motion/", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: true, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const errors = [];
const report = [];
const expect = (c, m) => c || errors.push(m);
const THEMES = ["dark", "light", "steel", "neon", "emerald", "ice", "blossom", "mint", "lilac", "legionwood", "walnut", "ebony", "greenwood"];
const WOOD = new Set(["legionwood", "walnut", "ebony", "greenwood"]);

async function open(theme, w, h, { seed = {}, path = "/", extra = {} } = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: w < 900, hasTouch: w < 900, ...extra });
  await ctx.route((u) => /(^|\.)(googleapis|firebaseapp)\.com$/.test(u.hostname), (r) => r.abort());
  await ctx.addInitScript((s) => {
    if (sessionStorage.getItem("seeded")) return;
    sessionStorage.setItem("seeded", "1");
    localStorage.setItem("legio.iconTip", "1");
    for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v);
    // every change of the medallion's state, in order (the triggers must fire once)
    window.__vs = [];
    new MutationObserver((ms) => {
      for (const m of ms) if (m.attributeName === "data-state" && m.target.classList.contains("vs-die")) window.__vs.push(m.target.dataset.state);
    }).observe(document, { subtree: true, attributes: true, attributeFilter: ["data-state"] });
  }, { "legio.theme": theme, ...(WOOD.has(theme) ? { "legio.woodbg": "1" } : {}), ...seed });
  const p = await ctx.newPage();
  p.on("pageerror", (e) => errors.push(`${theme}: ${e.message}`));
  p.on("console", (m) => m.type() === "error" && !/502|ERR_|net::|Failed to load resource|WebGL|GPU stall/.test(m.text()) && errors.push(`${theme}: ${m.text()}`));
  await p.goto(`${BASE}${path}`);
  // (a short's ?watch=1 link opens the fight: its medallion only comes with the result)
  if (!path.includes("watch=1")) await p.waitForSelector(".vs-die");
  await p.waitForTimeout(400);
  return { ctx, p };
}
const anim = (p, sel) => p.$eval(sel, (e) => getComputedStyle(e).animationName);
const state = (p, root = ".duel--vex") => p.$eval(`${root} .vs-die`, (e) => e.dataset.state);
const box = (p, sel) => p.$eval(sel, (e) => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map((v) => Math.round(v * 10) / 10).join(","); });

// 1. Home: A + D idle, B pick (once, then the other side), C fight start; no layout shift
{
  const { ctx, p } = await open("dark", 390, 844);
  expect((await state(p)) === "waiting", `Home start: ${await state(p)}`);
  expect((await anim(p, ".duel--vex .vs-ring")) === "vs-orbit", "A: the ring does not turn");
  expect((await anim(p, ".duel--vex .vs-sweep")) === "vs-polish", "A: no glint sweep");
  expect(/vs-travel/.test(await anim(p, ".duel--vex .vs-ray")), "D: no shimmer before a pick");
  const medal0 = await box(p, ".duel--vex .vs-die");
  const flags0 = await p.$$eval(".duel--vex .vex-btn", (els) => els.map((e) => Math.round(e.getBoundingClientRect().top)).join(","));
  await p.evaluate(() => (window.__vs = []));
  await p.locator(".duel--vex .vex-btn").first().click();
  await p.waitForTimeout(100);
  expect((await state(p)) === "pick-A" && (await p.$eval(".duel--vex .vs-back .vs-face", (e) => e.getAttribute("src"))).endsWith("red.webp"), "B: the pick of the red army does not flip to red");
  expect((await anim(p, ".duel--vex .vs-flip")) === "vs-pick", "B: no flip animation");
  expect((await p.locator(".duel--vex .vs-spark").count()) === 8, "B: no spark burst");
  await p.waitForTimeout(1000);
  expect((await state(p)) === "idle" && !(await p.$(".duel--vex .vs-ray")), "after the pick: not back to idle, or the shimmer still runs");
  expect((await box(p, ".duel--vex .vs-die")) === medal0, `layout shift of the medallion: ${medal0} → ${await box(p, ".duel--vex .vs-die")}`);
  const flags1 = await p.$$eval(".duel--vex .vex-btn", (els) => els.map((e) => Math.round(e.getBoundingClientRect().top)).join(","));
  expect(flags0 === flags1, `banners moved: ${flags0} → ${flags1}`);
  await p.locator(".duel--vex .vex-btn").nth(1).click();
  await p.waitForTimeout(100);
  expect((await state(p)) === "pick-B" && (await p.$eval(".duel--vex .vs-die", (e) => e.classList.contains("is-blue"))), "B: re-picking blue does not flip to blue");
  await p.waitForTimeout(1000);
  const seq = await p.evaluate(() => window.__vs.join(" "));
  expect(seq === "pick-A idle pick-B idle", `B: the triggers fired as "${seq}" (want once each)`);
  // C
  await p.evaluate(() => (window.__vs = []));
  const t0 = Date.now();
  await p.getByRole("button", { name: /Watch the fight/ }).click();
  await p.waitForTimeout(60);
  const st = await state(p).catch(() => "gone");
  await p.waitForSelector(".view.sim:visible, .sim .playback", { timeout: 3000 });
  const dt = Date.now() - t0;
  const seqC = await p.evaluate(() => window.__vs.join(" "));
  expect(st === "start" && /^start/.test(seqC), `C: no heartbeat (${st}, "${seqC}")`);
  expect(dt >= 250 && dt < 900, `C: the fight opened after ${dt} ms (want ~280)`);
  report.push(`Home: A (orbit + glint) and D (shimmer) before a pick; B flips once to red, again to blue ("${seq}"), 8 sparks, no layout shift; C heartbeat then the fight after ${dt} ms`);
  await ctx.close();
}

// 2. the editor: A, C; no D, no B on side switches
{
  const { ctx, p } = await open("dark", 390, 844, { path: "/?view=build" });
  expect((await state(p)) === "idle" && (await anim(p, ".duel--vex .vs-ring")) === "vs-orbit" && !(await p.$(".duel--vex .vs-ray")), "editor: not A-only idle");
  await p.locator(".duel--vex .vex-btn").nth(1).click();
  await p.waitForTimeout(150);
  expect((await state(p)) === "idle", "editor: a side switch flipped the coin");
  const t0 = Date.now();
  await p.locator(".edit-go .btn--primary").click();
  await p.waitForTimeout(60);
  const st = await state(p).catch(() => "gone");
  await p.waitForSelector(".sim .playback", { timeout: 3000 });
  expect(st === "start" && Date.now() - t0 >= 250, `editor C: ${st}`);
  report.push("editor: A only (no shimmer, a side switch does not flip), C before the fight");
  await ctx.close();
}

// 3. the result (E): finish a fight; the winner's face (or the split one), the glow, no idle spin
async function result(p) {
  for (let i = 0; i < 240 && !(await p.$(".result-vex .vs-die")); i++) {
    const skip = p.getByRole("button", { name: "Show the final result" }).first();
    if (await skip.isVisible().catch(() => false)) await skip.click().catch(() => {});
    await p.waitForTimeout(500);
  }
  await p.waitForSelector(".result-vex .vs-die", { timeout: 5000 });
}
{
  const { ctx, p } = await open("dark", 390, 844, { path: "/?battle=queen-vs-2-rooks&watch=1", extra: { recordVideo: { dir: `${OUT}result-video/`, size: { width: 390, height: 844 } } } });
  await result(p);
  await p.locator(".result-vex").scrollIntoViewIfNeeded();
  await p.waitForTimeout(1300);
  const r = await p.$eval(".result-vex .vs-die", (e) => ({ state: e.dataset.state, face: e.querySelector(".vs-back .vs-face")?.getAttribute("src"), halo: getComputedStyle(e.querySelector(".vs-halo")).opacity, ring: getComputedStyle(e.querySelector(".vs-ring")).animationName }));
  const leader = await p.$eval(".result-vex", (e) => (e.classList.contains("result-vex--a") ? "A" : e.classList.contains("result-vex--b") ? "B" : "draw"));
  const want = leader === "draw" ? "draw" : leader === "A" ? "red" : "blue";
  expect(r.state === `result-${leader}` && r.face?.endsWith(`${want}.webp`), `E: ${JSON.stringify(r)} for ${leader}`);
  expect(Math.abs(Number(r.halo) - 0.68) < 0.02 && r.ring === "none", `E: glow ${r.halo}, ring ${r.ring}`);
  await p.screenshot({ path: `${OUT}result-${want}.png` });
  const video = p.video();
  await ctx.close();
  const src = await video.path();
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-sseof", "-4", "-i", src, "-vf", "scale=600:-2", "-c:v", "libx264", "-pix_fmt", "yuv420p", `${OUT}result-E.mp4`]);
  rmSync(`${OUT}result-video/`, { recursive: true, force: true });
  report.push(`result: E turns to the ${want} face (${leader}), glow ${r.halo}, no idle spin (result-E.mp4)`);
}

// 4. reduced motion, and the toggle off: static everywhere, no flip, no wait; E static
for (const [tag, opts] of [["reduced motion", { extra: { reducedMotion: "reduce" } }], ["toggle off", { seed: { "legio.wave": "0" } }]]) {
  const { ctx, p } = await open("dark", 390, 844, opts);
  const names = await p.$$eval(".duel--vex .vs-die *", (els) => [...new Set(els.map((e) => getComputedStyle(e).animationName))]);
  expect(names.length === 1 && names[0] === "none", `${tag}: animations ${names.join(",")}`);
  await p.locator(".duel--vex .vex-btn").first().click();
  await p.waitForTimeout(100);
  expect((await state(p)) !== "pick-A" && !(await p.$(".duel--vex .vs-spark")), `${tag}: a pick still flips`);
  const t0 = Date.now();
  await p.getByRole("button", { name: /Watch the fight/ }).click();
  await p.waitForSelector(".sim .playback", { timeout: 3000 });
  // (the measure includes the click and the selector polling: ~300 ms here, ~600 ms with the 280 ms heartbeat)
  expect(Date.now() - t0 < 450, `${tag}: the fight waited ${Date.now() - t0} ms`);
  await result(p);
  const t = await p.$eval(".result-vex .vs-flip", (e) => getComputedStyle(e).transform);
  const halo = await p.$eval(".result-vex .vs-halo", (e) => getComputedStyle(e).opacity);
  expect(t !== "none" && Math.abs(Number(halo) - 0.68) < 0.02, `${tag}: E not static (${t}, ${halo})`);
  report.push(`${tag}: no animation, no flip, no wait before the fight, E shows the face at once`);
  await ctx.close();
}

// 5. paused while the tab is hidden
{
  const { ctx, p } = await open("dark", 390, 844);
  await p.evaluate(() => (document.documentElement.dataset.hidden = ""));
  expect((await p.$eval(".duel--vex .vs-ring", (e) => getComputedStyle(e).animationPlayState)) === "paused", "hidden tab: not paused");
  report.push("hidden tab: paused");
  await ctx.close();
}

// 6. the Home video: idle → tension → pick → fight
{
  const dir = `${OUT}home-video/`;
  rmSync(dir, { recursive: true, force: true });
  const { ctx, p } = await open("dark", 390, 844, { extra: { recordVideo: { dir, size: { width: 390, height: 844 } } } });
  await p.locator(".duel--vex").scrollIntoViewIfNeeded();
  await p.waitForTimeout(4200); // idle + the shimmer, and the first glint at 2.3 s
  await p.locator(".duel--vex .vex-btn").first().click();
  await p.waitForTimeout(1600);
  await p.getByRole("button", { name: /Watch the fight/ }).click();
  await p.waitForTimeout(900);
  const video = p.video();
  await ctx.close();
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", await video.path(), "-vf", "scale=600:-2", "-c:v", "libx264", "-pix_fmt", "yuv420p", `${OUT}home-idle-tension-pick-fight.mp4`]);
  rmSync(dir, { recursive: true, force: true });
  report.push("video: home-idle-tension-pick-fight.mp4");
}

// 7. themes and widths: no overflow, every layer loaded, the medallion box unchanged (80.9 px)
for (const [w, h] of [[360, 800], [390, 844], [1440, 900]])
  for (const t of w === 390 ? THEMES : ["dark", "light", "legionwood"]) {
    const { ctx, p } = await open(t, w, h);
    const r = await p.evaluate(() => ({
      over: document.documentElement.scrollWidth - innerWidth,
      size: Math.round(document.querySelector(".duel--vex .vs-die").getBoundingClientRect().width * 10) / 10,
      broken: [...document.querySelectorAll(".duel--vex .vs-die img")].filter((i) => i.complete && !i.naturalWidth).length,
    }));
    expect(r.over <= 0 && r.size === 80.9 && !r.broken, `${t} ${w}: ${JSON.stringify(r)}`);
    if (w === 390 && ["dark", "light", "legionwood"].includes(t)) await p.locator(".duel--vex").screenshot({ path: `${OUT}${t}-390-home.png` });
    await ctx.close();
  }
report.push(`themes: 13 at 390, Dark / Light / Legion wood at 360 and 1440: no overflow, the medallion 80.9 px, every layer loaded`);

await browser.close();
void readdirSync;
console.log(report.join("\n"));
if (errors.length) {
  console.log("Problems:\n" + errors.join("\n"));
  process.exit(1);
}
console.log("VS motion: all checks pass.");
