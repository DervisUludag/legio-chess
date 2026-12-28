// Astra's Italia map in Learn: old progress (six stops done) puts the walker at VII with I–VI done and VIII–X
// locked; passing VII walks him to VIII along the via (frames → a short video); beating the boss lifts the fade
// over Gallia and shows the unlock card once (Enter Gallia → chapter II); reduced motion jumps; taps open stops or
// explain the lock; no overflow at 360/390; 13 themes.   BASE=http://localhost:4173 OUT=… node scripts/italia-map.mjs
import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync } from "node:fs";
import { chromium } from "playwright-core";

const BASE = process.env.BASE ?? "http://localhost:4173";
const OUT = process.env.OUT ?? new URL("../screenshots/italia-map/", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: true });
const errors = [];
const report = [];
const expect = (c, m) => c || errors.push(m);
const THEMES = ["dark", "light", "steel", "neon", "emerald", "ice", "blossom", "mint", "lilac", "legionwood", "walnut", "ebony", "greenwood"];
const WOOD = new Set(["legionwood", "walnut", "ebony", "greenwood"]);
const SIX = { moves: ["N", "R", "B", "Q", "K"], castling: ["a", "b", "c"], notation: ["a", "b", "c"], values: ["a", "b", "c"], engine: ["a", "b", "c"], tactics: ["a", "b", "c"] };
const SEVEN = { ...SIX, forum: ["forum-free", "forum-bait"] };
const ALL = { ...SEVEN, gate: ["a", "b"], oath: ["a", "b"], alps: ["win"] };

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
  // Italia complete (and its card seen) opens on Gallia (its own map since the Gallia map): go to the Italia map
  if (!(await p.locator(".march-map--italia").count())) await p.locator(".chapter-tab").first().click();
  await p.waitForSelector(".march-map--italia .italia__base");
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

// 1. old progress: six done, the walker at VII
{
  const { ctx, p } = await open("dark", 390, 844, { "legio.stitches": JSON.stringify(SIX) });
  const s = await seals(p);
  expect(s.slice(0, 6).every((x) => /-done/.test(x)) && s[6] === "7-next.svg" && s.slice(7).every((x) => /-locked/.test(x)), `old progress seals: ${s.join(" ")}`);
  const d = await walkerAt(p);
  expect(nearest(d) === 6 && d[6] < 45, `walker not at VII (${d.map((x) => x.toFixed(0)).join(" ")})`);
  expect(await inView(p, 6), "VII not scrolled into view");
  expect(/6 \/ 10 stops/.test(await p.locator(".march-strip").textContent()) && /Continue · The Forum/.test(await p.locator(".march-foot .btn--primary").textContent()), "strip / Continue wrong");
  await p.screenshot({ path: `${OUT}dark-390-old-progress.png` });
  // a locked tap explains; a done tap opens
  await p.locator(".italia__seal").nth(8).click();
  expect(/Finish The Gate first/.test(await p.locator(".march-foot").textContent()), "locked tap: no notice");
  await p.locator(".italia__seal").nth(6).click();
  await p.waitForSelector('.screen-head:has-text("The Forum")');
  report.push(`old progress: I–VI done, VII next, VIII–X locked; walker on VII (${d[6].toFixed(0)} px); VII in view; 6 / 10 stops, Continue · The Forum; taps work`);
  await ctx.close();
}

