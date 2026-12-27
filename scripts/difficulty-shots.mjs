// Difficulty visuals (Derviş): D1 strength bars in the level picker, the D3 dial on the opponent plate and the
// next-opponent line; the plate must fit at 360 px with "THINKING…" (with odds the dial stays on the line only).
//   BASE=http://localhost:4173 OUT=… node scripts/difficulty-shots.mjs
import { mkdirSync } from "node:fs";
import { chromium } from "playwright-core";

const BASE = process.env.BASE ?? "http://localhost:4173";
const OUT = process.env.OUT ?? new URL("../screenshots/difficulty/", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: true });
const errors = [];
const expect = (c, m) => c || errors.push(m);

async function open(theme, width, ls = {}) {
  const ctx = await browser.newContext({ viewport: { width, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await ctx.addInitScript(
    ([t, extra]) => {
      if (sessionStorage.getItem("seeded")) return;
      sessionStorage.setItem("seeded", "1");
      localStorage.setItem("legio.theme", t);
      localStorage.setItem("legio.iconTip", "1");
      for (const [k, v] of Object.entries(extra)) localStorage.setItem(k, v);
    },
    [theme, ls],
  );
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(`${theme}: ${e.message}`));
  page.on("console", (m) => m.type() === "error" && errors.push(`${theme}: ${m.text()}`));
  const shot = async (n, clip) => {
    await page.waitForTimeout(250);
    const w = await page.evaluate(() => document.documentElement.scrollWidth);
    if (w > width) errors.push(`${theme} ${width} ${n}: page ${w} px wide`);
    const fits = await page.$$eval(".plate__body", (els) => els.every((e) => e.scrollWidth <= e.clientWidth + 1));
    if (!fits) errors.push(`${theme} ${width} ${n}: a plate overflows`);
    await page.screenshot({ path: `${OUT}${theme}-${width === 360 ? "360-" : ""}${n}.png`, ...(clip ? { clip: { x: 0, y: 0, width, height: clip } } : {}) });
  };
  return { ctx, page, shot };
}

for (const theme of ["dark", "light"])
  for (const width of [390, 360]) {
    // 1. ladder on: the next opponent (Tiro, step 1) with the dial on the plate and the line
    {
      const { ctx, page, shot } = await open(theme, width);
      await page.goto(`${BASE}/?view=play`);
      await page.waitForSelector(".next-opp .diff");
      expect(/Difficulty 1 of 14/.test(await page.locator(".next-opp").textContent()), `${theme}: next-opp words`);
      expect((await page.locator(".plate--top .diff--dial").getAttribute("src")).endsWith("step-01.svg"), `${theme}: plate dial step 01`);
      await shot("next-opponent");
      // 2. the picker with D1 bars (ladder off), Level V chosen
      await page.locator("details.sheet > summary").first().click();
      await page.getByRole("switch", { name: /Climb the ladder/ }).click();
      await page.getByRole("radio", { name: /^Level V,/ }).click();
      expect((await page.locator(".lvl-row .diff--bar").count()) === 14, `${theme}: 14 bars`);
      expect(/Difficulty 9 of 14/.test(await page.getByRole("radio", { name: /^Level V,/ }).getAttribute("aria-label")), `${theme}: row name says difficulty`);
      await page.locator(".lvl-pick").scrollIntoViewIfNeeded();
      await shot("picker-beginners");
      await page.getByRole("radio", { name: /^Level V,/ }).scrollIntoViewIfNeeded();
      await shot("picker-levels");
      await ctx.close();
    }
    // 3. the plate while the engine thinks: the longest labels (Level VIII; Centurio) must fit at 360
    for (const [tag, step] of [["level8", "11"], ["centurio", "3"]]) {
      const { ctx, page, shot } = await open(theme, width, { "legio.ladderOn": "0", "legio.step": step });
      await page.goto(`${BASE}/?view=play`);
      await page.locator("details.sheet > summary").first().click();
      await page.getByRole("radio", { name: "Black" }).click();
      await page.getByRole("button", { name: /Start the game/ }).click();
      await page.waitForFunction(() => /THINKING|Thinking/.test(document.querySelector(".plate--top")?.textContent ?? ""), null, { timeout: 5000 });
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.screenshot({ path: `${OUT}${theme}-${width === 360 ? "360-" : ""}plate-thinking-${tag}.png`, clip: { x: 0, y: 0, width, height: 140 } });
      const fits = await page.$$eval(".plate__body", (els) => els.every((e) => e.scrollWidth <= e.clientWidth + 1));
      const whole = await page.$$eval(".plate__name", (els) => els.every((e) => e.scrollWidth <= e.clientWidth + 1));
      expect(fits && whole, `${theme} ${width}: ${tag} plate fits and the name is whole while thinking`);
      const dial = await page.locator(".plate--top .plate__mark").isVisible();
      expect(width === 360 ? !dial : dial, `${theme} ${width}: ${tag} dial ${width === 360 ? "gives way" : "shows"} while thinking`);
      await ctx.close();
    }
    // 4. odds: the dial leaves the plate, stays on the next-opponent line
    {
      const { ctx, page, shot } = await open(theme, width, { "legio.ladderOn": "0", "legio.step": "3", "legio.odds": "q" });
      await page.goto(`${BASE}/?view=play`);
      expect((await page.locator(".plate--top .diff").count()) === 0 && (await page.locator(".next-opp .diff").count()) === 1, `${theme}: odds keeps the dial on the line only`);
      await shot("odds-next-opponent");
      await ctx.close();
    }
  }
await browser.close();
if (errors.length) {
  console.log("Problems:\n" + errors.join("\n"));
  process.exit(1);
}
console.log("Difficulty: bars in the picker, dial on plate and line, plates fit at 360 while thinking; no console errors, no overflow.");
