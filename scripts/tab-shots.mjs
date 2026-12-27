// Bottom navigation icons (Astra, design-lab/astra-tabs): each tab active on Dark, Light, a wood theme (metal on),
// Dark and Light flat (metal off), 360 px, and one bar per theme (all 13). Checks: 62 px bar, ≥ 44 px targets,
// icons aria-hidden, aria-current on the active tab only, no console errors, no overflow.
//   BASE=http://localhost:4173 OUT=… node scripts/tab-shots.mjs
import { mkdirSync } from "node:fs";
import { chromium } from "playwright-core";

const BASE = process.env.BASE ?? "http://localhost:4173";
const OUT = process.env.OUT ?? new URL("../screenshots/tabs/", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: true });
const errors = [];
const expect = (c, m) => c || errors.push(m);
const TABS = ["Home", "Battle", "Play", "Learn"];
const ALL = ["dark", "light", "steel", "neon", "emerald", "ice", "blossom", "mint", "lilac", "legionwood", "walnut", "ebony", "greenwood"];

async function bar(theme, metal, width, tab, name) {
  const ctx = await browser.newContext({ viewport: { width, height: 700 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await ctx.addInitScript(
    ([t, m]) => {
      localStorage.setItem("legio.theme", t);
      localStorage.setItem(`legio.metal.${t}`, m);
      localStorage.setItem("legio.iconTip", "1");
    },
    [theme, metal ? "1" : "0"],
  );
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(`${name}: ${e.message}`));
  page.on("console", (m) => m.type() === "error" && errors.push(`${name}: ${m.text()}`));
  await page.goto(`${BASE}/`);
  await page.locator(".tabbar").getByRole("button", { name: tab, exact: true }).click();
  await page.waitForTimeout(450);
  const m = await page.evaluate(() => {
    const nav = document.querySelector(".tabbar");
    const items = [...nav.querySelectorAll(".tabbar__item")];
    return {
      h: Math.round(items[0].getBoundingClientRect().height),
      minW: Math.min(...items.map((i) => i.getBoundingClientRect().width)),
      hidden: items.every((i) => i.querySelector(".tabbar__ico")?.getAttribute("aria-hidden") === "true"),
      current: items.filter((i) => i.getAttribute("aria-current") === "page").map((i) => i.textContent),
      wide: document.documentElement.scrollWidth,
    };
  });
  expect(m.h === 62, `${name}: bar ${m.h} px`);
  expect(m.minW >= 44, `${name}: a tab is ${m.minW} px wide`);
  expect(m.hidden, `${name}: icons not aria-hidden`);
  expect(m.current.length === 1 && m.current[0] === tab, `${name}: aria-current ${JSON.stringify(m.current)}`);
  expect(m.wide <= width, `${name}: page ${m.wide} px wide`);
  const box = await page.locator(".tabbar").boundingBox();
  await page.screenshot({ path: `${OUT}${name}.png`, clip: { x: 0, y: box.y - 8, width, height: box.height + 8 } });
  await ctx.close();
}

const SETS = [
  ["dark", true, 390, "dark-metal"],
  ["light", true, 390, "light-metal"],
  ["walnut", true, 390, "walnut-metal"],
  ["dark", false, 390, "dark-flat"],
  ["light", false, 390, "light-flat"],
  ["dark", true, 360, "dark-metal-360"],
];
for (const [theme, metal, width, tag] of SETS) for (const t of TABS) await bar(theme, metal, width, t, `${tag}-${t.toLowerCase()}`);
for (const t of ALL) await bar(t, true, 390, TABS[ALL.indexOf(t) % 4], `all-${t}`);
await browser.close();
if (errors.length) {
  console.log("Problems:\n" + errors.join("\n"));
  process.exit(1);
}
console.log("Tabs: 62 px bar, ≥ 44 px targets, icons aria-hidden, aria-current once, all themes; no console errors, no overflow.");
