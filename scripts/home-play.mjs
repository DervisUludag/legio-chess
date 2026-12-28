// Home's Play card (Derviş, 27 Dec 2026). No game: next opponent + dial, Play now starts a game in one tap, Play a
// friend opens the friend setup. A game in progress (move 12): thumbnail, "vs Tiro · Move 12 · your move", Continue
// opens the same game. 13 themes (wood with the wood background) at 390, and 360: no overflow, ≥ 44 px targets.
//   BASE=http://localhost:4173 OUT=… node scripts/home-play.mjs
import { mkdirSync } from "node:fs";
import { chromium } from "playwright-core";

const BASE = process.env.BASE ?? "http://localhost:4173";
const OUT = process.env.OUT ?? new URL("../screenshots/home-play/", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: true });
const errors = [];
const report = [];
const expect = (c, m) => c || errors.push(m);
const THEMES = ["dark", "light", "steel", "neon", "emerald", "ice", "blossom", "mint", "lilac", "legionwood", "walnut", "ebony", "greenwood"];
const WOOD = new Set(["legionwood", "walnut", "ebony", "greenwood"]);
const UCI = "e2e4 e7e5 g1f3 b8c6 f1b5 a7a6 b5a4 g8f6 e1g1 f8e7 f1e1 b7b5 a4b3 d7d6 c2c3 e8g8 h2h3 c6b8 d2d4 b8d7 b1d2 c8b7".split(" ");
const GAME = JSON.stringify({
  v: 1, startFen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1", startFrom: "standard", nameW: "White", nameB: "Black", mode: "engine", side: "w",
  odds: "none", exactDepth: 0, gameStep: 0, ladderGame: true, uci: UCI, evals: {}, outcome: null, undos: 0, paid: false, ladderLine: "", hint: null, evalText: "", flipped: false,
});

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
  page.on("console", (m) => m.type() === "error" && !/502|ERR_|net::|Failed to load resource/.test(m.text()) && errors.push(m.text()));
  return { ctx, page };
}
const card = (p) => p.locator(".play-card:not(.learn-card):not(.legion-card)");
let tallest = 0;
async function checks(page, w, tag) {
  expect((await page.evaluate(() => document.documentElement.scrollWidth)) <= w, `${tag}: Home overflows`);
  const order = await page.evaluate(() => {
    const f = document.querySelector(".featured"), c = document.querySelector(".play-card"), l = document.querySelector(".learn-card");
    return f.compareDocumentPosition(c) & 4 && c.compareDocumentPosition(l) & 4;
  });
  expect(order, `${tag}: Play card not between Today's battle and the Learn card`);
  const row = await card(page).locator(".play-card__go > button").evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return { top: Math.round(r.top), w: r.width, h: r.height, cut: e.firstElementChild?.scrollWidth > e.firstElementChild?.clientWidth + 1 }; }));
  expect(row.length === 3 && new Set(row.map((r) => r.top)).size === 1, `${tag}: Play card buttons not one row`);
  expect(row.slice(1).every((r) => r.w >= 44 && r.h >= 44), `${tag}: icon buttons under 44 px`);
  expect(!row[0].cut, `${tag}: primary label cut`);
  const heights = await page.evaluate(() => [document.querySelector(".play-card").getBoundingClientRect().height, document.querySelector(".learn-card").getBoundingClientRect().height]);
  tallest = Math.max(tallest, heights[0]);
  const small = await card(page).locator("button").evaluateAll((els) => els.filter((e) => !e.closest("[inert]") && e.getBoundingClientRect().height < 44).map((e) => e.textContent));
  expect(!small.length, `${tag}: targets under 44 px (${small.join(", ")})`);
  await card(page).scrollIntoViewIfNeeded();
  await page.evaluate(() => window.scrollBy(0, 140));
}

// 13 themes, no game and a game in progress, 390
for (const t of THEMES) {
  const seed = { "legio.theme": t, ...(WOOD.has(t) ? { "legio.woodbg": "1" } : {}) };
  for (const [state, extra] of [["no-game", {}], ["game", { "legio.playGame": GAME }]]) {
    const { ctx, page } = await open(390, 844, { ...seed, ...extra });
    await page.goto(`${BASE}/`);
    await page.waitForSelector(".play-card");
    await checks(page, 390, `${t} ${state}`);
    await card(page).screenshot({ path: `${OUT}${t}-${state}-card.png` });
    if (t === "dark" || t === "legionwood") await page.screenshot({ path: `${OUT}${t}-${state}-home.png` });
    await ctx.close();
  }
}
report.push("13 themes × (no game, game in progress) at 390: card under Today's battle, no overflow, targets ≥ 44 px");

