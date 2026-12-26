// Phone-size screenshots of the main screens in every theme, and an end-to-end smoke test of
// the engine flows. Needs a running preview server: npm run build && npm run preview -- --port 4173
// Uses the locally installed Google Chrome through playwright-core. Output: screenshots/<theme>/*.png
// THEMES=dark,light to limit the run; "dark-flat" turns the metallic finish off.
import { mkdirSync } from "node:fs";
import { chromium } from "playwright-core";

const BASE = process.env.BASE ?? "http://localhost:4173";
// Metallic is on by default; "<theme>-flat" turns it off (e.g. "dark-flat").
const THEMES = (process.env.THEMES ?? "dark,steel,neon,emerald,light,ice,blossom,mint,lilac").split(",");
const browser = await chromium.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: true });
const errors = [];

for (const theme of THEMES) {
  const OUT = new URL(`../screenshots/${theme}/`, import.meta.url).pathname;
  mkdirSync(OUT, { recursive: true });
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await ctx.addInitScript((spec) => {
    const [t, m] = spec.split("-");
    localStorage.setItem("legio.theme", t);
    if (m === "flat") localStorage.setItem(`legio.metal.${t}`, "0");
  }, theme);
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(`${theme}: ${e.message}`));
  page.on("console", (m) => m.type() === "error" && errors.push(`${theme}: ${m.text()}`));
  const shot = (name) => page.screenshot({ path: `${OUT}${name}.png` });
  const sq = (s) => page.locator(`button.sq[aria-label^="${s}"]`).first();
  const fonts = () => page.evaluate(() => document.fonts.ready);

  // 1. Home
  await page.goto(`${BASE}/`);
  await page.waitForSelector(".masthead");
  await fonts();
  await shot("01-home");
  await page.locator(".watchlist").scrollIntoViewIfNeeded();
  await shot("01c-home-watchlist");
  // 1b. The same Home with the earlier banner mark (header-mark option B), then back to Scutum
  await page.goto(`${BASE}/?logo=banner`);
  await page.waitForSelector(".masthead");
  await fonts();
  await shot("01b-home-banner-mark");
  await page.goto(`${BASE}/?logo=scutum`);
  await page.waitForSelector(".masthead");

  // 2. Army editor with a preset from the videos, the queen selected
  await page.goto(`${BASE}/?battle=queen-vs-3-minors`);
  await page.waitForSelector(".tray");
  await fonts();
  await sq("d1").click();
  await shot("02-army-editor");

  // 3. Result: the featured battle with one tap (2 fast games)
  await page.goto(`${BASE}/`);
  await page.getByRole("button", { name: /Watch the fight/ }).click();
  await page.waitForSelector(".status", { timeout: 20000 });
  await page.waitForTimeout(2500);
  await shot("03a-simulation-live");
  await page.getByRole("button", { name: "Show the result" }).click();
  await page.waitForSelector(".big-score", { timeout: 300000 });
  await page.evaluate(() => window.scrollTo(0, 0));
  await shot("03-result");
  await page.getByText("Review the games ▾").click();
  await page.locator(".graph-block").scrollIntoViewIfNeeded();
  await page.evaluate(() => window.scrollBy(0, 120));
  await shot("03b-result-graph");

  // 4. Share card from the result
  await page.getByRole("button", { name: "Share", exact: true }).click();
  await page.waitForSelector(".card-preview", { timeout: 20000 });
  await page.waitForTimeout(500);
  await shot("04-share-card");
  await page.getByRole("button", { name: "Close" }).click();

  // 5. Play normal chess vs Stockfish
  await page.goto(`${BASE}/?view=play`);
  await page.getByRole("button", { name: /Start the game/ }).click();
  await sq("e2").click();
  await sq("e4").click();
  await page.waitForFunction(() => document.querySelector(".moves li")?.textContent?.trim().split(/\s+/).length === 2, null, { timeout: 30000 });
  await page.getByRole("button", { name: "Hint" }).click();
  await page.waitForSelector("text=Hint: move the highlighted piece", { timeout: 10000 });
  await page.evaluate(() => window.scrollTo(0, 0));
  await shot("05-play-vs-engine");
  await page.getByRole("button", { name: "More", exact: true }).click();
  await page.waitForTimeout(400);
  await shot("05c-play-more");

  // 5b. Play a friend on the same device (pass & play)
  await page.goto(`${BASE}/?view=play`);
  await shot("05a-play-setup");
  await page.locator("details.sheet > summary").first().click();
  await page.getByRole("radio", { name: /A friend/ }).click();
  await page.getByRole("button", { name: /^Start/ }).click();
  await sq("e2").click();
  await sq("e4").click();
  await page.waitForTimeout(300);
  await shot("05b-play-friend");
  await page.getByRole("button", { name: "More", exact: true }).click();
  await page.getByRole("button", { name: /Offer a draw/ }).click();
  await page.waitForSelector(".offer");
  await page.evaluate(() => window.scrollTo(0, 0));
  await shot("05d-friend-draw-offer");
  await page.getByRole("radio", { name: "Stockfish" }).click().catch(() => undefined);

  // 5c. Battle setup (board first, engine strength vs watch speed) and the engine info panel
  await page.goto(`${BASE}/?battle=queen-vs-3-minors`);
  await page.waitForSelector(".tray");
  await page.getByRole("button", { name: "More games…" }).click();
  await page.waitForSelector(".sheet > summary");
  await shot("03c-battle-setup");
  await page.getByText("Options ▾").first().click();
  await page.waitForSelector(".sim-settings");
  await shot("03d-battle-options");
  await page.getByRole("button", { name: /How Stockfish thinks/ }).first().click();
  await page.waitForSelector(".info");
  await shot("08-engine-info");

  // 6. Learn: tactics puzzle
  await page.goto(`${BASE}/`);
  await page.getByRole("button", { name: /Learn/ }).first().click();
  await page.getByRole("button", { name: /Tactics/ }).click();
  await sq("b5").click();
  await sq("c7").click();
  await page.waitForSelector(".verdict--ok", { timeout: 5000 });
  await shot("06-learn-tactics");

  // 6b. Learn list with the lesson badges (one puzzle solved above → tactics in progress)
  await page.getByRole("button", { name: "← All lessons" }).click();
  await page.waitForSelector(".badge-list");
  await shot("06b-learn-badges");

  // 6c. One tap from a short's link: the fight starts by itself
  await page.goto(`${BASE}/?battle=queen-vs-2-rooks&watch=1`);
  await page.waitForSelector(".playback", { timeout: 20000 });
  await page.waitForTimeout(2500);
  await shot("09-short-link-one-tap");

  // 6d. Side drawer
  await page.goto(`${BASE}/`);
  await page.getByRole("button", { name: "Menu" }).click();
  await page.waitForTimeout(400);
  await shot("10-drawer");

  // 7. Settings with the theme picker
  await page.goto(`${BASE}/?view=about`);
  await page.waitForSelector(".themes");
  await shot("07-settings");
  await ctx.close();
}

await browser.close();
console.log(errors.length ? `console errors:\n${errors.join("\n")}` : "no console errors");
