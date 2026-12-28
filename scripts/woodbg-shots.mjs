// Wood background option (Astra concept A): Settings › Theme › Wood background, only while a wood theme is active,
// off by default, the image fetched only when on. For each wood: Home, Battle, Play, Learn and Settings at 390
// (and 360 for Legion wood), on vs off.   BASE=http://localhost:4173 OUT=… node scripts/woodbg-shots.mjs
import { mkdirSync } from "node:fs";
import { chromium } from "playwright-core";

const BASE = process.env.BASE ?? "http://localhost:4173";
const OUT = process.env.OUT ?? new URL("../screenshots/woodbg/", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: true });
const errors = [];
const expect = (c, m) => c || errors.push(m);
const SCREENS = [["home", "/"], ["battle", "/?view=build"], ["play", "/?view=play"], ["learn", "/?view=learn"], ["settings", "/?view=about"]];

async function open(theme, width, woodbg) {
  const ctx = await browser.newContext({ viewport: { width, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await ctx.route((u) => /(^|\.)(googleapis|firebaseapp)\.com$/.test(u.hostname), (r) => r.abort());
  await ctx.addInitScript(([t, on]) => {
    if (sessionStorage.getItem("seeded")) return;
    sessionStorage.setItem("seeded", "1");
    localStorage.setItem("legio.theme", t);
    localStorage.setItem("legio.iconTip", "1");
    if (on !== null) localStorage.setItem("legio.woodbg", on ? "1" : "0");
  }, [theme, woodbg]);
  const page = await ctx.newPage();
  const fetched = [];
  page.on("request", (r) => /\/wood\/[^/]+\/bg\.webp/.test(r.url()) && fetched.push(new URL(r.url()).pathname));
  page.on("pageerror", (e) => errors.push(`${theme}: ${e.message}`));
  return { ctx, page, fetched };
}
const toggle = (p) => p.getByRole("switch", { name: /Wood background/ });

// 1. Dark: no toggle, no image
{
  const { ctx, page, fetched } = await open("dark", 390, true);
  await page.goto(`${BASE}/?view=about`);
  await page.waitForSelector(".tcard");
  expect(!(await toggle(page).count()), "dark: the Wood background toggle shows on a colour theme");
  expect(!(await page.evaluate(() => "woodbg" in document.documentElement.dataset)), "dark: data-woodbg set on a colour theme");
  expect(!fetched.length, `dark: fetched ${fetched}`);
  await ctx.close();
}
// 2. Walnut, default: toggle present and off, no image fetched; on → fetched, attribute; back to Dark → removed
{
  const { ctx, page, fetched } = await open("walnut", 390, null);
  await page.goto(`${BASE}/?view=about`);
  await page.waitForSelector(".tcard");
  expect((await toggle(page).count()) === 1, "walnut: no Wood background toggle");
  expect((await toggle(page).getAttribute("aria-checked")) === "false", "walnut: the toggle is not off by default");
  await page.waitForTimeout(500);
  expect(!fetched.length, `walnut off: the image was fetched (${fetched})`);
  await toggle(page).scrollIntoViewIfNeeded();
  await page.screenshot({ path: `${OUT}settings-toggle-off.png` });
  await toggle(page).click();
  await page.waitForTimeout(600);
  expect(fetched.includes("/wood/walnut/bg.webp"), `walnut on: image not fetched (${fetched})`);
  expect(await page.evaluate(() => "woodbg" in document.documentElement.dataset), "walnut on: no data-woodbg");
  await page.screenshot({ path: `${OUT}settings-toggle-on.png` });
  await page.getByRole("radio", { name: /^Dark:/ }).click();
  expect(!(await page.evaluate(() => "woodbg" in document.documentElement.dataset)), "dark after walnut: data-woodbg still set");
  expect(!(await toggle(page).count()), "dark after walnut: toggle still shown");
  await ctx.close();
}
// 3. screens with the option on (and off, for comparison) in every wood
for (const [wood, widths] of [["legionwood", [390, 360]], ["walnut", [390]], ["ebony", [390]], ["greenwood", [390]]])
  for (const width of widths)
    for (const on of [true, false]) {
      const { ctx, page, fetched } = await open(wood, width, on);
      for (const [n, u] of SCREENS) {
        await page.goto(`${BASE}${u}`);
        await page.waitForTimeout(900);
        const w = await page.evaluate(() => document.documentElement.scrollWidth);
        expect(w <= width, `${wood} ${width} ${n}: page ${w} px wide`);
        await page.screenshot({ path: `${OUT}${wood}-${width}-${n}-${on ? "on" : "off"}.png` });
      }
      if (on) expect(fetched.includes(`/wood/${wood}/bg.webp`) && fetched.every((f) => f === `/wood/${wood}/bg.webp`), `${wood}: fetched ${fetched}`);
      else expect(!fetched.length, `${wood} off: fetched ${fetched}`);
      await ctx.close();
    }
await browser.close();
if (errors.length) {
  console.log("Problems:\n" + errors.join("\n"));
  process.exit(1);
}
console.log("Wood background: toggle only on wood themes, off by default, image fetched only when on, no overflow; screens written.");
