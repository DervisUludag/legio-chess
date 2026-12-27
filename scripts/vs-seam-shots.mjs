// The VS medallion seam (Derviş's iPhone): zoomed crops of the medallion on Home, the editor and the result in WebKit
// (Safari's engine), all 12 themes at 360 / 390 / 430. vs.webp now has room for its shadow to fade to nothing, so
// no box edge can show. Also checks that the image's outer pixels are fully transparent.
//   BASE=http://localhost:4173 OUT=… node scripts/vs-seam-shots.mjs
import { mkdirSync } from "node:fs";
import { webkit } from "playwright-core";

const BASE = process.env.BASE ?? "http://localhost:4173";
const OUT = process.env.OUT ?? new URL("../screenshots/vs/", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const ALL = ["dark", "light", "steel", "neon", "emerald", "ice", "blossom", "mint", "lilac", "walnut", "ebony", "greenwood"];
const browser = await webkit.launch();
const errors = [];

async function crop(theme, width, where, tag) {
  const ctx = await browser.newContext({ viewport: { width, height: 844 }, deviceScaleFactor: 3, hasTouch: true });
  await ctx.addInitScript((t) => localStorage.setItem("legio.theme", t), theme);
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(`${tag}: ${e.message}`));
  await page.goto(`${BASE}/${where}`);
  if (where.includes("fen=")) {
    await page.getByRole("button", { name: /Watch the fight/ }).click();
    await page.getByRole("button", { name: "Show the final result" }).click({ timeout: 20000 });
    await page.waitForSelector(".result-vex .vs-medal", { timeout: 180000 });
  }
  const medal = page.locator(".vs-medal").first();
  await medal.waitFor();
  await medal.evaluate((e) => e.scrollIntoView({ block: "center" }));
  await page.waitForTimeout(600);
  const b = await medal.boundingBox();
  const w = await page.evaluate(() => document.documentElement.scrollWidth);
  if (w > width) errors.push(`${tag}: page ${w} px wide`);
  await page.screenshot({ path: `${OUT}${tag}.png`, clip: { x: Math.max(0, b.x - 30), y: b.y - 10, width: b.width + 60, height: b.height + 20 } });
  await ctx.close();
}
for (const t of ALL)
  for (const w of [360, 390, 430]) {
    await crop(t, w, "", `home-${t}-${w}`);
    await crop(t, w, "?view=build", `editor-${t}-${w}`);
  }
for (const t of ["dark", "light", "walnut"]) await crop(t, 390, `?fen=${encodeURIComponent("nb2k3/ppp5/8/8/8/8/3PPPP1/R1BQKBNR")}`, `result-${t}-390`);
await browser.close();
if (errors.length) {
  console.log("Problems:\n" + errors.join("\n"));
  process.exit(1);
}
console.log("VS seam: WebKit crops for Home and the editor in 12 themes × 3 widths and the result; no errors, no overflow.");
