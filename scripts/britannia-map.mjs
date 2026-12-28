// Astra's Britannia map (chapter III) in Learn: locked (Gallia not finished) it shows the map under mist with no
// walker and the reason; Gallia done → the walker at XXI; three stops passed puts him at XXIV (seals XXI–XXX); passing
// XXVI walks him to XXVII (recorded → walk.mp4); beating the Thames lifts the fade over Aegyptus and shows the unlock
// card once (legio.marchUnlock4; Enter Aegyptus → chapter IV); reduced motion jumps; Gallia's keys untouched; no
// overflow at 360/390; 13 themes; the desktop side column.   BASE=http://localhost:4173 OUT=… node scripts/britannia-map.mjs
import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync } from "node:fs";
import { chromium } from "playwright-core";

const BASE = process.env.BASE ?? "http://localhost:4173";
const OUT = process.env.OUT ?? new URL("../screenshots/britannia-map/", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: true });
const errors = [];
const report = [];
const expect = (c, m) => c || errors.push(m);
const THEMES = ["dark", "light", "steel", "neon", "emerald", "ice", "blossom", "mint", "lilac", "legionwood", "walnut", "ebony", "greenwood"];
const WOOD = new Set(["legionwood", "walnut", "ebony", "greenwood"]);
const SIX = { moves: ["N", "R", "B", "Q", "K"], castling: ["a", "b", "c"], notation: ["a", "b", "c"], values: ["a", "b", "c"], engine: ["a", "b", "c"], tactics: ["a", "b", "c"] };
const ITALIA = { ...SIX, forum: ["a", "b"], gate: ["a", "b"], oath: ["a", "b"], alps: ["win"] };
const G9 = { ...ITALIA, rhone: ["a", "b"], bibracte: ["a", "b"], aedui: ["a", "b"], sequani: ["a", "b"], belgae: ["a", "b"], veneti: ["a", "b"], "rhine-bridge": ["a", "b"], avaricum: ["a", "b"], gergovia: ["a", "b", "c"] };
const GALLIA = { ...G9, alesia: ["win"] };
const B3 = { ...GALLIA, crossing: ["a", "b"], cliffs: ["a", "b"], dubris: ["a", "b"] };
const B6 = { ...B3, surf: ["a", "b"], fog: ["a", "b"], "shore-road": ["win"] };
const BALL = { ...B6, cassivellaunus: ["a", "b"], chariots: ["a", "b"], ford: ["a", "b", "c"], thames: ["win"] };
const DONE1 = { "legio.marchUnlock2": "1", "legio.marchUnlock3": "1", "legio.marchGrew": "1" };

async function open(theme, w, h, seed, extra = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, ...extra });
  await ctx.route((u) => /(^|\.)(googleapis|firebaseapp)\.com$/.test(u.hostname), (r) => r.abort());
  await ctx.addInitScript((s) => {
    if (sessionStorage.getItem("seeded")) return;
    sessionStorage.setItem("seeded", "1");
    localStorage.setItem("legio.iconTip", "1");
    for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v);
  }, { "legio.theme": theme, ...(WOOD.has(theme) ? { "legio.woodbg": "1" } : {}), ...seed });
  const p = await ctx.newPage();
  p.on("pageerror", (e) => errors.push(`${theme}: ${e.message}`));
  p.on("console", (m) => m.type() === "error" && !/502|ERR_|net::|Failed to load resource/.test(m.text()) && errors.push(`${theme}: ${m.text()}`));
  await p.goto(`${BASE}/?view=learn`);
  await p.waitForSelector(".chapters");
  if (!(await p.locator(".march-map--britannia").count())) await p.locator(".chapter-tab").nth(2).click();
  await p.waitForSelector(".march-map--britannia .italia__base");
  await p.waitForFunction(() => document.querySelector(".italia__base")?.complete);
  return { ctx, p };
}
const seals = (p) => p.$$eval(".italia__stop img", (els) => els.map((e) => e.getAttribute("src").replace(/.*seal-/, "")));
/** The walker's feet vs a stop's centre, in CSS px. */
const walkerAt = (p) =>
  p.evaluate(() => {
    const w = document.querySelector(".italia__walker").getBoundingClientRect();
    const feet = { x: w.left + w.width / 2, y: w.top + w.height * 0.977 };
    return [...document.querySelectorAll(".italia__seal")].map((s) => {
      const r = s.getBoundingClientRect();
      return Math.hypot(feet.x - (r.left + r.width / 2), feet.y - (r.top + r.height / 2));
    });
  });
