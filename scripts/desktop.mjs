// Desktop layout (Derviş, 28 Dec 2026; src/styles/desktop.css): ≥ 1024 px, or a landscape tablet ≥ 900 px.
// Checks at 1280×800, 1440×900, 1920×1080 and an iPad landscape (1180×820, touch, 2×): the top bar instead of the tab
// bar and menu button, the drawer on the right (Esc closes it), no horizontal overflow on any main screen, the board
// large and square, Home's two banners still on the WebGL cloth, 13 themes and the wood background on/off, the 2048 px
// wood board on a 2× screen, ←/→ in a replay; below the breakpoint (1023×800 portrait-ish, 390) the phone layout.
// Shots: each main screen at 1440×900 in Dark, Light and Legion wood (wood background on) + iPad landscape, and a sheet.
//   BASE=http://localhost:4173 OUT=… node scripts/desktop.mjs
import { mkdirSync } from "node:fs";
import { chromium } from "playwright-core";

const BASE = process.env.BASE ?? "http://localhost:4173";
const OUT = process.env.OUT ?? new URL("../screenshots/desktop/", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: true, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const errors = [];
const report = [];
const expect = (c, m) => c || errors.push(m);
const THEMES = ["dark", "light", "steel", "neon", "emerald", "ice", "blossom", "mint", "lilac", "legionwood", "walnut", "ebony", "greenwood"];
const WOOD = new Set(["legionwood", "walnut", "ebony", "greenwood"]);
const SIZES = { "1280x800": [1280, 800, 1], "1440x900": [1440, 900, 1], "1920x1080": [1920, 1080, 1], ipad: [1180, 820, 2] };

async function open(theme, size, { woodbg = WOOD.has(theme), path = "/" } = {}) {
  const [w, h, dpr] = SIZES[size] ?? size;
  const touch = size === "ipad";
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, hasTouch: touch, isMobile: false });
  await ctx.route((u) => /(^|\.)(googleapis|firebaseapp)\.com$/.test(u.hostname), (r) => r.abort());
  await ctx.addInitScript((s) => {
    if (sessionStorage.getItem("seeded")) return;
    sessionStorage.setItem("seeded", "1");
    localStorage.setItem("legio.iconTip", "1");
    for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v);
  }, { "legio.theme": theme, ...(woodbg ? { "legio.woodbg": "1" } : {}) });
  const p = await ctx.newPage();
  const fetched = [];
  p.on("request", (r) => fetched.push(new URL(r.url()).pathname));
  p.on("pageerror", (e) => errors.push(`${theme} ${size}: ${e.message}`));
  p.on("console", (m) => m.type() === "error" && !/502|ERR_|net::|Failed to load resource|WebGL|GPU stall/.test(m.text()) && errors.push(`${theme} ${size}: ${m.text()}`));
  await p.goto(`${BASE}${path}`);
  await p.waitForTimeout(500);
  return { ctx, p, fetched };
}
const SCREENS = [
  ["home", "/", async (p) => p.waitForSelector(".duel--vex .vex")],
  ["battle", "/?view=build", async (p) => p.waitForSelector(".frame .board")],
  ["play", "/?view=play", async (p) => p.waitForSelector(".pm-start")],
  ["play-game", "/?view=play", async (p) => {
    await p.locator(".pm-start").click();
    await p.waitForSelector(".toolbar--icons");
    await p.waitForTimeout(500);
  }],
  ["fight", "/?view=build", async (p) => {
    await p.locator(".edit-go .btn--primary").click();
    await p.waitForSelector(".playback");
    await p.waitForTimeout(2500);
  }],
  ["march", "/?view=learn&sec=march", async (p) => p.waitForSelector(".italia")],
  ["puzzles", "/?view=learn&sec=puzzles", async (p) => p.waitForSelector(".lamps")],
  ["lessons", "/?view=learn&sec=lessons", async (p) => p.waitForSelector(".badge-list")],
  ["settings", "/?view=about", async (p) => p.waitForSelector(".view")],
];
const over = (p) => p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
const shell = (p) =>
  p.evaluate(() => ({
    top: Boolean(document.querySelector(".topbar")),
    tabbar: Boolean(document.querySelector(".tabbar")),
    menuBtn: Boolean(document.querySelector(".menu-btn")),
  }));
