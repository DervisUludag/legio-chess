// Astra's Germania map (chapter V, the last) in Learn: locked (Aegyptus not finished) it shows the map under mist with
// no walker and the reason; Aegyptus done → the walker at XLI; three stops passed puts him at XLIV (seals XLI–L);
// passing XLVI walks him to XLVII (recorded → walk.mp4); beating the Eagles shows the campaign-complete card once
// (legio.marchUnlock6; Campaigns → chapter I) and the reward: AQUILIFER on the map, the gold ribbon on the March, the
// title by the rank (coin, drawer, rank sheet); reduced motion jumps; no overflow at 360/390; 13 themes; the desktop
// side column.   BASE=http://localhost:4173 OUT=… node scripts/germania-map.mjs
import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync } from "node:fs";
import { chromium } from "playwright-core";

const BASE = process.env.BASE ?? "http://localhost:4173";
const OUT = process.env.OUT ?? new URL("../screenshots/germania-map/", import.meta.url).pathname;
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
const B9 = { ...GALLIA, crossing: ["a", "b"], cliffs: ["a", "b"], dubris: ["a", "b"], surf: ["a", "b"], fog: ["a", "b"], "shore-road": ["win"], cassivellaunus: ["a", "b"], chariots: ["a", "b"], ford: ["a", "b", "c"] };
const BRIT = { ...B9, thames: ["win"] };
const A9 = { ...BRIT, harbour: ["a", "b"], palace: ["a", "b"], canal: ["a", "b"], library: ["a", "b"], causeway: ["a", "b"], granary: ["a", "b"], "greek-gift": ["a", "b"], "siege-lines": ["a", "b"], nile: ["a", "b", "c"] };
const AEG = { ...A9, pharos: ["win"] };
const B3 = { ...AEG, rhine: ["win"], vetera: ["win"], square: ["a", "b"] };
const B6 = { ...B3, clearing: ["a", "b"], ems: ["win"], watchtower: ["a", "b"] };
const BALL = { ...B6, philidor: ["win"], breakthrough: ["a", "b"], weser: ["win"], eagles: ["win"] };
const DONE1 = { "legio.marchUnlock2": "1", "legio.marchUnlock3": "1", "legio.marchUnlock4": "1", "legio.marchUnlock5": "1", "legio.marchGrew": "1" };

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
  if (!(await p.locator(".march-map--germania").count())) await p.locator(".chapter-tab").nth(4).click();
  await p.waitForSelector(".march-map--germania .italia__base");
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
  const { ctx, p } = await open("dark", 390, 844, { "legio.stitches": JSON.stringify(A9), "legio.marchUnlock2": "1", "legio.marchUnlock3": "1", "legio.marchUnlock4": "1", "legio.marchGrew": "1" });
  const s = await seals(p);
  expect(s.length === 10 && s.every((x) => /-locked/.test(x)), `locked seals: ${s.join(" ")}`);
  expect(!(await p.locator(".italia__walker").count()), "locked: a walker is shown");
  expect(/Beat The Pharos to cross into Germania/.test(await p.locator(".chapter-fog").textContent()), "locked: no reason");
  const labels = await p.$$eval(".italia__seal", (els) => els.map((e) => e.getAttribute("aria-label").split(" ")[0]));
  expect(labels[0] === "XLI" && labels[9] === "L", `numerals ${labels.join(",")}`);
  await p.screenshot({ path: `${OUT}dark-390-locked.png` });
  report.push("locked: all ten seals locked, no walker, the reason above the map; seals named XLI–L");
  await ctx.close();
}

// 2. Aegyptus done: the walker at XLI; three passed: at XLIV
for (const [seed, k, name] of [[AEG, 0, "XLI"], [B3, 3, "XLIV"]]) {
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
    expect(/Finish The Ford of the Ems first/.test(await p.locator(".march-foot").textContent()), "locked tap: no notice");
    await p.locator(".italia__seal").nth(3).click();
    await p.waitForSelector('.screen-head:has-text("XLIV · The Clearing")');
  }
  expect((await p.evaluate(() => localStorage.getItem("legio.marchSeen4"))) === null, "Britannia wrote another chapter's seen key");
  report.push(`${name}: done seals behind, the walker on ${name} (${d[k].toFixed(0)} px), in view, ${k} / 10 stops`);
  await ctx.close();
}

// 3. XLVI passed since the last visit: the walk to XLVII (recorded → walk.mp4)
{
  const vdir = `${OUT}walk-video/`;
  rmSync(vdir, { recursive: true, force: true });
  const { ctx, p } = await open("dark", 390, 844, { "legio.stitches": JSON.stringify(B6), "legio.marchSeen5": "5", ...DONE1 }, { recordVideo: { dir: vdir, size: { width: 390, height: 844 } } });
  const track = [];
  for (let k = 0; k < 30; k++) {
    track.push(nearest(await walkerAt(p)));
    await p.waitForTimeout(60);
  }
  await p.waitForTimeout(600);
  const d = await walkerAt(p);
  expect(nearest(d) === 6 && d[6] < 45, `after the walk: not at XLVII (${d.map((x) => x.toFixed(0)).join(" ")})`);
  expect(track.includes(5) || track[0] !== 6, "the walk never started at XLVI");
  expect((await p.evaluate(() => localStorage.getItem("legio.marchSeen5"))) === "6", "seen stop not saved");
  await p.screenshot({ path: `${OUT}dark-390-after-walk.png` });
  const video = p.video();
  await p.goto(`${BASE}/?view=learn`);
  await p.waitForSelector(".chapters");
  if (!(await p.locator(".march-map--germania").count())) await p.locator(".chapter-tab").nth(4).click();
  await p.waitForSelector(".march-map--germania .italia__base");
  expect(nearest(await walkerAt(p)) === 6, "reload walked again");
  await ctx.close();
  // the clip from the map's first paint to the arrival (the reload trimmed off)
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", await video.path(), "-t", "3.6", "-vf", "scale=600:-2", "-c:v", "libx264", "-pix_fmt", "yuv420p", `${OUT}walk.mp4`]);
  rmSync(vdir, { recursive: true, force: true });
  report.push("XLVI passed: the walker walks from The Watchtower over the long bridges to XLVII Philidor's Line (walk.mp4), once");
}