const nearest = (d) => d.indexOf(Math.min(...d));
const inView = (p, k) =>
  p.locator(".italia__seal").nth(k).evaluate((e) => {
    const r = e.getBoundingClientRect();
    const s = document.querySelector(".italia__scroll").getBoundingClientRect();
    return r.top >= s.top && r.bottom <= s.bottom;
  });

// 1. locked: Italia not finished
{
  const { ctx, p } = await open("dark", 390, 844, { "legio.stitches": JSON.stringify(G9), "legio.marchUnlock2": "1", "legio.marchGrew": "1" });
  const s = await seals(p);
  expect(s.length === 10 && s.every((x) => /-locked/.test(x)), `locked seals: ${s.join(" ")}`);
  expect(!(await p.locator(".italia__walker").count()), "locked: a walker is shown");
  expect(/Beat Alesia to cross into Britannia/.test(await p.locator(".chapter-fog").textContent()), "locked: no reason");
  const labels = await p.$$eval(".italia__seal", (els) => els.map((e) => e.getAttribute("aria-label").split(" ")[0]));
  expect(labels[0] === "XXI" && labels[9] === "XXX", `numerals ${labels.join(",")}`);
  await p.screenshot({ path: `${OUT}dark-390-locked.png` });
  report.push("locked: all ten seals locked, no walker, the reason above the map; seals named XXI–XXX");
  await ctx.close();
}

// 2. Gallia done: the walker at XXI; three passed: at XXIV
for (const [seed, k, name] of [[GALLIA, 0, "XXI"], [B3, 3, "XXIV"]]) {
  const { ctx, p } = await open("dark", 390, 844, { "legio.stitches": JSON.stringify(seed), ...DONE1 });
  const s = await seals(p);
  expect(s.slice(0, k).every((x) => /-done/.test(x)) && s[k] === `${k + 1}-next.svg` && s.slice(k + 1).every((x) => /-locked/.test(x)), `${name}: seals ${s.join(" ")}`);
  const d = await walkerAt(p);
  expect(nearest(d) === k && d[k] < 45, `walker not at ${name} (${d.map((x) => x.toFixed(0)).join(" ")})`);
  expect(await inView(p, k), `${name} not scrolled into view`);
  expect(new RegExp(`${k} / 10 stops`).test(await p.locator(".march-strip").textContent()), `${name}: strip`);
  await p.screenshot({ path: `${OUT}dark-390-at-${name}.png` });
  if (k === 3) {
    await p.locator(".italia__seal").nth(5).click();
    expect(/Finish The Fog first/.test(await p.locator(".march-foot").textContent()), "locked tap: no notice");
    await p.locator(".italia__seal").nth(3).click();
    await p.waitForSelector('.screen-head:has-text("XXIV · The Surf")');
  }
  expect((await p.evaluate(() => localStorage.getItem("legio.marchSeen2"))) === null, "Britannia wrote another chapter's seen key");
  report.push(`${name}: done seals behind, the walker on ${name} (${d[k].toFixed(0)} px), in view, ${k} / 10 stops`);
  await ctx.close();
}

