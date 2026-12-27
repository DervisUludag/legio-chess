// Banner wave v2 (WebGL cloth): the cloth canvas runs in place of the picture, the text stays in the DOM; frame
// rate with a 4× CPU throttle (both banners), pausing, and an 8 s film of Home (frames at exact times → MP4).
//   BASE=http://localhost:4173 OUT=… node scripts/wave2-check.mjs
import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync } from "node:fs";
import { chromium } from "playwright-core";

const BASE = process.env.BASE ?? "http://localhost:4173";
const OUT = process.env.OUT ?? new URL("../screenshots/wave2/", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({
  executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  headless: true,
  args: ["--use-angle=metal", "--enable-gpu-rasterization", "--ignore-gpu-blocklist"],
});
const errors = [];
const report = [];
const expect = (c, m) => c || errors.push(m);

async function open(theme, ls = {}) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await ctx.addInitScript(
    ([t, l]) => {
      localStorage.setItem("legio.theme", t);
      for (const [k, v] of Object.entries(l)) localStorage.setItem(k, v);
    },
    [theme, ls],
  );
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(`${theme}: ${e.message}`));
  page.on("console", (m) => m.type() === "error" && !/502/.test(m.text()) && errors.push(`${theme}: ${m.text()}`));
  await page.goto(`${BASE}/`);
  await page.waitForSelector(".duel--vex .vex");
  return { ctx, page };
}

{
  const { ctx, page } = await open("dark");
  const gl = await page.evaluate(() => Boolean(document.createElement("canvas").getContext("webgl")));
  report.push(`WebGL in this browser: ${gl}`);
  await page.waitForSelector(".duel--vex .vex[data-gl]", { timeout: 8000 }).catch(() => undefined);
  const n = await page.locator(".duel--vex .vex[data-gl]").count();
  report.push(`banners on the WebGL cloth: ${n}`);
  const wide = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(wide <= 390, `page ${wide} px wide`);
  expect(n === 2, `only ${n} banners on WebGL`);
  // fps, 4× throttle, both banners playing
  const cdp = await ctx.newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  const fps = await page.evaluate(
    () =>
      new Promise((res) => {
        let n = 0;
        const t0 = performance.now();
        const tick = () => (++n, performance.now() - t0 < 5000 ? requestAnimationFrame(tick) : res((n * 1000) / (performance.now() - t0)));
        requestAnimationFrame(tick);
      }),
  );
  report.push(`4× CPU throttle, 2 cloths: ${fps.toFixed(1)} fps (rAF over 5 s)`);
  expect(fps >= 55, `fps ${fps.toFixed(1)}`);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
  // the text is DOM and unchanged by the cloth: same boxes at two times
  const boxes = () => page.evaluate(() => [...document.querySelectorAll(".duel--vex .vex__body :is(.vex__name, .vex__rows li, .vex__pts)")].map((e) => JSON.stringify(e.getBoundingClientRect())));
  const a = await boxes();
  await page.waitForTimeout(1200);
  const b = await boxes();
  expect(a.join() === b.join(), "text moved");
  report.push(`text boxes identical after 1.2 s of waving: ${a.join() === b.join()}`);
  // film
  const dir = `${OUT}frames/`;
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const box = await page.locator(".duel--vex").boundingBox();
  const area = { x: 0, y: Math.max(0, box.y - 24), width: 390, height: box.height + 48 };
  await page.evaluate(() => window.__cloth.forEach((c) => c.pause()));
  for (let k = 0; k < 120; k++) {
    await page.evaluate((t) => window.__cloth.forEach((c) => c.frame(t)), k / 15);
    await page.screenshot({ path: `${dir}${String(k).padStart(3, "0")}.png`, clip: area });
  }
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", "15", "-i", `${dir}%03d.png`, "-vf", "scale=780:-2", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-r", "30", `${OUT}home-dark.mp4`]);
  await page.screenshot({ path: `${OUT}still-dark.png`, clip: area });
  rmSync(dir, { recursive: true, force: true });
  await ctx.close();
}
// the editor: the picked (glowing) banner draws its glow from the moving canvas (drop-shadow): fps with 4× throttle
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(`editor: ${e.message}`));
  await page.goto(`${BASE}/?view=build`);
  await page.waitForSelector(".vex[data-gl].vex--lit", { timeout: 20000, state: "attached" });
  const cdp = await ctx.newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  const fps = await page.evaluate(
    () =>
      new Promise((res) => {
        let n = 0;
        const t0 = performance.now();
        const tick = () => (++n, performance.now() - t0 < 5000 ? requestAnimationFrame(tick) : res((n * 1000) / (performance.now() - t0)));
        requestAnimationFrame(tick);
      }),
  );
  report.push(`editor, picked banner glowing from the canvas, 4× throttle: ${fps.toFixed(1)} fps`);
  expect(fps >= 55, `editor fps ${fps.toFixed(1)}`);
  await ctx.close();
}
await browser.close();
console.log(report.join("\n"));
if (errors.length) {
  console.log("Problems:\n" + errors.join("\n"));
  process.exit(1);
}
console.log("Wave v2: ok");