// 2. VII passed since the last visit: the walk to VIII (frames → video)
{
  const { ctx, p } = await open("dark", 390, 844, { "legio.stitches": JSON.stringify(SEVEN), "legio.marchSeen": "6" });
  const dir = `${OUT}walk-frames/`;
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const box = await p.locator(".italia__scroll").boundingBox();
  const track = [];
  for (let k = 0; k < 36; k++) {
    await p.screenshot({ path: `${dir}${String(k).padStart(3, "0")}.png`, clip: box });
    track.push(nearest(await walkerAt(p)));
    await p.waitForTimeout(40);
  }
  const d = await walkerAt(p);
  expect(nearest(d) === 7 && d[7] < 45, `after the walk: not at VIII (${d.map((x) => x.toFixed(0)).join(" ")})`);
  expect(track.includes(6) || track[0] !== 7, "the walk never started at VII");
  expect((await p.evaluate(() => localStorage.getItem("legio.marchSeen"))) === "7", "seen stop not saved");
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", "12", "-i", `${dir}%03d.png`, "-vf", "scale=600:-2", "-c:v", "libx264", "-pix_fmt", "yuv420p", `${OUT}walk.mp4`]);
  rmSync(dir, { recursive: true, force: true });
  await p.screenshot({ path: `${OUT}dark-390-after-walk.png` });
  // reload: no second walk
  await p.goto(`${BASE}/?view=learn`); // (the URL drops ?view=learn once open)
  await p.waitForSelector(".chapters");
  if (!(await p.locator(".march-map--italia").count())) await p.locator(".chapter-tab").first().click();
  await p.waitForSelector(".march-map--italia .italia__base");
  const d2 = await walkerAt(p);
  expect(nearest(d2) === 7, "reload walked again");
  report.push("VII passed: the walker walks the via from VII to VIII (walk.mp4), once");
  await ctx.close();
}

// 3. reduced motion: no walk, straight to VIII
{
  const { ctx, p } = await open("dark", 390, 844, { "legio.stitches": JSON.stringify(SEVEN), "legio.marchSeen": "6" }, { reducedMotion: "reduce" });
  const d = await walkerAt(p);
  expect(nearest(d) === 7 && d[7] < 45, "reduced motion: not at VIII at once");
  const halo = await p.locator(".italia__stop--current .italia__seal").evaluate((e) => getComputedStyle(e, "::before").animationName);
  expect(halo === "none", `reduced motion: halo animates (${halo})`);
  report.push("reduced motion: at VIII at once, no halo pulse");
  await ctx.close();
}

// 4. the boss beaten: the fade lifts, the unlock card once, Enter Gallia
{
  const { ctx, p } = await open("dark", 390, 844, { "legio.stitches": JSON.stringify(ALL), "legio.marchSeen": "9" });
  const dir = `${OUT}fog-frames/`;
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  await p.locator(".italia__scroll").evaluate((e) => (e.scrollTop = 0));
  const box = await p.locator(".italia__scroll").boundingBox();
  for (let k = 0; k < 30; k++) {
    await p.screenshot({ path: `${dir}${String(k).padStart(3, "0")}.png`, clip: { x: 0, y: 0, width: 390, height: 844 } });
    await p.waitForTimeout(50);
  }
  void box;
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", "12", "-i", `${dir}%03d.png`, "-vf", "scale=600:-2", "-c:v", "libx264", "-pix_fmt", "yuv420p", `${OUT}fog-unlock.mp4`]);
  rmSync(dir, { recursive: true, force: true });
  expect(await p.locator(".italia__gallia--lifted").count(), "fog over Gallia not lifted");
  await p.waitForSelector('[role="dialog"][aria-labelledby="unlock-title"]');
  await p.screenshot({ path: `${OUT}dark-390-unlock-card.png` });
  await p.getByRole("button", { name: "Enter Gallia" }).click();
  expect((await p.locator(".chapter-tab--on").textContent()).includes("Gallia"), "Enter Gallia did not open chapter II");
  await p.screenshot({ path: `${OUT}dark-390-gallia.png` });
  await p.goto(`${BASE}/?view=learn`); // (the URL drops ?view=learn once open)
  await p.waitForSelector(".chapters");
  if (!(await p.locator(".march-map--italia").count())) await p.locator(".chapter-tab").first().click();
  await p.waitForSelector(".march-map--italia .italia__base");
  await p.waitForTimeout(1500);
  expect(!(await p.locator('[role="dialog"][aria-labelledby="unlock-title"]').count()), "the unlock card showed twice");
  expect(await p.locator(".italia__gallia--lifted").count(), "fog back after a reload");
  report.push("boss beaten: the fade over Gallia lifts, the unlock card shows once (fog-unlock.mp4), Enter Gallia → chapter II");
  await ctx.close();
}

// 5. 13 themes at 390, and 360
for (const t of THEMES)
  for (const [w, h] of t === "dark" || t === "light" || t === "legionwood" ? [[390, 844], [360, 800]] : [[390, 844]]) {
    const { ctx, p } = await open(t, w, h, { "legio.stitches": JSON.stringify(SIX) });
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
console.log("Italia map: all checks pass.");
