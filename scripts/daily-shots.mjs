// Today's battle screenshots with a faked clock: a normal day, a short's day (its battle for 24 h), the countdown,
// Dark + Light, and 360 px.   BASE=http://localhost:4173 OUT=… node scripts/daily-shots.mjs
import { mkdirSync } from "node:fs";
import { chromium } from "playwright-core";

const BASE = process.env.BASE ?? "http://localhost:4173";
const OUT = process.env.OUT ?? new URL("../screenshots/daily/", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: true });
const errors = [];
const expect = (c, m) => c || errors.push(m);
const SCENES = [
  ["normal", "2026-12-28T10:00:00Z"],
  ["video-day", "2026-12-29T20:00:00Z"], // CHS-015 published 12:00 Phoenix = 19:00 UTC
  ["normal-late", "2026-12-28T23:18:00Z"], // 42 min before the change
];
for (const theme of ["dark", "light"])
  for (const [tag, when] of SCENES)
    for (const width of tag === "normal" ? [390, 360] : [390]) {
      const ctx = await browser.newContext({ viewport: { width, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
      await ctx.addInitScript((t) => localStorage.setItem("legio.theme", t), theme);
      const page = await ctx.newPage();
      await page.clock.install({ time: new Date(when) });
      page.on("pageerror", (e) => errors.push(`${tag}: ${e.message}`));
      page.on("console", (m) => m.type() === "error" && !/502/.test(m.text()) && errors.push(`${tag}: ${m.text()}`));
      await page.goto(`${BASE}/`);
      await page.waitForSelector(".featured__next");
      const title = await page.locator("#featured-title").textContent();
      const next = await page.locator(".featured__next").textContent();
      if (tag === "video-day") expect(/Queen vs Knight \+ Bishop \+ 3 Pawns/.test(title), `video day shows ${title}`);
      if (tag === "normal-late") expect(/in 42 min/.test(next), `countdown "${next}"`);
      const w = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(w <= width, `${tag} ${width}: page ${w} px wide`);
      console.log(`${theme} ${tag} ${width}: "${title}" · ${next.trim()}`);
      await page.screenshot({ path: `${OUT}${theme}-${tag}${width === 360 ? "-360" : ""}.png` });
      await ctx.close();
    }
await browser.close();
if (errors.length) {
  console.log("Problems:\n" + errors.join("\n"));
  process.exit(1);
}
console.log("Daily: normal day, the short's day, countdown; no console errors, no overflow.");
