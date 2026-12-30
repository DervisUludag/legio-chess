// "Tiro is thinking…" stuck after a game ends or restarts while the bot is thinking (found by test:monkey, 29 Dec
// 2026). The bot's reply effect was cancelled before it cleared `thinking`, so the next game opened with the status
// "… is thinking" on your move and the board locked (taps, Undo and Hint ignored). Checks, vs Tiro (0.4–0.8 s per
// reply) and vs Stockfish level X (a long think): a move, then right away (a) More › New game (two taps) › Start,
// (b) Resign (two taps) › New game; after each the status is your move, the board takes a move, the bot replies.
// Chrome (Pixel 7) and WebKit (iPhone 13).   BASE=… OUT=… node scripts/bot-thinking.mjs
import { mkdirSync } from "node:fs";
import { chromium, devices, webkit } from "playwright-core";

const BASE = (process.env.BASE ?? "http://localhost:4173").replace(/\/$/, "");
const OUT = process.env.OUT ?? new URL("../screenshots/bot-thinking/", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
let passed = 0;
const ok = (c, m) => {
  if (!c) throw new Error(`FAIL ${m}`);
  passed++;
  console.log("ok ", m);
};
const saved = (p) => p.evaluate(() => JSON.parse(localStorage.getItem("legio.playGame") ?? "null"));
const status = (p) => p.locator(".view.play .status").first().textContent();
const tap = (p, sel) => p.locator(sel).first().click();
const more = async (p) => {
  if (!(await p.locator("#play-more").evaluate((e) => e.open))) await p.locator(".view.play .toolbar").getByRole("button", { name: /More: moves, draw, resign/ }).click();
  // the sheet scrolls itself into view (smoothly)
  await p.waitForTimeout(450);
};

async function run(name, launch, device) {
  const browser = await launch();
  const errors = [];
  for (const [opp, step] of [
    ["Tiro", 0],
    ["Level X", 13],
  ]) {
    for (const how of ["new game", "resign"]) {
      // a context per case: a closed page's late bot reply must not land in the next case's storage
      const ctx = await browser.newContext({ ...device, serviceWorkers: "block" });
      const p = await ctx.newPage();
      p.on("pageerror", (e) => errors.push(e.message));
      await p.goto(`${BASE}/?view=play`);
      await p.evaluate((s) => {
        localStorage.clear();
        localStorage.setItem("legio.iconTip", "1");
        localStorage.setItem("legio.ladderOn", "0");
        localStorage.setItem("legio.step", String(s));
        localStorage.setItem("legio.playSide", "w");
      }, step);
      await p.reload();
      await p
        .getByRole("button", { name: "Start the game" })
        .click()
        .catch(async (e) => {
          await p.screenshot({ path: `${OUT}${name}-${opp.replace(" ", "")}-${how.replace(" ", "")}-nostart.png` });
          throw new Error(`${name} ${opp} ${how}: no Start button (${p.url()}): ${e.message.split("\n")[0]}`);
        });
      await p.waitForSelector(".view.play .toolbar--icons");
      // White if the colour was random
      if ((await saved(p))?.side !== "w") {
        await more(p);
        await p.locator("#play-more").getByRole("button", { name: "New game" }).click();
        await p.getByRole("button", { name: /Change ▾/ }).waitFor({ timeout: 3000 }).catch(() => undefined);
      }
      const g0 = await saved(p);
      ok(g0?.side === "w", `${name} ${opp}: playing White`);
      await tap(p, '.view.play .stage [data-sq="e2"]');
      await tap(p, '.view.play .stage [data-sq="e4"]');
      await p.waitForFunction(() => /is thinking/.test(document.querySelector(".view.play .status")?.textContent ?? ""), null, { timeout: 3000 });
      // while the bot thinks
      await more(p);
      if (how === "new game") {
        await p.locator("#play-more").getByRole("button", { name: "New game" }).click();
        await p.locator("#play-more").getByRole("button", { name: "Tap again: end this game" }).click();
        await p.getByRole("button", { name: "Start the game" }).click();
      } else {
        await p.locator("#play-more").getByRole("button", { name: "Resign" }).click();
        await p.locator("#play-more").getByRole("button", { name: "Tap again to resign" }).click();
        await p.waitForSelector(".status--end, .view.play .btn--primary");
        await p.locator(".view.play .btn--primary").first().click();
      }
      await p.waitForSelector(".view.play .toolbar--icons");
      // give a stale reply time to land (Level X thinks for seconds)
      await p.waitForTimeout(step ? 3500 : 1200);
      const g = await saved(p);
      ok(g && g.uci.length === 0 && !g.outcome, `${name} ${opp} ${how} while thinking: a fresh game (no stale reply in it: ${JSON.stringify(g?.uci)})`);
      const st = await status(p);
      await p.screenshot({ path: `${OUT}${name}-${opp.replace(" ", "")}-${how.replace(" ", "")}.png` });
      ok(!/is thinking/.test(st), `${name} ${opp} ${how}: the status is not "thinking" ("${st.trim()}")`);
      ok(await p.locator(".view.play .toolbar--icons").getByRole("button", { name: /Show a hint/ }).isEnabled(), `${name} ${opp} ${how}: Hint is enabled`);
      await tap(p, '.view.play .stage [data-sq="d2"]');
      await tap(p, '.view.play .stage [data-sq="d4"]');
      await p.waitForFunction(() => (JSON.parse(localStorage.getItem("legio.playGame") ?? "null")?.uci.length ?? 0) >= 1, null, { timeout: 3000 }).catch(() => undefined);
      ok((await saved(p)).uci[0] === "d2d4", `${name} ${opp} ${how}: the board takes a move`);
      await p.waitForFunction(() => (JSON.parse(localStorage.getItem("legio.playGame") ?? "null")?.uci.length ?? 0) >= 2, null, { timeout: 20000 }).catch(() => undefined);
      ok((await saved(p)).uci.length === 2, `${name} ${opp} ${how}: ${opp} replies`);
      await ctx.close();
    }
  }
  if (errors.length) throw new Error(`page errors: ${errors.join("; ")}`);
  await browser.close();
}

const WHICH = process.env.WHICH ?? "both";
if (WHICH !== "webkit") await run("chrome", () => chromium.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" }), devices["Pixel 7"]);
if (WHICH !== "chrome") await run("webkit", () => webkit.launch(), devices["iPhone 13"]);
console.log(`Bot thinking: all ${passed} checks passed`);
