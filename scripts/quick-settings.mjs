// Settings in the open (Derviş, 27 Dec 2026). Battle: the quick bar (games · strength · watch speed) in one row
// at 360 and 390, each chip's popover, a choice saves and closes; the result screen uses the same bar. Play: the
// setup shows every choice inline, Start is visible without scrolling at 390×844, the level list folds into one
// row (Change › opens it, a pick closes it). ☰ never covers the board when scrolled. Dark and Legion wood (+ wood
// background).   BASE=http://localhost:4173 OUT=… node scripts/quick-settings.mjs
import { mkdirSync } from "node:fs";
import { chromium } from "playwright-core";

const BASE = process.env.BASE ?? "http://localhost:4173";
const OUT = process.env.OUT ?? new URL("../screenshots/quick-settings/", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: true });
const errors = [];
const report = [];
const expect = (c, m) => c || errors.push(m);

async function open(w, h, seed) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await ctx.route((u) => /(^|\.)(googleapis|firebaseapp)\.com$/.test(u.hostname), (r) => r.abort());
  await ctx.addInitScript((s) => {
    if (sessionStorage.getItem("seeded")) return;
    sessionStorage.setItem("seeded", "1");
    localStorage.setItem("legio.iconTip", "1");
    for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v);
  }, seed);
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && !/502|ERR_FAILED|net::/.test(m.text()) && errors.push(m.text()));
  return { ctx, page };
}
const wide = (p) => p.evaluate(() => document.documentElement.scrollWidth);
const rect = (p, sel) => p.locator(sel).first().evaluate((e) => e.getBoundingClientRect().toJSON());
const overlap = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
/** ☰ vs the board, after scrolling the board to the top of the screen. */
async function menuClear(p, tag) {
  await p.locator(".board").first().evaluate((e) => window.scrollTo(0, e.getBoundingClientRect().top + window.scrollY - 4));
  await p.waitForTimeout(150);
  const m = await rect(p, ".menu-btn");
  const b = await rect(p, ".board");
  expect(!overlap(m, b), `${tag}: ☰ covers the board after scrolling`);
  return { m, b };
}

const THEMES = [
  ["dark", { "legio.theme": "dark" }],
  ["legionwood", { "legio.theme": "legionwood", "legio.woodbg": "1" }],
];

