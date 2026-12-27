// Banner wave v2 in WebKit (iOS Safari's engine), 390 px at 3×: Home, the editor with each banner selected and the
// result. For each: the cloth runs on WebGL; with the canvas hidden no still-art edge remains in the banner's edge
// zones (left / right strips, bottom band: gold pixels counted, must be 0), and with it shown the gold is there; an
// 8 s film (exact frames) and a still at the largest sway.   BASE=http://localhost:4173 OUT=… node scripts/wave2-webkit.mjs
import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync } from "node:fs";
import { webkit } from "playwright-core";
import { breeze, hem } from "../src/lib/wind.ts";

const BASE = process.env.BASE ?? "http://localhost:4173";
const OUT = process.env.OUT ?? new URL("../screenshots/wave2/", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const errors = [];
const report = [];
const expect = (c, m) => c || errors.push(m);

// the time of the largest lower-edge sway (red side, hem centre), from Astra's breeze
const redHem = [[17.56, 249], [26.82, 254.76], [36.33, 257.25], [45.95, 258.87], [55.49, 263.53], [64.78, 269.87], [73.73, 273.61], [82.32, 274.99], [90.62, 278.34], [98.76, 276.81], [106.93, 274.1], [115.31, 268.18], [124, 262.6], [133.06, 260.32], [142.45, 258.57], [152.03, 253.66], [161.63, 247.39]];
let tMax = 0;
let best = 0;
for (let k = 0; k < 600; k++) {
  const t = (k / 600) * 6;
  const d = Math.abs(breeze(0, t / 6).cloth(90, hem(redHem, 90), hem(redHem, 90))[0] - 90);
  if (d > best) (best = d), (tMax = t);
}
report.push(`largest sway at t = ${tMax.toFixed(2)} s (${best.toFixed(2)} units at the hem centre)`);

const browser = await webkit.launch();
/** Gold-ish pixels in the edge zones of each banner, in the page's current state. */
async function goldInEdges(page) {
  const boxes = await page.$$eval(".vex", (els) => els.map((e) => e.getBoundingClientRect()).map((r) => ({ x: r.x, y: r.y, w: r.width, h: r.height })));
  const png = await page.screenshot({ type: "png" });
  return page.evaluate(
    async ({ data, boxes, dpr }) => {
      const img = new Image();
      img.src = `data:image/png;base64,${data}`;
      await img.decode();
      const c = document.createElement("canvas");
      c.width = img.width;
      c.height = img.height;
      const g = c.getContext("2d");
      g.drawImage(img, 0, 0);
      const px = g.getImageData(0, 0, c.width, c.height).data;
      const gold = (x, y) => {
        const i = (Math.round(y * dpr) * c.width + Math.round(x * dpr)) * 4;
        const [r, gg, b] = [px[i], px[i + 1], px[i + 2]];
        return r > 140 && gg > 90 && b < 110 && r - b > 60;
      };
      let n = 0;
      for (const B of boxes)
        for (let y = B.y; y < B.y + B.h; y += 1)
          for (let x = B.x; x < B.x + B.w; x += 1) {
            const u = (x - B.x) / B.w;
            const v = (y - B.y) / B.h;
            const edge = u < 0.12 || u > 0.88 || (v > 0.9 && (u < 0.35 || u > 0.65));
            if (edge && gold(x, y)) n++;
          }
      return n;
    },
    { data: png.toString("base64"), boxes, dpr: 3 },
  );
}

async function scene(tag, url, prepare) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, hasTouch: true });
  await ctx.addInitScript(() => localStorage.setItem("legio.theme", "dark"));
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(`${tag}: ${e.message}`));
  page.on("console", (m) => m.type() === "error" && !/502/.test(m.text()) && errors.push(`${tag}: ${m.text()}`));
  await page.goto(`${BASE}${url}`);
  if (prepare) await prepare(page);
  const ready = () => page.waitForSelector(".vex[data-gl]", { timeout: 15000, state: "attached" }).then(() => true, () => false);
  if (!(await ready())) {
    const why = await page.$$eval(".vex", (els) => els.map((e) => e.dataset.cloth ?? "none"));
    report.push(`${tag}: first try not running (${why.join(", ")}), reloading once`);
    await page.reload();
    if (prepare) await prepare(page);
    if (!(await ready())) {
      const why2 = await page.$$eval(".vex", (els) => els.map((e) => e.dataset.cloth ?? "none"));
      throw new Error(`${tag}: the cloth did not start (${why2.join(", ")})`);
    }
  }
  await page.waitForTimeout(500);
  const total = await page.locator(".vex").count();
  const gl = await page.locator(".vex[data-gl]").count();
  expect(gl === total, `${tag}: ${gl} of ${total} banners on WebGL`);
  const wide = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(wide <= 390, `${tag}: page ${wide} px wide`);
  // still-art check at the largest sway
  await page.evaluate((t) => window.__cloth.forEach((c) => (c.pause(), c.frame(t))), tMax);
  await page.waitForTimeout(100);
  const shown = await goldInEdges(page);
  // the pick glow is drawn in the canvas (it waves with the cloth): warm pixels just outside the lit banner
  // (measured from screenshots: the band 4–10 px left of the picked banner, middle third, canvas shown vs hidden)
  const band = await page.evaluate(() => {
    const lit = document.querySelector(".vex--lit");
    if (!lit) return null;
    const r = lit.getBoundingClientRect();
    return { x: r.left - 10, y: r.top + r.height / 3, width: 6, height: r.height / 3 };
  });
  const lum = async () => {
    const png = await page.screenshot({ type: "png", clip: band });
    return page.evaluate(async (data) => {
      const img = new Image();
      img.src = `data:image/png;base64,${data}`;
      await img.decode();
      const c = document.createElement("canvas");
      c.width = img.width;
      c.height = img.height;
      const g = c.getContext("2d");
      g.drawImage(img, 0, 0);
      const d = g.getImageData(0, 0, c.width, c.height).data;
      let s = 0;
      for (let i = 0; i < d.length; i += 4) s += 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
      return s / (d.length / 4);
    }, png.toString("base64"));
  };
  let litGlow = null;
  if (band) {
    const on = await lum();
    await page.evaluate(() => document.querySelectorAll(".vex__cloth").forEach((c) => (c.style.visibility = "hidden")));
    const off = await lum();
    await page.evaluate(() => document.querySelectorAll(".vex__cloth").forEach((c) => (c.style.visibility = "")));
    litGlow = on - off;
  }
  if (litGlow !== null) {
    report.push(`${tag}: glow drawn beside the picked banner, brighter by ${litGlow.toFixed(1)} luminance`);
    expect(litGlow > 4, `${tag}: no glow beside the picked banner (${litGlow.toFixed(2)})`);
  }
  // canvas hidden (and the VS medal and the soft glow, which has no edges): only still art could be left
  await page.evaluate(() => document.querySelectorAll(".vex__cloth, .vs-medal, .vex__glow").forEach((c) => (c.style.visibility = "hidden")));
  const hidden = await goldInEdges(page);
  await page.screenshot({ path: `${OUT}${tag}-canvas-hidden.png` });
  await page.evaluate(() => document.querySelectorAll(".vex__cloth, .vs-medal, .vex__glow").forEach((c) => (c.style.visibility = "")));
  report.push(`${tag}: ${gl}/${total} banners on WebGL · gold edge pixels with the canvas ${shown} · without it ${hidden} (must be 0)`);
  expect(hidden === 0, `${tag}: ${hidden} still-art edge pixels under the canvas`);
  expect(shown > 500, `${tag}: the canvas draws no frame (${shown})`);
  const area = await page.locator(".vex").first().evaluate((e) => {
    const host = e.closest(".duel--vex, .duel, .result-vex, section") ?? e.parentElement;
    const r = host.getBoundingClientRect();
    return { x: 0, y: Math.max(0, r.y - 24), width: 390, height: Math.min(700, r.height + 48) };
  });
  await page.screenshot({ path: `${OUT}${tag}-max-sway.png`, clip: area });
  // close-ups of every banner's lower-left and lower-right edges at the largest sway (no straight bright line)
  const edges = await page.$$eval(".vex", (els) => els.map((e) => e.getBoundingClientRect()).map((r) => ({ x: r.x, y: r.y, w: r.width, h: r.height })));
  let n = 0;
  for (const r of edges) {
    for (const side of ["left", "right"]) {
      const x = side === "left" ? r.x - 26 : r.x + r.w - 26;
      await page.screenshot({ path: `${OUT}edges/${tag}-${n}-${side}.png`, clip: { x: Math.max(0, x), y: r.y + r.h * 0.55, width: 52, height: r.h * 0.5 } });
    }
    n++;
  }
  // 8 s film
  const dir = `${OUT}frames-${tag}/`;
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  for (let k = 0; k < 120; k++) {
    await page.evaluate((t) => window.__cloth.forEach((c) => c.frame(t)), k / 15);
    await page.screenshot({ path: `${dir}${String(k).padStart(3, "0")}.png`, clip: area });
  }
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", "15", "-i", `${dir}%03d.png`, "-vf", "scale=780:-2", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-r", "30", `${OUT}${tag}.mp4`]);
  rmSync(dir, { recursive: true, force: true });
  await ctx.close();
}

