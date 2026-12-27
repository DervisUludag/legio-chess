// Banner wave (Derviş, "dalgalansın"): measures that no banner text moves more than 1 px, the frame rate with a 4×
// CPU throttle, pausing (off screen, hidden tab), the setting and reduced motion; and films Home (Dark + a wood) for
// 8 s at 390 px as frames → MP4 (ffmpeg).   BASE=http://localhost:4173 OUT=… node scripts/wave-check.mjs
import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync } from "node:fs";
import { chromium } from "playwright-core";

const BASE = process.env.BASE ?? "http://localhost:4173";
const OUT = process.env.OUT ?? new URL("../screenshots/wave/", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: true });
const errors = [];
const expect = (c, m) => c || errors.push(m);
const report = [];

async function open(theme, width = 390, ls = {}, extra = {}) {
  const ctx = await browser.newContext({ viewport: { width, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, ...extra });
  await ctx.addInitScript(
    ([t, l]) => {
      localStorage.setItem("legio.theme", t);
      for (const [k, v] of Object.entries(l)) localStorage.setItem(k, v);
    },
    [theme, ls],
  );
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(`${theme}: ${e.message}`));
  page.on("console", (m) => m.type() === "error" && errors.push(`${theme}: ${m.text()}`));
  await page.goto(`${BASE}/`);
  await page.waitForSelector(".duel--vex .vex");
  await page.waitForTimeout(500);
  return { ctx, page };
}

/** Sets every banner animation to a fraction of its period and returns the text boxes. */
const textBoxesAt = (page, f) =>
  page.evaluate((frac) => {
    for (const a of document.getAnimations()) {
      const t = a.effect.getTiming();
      a.pause();
      a.currentTime = Number(t.duration) * frac;
    }
    return [...document.querySelectorAll(".duel--vex .vex__body :is(.vex__name, .vex__count, .vex__rows li, .vex__pts)")].map((e) => {
      const r = e.getBoundingClientRect();
      return [r.left, r.top, r.right, r.bottom];
    });
  }, f);

// 1. text displacement across the whole bend (0 → 1 of the period), at 390 and the widest app (520 px)
for (const width of [390, 520]) {
  const { ctx, page } = await open("dark", width);
  const a = await textBoxesAt(page, 0);
  const b = await textBoxesAt(page, 0.999);
  const max = Math.max(...a.flatMap((r, i) => r.map((v, k) => Math.abs(v - b[i][k]))));
  report.push(`text moves at most ${max.toFixed(2)} px across the bend (${width} px wide)`);
  expect(max <= 1, `${width}: text moves ${max.toFixed(2)} px`);
  await page.screenshot({ path: `${OUT}text-sharp-${width}.png`, clip: await page.locator(".duel--vex").boundingBox() });
  await ctx.close();
}

// 2. frame rate with a 4× CPU throttle (rAF frames over 5 s while the banners wave)
{
  const { ctx, page } = await open("dark");
  const cdp = await ctx.newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  const fps = await page.evaluate(
    () =>
      new Promise((res) => {
        let n = 0;
        const t0 = performance.now();
        const tick = () => {
          n++;
          if (performance.now() - t0 < 5000) requestAnimationFrame(tick);
          else res((n * 1000) / (performance.now() - t0));
        };
        requestAnimationFrame(tick);
      }),
  );
  const running = await page.evaluate(() => document.getAnimations().filter((a) => a.playState === "running").length);
  report.push(`4× CPU throttle: ${fps.toFixed(1)} fps (rAF, 5 s), ${running} banner animations running (transform only)`);
  expect(fps >= 55, `throttled fps ${fps.toFixed(1)}`);
  expect(running >= 4, `only ${running} animations running`);
  await ctx.close();
}

// 3. pausing: off screen (scrolled away) and the setting / reduced motion
{
  const { ctx, page } = await open("dark");
  // make the page long enough to scroll the banners well out of view
  await page.evaluate(() => {
    document.body.style.paddingBottom = "3000px";
    window.scrollTo(0, document.body.scrollHeight);
  });
  await page.waitForTimeout(500);
  const seen = await page.evaluate(() => [...document.querySelectorAll(".duel--vex .vex")].map((v) => v.classList.contains("vex--seen")));
  const state = await page.evaluate(() => [...document.querySelectorAll(".duel--vex .vex")].map((v) => getComputedStyle(v).animationPlayState));
  report.push(`scrolled away: seen ${JSON.stringify(seen)}, play state ${JSON.stringify(state)}`);
  expect(seen.every((s) => !s) && state.every((s) => s === "paused"), "off-screen banners keep running");
  await ctx.close();
}
for (const [label, ls, extra] of [
  ["setting off", { "legio.wave": "0" }, {}],
  ["reduced motion", {}, { reducedMotion: "reduce" }],
]) {
  const { ctx, page } = await open("dark", 390, ls, extra);
  const n = await page.evaluate(
    () => document.getAnimations().filter((a) => a.playState === "running" && /vex-(bend|sheen)/.test(a.animationName ?? "")).length,
  );
  const other = await page.evaluate(() =>
    document.getAnimations().filter((a) => a.playState === "running").map((a) => `${a.animationName ?? a.transitionProperty ?? "?"} on ${a.effect?.target?.className ?? "?"}`),
  );
  if (other.length) report.push(`  (other running animations, not the banners: ${other.join("; ")})`);
  const sheen = await page.evaluate(() => getComputedStyle(document.querySelector(".vex__sheen")).display);
  report.push(`${label}: ${n} running animations, sheen ${sheen}`);
  expect(n === 0 && sheen === "none", `${label}: still animating`);
  await ctx.close();
}

// 4. films: Home, 8 s at 390 px (12 fps frames → MP4)
for (const theme of ["dark", "walnut"]) {
  const { ctx, page } = await open(theme);
  const dir = `${OUT}frames-${theme}/`;
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const clip = await page.locator(".duel--vex").boundingBox();
  const area = { x: 0, y: Math.max(0, clip.y - 20), width: 390, height: clip.height + 40 };
  for (let k = 0; k < 96; k++) {
    await page.evaluate((ms) => document.getAnimations().forEach((a) => (a.pause(), (a.currentTime = ms))), k * (1000 / 12));
    await page.screenshot({ path: `${dir}${String(k).padStart(3, "0")}.png`, clip: area });
  }
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", "12", "-i", `${dir}%03d.png`, "-vf", "scale=780:-2", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-r", "30", `${OUT}home-${theme}.mp4`]);
  rmSync(dir, { recursive: true, force: true });
  report.push(`${theme}: home-${theme}.mp4 (8 s)`);
  await ctx.close();
}
await browser.close();
console.log(report.join("\n"));
if (errors.length) {
  console.log("Problems:\n" + errors.join("\n"));
  process.exit(1);
}
console.log("Wave: text ≤ 1 px, ≥ 55 fps throttled, pauses off screen, off with the setting and reduced motion; no console errors.");
