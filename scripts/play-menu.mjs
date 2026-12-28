// The Play menu (Derviş, 27 Dec 2026): opponent selector + one big Start on top, then option rows (a friend on this
// phone, a link, friends online, the ladder, custom armies, odds, More). Checks: Start visible at 390×844 without
// scrolling, rows ≥ 56 px with 28 px icons, no overflow, every row works, the choices persist across a reload.
// Shots: collapsed / More open / opponent list open in Dark, Legion wood (wood background) and Light at 360 and 390,
// 13 themes collapsed at 390.   BASE=http://localhost:4173 OUT=… node scripts/play-menu.mjs
import { mkdirSync } from "node:fs";
import { chromium } from "playwright-core";

const BASE = process.env.BASE ?? "http://localhost:4173";
const OUT = process.env.OUT ?? new URL("../screenshots/play-menu/", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: true });
const errors = [];
const report = [];
const expect = (c, m) => c || errors.push(m);
const THEMES = ["dark", "light", "steel", "neon", "emerald", "ice", "blossom", "mint", "lilac", "legionwood", "walnut", "ebony", "greenwood"];
const WOOD = new Set(["legionwood", "walnut", "ebony", "greenwood"]);

async function open(theme, w, h, seed = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await ctx.route((u) => /(^|\.)(googleapis|firebaseapp)\.com$/.test(u.hostname), (r) => r.abort());
  await ctx.addInitScript((s) => {
    if (sessionStorage.getItem("seeded")) return;
    sessionStorage.setItem("seeded", "1");
    localStorage.setItem("legio.iconTip", "1");
    for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v);
  }, { "legio.theme": theme, ...(WOOD.has(theme) ? { "legio.woodbg": "1" } : {}), ...seed });
  const p = await ctx.newPage();
  p.on("pageerror", (e) => errors.push(`${theme}: ${e.message}`));
  p.on("console", (m) => m.type() === "error" && !/502|ERR_|net::|Failed to load resource/.test(m.text()) && errors.push(`${theme}: ${m.text()}`));
  await p.goto(`${BASE}/?view=play`);
  await p.waitForSelector(".play-menu");
  return { ctx, p };
}
const rowBtn = (p, name) => p.locator(".pm-row", { hasText: name });
async function checks(p, w, tag) {
  const r = await p.evaluate(() => ({
    wide: document.documentElement.scrollWidth,
    rows: [...document.querySelectorAll(".pm-row")].map((e) => ({ h: e.getBoundingClientRect().height, ico: e.querySelector(".ico svg")?.getBoundingClientRect().width, t: e.querySelector("b").textContent })),
    small: [...document.querySelectorAll(".play-menu button")].filter((e) => e.getBoundingClientRect().height < 44 && e.offsetParent).map((e) => e.textContent.trim()),
  }));
  expect(r.wide <= w, `${tag}: overflow ${r.wide}`);
  expect(r.rows.every((x) => x.h >= 56 && x.ico === 28), `${tag}: rows ${JSON.stringify(r.rows.filter((x) => x.h < 56 || x.ico !== 28))}`);
  expect(!r.small.length, `${tag}: small targets ${r.small.join(", ")}`);
  return r;
}

for (const t of THEMES)
  for (const [w, h] of t === "dark" || t === "light" || t === "legionwood" ? [[390, 844], [360, 800]] : [[390, 844]]) {
    const tag = `${t} ${w}`;
    const { ctx, p } = await open(t, w, h);
    const r = await checks(p, w, tag);
    if (w === 390) {
      const go = await p.locator(".pm-start").evaluate((e) => e.getBoundingClientRect().bottom);
      const tab = await p.locator(".tabbar").evaluate((e) => e.getBoundingClientRect().top);
      expect(go <= tab, `${tag}: Start the game below the fold (${go} > ${tab})`);
    }
    await p.screenshot({ path: `${OUT}${t}-${w}-landing.png`, fullPage: true });
    if (t === "dark" || t === "light" || t === "legionwood") {
      await rowBtn(p, "More").click();
      await p.waitForSelector("#pm-more");
      await checks(p, w, `${tag} More`);
      await p.screenshot({ path: `${OUT}${t}-${w}-more.png`, fullPage: true });
      await rowBtn(p, "More").click();
      await p.getByRole("button", { name: "Change ▾" }).click();
      await p.waitForSelector(".lvl-pick");
      expect((await p.evaluate(() => document.documentElement.scrollWidth)) <= w, `${tag}: list overflows`);
      await p.screenshot({ path: `${OUT}${t}-${w}-opponents.png`, fullPage: true });
    }
    if (t === "dark" && w === 390) report.push(`rows: ${r.rows.map((x) => `${x.t} ${Math.round(x.h)} px`).join(" · ")}`);
    await ctx.close();
  }
