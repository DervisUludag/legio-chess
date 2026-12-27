// Screenshots of the editor's fight-settings row and its sheet (390 + 360 px, each theme), with checks:
// the row opens a dialog, Esc closes it, the choice is saved and reaches the battle screen.
// BASE=http://localhost:4173 THEMES=dark,light node scripts/fight-shots.mjs  → screenshots/settings-row/
import { mkdirSync } from "node:fs";
import { chromium } from "playwright-core";

const BASE = process.env.BASE ?? "http://localhost:4173";
const THEMES = (process.env.THEMES ?? "dark,light").split(",");
const OUT = new URL("../screenshots/settings-row/", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: true });
const errors = [];
const fail = (m) => errors.push(m);

for (const theme of THEMES)
  for (const width of [390, 360]) {
    const tag = `${theme} ${width}`;
    const ctx = await browser.newContext({ viewport: { width, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    await ctx.addInitScript((t) => {
      localStorage.setItem("legio.theme", t);
      localStorage.setItem("legio.iconTip", "1");
    }, theme);
    const page = await ctx.newPage();
    page.on("pageerror", (e) => fail(`${tag}: ${e.message}`));
    page.on("console", (m) => m.type() === "error" && fail(`${tag}: ${m.text()}`));
    const shot = async (n) => {
      await page.waitForTimeout(300);
      const w = await page.evaluate(() => document.documentElement.scrollWidth);
      if (w > width) fail(`${tag} ${n}: page ${w} px wide`);
      await page.screenshot({ path: `${OUT}${theme}-${n}-${width}.png` });
    };
    await page.goto(`${BASE}/?battle=queen-vs-3-minors`);
    await page.waitForSelector(".fight-row");
    await page.evaluate(() => document.fonts.ready);
    if (await page.getByRole("button", { name: /More games/ }).count()) fail(`${tag}: "More games…" still there`);
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    const row = page.locator(".fight-row");
    const h = (await row.boundingBox()).height;
    if (h < 44) fail(`${tag}: row ${h} px high`);
    if ((await row.getAttribute("aria-expanded")) !== "false") fail(`${tag}: aria-expanded not false`);
    await shot("editor");
    if (width === 360) {
      await ctx.close();
      continue;
    }
    await row.click();
    await page.waitForSelector("[role=dialog]#fight-sheet");
    if ((await row.getAttribute("aria-expanded")) !== "true") fail(`${tag}: aria-expanded not true`);
    await shot("sheet");
    await page.getByRole("radio", { name: "Depth…" }).click();
    await page.getByRole("radio", { name: "16" }).click();
    await page.getByRole("radio", { name: "6", exact: true }).click();
    await shot("sheet-depth");
    // focus trap: Tab many times, focus stays in the sheet
    for (let i = 0; i < 25; i++) await page.keyboard.press("Tab");
    if (!(await page.evaluate(() => Boolean(document.activeElement?.closest("#fight-sheet"))))) fail(`${tag}: focus left the sheet`);
    await page.keyboard.press("Escape");
    await page.waitForSelector("#fight-sheet", { state: "detached" });
    const text = await row.textContent();
    if (!/6 games · depth 16 · 0\.25 s/.test(text)) fail(`${tag}: row shows "${text}"`);
    await shot("editor-after");
    // Watch the fight starts with those settings; the battle screen's Options shows the same summary
    await page.getByRole("button", { name: /Watch the fight/ }).click();
    await page.waitForSelector(".playback");
    const sub = await page.locator(".screen-sub").textContent();
    if (!/6 games/.test(sub)) fail(`${tag}: battle screen says "${sub}"`);
    await page.reload();
    await page.waitForSelector(".view");
    const saved = await page.evaluate(() => localStorage.getItem("legio.fight"));
    if (!/"count":6/.test(saved ?? "")) fail(`${tag}: not saved (${saved})`);
    await ctx.close();
  }
await browser.close();
if (errors.length) {
  console.log("Problems:\n" + errors.join("\n"));
  process.exit(1);
}
console.log("Settings row: no console errors, no overflow, dialog, Esc, focus trap, saved and used.");