const boardBox = (p, sel) =>
  p.evaluate((sel) => {
    const b = document.querySelector(sel);
    if (!b) return null;
    const r = b.getBoundingClientRect();
    return { w: r.width, h: r.height, bottom: r.bottom, vh: innerHeight };
  }, sel);

// 1. every size: shell, no overflow on each screen, the board big and square
for (const size of Object.keys(SIZES)) {
  const { ctx, p } = await open("dark", size);
  const s = await shell(p);
  expect(s.top && !s.tabbar && !s.menuBtn, `${size}: shell ${JSON.stringify(s)}`);
  const boards = [];
  for (const [name, path, ready] of SCREENS) {
    await p.goto(`${BASE}${path}`);
    await ready(p);
    await p.waitForTimeout(300);
    const o = await over(p);
    expect(o <= 0, `${size} ${name}: ${o} px horizontal overflow`);
    if (["battle", "play-game", "fight"].includes(name)) {
      const b = await boardBox(p, "main .view .board");
      expect(b && Math.abs(b.w - b.h) < 1.5, `${size} ${name}: board not square ${JSON.stringify(b)}`);
      expect(b && b.w >= 440, `${size} ${name}: board only ${b?.w} px`);
      expect(b && b.bottom <= b.vh + 1, `${size} ${name}: board runs below the fold (${b?.bottom} > ${b?.vh})`);
      boards.push(`${name} ${Math.round(b?.w ?? 0)}`);
    }
    if (size === "1440x900" || size === "ipad") await p.screenshot({ path: `${OUT}${name}-dark-${size}.png` });
  }
  // the drawer opens on the right, Esc closes it
  await p.locator(".topbar__menu").click();
  await p.waitForSelector(".drawer--open");
  // wait for the slide to finish (under load the 0.22 s transition can run late)
  await p.waitForFunction(() => Math.abs(document.querySelector(".drawer__panel").getBoundingClientRect().right - innerWidth) < 2, null, { timeout: 3000 }).catch(() => {});
  const d = await p.$eval(".drawer__panel", (e) => ({ r: e.getBoundingClientRect().right, w: innerWidth }));
  expect(Math.abs(d.r - d.w) < 2, `${size}: drawer not on the right (${d.r} of ${d.w})`);
  if (size === "1440x900") await p.screenshot({ path: `${OUT}drawer-dark-1440x900.png` });
  await p.keyboard.press("Escape");
  await p.waitForTimeout(350);
  expect(!(await p.$(".drawer--open")), `${size}: Esc did not close the drawer`);
  report.push(`${size}: top bar, no tab bar; 9 screens without overflow; boards ${boards.join(", ")} px, square, above the fold; drawer right, Esc closes`);
  await ctx.close();
}

// 2. Home's banners on WebGL at each size
for (const size of Object.keys(SIZES)) {
  const { ctx, p } = await open("dark", size);
  await p.waitForSelector(".duel--vex .vex[data-gl]", { timeout: 8000 }).catch(() => undefined);
  const n = await p.locator(".duel--vex .vex[data-gl]").count();
  expect(n === 2, `${size}: ${n} banners on WebGL`);
  await ctx.close();
}
report.push("Home: both banners on the WebGL cloth at all four sizes");