// 4. reduced motion: no walk
{
  const { ctx, p } = await open("dark", 390, 844, { "legio.stitches": JSON.stringify(B6), "legio.marchSeen5": "5", ...DONE1 }, { reducedMotion: "reduce" });
  const d = await walkerAt(p);
  expect(nearest(d) === 6 && d[6] < 45, "reduced motion: not at XLVII at once");
  report.push("reduced motion: at XLVII at once");
  await ctx.close();
}

// 5. the Eagles beaten: the campaign-complete card once (legio.marchUnlock6), Campaigns → chapter I; the title shown
{
  const { ctx, p } = await open("dark", 390, 844, { "legio.stitches": JSON.stringify(BALL), "legio.marchSeen5": "9", ...DONE1 });
  const dir = `${OUT}fog-frames/`;
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  await p.locator(".italia__scroll").evaluate((e) => (e.scrollTop = 0));
  for (let k = 0; k < 30; k++) {
    await p.screenshot({ path: `${dir}${String(k).padStart(3, "0")}.png`, clip: { x: 0, y: 0, width: 390, height: 844 } });
    await p.waitForTimeout(50);
  }
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", "12", "-i", `${dir}%03d.png`, "-vf", "scale=600:-2", "-c:v", "libx264", "-pix_fmt", "yuv420p", `${OUT}finale.mp4`]);
  rmSync(dir, { recursive: true, force: true });
  expect(!(await p.locator(".march-map--germania .italia__gallia").count()) && (await p.locator(".march-map--germania .italia__aquila").count()) === 1, "Germania: a next-chapter fade, or no AQUILIFER title");
  await p.waitForSelector('[role="dialog"][aria-labelledby="unlock-title"]');
  expect(/Campaign complete: you are an Aquilifer/.test(await p.locator("#unlock-title").textContent()), "final card title");
  await p.screenshot({ path: `${OUT}dark-390-campaign-complete.png` });
  await p.getByRole("button", { name: "Campaigns: replay any stop" }).click();
  expect((await p.locator(".chapter-tab--on").textContent()).includes("Italia"), "Campaigns did not open chapter I");
  expect((await p.evaluate(() => localStorage.getItem("legio.marchUnlock6"))) === "1", "marchUnlock6 not saved");
  // the reward: the ribbon, the rank coin, the drawer row, the rank sheet
  expect(/Aquilifer/.test(await p.locator(".march-ribbon").textContent()) && (await p.locator(".chapters--gold").count()) === 1, "no gold ribbon on the March");
  expect(/· Aquilifer/.test(await p.locator(".screen-head .rank-btn").first().getAttribute("aria-label")), "rank coin: no title");
  await p.screenshot({ path: `${OUT}dark-390-aquilifer-march.png` });
  await p.locator(".menu-btn").click();
  await p.waitForSelector(".drawer--open");
  expect(/Aquilifer/.test(await p.locator(".drawer__rank").textContent()), "drawer: no title");
  await p.locator(".drawer__panel").screenshot({ path: `${OUT}dark-390-drawer.png` });
  await p.keyboard.press("Escape");
  await p.waitForTimeout(300);
  await p.locator(".screen-head .rank-btn").first().click();
  await p.waitForSelector(".rank-sheet");
  expect(/Aquilifer/.test(await p.locator(".rank-sheet__title").textContent()), "rank sheet: no title");
  await p.screenshot({ path: `${OUT}dark-390-rank-sheet.png` });
  await p.keyboard.press("Escape");
  await p.goto(`${BASE}/?view=learn`);
  await p.waitForSelector(".chapters");
  if (!(await p.locator(".march-map--germania").count())) await p.locator(".chapter-tab").nth(4).click();
  await p.waitForSelector(".march-map--germania .italia__base");
  await p.waitForTimeout(1500);
  expect(!(await p.locator('[role="dialog"][aria-labelledby="unlock-title"]').count()), "the final card showed twice");
  report.push("the Eagles beaten: the campaign-complete card once (finale.mp4, legio.marchUnlock6), Campaigns → Italia; Aquilifer on the March ribbon, the rank coin, the drawer and the rank sheet");
  await ctx.close();
}
// 6. a fresh Eagles win: Learn opens on Germania (its card)
{
  const { ctx, p } = await open("dark", 390, 844, { "legio.stitches": JSON.stringify(BALL), ...DONE1 });
  await p.goto(`${BASE}/?view=learn`);
  await p.waitForSelector(".chapters");
  expect((await p.locator(".chapter-tab--on").textContent()).includes("Germania"), "after the Eagles: Learn did not open on Germania");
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
  await p.waitForSelector(".march-map--germania .italia__base");
  await p.waitForTimeout(600);
  const r = await p.evaluate(() => {
    const m = document.querySelector(".italia").getBoundingClientRect();
    const c = document.querySelector(".chapters").getBoundingClientRect();
    return { mw: m.width, mr: m.right, cl: c.left, over: document.documentElement.scrollWidth - innerWidth };
  });
  expect(r.mw <= 521 && r.cl > r.mr && r.over <= 0, `desktop layout ${JSON.stringify(r)}`);
  await p.screenshot({ path: `${OUT}desktop-1440-germania.png` });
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
console.log("Germania map: all checks pass.");
