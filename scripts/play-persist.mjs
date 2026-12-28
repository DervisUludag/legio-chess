// The Play game survives tab switches and reloads (Derviş, 27 Dec 2026). vs Stockfish: 3 moves → Home → Battle →
// Play: same position and moves; reload: same; a move then a tab switch while the engine thinks: it replies on
// return; New game resets. A friend on the same device: the same. "Play it yourself" with a game going on asks
// first (Keep / Start new). Battle: a running fight is still there after another tab.
//   BASE=http://localhost:4173 OUT=… node scripts/play-persist.mjs
import { mkdirSync } from "node:fs";
import { chromium } from "playwright-core";

const BASE = process.env.BASE ?? "http://localhost:4173";
const OUT = process.env.OUT ?? new URL("../screenshots/play-persist/", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: true });
const errors = [];
const report = [];
const expect = (c, m) => c || errors.push(m);

async function open(seed = {}) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await ctx.route((u) => /(^|\.)(googleapis|firebaseapp)\.com$/.test(u.hostname), (r) => r.abort());
  await ctx.addInitScript((s) => {
    if (sessionStorage.getItem("seeded")) return;
    sessionStorage.setItem("seeded", "1");
    localStorage.setItem("legio.theme", "dark");
    localStorage.setItem("legio.iconTip", "1");
    for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v);
  }, seed);
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(e.message));
  return { ctx, page };
}
const tab = (p, name) => p.locator(".tabbar").getByRole("button", { name }).click();
const sq = (p, s) => p.locator(`.board [aria-label="${s}"], .board [aria-label^="${s} "]`).first();
const move = async (p, from, to) => {
  await sq(p, from).click();
  await sq(p, to).click();
};
const saved = (p) => p.evaluate(() => JSON.parse(localStorage.getItem("legio.playGame") ?? "null"));
const position = (p) => p.$$eval(".board [aria-label]", (els) => els.map((e) => e.getAttribute("aria-label")).filter((l) => / /.test(l)).join(","));
const waitPly = (p, n) => p.waitForFunction((n) => (JSON.parse(localStorage.getItem("legio.playGame") ?? "null")?.uci.length ?? 0) >= n, n, { timeout: 20000 });
const yourMove = (p) => p.waitForSelector(".status:has-text('Your move.')", { timeout: 20000 });

// 1. vs Stockfish (the first beginner bot)
{
  const { ctx, page } = await open({ "legio.playMode": "engine" });
  await page.goto(`${BASE}/?view=play`);
  await page.getByRole("button", { name: /Start the game/ }).click();
  await yourMove(page);
  await move(page, "e2", "e4");
  await waitPly(page, 2);
  await yourMove(page);
  await move(page, "d2", "d4");
  await waitPly(page, 4);
  await yourMove(page);
  await move(page, "g1", "f3");
  await waitPly(page, 6);
  await yourMove(page);
  const before = { pos: await position(page), uci: (await saved(page)).uci.join(" ") };
  await page.screenshot({ path: `${OUT}1-engine-3-moves.png` });
  await tab(page, "Home");
  await page.waitForSelector(".featured");
  await tab(page, "Battle");
  await page.waitForTimeout(300);
  await tab(page, "Play");
  await page.waitForSelector(".board");
  await page.waitForTimeout(400);
  const back = { pos: await position(page), uci: (await saved(page)).uci.join(" ") };
  expect(back.pos === before.pos && back.uci === before.uci, `engine: after Home → Battle → Play the game changed (${before.uci} → ${back.uci})`);
  expect(await page.locator(".status").count(), "engine: back on Play the game is not shown (setup instead)");
  await page.screenshot({ path: `${OUT}2-engine-after-tabs.png` });
  report.push(`vs Stockfish: 3 moves (${before.uci}) → Home → Battle → Play: same position and moves`);
  await page.reload();
  await page.waitForSelector(".status");
  const reloaded = { pos: await position(page), uci: (await saved(page)).uci.join(" ") };
  expect(reloaded.pos === before.pos && reloaded.uci === before.uci, "engine: a reload changed the game");
  report.push("vs Stockfish: reload → same game");
  // the engine's turn while away: it replies on return
  await move(page, "f1", "c4");
  await tab(page, "Home");
  await page.waitForTimeout(100);
  const away = (await saved(page)).uci.length;
  await tab(page, "Play");
  await waitPly(page, 8).catch(() => errors.push("engine: no reply after coming back on its turn"));
  report.push(`vs Stockfish: moved, left on the engine's turn (${away} plies saved), back on Play: it replied (${(await saved(page)).uci.length} plies)`);
  // "Play it yourself" with a game in progress asks first
  await tab(page, "Battle");
  await page.getByRole("button", { name: "Play it yourself" }).click();
  await page.waitForSelector("text=Start a new game?");
  await page.screenshot({ path: `${OUT}3-ask-new-game.png` });
  await page.getByRole("button", { name: "Keep my game" }).click();
  await page.waitForSelector(".status");
  expect((await saved(page)).uci.length >= 8, "engine: Keep my game lost the game");
  await tab(page, "Battle");
  await page.getByRole("button", { name: "Play it yourself" }).click();
  await page.getByRole("button", { name: "Start a new game" }).click();
  await page.waitForSelector("button:has-text('Start the game')");
  expect(!(await saved(page)), "engine: Start a new game kept the old game");
  report.push("Play it yourself during a game: asks; Keep my game → same game; Start a new game → setup from the battle");
  // New game (More › New game, two taps) resets
  await tab(page, "Play");
  await page.getByRole("button", { name: /Start the game/ }).click();
  await yourMove(page);
  await move(page, "e2", "e4");
  await waitPly(page, 2);
  await page.getByRole("button", { name: /More: moves, draw, resign/ }).first().click();
  await page.getByRole("button", { name: "New game" }).click();
  await page.getByRole("button", { name: "Tap again: end this game" }).click();
  await page.waitForSelector("button:has-text('Start the game')");
  expect(!(await saved(page)), "engine: New game did not clear the saved game");
  await tab(page, "Home");
  await tab(page, "Play");
  expect(await page.locator("button:has-text('Start the game')").count(), "engine: after New game, Play shows an old game");
  report.push("New game → setup, nothing saved, stays reset after a tab switch");
  await ctx.close();
}