// no game: text, Play now (one tap → a game), Play a friend
{
  const { ctx, page } = await open(390, 844, { "legio.theme": "dark" });
  await page.goto(`${BASE}/`);
  const text = await card(page).textContent();
  expect(/Next\s*Tiro · just learning the moves/.test(text) && (await card(page).locator(".diff--dial").count()), `no game: card text/dial wrong (${text})`);
  await card(page).getByRole("button", { name: /Play now/ }).click();
  await page.waitForSelector(".status:has-text('Your move.')", { timeout: 20000 });
  const g = await page.evaluate(() => JSON.parse(localStorage.getItem("legio.playGame") ?? "null"));
  expect(g && g.mode === "engine" && g.uci.length === 0, "Play now: no fresh engine game saved");
  await page.screenshot({ path: `${OUT}play-now-result.png` });
  report.push("no game: “Next: Tiro · just learning the moves” + dial; Play now → a game vs Tiro at once (Your move.)");
  // back on Home the card now shows that game
  await page.locator(".tabbar").getByRole("button", { name: "Home" }).click();
  expect(/Your game/.test(await card(page).textContent()), "after Play now, Home does not show the game");
  await ctx.close();
}
{
  const { ctx, page } = await open(390, 844, { "legio.theme": "dark", "legio.playMode": "engine" });
  await page.goto(`${BASE}/`);
  await card(page).getByRole("button", { name: "Play a friend" }).click();
  await page.waitForSelector(".pm-rows--friend");
  await page.locator(".tabbar").getByRole("button", { name: "Home" }).click();
  await card(page).getByRole("button", { name: "Play settings" }).click();
  await page.waitForSelector(".play-menu");
  expect(await page.locator("button:has-text('Start the game')").count(), "Play settings: not the Stockfish setup");
  report.push("Play a friend (icon) → the friend setup; Play settings (icon) → the Stockfish setup");
  await ctx.close();
}
// a game in progress: text, Continue opens the same game
{
  const { ctx, page } = await open(390, 844, { "legio.theme": "dark", "legio.playGame": GAME });
  await page.goto(`${BASE}/`);
  const text = (await card(page).textContent()).replace(/\s+/g, " ");
  expect(/Your game/.test(text) && /vs Tiro/.test(text) && /Move 12 · your move/.test(text), `game: card text wrong (${text})`);
  expect(await card(page).locator(".play-card__thumb .board").count(), "game: no board thumbnail");
  // ⚙ during a game asks first and keeps the game on "Keep my game"
  await card(page).getByRole("button", { name: "Play settings" }).click();
  await page.waitForSelector("text=Start a new game?");
  await page.screenshot({ path: `${OUT}settings-guard.png` });
  await page.getByRole("button", { name: "Keep my game" }).click();
  await page.waitForSelector(".status");
  expect((await page.evaluate(() => JSON.parse(localStorage.getItem("legio.playGame")))).uci.length === 22, "⚙ guard: Keep my game lost the game");
  await page.locator(".tabbar").getByRole("button", { name: "Home" }).click();
  await card(page).getByRole("button", { name: /Continue the game/ }).click();
  await page.waitForSelector(".status");
  const g = await page.evaluate(() => JSON.parse(localStorage.getItem("legio.playGame")));
  expect(g.uci.join(" ") === UCI.join(" "), "Continue: not the same game");
  await page.screenshot({ path: `${OUT}continue-result.png` });
  report.push(`game in progress: “${text.trim()}”; Continue → the same game (22 plies)`);
  await ctx.close();
}
// 360
for (const [state, extra] of [["no-game", {}], ["game", { "legio.playGame": GAME }]])
  for (const t of ["dark", "legionwood"]) {
    const { ctx, page } = await open(360, 800, { "legio.theme": t, ...(WOOD.has(t) ? { "legio.woodbg": "1" } : {}), ...extra });
    await page.goto(`${BASE}/`);
    await page.waitForSelector(".play-card");
    await checks(page, 360, `360 ${t} ${state}`);
    await page.screenshot({ path: `${OUT}360-${t}-${state}.png` });
    await ctx.close();
  }
report.push(`360 (dark, Legion wood): no overflow, one row; tallest Play card ${Math.round(tallest)} px`);

await browser.close();
console.log(report.join("\n"));
if (errors.length) {
  console.log("Problems:\n" + errors.join("\n"));
  process.exit(1);
}
console.log("Home Play card: all checks pass.");
