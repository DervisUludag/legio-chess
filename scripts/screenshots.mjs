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
  await page.getByRole("button", { name: "Menu" }).click();
  await page.waitForTimeout(400);
  await shot("10c-drawer-home");
  await page.keyboard.press("Escape");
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
  await page.getByRole("button", { name: "Show the final result" }).click();
  await page.waitForSelector(".big-score", { timeout: 300000 });
  await page.evaluate(() => window.scrollTo(0, 0));
  await shot("03-result");
  await page.getByText("Review the games ▾").click();
  await page.locator(".graph-block").scrollIntoViewIfNeeded();
  await page.evaluate(() => window.scrollBy(0, 120));
  await shot("03b-result-graph");

  // 4. Share card from the result
  await page.getByRole("button", { name: "Share this battle" }).click();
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
  await page.getByRole("button", { name: "Show a hint" }).click();
  await page.waitForSelector("text=Hint: move the highlighted piece", { timeout: 10000 });
  await page.evaluate(() => window.scrollTo(0, 0));
  await shot("05-play-vs-engine");
  await page.getByRole("button", { name: "More: moves, draw, resign" }).click();
  await page.waitForTimeout(400);
  await shot("05c-play-more");

  // 5b. Play a friend on the same device (pass & play)
  await page.goto(`${BASE}/?view=play`);
  await shot("05a-play-setup");
  await page.locator("details.sheet > summary").first().click();
  await page.getByRole("radio", { name: /same device/ }).click();
  await shot("05e-friend-setup-flip-off");
  await page.getByRole("button", { name: /^Start/ }).click();
  await sq("e2").click();
  await sq("e4").click();
  await page.waitForTimeout(300);
  await shot("05b-play-friend");
  await page.getByRole("button", { name: "More: moves, draw, resign" }).click();
  await page.getByRole("button", { name: /Offer a draw/ }).click();
  await page.waitForSelector(".offer");
  await page.evaluate(() => window.scrollTo(0, 0));
  await shot("05d-friend-draw-offer");
  await page.getByRole("radio", { name: "Stockfish" }).click().catch(() => undefined);

  // 5c. Battle setup (board first, engine strength vs watch speed) and the engine info panel
  // (the editor's "More games…" became the fight-settings row; the battle screen's setup is ?view=sim)
  await page.goto(`${BASE}/?battle=queen-vs-3-minors&view=sim`);
  await page.waitForSelector(".sheet > summary");
  await shot("03c-battle-setup");
  await page.getByText("Options ▾").first().click();
  await page.waitForSelector(".sim-settings");
  await shot("03d-battle-options");
  await page.getByRole("button", { name: /How Stockfish thinks/ }).first().click();
  await page.waitForSelector(".info");
  await shot("08-engine-info");

  // 6. Learn: Signifer's March (fresh), stop I with the knight solved, then a map with progress
  await page.goto(`${BASE}/`);
  await page.evaluate(() => ["legio.stitches", "legio.puzzles", "legio.xp", "legio.xpLog", "legio.lamps"].forEach((k) => localStorage.removeItem(k)));
  await page.getByRole("button", { name: "Learn", exact: true }).click();
  await page.waitForSelector(".march__art");
  await page.waitForFunction(() => [...document.querySelectorAll(".march img")].every((i) => i.complete));
  await page.waitForTimeout(900);
  await shot("06-learn-map");
  await page.getByRole("button", { name: /Start · The March/ }).click();
  for (const t of ["b3", "b5", "c2", "c6", "e2", "e6", "f3", "f5"]) await sq(t).click();
  await page.waitForSelector(".verdict");
  await page.evaluate(() => window.scrollTo(0, 0));
  await shot("06a-learn-stop-march");
  await page.evaluate(() => {
    localStorage.setItem("legio.stitches", JSON.stringify({ moves: ["N", "R", "B", "Q", "K"], castling: ["short", "long", "blocked"], notation: ["squares", "moves"], values: ["q-vs-3"] }));
  });
  await page.getByRole("button", { name: "Back to the map" }).click();
  await page.getByRole("button", { name: "Play", exact: true }).click();
  await page.getByRole("button", { name: "Learn", exact: true }).click();
  await page.waitForFunction(() => [...document.querySelectorAll(".march img")].every((i) => i.complete));
  await page.waitForTimeout(900);
  await shot("06b-learn-map-progress");
  await page.getByRole("button", { name: /Continue · The Pay/ }).click();
  await page.getByRole("button", { name: "White", exact: true }).nth(1).click();
  await page.waitForTimeout(200);
  await shot("06c-learn-stop-pay");

  // 6e. Seven Lamps: three days lit, then today's puzzle solved with no hint (XP 95 → 115: rank up)
  const WEEK = { 1: "b5c7", 2: "e3e4", 3: "c1b2", 4: "h1e1", 5: "e4d5", 6: "d1d8", 0: "a1a8" };
  await page.evaluate(() => {
    const d = (n) => { const t = new Date(); t.setDate(t.getDate() - n); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`; };
    localStorage.setItem("legio.lamps", JSON.stringify({ days: { [d(3)]: "gold", [d(2)]: "bronze", [d(1)]: "gold" }, best: 0, extras: [] }));
    localStorage.setItem("legio.xp", "95");
  });
  await page.goto(`${BASE}/`);
  await shot("01d-home-lamp-card");
  await page.locator(".lamp-card").click();
  await page.waitForSelector(".lamps__shelf");
  await page.waitForTimeout(300);
  await shot("11-seven-lamps");
  const sol = WEEK[new Date().getDay()];
  await page.locator(".daily").scrollIntoViewIfNeeded();
  await page.locator(`.daily button.sq[aria-label^="${sol.slice(0, 2)}"]`).click();
  await page.locator(`.daily button.sq[aria-label^="${sol.slice(2, 4)}"]`).click();
  await page.waitForSelector("dialog.rankup[open]", { timeout: 5000 });
  await page.waitForTimeout(800);
  await shot("12-rank-up");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(300);
  await shot("11b-seven-lamps-lit");
  await page.locator(".rank-btn").click();
  await page.waitForSelector(".rank-sheet");
  await shot("13-rank-sheet");
  await page.getByRole("button", { name: "Close" }).click();
  // The drawer from the Puzzles screen: tab destinations on top, then March and Puzzles
  await page.getByRole("button", { name: "Menu" }).click();
  await page.waitForTimeout(400);
  await shot("10b-drawer-from-puzzles");
  await page.locator(".drawer__tab", { hasText: "Learn" }).click();
  await page.waitForSelector(".march__art");
  await page.waitForTimeout(900);
  await shot("06d-learn-from-drawer");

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
  await page.locator("#settings-backup").scrollIntoViewIfNeeded();
  await page.getByRole("button", { name: "Make a backup code" }).click();
  await page.waitForSelector("textarea.code[readonly]");
  await page.evaluate(() => window.scrollBy(0, -60));
  await shot("07b-settings-backup");
  await ctx.close();
}

await browser.close();
console.log(errors.length ? `console errors:\n${errors.join("\n")}` : "no console errors");