// 3. XXVI passed since the last visit: the walk to XXVII (recorded → walk.mp4)
{
  const vdir = `${OUT}walk-video/`;
  rmSync(vdir, { recursive: true, force: true });
  const { ctx, p } = await open("dark", 390, 844, { "legio.stitches": JSON.stringify(B6), "legio.marchSeen3": "5", ...DONE1 }, { recordVideo: { dir: vdir, size: { width: 390, height: 844 } } });
  const track = [];
  for (let k = 0; k < 30; k++) {
    track.push(nearest(await walkerAt(p)));
    await p.waitForTimeout(60);
  }
  await p.waitForTimeout(600);
  const d = await walkerAt(p);
  expect(nearest(d) === 6 && d[6] < 45, `after the walk: not at XXVII (${d.map((x) => x.toFixed(0)).join(" ")})`);
  expect(track.includes(5) || track[0] !== 6, "the walk never started at XXVI");
  expect((await p.evaluate(() => localStorage.getItem("legio.marchSeen3"))) === "6", "seen stop not saved");
  await p.screenshot({ path: `${OUT}dark-390-after-walk.png` });
  const video = p.video();
  await p.goto(`${BASE}/?view=learn`);
  await p.waitForSelector(".chapters");
  if (!(await p.locator(".march-map--britannia").count())) await p.locator(".chapter-tab").nth(2).click();
  await p.waitForSelector(".march-map--britannia .italia__base");
  expect(nearest(await walkerAt(p)) === 6, "reload walked again");
  await ctx.close();
  // the clip from the map's first paint to the arrival (the reload trimmed off)
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", await video.path(), "-t", "3.6", "-vf", "scale=600:-2", "-c:v", "libx264", "-pix_fmt", "yuv420p", `${OUT}walk.mp4`]);
  rmSync(vdir, { recursive: true, force: true });
  report.push("XXVI passed: the walker walks from The Shore Road to XXVII Cassivellaunus (walk.mp4), once");
}

// 4. reduced motion: no walk
{
  const { ctx, p } = await open("dark", 390, 844, { "legio.stitches": JSON.stringify(B6), "legio.marchSeen3": "5", ...DONE1 }, { reducedMotion: "reduce" });
  const d = await walkerAt(p);
  expect(nearest(d) === 6 && d[6] < 45, "reduced motion: not at XXVII at once");
  report.push("reduced motion: at XXVII at once");
  await ctx.close();
}

// 5. the Thames beaten: the fade over Aegyptus lifts, the unlock card once, Enter Aegyptus
{
  const { ctx, p } = await open("dark", 390, 844, { "legio.stitches": JSON.stringify(BALL), "legio.marchSeen3": "9", ...DONE1 });
  const dir = `${OUT}fog-frames/`;
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  await p.locator(".italia__scroll").evaluate((e) => (e.scrollTop = 0));
  for (let k = 0; k < 30; k++) {
    await p.screenshot({ path: `${dir}${String(k).padStart(3, "0")}.png`, clip: { x: 0, y: 0, width: 390, height: 844 } });
    await p.waitForTimeout(50);
  }
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", "12", "-i", `${dir}%03d.png`, "-vf", "scale=600:-2", "-c:v", "libx264", "-pix_fmt", "yuv420p", `${OUT}fog-unlock.mp4`]);
  rmSync(dir, { recursive: true, force: true });
  expect(await p.locator(".march-map--britannia .italia__gallia--lifted").count(), "fade over Aegyptus not lifted");
  expect((await p.locator(".italia__gallia span").textContent()) === "IV · AEGYPTUS", "fade label");
  await p.waitForSelector('[role="dialog"][aria-labelledby="unlock-title"]');
  expect(/IV Aegyptus\. Britannia complete/.test(await p.locator("#unlock-title").textContent()), "unlock title");
  await p.screenshot({ path: `${OUT}dark-390-unlock-card.png` });
  await p.getByRole("button", { name: "Enter Aegyptus" }).click();
  expect((await p.locator(".chapter-tab--on").textContent()).includes("Aegyptus"), "Enter Aegyptus did not open chapter IV");
  expect((await p.evaluate(() => localStorage.getItem("legio.marchUnlock4"))) === "1", "marchUnlock4 not saved");
  await p.screenshot({ path: `${OUT}dark-390-aegyptus.png` });
  await p.goto(`${BASE}/?view=learn`);
  await p.waitForSelector(".chapters");
  if (!(await p.locator(".march-map--britannia").count())) await p.locator(".chapter-tab").nth(2).click();
  await p.waitForSelector(".march-map--britannia .italia__base");
  await p.waitForTimeout(1500);
  expect(!(await p.locator('[role="dialog"][aria-labelledby="unlock-title"]').count()), "the unlock card showed twice");
  expect(await p.locator(".italia__gallia--lifted").count(), "fade back after a reload");
  report.push("the Thames beaten: the fade over Aegyptus lifts, the card shows once (fog-unlock.mp4, legio.marchUnlock4), Enter Aegyptus → chapter IV");
  await ctx.close();
}