// 2. a friend on the same device
{
  const { ctx, page } = await open({ "legio.playMode": "friend" });
  await page.goto(`${BASE}/?view=play`);
  await page.getByRole("button", { name: /Play a friend · same phone/ }).click();
  await move(page, "e2", "e4");
  await move(page, "e7", "e5");
  await move(page, "g1", "f3");
  const before = (await saved(page)).uci.join(" ");
  await tab(page, "Home");
  await tab(page, "Play");
  await page.waitForSelector(".status");
  expect((await saved(page)).uci.join(" ") === before && (await saved(page)).mode === "friend", "friend: tab switch changed the game");
  await page.reload();
  await page.waitForSelector(".status");
  expect((await saved(page)).uci.join(" ") === before, "friend: reload changed the game");
  expect(/Black to move/.test(await page.locator(".status").textContent()), "friend: wrong side to move after reload");
  report.push(`friend, same device: ${before} → Home → Play and reload: same game, Black to move`);
  await ctx.close();
}

// 3. Battle: a running fight survives a tab switch (and its result is there afterwards)
{
  const { ctx, page } = await open();
  await page.goto(`${BASE}/`);
  await page.getByRole("button", { name: /Watch the fight/ }).click();
  await page.waitForTimeout(1500);
  await tab(page, "Home");
  await page.waitForTimeout(1500);
  await tab(page, "Battle");
  await page.waitForTimeout(300);
  const fight = (await page.getByRole("button", { name: "Show the final result" }).count()) + (await page.locator(".result-vex").count());
  expect(fight > 0, "battle: after Home the fight is gone (editor shown)");
  await page.getByRole("button", { name: "Show the final result" }).click({ timeout: 20000 }).catch(() => {});
  await page.waitForSelector(".result-vex", { timeout: 180000 });
  await tab(page, "Play");
  await tab(page, "Battle");
  expect(await page.locator(".result-vex").count(), "battle: the result is gone after a tab switch");
  await page.screenshot({ path: `${OUT}4-battle-result-after-tabs.png` });
  report.push("Battle: a running fight continues behind Home and is shown again on Battle; the result is still there after Play → Battle");
  await ctx.close();
}

await browser.close();
console.log(report.join("\n"));
if (errors.length) {
  console.log("Problems:\n" + errors.join("\n"));
  process.exit(1);
}
console.log("Play persistence: all checks pass.");