report.push("13 themes at 390 + Dark/Light/Legion wood at 360: Start above the fold at 390, rows ≥ 56 px, icons 28 px, no overflow");

// behaviour
{
  const { ctx, p } = await open("dark", 390, 844);
  // odds row: open, pick Queen, the hint follows
  await rowBtn(p, "Odds game").click();
  await p.locator("#pm-odds").getByRole("radio", { name: "Queen" }).click();
  expect(/without its queen/.test(await rowBtn(p, "Odds game").textContent()), "odds: hint not updated");
  await p.locator("#pm-odds").getByRole("radio", { name: "None" }).click();
  // More: Black, then reload: still Black
  await rowBtn(p, "More").click();
  await p.locator("#pm-more").getByRole("radio", { name: "Black" }).click();
  expect(/Black/.test(await rowBtn(p, "More").textContent()), "More: hint not Black");
  await p.reload();
  await p.waitForSelector(".play-menu");
  expect(/Black/.test(await rowBtn(p, "More").textContent()), "More: Black not kept after a reload");
  // ladder switch
  const before = await rowBtn(p, "Climb the ladder").getAttribute("aria-checked");
  await rowBtn(p, "Climb the ladder").click();
  expect((await rowBtn(p, "Climb the ladder").getAttribute("aria-checked")) !== before, "ladder: switch did not change");
  await rowBtn(p, "Climb the ladder").click();
  // Start the game: an engine game, you are Black
  await p.locator(".pm-start").click();
  await p.waitForSelector(".status", { timeout: 20000 });
  const g = await p.evaluate(() => JSON.parse(localStorage.getItem("legio.playGame") ?? "null"));
  expect(g && g.mode === "engine" && g.side === "b", `Start: ${JSON.stringify(g && { mode: g.mode, side: g.side })}`);
  report.push("Odds row opens and its hint follows; More › Black persists across a reload; the ladder row switches; Start the game → vs the opponent as Black");
  await ctx.close();
}
{
  const { ctx, p } = await open("dark", 390, 844, { "legio.playSide": "random" });
  const sides = new Set();
  for (let i = 0; i < 8; i++) {
    // leave Play first, so the live game can't save itself again
    await p.goto(`${BASE}/`);
    await p.evaluate(() => localStorage.removeItem("legio.playGame"));
    await p.goto(`${BASE}/?view=play`);
    await p.waitForSelector(".play-menu");
    await p.locator(".pm-start").click();
    await p.waitForSelector(".status");
    sides.add((await p.evaluate(() => JSON.parse(localStorage.getItem("legio.playGame")))).side);
  }
  expect(sides.size === 2, `Random: only ${[...sides]} in 8 games`);
  report.push(`Random colour: both colours in 8 starts (${[...sides].join(", ")})`);
  await ctx.close();
}
{
  const { ctx, p } = await open("dark", 390, 844);
  await rowBtn(p, "same phone").click();
  await p.waitForSelector(".status");
  expect(/White to move/.test(await p.locator(".status").textContent()), "friend row: not a friend game");
  expect((await p.evaluate(() => JSON.parse(localStorage.getItem("legio.playGame")))).mode === "friend", "friend row: not saved as friend");
  await ctx.close();
  const c2 = await open("dark", 390, 844);
  await rowBtn(c2.p, "Custom armies").click();
  await c2.p.waitForSelector(".quick-bar");
  report.push("Play a friend · same phone → a friend game at once; Custom armies → the editor");
  await c2.ctx.close();
}
// Home's friends icon: Play opens on the friend rows (highlighted, scrolled into view)
{
  const { ctx, p } = await open("dark", 390, 844);
  await p.locator(".tabbar").getByRole("button", { name: "Home" }).click();
  await p.locator(".play-card").getByRole("button", { name: "Play a friend" }).click();
  await p.waitForSelector(".pm-rows--friend");
  const inView = await p.locator(".pm-rows--friend").evaluate((e) => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; });
  expect(inView, "Home friends icon: friend rows not in view");
  await p.screenshot({ path: `${OUT}dark-390-from-home-friends.png` });
  report.push("Home › friends icon → Play on the friend rows (in view, outlined)");
  await ctx.close();
}
await browser.close();
console.log(report.join("\n"));
if (errors.length) {
  console.log("Problems:\n" + errors.join("\n"));
  process.exit(1);
}
console.log("Play menu: all checks pass.");