// 6. a fresh Thames win: Learn opens on Britannia (its card), not on Aegyptus's list
{
  const { ctx, p } = await open("dark", 390, 844, { "legio.stitches": JSON.stringify(BALL), ...DONE1 });
  await p.goto(`${BASE}/?view=learn`);
  await p.waitForSelector(".chapters");
  expect((await p.locator(".chapter-tab--on").textContent()).includes("Britannia"), "after the Thames: Learn did not open on Britannia");
  await ctx.close();
}

// 7. desktop: the map in its column, the side column beside it
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await ctx.route((u) => /(^|\.)(googleapis|firebaseapp)\.com$/.test(u.hostname), (r) => r.abort());
  await ctx.addInitScript((s) => {
    if (sessionStorage.getItem("seeded")) return;
    sessionStorage.setItem("seeded", "1");
    localStorage.setItem("legio.iconTip", "1");
    for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v);
  }, { "legio.stitches": JSON.stringify(B3), ...DONE1 });
  const p = await ctx.newPage();
  await p.goto(`${BASE}/?view=learn&sec=march`);
  await p.waitForSelector(".march-map--britannia .italia__base");
  await p.waitForTimeout(600);
  const r = await p.evaluate(() => {
    const m = document.querySelector(".italia").getBoundingClientRect();
    const c = document.querySelector(".chapters").getBoundingClientRect();
    return { mw: m.width, mr: m.right, cl: c.left, over: document.documentElement.scrollWidth - innerWidth };
  });
  expect(r.mw <= 521 && r.cl > r.mr && r.over <= 0, `desktop layout ${JSON.stringify(r)}`);
  await p.screenshot({ path: `${OUT}desktop-1440-britannia.png` });
  report.push(`desktop 1440: the map ${Math.round(r.mw)} px wide, the chapter strip and Continue in the side column`);
  await ctx.close();
}

// 5. 13 themes at 390, and 360
for (const t of THEMES)
  for (const [w, h] of t === "dark" || t === "light" || t === "legionwood" ? [[390, 844], [360, 800]] : [[390, 844]]) {
    const { ctx, p } = await open(t, w, h, { "legio.stitches": JSON.stringify(B3), ...DONE1 });
    expect((await p.evaluate(() => document.documentElement.scrollWidth)) <= w, `${t} ${w}: overflow`);
    const small = await p.$$eval(".italia__seal", (els) => els.filter((e) => e.getBoundingClientRect().width < 52).length);
    expect(!small, `${t} ${w}: ${small} seals under 52 px`);
    await p.screenshot({ path: `${OUT}${t}-${w}.png` });
    await ctx.close();
  }
report.push("13 themes at 390 + Dark/Light/Legion wood at 360: no overflow, seal targets ≥ 52 px");
await browser.close();
console.log(report.join("\n"));
if (errors.length) {
  console.log("Problems:\n" + errors.join("\n"));
  process.exit(1);
}
console.log("Britannia map: all checks pass.");
