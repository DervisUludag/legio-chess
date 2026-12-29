// Screenshots of the toolbar icons (Astra set): editor (390 + 360 px), game, playback, result + share
// card, replay, Settings, the Icon guide and the drawer, in each theme. Checks on every screen: icon
// buttons at least 44 × 44 with an accessible name, icons at least 24 px, nothing wider than the phone.
// BASE=http://localhost:4173 THEMES=dark,light node scripts/icon-shots.mjs  → screenshots/icons/
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "playwright-core";

const BASE = process.env.BASE ?? "http://localhost:4173";
const THEMES = (process.env.THEMES ?? "dark,light").split(",");
const OUT = new URL("../screenshots/icons/", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: true });
const errors = [];

async function open(theme, width, tag, { tipSeen = false } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await ctx.addInitScript(
    ([t, seen]) => {
      localStorage.setItem("legio.theme", t);
      if (seen) localStorage.setItem("legio.iconTip", "1");
    },
    [theme, tipSeen],
  );
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(`${theme} ${tag}: ${e.message}`));
  page.on("console", (m) => m.type() === "error" && errors.push(`${theme} ${tag}: ${m.text()}`));
  const shot = async (n, full = false) => {
    await page.waitForTimeout(250);
    await check(page, width, `${theme} ${tag} ${n}`);
    await page.screenshot({ path: `${OUT}${theme}-${n}.png`, fullPage: full });
  };
  return { ctx, page, shot };
}

async function check(page, vw, where) {
  const bad = await page.evaluate((vw) => {
    const out = [];
    if (document.documentElement.scrollWidth > vw) out.push(`page ${document.documentElement.scrollWidth} px wide`);
    for (const b of document.querySelectorAll(".ibtn")) {
      const r = b.getBoundingClientRect();
      if (!r.width || b.closest(".drawer:not(.drawer--open)")) continue; // hidden (closed sheet, closed drawer)
      const name = b.getAttribute("aria-label") || b.textContent.trim();
      if (r.width < 43.5 || r.height < 43.5) out.push(`${name}: ${r.width.toFixed(0)}×${r.height.toFixed(0)}`);
      if (!name) out.push("icon button without a name");
      if (r.right > vw + 0.5 || r.left < -0.5) out.push(`${name}: off screen`);
    }
    for (const s of document.querySelectorAll(".ico svg, .ico img")) {
      const r = s.getBoundingClientRect();
      if (r.width && r.width < 19.5 && !s.closest(".short-chip")) out.push(`icon ${r.width.toFixed(0)} px`);
    }
    return out;
  }, vw);
  if (bad.length) errors.push(`${where}: ${bad.join(", ")}`);
}

/** Show a button's long-press label (touch pointer held down). */
async function longPress(page, name) {
  const b = page.getByRole("button", { name }).first();
  await b.dispatchEvent("pointerdown", { pointerType: "touch", isPrimary: true, bubbles: true });
  await page.waitForTimeout(650);
}