mkdirSync(`${OUT}edges/`, { recursive: true });
await scene("home-red", "/", async (p) => {
  await p.locator(".duel--vex .vex-btn").first().click();
  await p.waitForSelector(".vex--0.vex--lit");
});
await scene("home-blue", "/", async (p) => {
  await p.locator(".duel--vex .vex-btn").nth(1).click();
  await p.waitForSelector(".vex--1.vex--lit");
});
await scene("editor-white", "/?view=build");
await scene("editor-black", "/?view=build", async (p) => {
  await p.getByRole("button", { name: /^Edit Black/ }).click();
  await p.waitForSelector(".vex--1.vex--lit");
});
await scene("result", `/?fen=${encodeURIComponent("nb2k3/ppp5/8/8/8/8/3PPPP1/R1BQKBNR")}`, async (p) => {
  await p.getByRole("button", { name: /Watch the fight/ }).click();
  await p.getByRole("button", { name: "Show the final result" }).click({ timeout: 20000 });
  await p.waitForSelector(".result-vex", { timeout: 180000 });
  await p.locator(".result-vex").first().evaluate((e) => e.scrollIntoView({ block: "center" }));
});
await browser.close();
console.log(report.join("\n"));
if (errors.length) {
  console.log("Problems:\n" + errors.join("\n"));
  process.exit(1);
}
console.log("Wave v2 WebKit: all banners on WebGL, no still art under the cloth, films written.");
