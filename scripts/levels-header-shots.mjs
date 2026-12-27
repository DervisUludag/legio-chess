// The Play header in odds games (levels round fix): the title stays whole at 360 and 390 px with the longest
// right-hand texts (a bot name, Level 10/10, an exact depth), and in the plain "Tiro" case.
//   BASE=http://localhost:4173 node scripts/levels-header-shots.mjs
import { mkdirSync } from "node:fs";
import { chromium } from "playwright-core";

const BASE = process.env.BASE ?? "http://localhost:4173";
const OUT = new URL("../screenshots/levels/", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: true });
const errors = [];
const CASES = [
  { tag: "odds-centurio", ls: { "legio.ladderOn": "0", "legio.step": "3", "legio.odds": "q" } },
  { tag: "odds-level10", ls: { "legio.ladderOn": "0", "legio.step": "13", "legio.odds": "r" } },
  { tag: "odds-depth22", ls: { "legio.ladderOn": "0", "legio.playDepth": "22", "legio.odds": "n" } },
  { tag: "tiro", ls: {} },
];
for (const theme of ["dark", "light"])
  for (const width of [360, 390])
    for (const c of CASES) {
      const ctx = await browser.newContext({ viewport: { width, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
      await ctx.addInitScript(([t, ls]) => {
        localStorage.setItem("legio.theme", t);
        localStorage.setItem("legio.iconTip", "1");
        for (const [k, v] of Object.entries(ls)) localStorage.setItem(k, v);
      }, [theme, c.ls]);
      const page = await ctx.newPage();
      page.on("pageerror", (e) => errors.push(`${theme} ${c.tag}: ${e.message}`));
      await page.goto(`${BASE}/?view=play`);
      await page.getByRole("button", { name: /Start the game/ }).click();
      await page.waitForTimeout(400);
      const m = await page.evaluate(() => {
        const t = document.querySelector(".play .screen-title");
        const x = document.querySelector(".play .screen-head > span.dim");
        return { title: t.scrollWidth <= t.clientWidth + 1, text: t.textContent, extra: x?.textContent, wide: document.documentElement.scrollWidth };
      });
      if (!m.title) errors.push(`${theme} ${width} ${c.tag}: title clipped`);
      if (m.wide > width) errors.push(`${theme} ${width} ${c.tag}: page ${m.wide} px wide`);
      console.log(`${theme} ${width} ${c.tag.padEnd(14)} title "${m.text}" whole=${m.title}  right "${m.extra}"`);
      await page.screenshot({ path: `${OUT}header-${theme}-${width}-${c.tag}.png`, clip: { x: 0, y: 0, width, height: 120 } });
      await ctx.close();
    }
await browser.close();
if (errors.length) {
  console.log("Problems:\n" + errors.join("\n"));
  process.exit(1);
}
console.log("Header: title whole in every case, no overflow.");