for (const [theme, seed] of THEMES)
  for (const [w, h] of [[390, 844], [360, 800]]) {
    const tag = `${theme}-${w}`;
    // Battle editor
    {
      const { ctx, page } = await open(w, h, seed);
      await page.goto(`${BASE}/?view=build`);
      await page.waitForSelector(".quick-bar");
      const chips = await page.$$eval(".quick-chip", (els) => els.map((e) => { const r = e.getBoundingClientRect(); return { top: Math.round(r.top), h: r.height, w: r.width, cut: e.lastElementChild.scrollWidth > e.lastElementChild.clientWidth + 1, t: e.textContent }; }));
      expect(chips.length === 3 && new Set(chips.map((c) => c.top)).size === 1, `${tag}: quick bar not one row`);
      expect(chips.every((c) => c.h >= 44 && !c.cut), `${tag}: chip too small or cut (${JSON.stringify(chips)})`);
      expect((await wide(page)) <= w, `${tag}: editor overflows`);
      await page.locator(".quick").scrollIntoViewIfNeeded();
      await page.evaluate(() => window.scrollBy(0, 120));
      await page.screenshot({ path: `${OUT}${tag}-battle-bar.png` });
      for (const [i, name] of ["games", "strength", "watch"].entries()) {
        await page.locator(".quick-chip").nth(i).click();
        await page.waitForSelector(".quick-pop");
        expect((await wide(page)) <= w, `${tag}: popover ${name} overflows`);
        await page.screenshot({ path: `${OUT}${tag}-battle-pop-${name}.png` });
        await page.locator(".quick-chip").nth(i).click();
      }
      // a choice saves and closes
      await page.locator(".quick-chip").nth(0).click();
      await page.locator(".quick-opts button", { hasText: /^10$/ }).click();
      expect(!(await page.locator(".quick-pop").count()), `${tag}: games choice did not close the popover`);
      expect(JSON.parse(await page.evaluate(() => localStorage.getItem("legio.fight"))).count === 10, `${tag}: games choice not saved`);
      expect(/10 games/.test(await page.locator(".quick-chip").nth(0).textContent()), `${tag}: chip does not show 10 games`);
      // Depth… keeps it open with the depth chips; a depth closes it
      await page.locator(".quick-chip").nth(1).click();
      await page.locator(".quick-opts button", { hasText: "Depth…" }).click();
      expect(await page.locator(".quick-pop .quick-opts").count() === 2, `${tag}: Depth… does not show the depth chips`);
      await page.screenshot({ path: `${OUT}${tag}-battle-pop-depth.png` });
      await page.locator(".quick-pop .quick-opts").nth(1).locator("button", { hasText: /^16$/ }).click();
      expect(!(await page.locator(".quick-pop").count()), `${tag}: depth choice did not close the popover`);
      expect(/Depth 16/.test(await page.locator(".quick-chip").nth(1).textContent()), `${tag}: chip does not show Depth 16`);
      expect(await page.evaluate(() => localStorage.getItem("legio.depth")) === "16", `${tag}: depth not saved`);
      const cut = await page.$$eval(".quick-chip", (els) => els.filter((e) => e.lastElementChild.scrollWidth > e.lastElementChild.clientWidth + 1).map((e) => e.textContent));
      expect(!cut.length, `${tag}: chip text cut with 10 games / Depth 16 (${cut.join(", ")})`);
      // outside tap closes
      await page.locator(".quick-chip").nth(2).click();
      await page.mouse.click(5, 5);
      expect(!(await page.locator(".quick-pop").count()), `${tag}: outside tap did not close the popover`);
      await menuClear(page, `${tag} editor`);
      await page.screenshot({ path: `${OUT}${tag}-battle-scrolled.png` });
      report.push(`${tag} editor: bar one row (${chips.map((c) => `${c.t.trim()} ${Math.round(c.w)}×${c.h}`).join(" | ")}), popovers OK, choices saved, ☰ clear of the board`);
      await ctx.close();
    }
    // Play setup
    {
      const { ctx, page } = await open(w, h, { ...seed, "legio.playMode": "engine" });
      await page.goto(`${BASE}/?view=play`);
      await page.waitForSelector(".play-setup");
      const go = await rect(page, "button:has-text('Start the game')");
      const tabTop = (await rect(page, ".tabbar")).top;
      if (w === 390) expect(go.bottom <= tabTop && go.top >= 0, `${tag}: Start the game not visible without scrolling (${go.top}–${go.bottom}, tab bar ${tabTop})`);
      expect(!(await page.locator(".lvl-pick").count()), `${tag}: level list open by default`);
      expect((await wide(page)) <= w, `${tag}: Play overflows`);
      await page.screenshot({ path: `${OUT}${tag}-play-setup.png` });
      await page.locator(".play-setup").evaluate((e) => window.scrollTo(0, e.getBoundingClientRect().top + window.scrollY - 70));
      await page.screenshot({ path: `${OUT}${tag}-play-setup-panel.png` });
      await page.getByRole("button", { name: "Change ›" }).click();
      await page.waitForSelector(".lvl-pick");
      expect((await wide(page)) <= w, `${tag}: Play with the list overflows`);
      await page.screenshot({ path: `${OUT}${tag}-play-levels.png`, fullPage: true });
      await page.locator(".lvl-row", { hasText: "Level III" }).first().click();
      expect(!(await page.locator(".lvl-pick").count()), `${tag}: a level pick did not close the list`);
      expect(/Level III/.test(await page.locator(".opp-row").textContent()), `${tag}: opponent row does not show the pick`);
      expect(await page.evaluate(() => localStorage.getItem("legio.ladderOn")) !== "1", `${tag}: ladder still on after a manual pick`);
      await menuClear(page, `${tag} play`);
      await page.screenshot({ path: `${OUT}${tag}-play-scrolled.png` });
      // during a game, the sticky board and the ☰
      await page.getByRole("button", { name: /Start the game/ }).click();
      await page.waitForSelector(".status");
      await page.evaluate(() => window.scrollTo(0, 400));
      await page.waitForTimeout(150);
      expect(!overlap(await rect(page, ".menu-btn"), await rect(page, ".board")), `${tag}: ☰ covers the sticky board in a game`);
      await page.screenshot({ path: `${OUT}${tag}-play-game-scrolled.png` });
      report.push(`${tag} play: Start ${w === 390 ? `visible (bottom ${Math.round(go.bottom)} < tab bar ${Math.round(tabTop)})` : "pinned"}, list folds, pick closes it, ☰ clear of the board`);
      await ctx.close();
    }
  }

// result screen: the same bar
{
  const { ctx, page } = await open(390, 844, { "legio.theme": "dark" });
  await page.goto(`${BASE}/?fen=${encodeURIComponent("nb2k3/ppp5/8/8/8/8/3PPPP1/R1BQKBNR")}`);
  await page.getByRole("button", { name: /Watch the fight/ }).click();
  await page.getByRole("button", { name: "Show the final result" }).click({ timeout: 20000 });
  await page.waitForSelector(".result-vex", { timeout: 180000 });
  await page.locator(".sim .quick-bar").scrollIntoViewIfNeeded();
  await page.locator(".sim .quick-chip").nth(2).click();
  await page.screenshot({ path: `${OUT}dark-390-result-bar.png` });
  expect(await page.locator(".sim .quick-pop").count(), "result: quick bar popover does not open");
  report.push("result screen: the same quick bar, popover opens");
  await ctx.close();
}

await browser.close();
console.log(report.join("\n"));
if (errors.length) {
  console.log("Problems:\n" + errors.join("\n"));
  process.exit(1);
}
console.log("Quick settings: all checks pass.");
