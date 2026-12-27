// Screenshots of the "Vexilla" banners: Home's Today's battle for several presets (the clock is set so
// each preset is the daily one), picked and unpicked, in each theme; then the army editor.
// BASE=http://localhost:5173 THEMES=dark,light node scripts/banner-shots.mjs  → screenshots/banners/
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "playwright-core";

const BASE = process.env.BASE ?? "http://localhost:4173";
const THEMES = (process.env.THEMES ?? "dark,light").split(",");
const OUT = new URL("../screenshots/banners/", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
// PRESETS order in src/lib/battles.ts; the daily one is PRESETS[day % 8]
const SLUGS = ["queen-vs-3-minors", "queen-vs-2-rooks", "8-pawns-vs-queen", "8-queens", "3-queens-vs-16-pieces", "5-knights-vs-5-bishops", "queen-vs-knight-bishop-3-pawns", "every-pawn-a-queen"];
const SHOW = (process.env.SLUGS ?? "5-knights-vs-5-bishops,queen-vs-3-minors,queen-vs-2-rooks,8-queens,3-queens-vs-16-pieces,queen-vs-knight-bishop-3-pawns").split(",");
const browser = await chromium.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: true });
const errors = [];

for (const theme of THEMES) {
  for (const slug of SHOW) {
    const idx = SLUGS.indexOf(slug);
    const day = 20800 + ((idx - (20800 % 8) + 8) % 8);
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    await ctx.clock.setFixedTime(new Date(day * 86400000 + 12 * 3600000));
    await ctx.addInitScript((t) => localStorage.setItem("legio.theme", t), theme);
    const page = await ctx.newPage();
    page.on("pageerror", (e) => errors.push(`${theme} ${slug}: ${e.message}`));
    page.on("console", (m) => m.type() === "error" && errors.push(`${theme} ${slug}: ${m.text()}`));
    await page.goto(`${BASE}/`);
    await page.waitForSelector(".duel--vex");
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(400);
    const duel = page.locator(".featured");
    await duel.scrollIntoViewIfNeeded();
    await page.screenshot({ path: `${OUT}${theme}-${slug}.png` });
    // pick the right-hand army
    await page.locator(".vex-btn").nth(1).click();
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${OUT}${theme}-${slug}-picked.png` });
    await ctx.close();
  }
}
// Home header on a narrow phone (360 px) and a 390 px one
for (const theme of THEMES)
  for (const width of [360, 390]) {
    const ctx = await browser.newContext({ viewport: { width, height: 800 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    await ctx.addInitScript((t) => localStorage.setItem("legio.theme", t), theme);
    const page = await ctx.newPage();
    page.on("console", (m) => m.type() === "error" && errors.push(`${theme} home ${width}: ${m.text()}`));
    await page.goto(`${BASE}/`);
    await page.waitForSelector(".masthead--row");
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(400);
    const clash = await page.evaluate((vw) => {
      const r = (s) => document.querySelector(s).getBoundingClientRect();
      const menu = r(".menu-btn"), title = r(".masthead__title"), coin = r(".rank-btn"), logo = r(".masthead .scutum, .masthead .logo");
      const words = [...document.querySelectorAll(".masthead__title span")].map((e) => e.getBoundingClientRect());
      const out = [];
      if (words.some((w) => w.right > coin.left - 2)) out.push("wordmark runs into the rank coin");
      if (title.left < menu.right) out.push("wordmark under the menu button");
      if (coin.right > logo.left + 1) out.push("coin overlaps the logo");
      if (logo.right > vw) out.push("logo off screen");
      if (words.length !== 2 || words[0].top === words[1].top) out.push("wordmark not stacked");
      if (document.documentElement.scrollWidth > vw) out.push("page wider than the screen");
      return out;
    }, width);
    if (clash.length) errors.push(`${theme} home ${width}: ${clash.join(", ")}`);
    await page.screenshot({ path: `${OUT}${theme}-home-header-${width}.png` });
    await ctx.close();
  }

// Every screen's header at 360 and 390 px: [☰] title … [coin] [logo], no overlap, nothing off screen
const SCREENS = [
  ["battle-setup", "/?battle=queen-vs-knight-bishop-3-pawns&view=sim"],
  ["edit", "/?battle=queen-vs-knight-bishop-3-pawns"],
  ["play", "/?view=play"],
  ["settings", "/?view=about"],
  ["learn", "tab:Learn"],
  ["puzzles", "drawer:Puzzles"],
  ["drawer", "drawer"],
];
for (const theme of THEMES)
  for (const width of [360, 390])
    for (const [name, where] of SCREENS) {
      const ctx = await browser.newContext({ viewport: { width, height: 800 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
      await ctx.addInitScript((t) => localStorage.setItem("legio.theme", t), theme);
      const page = await ctx.newPage();
      page.on("console", (m) => m.type() === "error" && errors.push(`${theme} ${name} ${width}: ${m.text()}`));
      await page.goto(`${BASE}${where.startsWith("/") ? where : "/"}`);
      await page.waitForSelector(".tabbar");
      if (where.startsWith("tab:")) await page.locator(".tabbar__item", { hasText: where.slice(4) }).click();
      if (where.startsWith("drawer")) {
        await page.getByRole("button", { name: "Menu" }).click();
        await page.waitForTimeout(400);
        if (where.includes(":")) {
          await page.locator(".drawer__panel button, .drawer__panel a", { hasText: where.split(":")[1] }).first().click();
          await page.waitForTimeout(400);
        }
      }
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(500);
      const issues = await page.evaluate(([drawer, vw]) => {
        const head = document.querySelector(drawer ? ".drawer__head" : ".screen-head");
        if (!head) return ["no header"];
        const out = [];
        const kids = [...head.children].filter((e) => e.getBoundingClientRect().width > 0);
        for (let i = 1; i < kids.length; i++) {
          const a = kids[i - 1].getBoundingClientRect(), b = kids[i].getBoundingClientRect();
          if (a.right > b.left + 0.5) out.push(`${kids[i - 1].className || kids[i - 1].tagName} overlaps ${kids[i].className || kids[i].tagName}`);
        }
        const last = kids[kids.length - 1].getBoundingClientRect();
        if (last.right > vw) out.push("header end off screen");
        const title = head.querySelector(".screen-title, .screen-sub");
        if (title && title.getBoundingClientRect().width < 60) out.push("title squeezed");
        const end = head.querySelector(".screen-head__end, .scutum, .logo");
        if (!drawer && !head.querySelector(".screen-head__end .rank-btn")) out.push("no rank coin in the header");
        if (!drawer) {
          const menu = document.querySelector(".menu-btn").getBoundingClientRect();
          if (kids[0].getBoundingClientRect().left < menu.right - 0.5) out.push("title under the menu button");
        }
        if (document.querySelectorAll(".rank-btn").length !== (drawer ? 1 : 1)) out.push(`${document.querySelectorAll(".rank-btn").length} rank coins`);
        if (document.documentElement.scrollWidth > vw) out.push("page wider than the screen");
        return end ? out : [...out, "no logo"];
      }, [name === "drawer", width]);
      if (issues.length) errors.push(`${theme} ${name} ${width}: ${issues.join(", ")}`);
      await page.screenshot({ path: `${OUT}${theme}-head-${name}-${width}.png`, clip: { x: 0, y: 0, width, height: 140 } });
      await ctx.close();
    }

// The army editor: preset, Clear, building two custom armies with the steppers
for (const theme of THEMES) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await ctx.addInitScript((t) => localStorage.setItem("legio.theme", t), theme);
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(`${theme} editor: ${e.message}`));
  page.on("console", (m) => m.type() === "error" && errors.push(`${theme} editor: ${m.text()}`));
  const shot = (n) => page.screenshot({ path: `${OUT}${theme}-edit-${n}.png` });
  await page.goto(`${BASE}/?battle=queen-vs-3-minors`);
  await page.waitForSelector(".duel--edit");
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(400);
  await shot("1-preset");
  await page.getByRole("button", { name: "Clear board except for kings" }).click();
  await page.waitForTimeout(300);
  await shot("2-cleared");
  const plus = async (who, piece, n) => {
    for (let i = 0; i < n; i++) await page.getByRole("button", { name: `One more ${piece} for ${who}` }).click();
  };
  await plus("White", "queen", 1);
  await plus("White", "rook", 2);
  await plus("White", "bishop", 1);
  await plus("White", "knight", 2);
  await plus("White", "pawn", 8);
  await plus("Black", "knight", 3);
  await plus("Black", "pawn", 2);
  await page.waitForTimeout(300);
  await page.evaluate(() => window.scrollTo(0, 0));
  await shot("3-steppers");
  await page.getByRole("button", { name: "One pawn fewer for White" }).click();
  await plus("Black", "queen", 1);
  await page.evaluate(() => window.scrollTo(0, 560));
  await page.waitForTimeout(300);
  await shot("4-board");
  // the Home banners for a custom army: share link → not needed; the editor banners are the same component
  await ctx.close();
}
// Results: A wins, B wins, a draw (insufficient material); then the share card of each
const RESULTS = {
  "a-wins": "nb2k3/ppp5/8/8/8/8/3PPPP1/R1BQKBNR",
  "b-wins": "r1bqkbnr/3pppp1/8/8/8/8/PPP5/NB2K3",
  draw: "5bk1/8/8/8/8/8/8/2B1K3",
};
for (const theme of THEMES) {
  for (const [name, fenStr] of Object.entries(RESULTS)) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    await ctx.addInitScript((t) => localStorage.setItem("legio.theme", t), theme);
    const page = await ctx.newPage();
    page.on("pageerror", (e) => errors.push(`${theme} result ${name}: ${e.message}`));
    page.on("console", (m) => m.type() === "error" && errors.push(`${theme} result ${name}: ${m.text()}`));
    await page.goto(`${BASE}/?fen=${encodeURIComponent(fenStr)}`);
    await page.getByRole("button", { name: /Watch the fight/ }).click();
    const show = page.getByRole("button", { name: "Show the final result" });
    await show.click({ timeout: 20000 }).catch(() => undefined);
    await page.waitForSelector(".result-vex", { timeout: 180000 });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(700);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: `${OUT}${theme}-result-${name}.png` });
    if (name !== "draw") {
      await page.getByText("Review the games").click();
      await page.waitForTimeout(400);
      await page.locator(".graph-block").scrollIntoViewIfNeeded();
      await page.screenshot({ path: `${OUT}${theme}-result-${name}-review.png` });
      await page.getByRole("button", { name: "Replay game 1" }).first().click();
      await page.waitForSelector(".replay");
      await page.locator(".san").scrollIntoViewIfNeeded();
      await page.screenshot({ path: `${OUT}${theme}-result-${name}-replay.png` });
      await page.getByRole("button", { name: "Close the replay" }).click();
      await page.evaluate(() => window.scrollTo(0, 0));
    }
    await page.getByRole("button", { name: "Share this battle" }).first().click();
    await page.waitForSelector(".card-preview", { timeout: 20000 });
    const b64 = await page.evaluate(async () => {
      const src = document.querySelector(".card-preview").src;
      const buf = await (await fetch(src)).arrayBuffer();
      let bin = "";
      new Uint8Array(buf).forEach((x) => (bin += String.fromCharCode(x)));
      return btoa(bin);
    });
    writeFileSync(`${OUT}${theme}-card-${name}.png`, Buffer.from(b64, "base64"));
    await ctx.close();
  }
}
await browser.close();
if (errors.length) {
  console.log("Console errors:\n" + errors.join("\n"));
  process.exit(1);
}
console.log("Banners: no console errors.");