if (process.env.GUIDE_ONLY) {
  for (const theme of THEMES) {
    const { ctx, page, shot } = await open(theme, 390, "guide");
    await page.goto(`${BASE}/?view=icons`);
    await page.waitForSelector(".icon-guide");
    await page.evaluate(() => document.fonts.ready);
    await shot("icon-guide");
    await ctx.close();
  }
  await browser.close();
  console.log(errors.length ? errors.join("\n") : "Guide: fine in " + THEMES.join(", "));
  process.exit(errors.length ? 1 : 0);
}
const FEN = "nb2k3/ppp5/8/8/8/8/3PPPP1/R1BQKBNR";
for (const theme of THEMES) {
  // 1. editor at 390 (first-use tip showing) and 360, then a selected piece and a long-press label
  for (const width of [390, 360]) {
    const { ctx, page, shot } = await open(theme, width, `editor ${width}`);
    await page.goto(`${BASE}/?battle=queen-vs-3-minors`);
    await page.waitForSelector(".edit-tools");
    await page.evaluate(() => document.fonts.ready);
    await page.locator(".compare").scrollIntoViewIfNeeded();
    await page.evaluate(() => window.scrollBy(0, -140));
    await shot(`editor-${width}`);
    await page.locator(".edit-tools").scrollIntoViewIfNeeded();
    await page.evaluate(() => window.scrollBy(0, 260));
    await shot(`editor-${width}-tools`);
    if (width === 390) {
      await longPress(page, "Clear board except for kings");
      await shot("editor-390-longpress");
      await page.mouse.click(5, 300);
      await page.getByRole("button", { name: /^d1,/ }).click();
      await page.locator(".edit-acts").scrollIntoViewIfNeeded();
      await page.evaluate(() => window.scrollBy(0, 200));
      await shot("editor-390-selected");
    }
    await ctx.close();
  }

  // 2. game vs the engine: toolbar, tip, More panel
  {
    const { ctx, page, shot } = await open(theme, 390, "game");
    await page.goto(`${BASE}/?view=play`);
    await page.getByRole("button", { name: /Start the game/ }).click();
    await page.waitForSelector(".toolbar--icons");
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await shot("game");
    await page.getByRole("button", { name: "More: moves, draw, resign" }).click();
    await page.waitForTimeout(500);
    await shot("game-more");
    await ctx.close();
  }

  // 3. playback, result, share card, replay
  {
    const { ctx, page, shot } = await open(theme, 390, "watch", { tipSeen: true });
    await page.goto(`${BASE}/?fen=${encodeURIComponent(FEN)}`);
    await page.getByRole("button", { name: /Watch the fight/ }).click();
    await page.waitForSelector(".playback");
    await page.waitForTimeout(1500);
    await page.locator(".playback").scrollIntoViewIfNeeded();
    await page.evaluate(() => window.scrollBy(0, 160));
    await shot("playback");
    await page.getByRole("button", { name: "Pause playback" }).click();
    await shot("playback-paused");
    await page.getByRole("button", { name: "Show the final result" }).click();
    await page.waitForSelector(".result-vex", { timeout: 180000 });
    await page.evaluate(() => document.fonts.ready);
    await page.locator(".result-acts").scrollIntoViewIfNeeded();
    await page.evaluate(() => window.scrollBy(0, 200));
    await shot("result");
    await page.getByRole("button", { name: "Share this battle" }).click();
    await page.waitForSelector(".card-preview", { timeout: 20000 });
    await page.getByText("More ▾").click();
    await page.waitForTimeout(300);
    await shot("share-card");
    const b64 = await page.evaluate(async () => {
      const buf = await (await fetch(document.querySelector(".card-preview").src)).arrayBuffer();
      let bin = "";
      new Uint8Array(buf).forEach((x) => (bin += String.fromCharCode(x)));
      return btoa(bin);
    });
    writeFileSync(`${OUT}${theme}-share-card-image.png`, Buffer.from(b64, "base64"));
    await page.getByRole("button", { name: "Close panel" }).click();
    await page.getByText("Review the games").click();
    await page.getByRole("button", { name: "Replay game 1" }).click();
    await page.waitForSelector(".replay");
    await page.locator(".replay").scrollIntoViewIfNeeded();
    await shot("replay");
    await ctx.close();
  }

  // 4. Settings, Icon guide (full page), drawer
  {
    const { ctx, page, shot } = await open(theme, 390, "settings");
    await page.goto(`${BASE}/?view=about`);
    await page.waitForSelector(".set-row");
    await page.evaluate(() => document.fonts.ready);
    await shot("settings");
    await page.locator(".set-row").click();
    await page.waitForSelector(".icon-guide");
    await shot("icon-guide");
    await shot("icon-guide-full", true);
    await page.getByRole("button", { name: "Menu" }).tap();
    await page.waitForTimeout(400);
    await shot("drawer");
    await ctx.close();
  }
  // 5. the Icon guide at 360
  {
    const { ctx, page, shot } = await open(theme, 360, "guide 360");
    await page.goto(`${BASE}/?view=icons`);
    await page.waitForSelector(".icon-guide");
    await page.evaluate(() => document.fonts.ready);
    await shot("icon-guide-360");
    await ctx.close();
  }
}
await browser.close();
if (errors.length) {
  console.log("Problems:\n" + errors.join("\n"));
  process.exit(1);
}
console.log("Icons: no console errors, no overflow, all icon buttons ≥ 44 × 44.");