// 3. 13 themes × wood background on/off at 1440: no overflow on Home, Battle, a game, Learn; Light/Legion wood shots
for (const theme of THEMES)
  for (const woodbg of WOOD.has(theme) ? [true, false] : [false]) {
    const { ctx, p, fetched } = await open(theme, "1440x900", { woodbg });
    for (const [name, path, ready] of SCREENS) {
      const shoot = (theme === "light" && !woodbg) || (theme === "legionwood" && woodbg);
      if (!shoot && !["home", "battle", "play-game", "march", "puzzles"].includes(name)) continue;
      await p.goto(`${BASE}${path}`);
      await ready(p);
      await p.waitForTimeout(250);
      const o = await over(p);
      expect(o <= 0, `${theme}${woodbg ? "+bg" : ""} ${name}: ${o} px overflow`);
      if (shoot) await p.screenshot({ path: `${OUT}${name}-${theme}-1440x900.png` });
    }
    if (WOOD.has(theme)) expect(!fetched.some((f) => f.endsWith("board-2048.webp")), `${theme} at 1×: fetched the 2048 board`);
    await ctx.close();
  }
report.push(`themes: ${THEMES.length} × wood background on/off at 1440×900, no overflow; 1× screens keep the 1024 wood board`);

// 4. 2× screen: the 2048 board for the wood theme in use only
{
  const { ctx, p, fetched } = await open("walnut", "ipad", { path: "/?view=build" });
  await p.waitForSelector(".frame .board");
  await p.waitForTimeout(800);
  const big = fetched.filter((f) => f.endsWith("board-2048.webp"));
  expect(big.length === 1 && big[0] === "/wood/walnut/board-2048.webp", `iPad walnut: 2048 boards ${big.join(", ") || "none"}`);
  await ctx.close();
  report.push("2× screen: /wood/walnut/board-2048.webp only (other woods not fetched)");
}

// 5. below the breakpoint: the phone layout (1023 wide portrait-like window, and 390)
for (const [w, h] of [[1000, 1300], [390, 844]]) {
  const { ctx, p } = await open("dark", [w, h, 1]);
  const s = await shell(p);
  expect(!s.top && s.tabbar && s.menuBtn, `${w}×${h}: phone shell expected ${JSON.stringify(s)}`);
  await ctx.close();
}
report.push("below the breakpoint (1000×1300, 390×844): the phone shell (tab bar + menu button, no top bar)");

// 6. a replay steps with ← / →
{
  const { ctx, p } = await open("dark", "1440x900", { path: "/?battle=queen-vs-2-rooks&watch=1" });
  await p.waitForSelector(".playback", { timeout: 15000 }).catch(() => undefined);
  // finish quickly: skip to the result
  for (let i = 0; i < 240 && !(await p.$(".games-table, table.games, [aria-label^='Replay game']")); i++) {
    const skip = p.getByRole("button", { name: "Show the final result" }).first();
    if (await skip.isVisible().catch(() => false)) await skip.click().catch(() => {});
    await p.waitForTimeout(500);
  }
  const btn = p.locator("[aria-label^='Replay game']").first();
  if (await btn.count()) {
    await p.getByText("Review the games").click();
    await p.waitForTimeout(300);
    await btn.click();
    await p.waitForSelector(".replay");
    const txt = () => p.$eval(".replay__head .status", (e) => e.textContent);
    const a = await txt();
    await p.keyboard.press("ArrowLeft");
    await p.keyboard.press("ArrowLeft");
    await p.waitForTimeout(150);
    const b = await txt();
    await p.keyboard.press("Home");
    await p.waitForTimeout(150);
    const c = await txt();
    expect(a !== b && /move 0 of/.test(c), `replay keys: "${a}" → "${b}" → "${c}"`);
    await p.screenshot({ path: `${OUT}replay-dark-1440x900.png` });
    report.push(`replay: ← / Home step the moves ("${a.trim()}" → "${c.trim()}")`);
  } else errors.push("replay: the fight did not finish in time");
  await ctx.close();
}

await browser.close();
console.log(report.join("\n"));
if (errors.length) {
  console.log(`\nFAIL (${errors.length}):\n` + errors.slice(0, 40).join("\n"));
  process.exit(1);
}
console.log("\nPASS");
