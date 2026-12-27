// Screenshots of the levels round (Derviş): the level picker with the beginner rows, "Next opponent" on the
// Play screen, the unlock toast after a real win against Tiro (the player's side is driven by Stockfish in
// Node), the odds chooser and a game against Stockfish without its queen; plus 360 px. Fails on console
// errors, page overflow or a missing text.  BASE=http://localhost:4173 THEMES=dark,light node scripts/levels-shots.mjs
import { spawn } from "node:child_process";
import { mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { Chess } from "chess.js";
import { chromium } from "playwright-core";

const BASE = process.env.BASE ?? "http://localhost:4173";
const THEMES = (process.env.THEMES ?? "dark,light").split(",");
const OUT = new URL("../screenshots/levels/", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: true });
const errors = [];
const expect = (ok, what) => ok || errors.push(what);

async function open(theme, tag, width = 390, init = {}) {
  const ctx = await browser.newContext({ viewport: { width, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await ctx.addInitScript(
    ([t, extra]) => {
      if (sessionStorage.getItem("seeded")) return;
      sessionStorage.setItem("seeded", "1");
      localStorage.setItem("legio.theme", t);
      localStorage.setItem("legio.iconTip", "1");
      for (const [k, v] of Object.entries(extra)) localStorage.setItem(k, v);
    },
    [theme, init],
  );
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(`${theme} ${tag}: ${e.message}`));
  page.on("console", (m) => m.type() === "error" && errors.push(`${theme} ${tag}: ${m.text()}`));
  const shot = async (n) => {
    await page.waitForTimeout(300);
    const w = await page.evaluate(() => document.documentElement.scrollWidth);
    if (w > width) errors.push(`${theme} ${n}: page ${w} px wide`);
    await page.screenshot({ path: `${OUT}${theme}-${n}.png` });
  };
  return { ctx, page, shot };
}
const sq = (page, s) => page.getByRole("button", { name: new RegExp(`^${s}( |$)`) });
const openSheet = (page) => page.locator("details.sheet > summary").first().click();

// Stockfish in Node plays the player's side (full strength, depth 10)
const require = createRequire(import.meta.url);
const sf = spawn(process.execPath, [require("stockfish").findEngine("lite-single")], { stdio: "pipe" });
let sfBuf = "";
let sfOn = null;
sf.stdout.on("data", (d) => {
  sfBuf += d;
  let i;
  while ((i = sfBuf.indexOf("\n")) >= 0) {
    const l = sfBuf.slice(0, i).trim();
    sfBuf = sfBuf.slice(i + 1);
    sfOn?.(l);
  }
});
const sfBest = (fen) =>
  new Promise((res) => {
    sfOn = (l) => l.startsWith("bestmove") && res(l.split(" ")[1]);
    sf.stdin.write(`position fen ${fen}\ngo depth 10\n`);
  });
sf.stdin.write("uci\n");

/** Reads the pieces off the board (aria-labels "e4 wP"). */
const placement = (page) =>
  page.$$eval(".board .sq", (els) => Object.fromEntries(els.map((e) => e.getAttribute("aria-label").split(" ")).filter((p) => p[1])));
const placeOf = (g) => {
  const out = {};
  for (const row of g.board()) for (const p of row) if (p) out[p.square] = `${p.color}${p.type.toUpperCase()}`;
  return out;
};
const same = (a, b) => JSON.stringify(Object.entries(a).sort()) === JSON.stringify(Object.entries(b).sort());

/** Plays White until the game ends; the opponent's moves are read off the board. */
async function winAsWhite(page) {
  const g = new Chess();
  for (let n = 0; n < 160; n++) {
    await page.waitForFunction(() => /Your move|Checkmate|Draw|wins/.test(document.querySelector(".status")?.textContent ?? ""), null, { timeout: 30000 });
    const now = await placement(page);
    if (!same(now, placeOf(g))) {
      const m = g.moves({ verbose: true }).find((x) => {
        const t = new Chess(g.fen());
        t.move(x);
        return same(placeOf(t), now);
      });
      if (!m) throw new Error("could not follow the bot's move");
      g.move(m);
    }
    if (g.isGameOver() || (await page.locator(".status--end").count())) return g;
    const best = await sfBest(g.fen());
    g.move({ from: best.slice(0, 2), to: best.slice(2, 4), promotion: "q" });
    await sq(page, best.slice(0, 2)).click();
    await sq(page, best.slice(2, 4)).click();
    await page.waitForTimeout(80);
  }
  throw new Error("no result after 160 moves");
}

for (const theme of THEMES) {
  // 1. a new player: the ladder is on, "Next opponent: Tiro"
  {
    const { ctx, page, shot } = await open(theme, "next");
    await page.goto(`${BASE}/?view=play`);
    await page.waitForSelector(".next-opp");
    expect(/Next opponent: Tiro/.test(await page.locator(".next-opp").textContent()), `${theme}: next opponent line`);
    expect(/Tiro/.test(await page.locator(".plate--top").textContent()) && /Next opponent/i.test(await page.locator(".plate--top").textContent()), `${theme}: top plate Tiro / Next opponent`);
    await shot("next-opponent");
    await openSheet(page);
    await page.locator(".ladder-where").scrollIntoViewIfNeeded();
    await shot("ladder-settings");
    // 2. the ladder off: the picker with the beginner rows
    await page.getByRole("switch", { name: /Climb the ladder/ }).click();
    await page.getByRole("radio", { name: /^Decurio/ }).click();
    expect((await page.getByRole("radiogroup", { name: "Beginner opponents" }).getByRole("radio").count()) === 4, `${theme}: four beginner rows`);
    await page.locator(".lvl-pick").scrollIntoViewIfNeeded();
    await page.evaluate(() => window.scrollBy(0, 120));
    await shot("level-picker");
    expect(/Opponent: Decurio/.test(await page.locator(".next-opp").textContent()), `${theme}: manual opponent line`);
    // 3. odds: Stockfish level III without its queen
    await page.getByRole("radio", { name: "Level 3 of 10" }).click();
    await page.getByRole("radiogroup", { name: /Odds/ }).getByRole("radio", { name: "Queen" }).click();
    await page.locator(".odds-note").scrollIntoViewIfNeeded();
    await shot("odds-chooser");
    await page.getByRole("button", { name: /Start the game/ }).click();
    expect((await sq(page, "d8").getAttribute("aria-label")) === "d8", `${theme}: d8 empty in the odds game`);
    expect(/no queen/.test(await page.locator(".plate--top").textContent()) && /started without its queen/.test(await page.locator(".odds-line").textContent()), `${theme}: odds on the plate and under the board`);
    await sq(page, "e2").click();
    await sq(page, "e4").click();
    await page.waitForFunction(() => /Your move/.test(document.querySelector(".status")?.textContent ?? ""), null, { timeout: 20000 });
    await page.evaluate(() => window.scrollTo(0, 0));
    await shot("odds-game");
    await ctx.close();
  }
  // 4. beat Tiro: the unlock toast, then "New game · vs Miles"
  {
    const { ctx, page, shot } = await open(theme, "toast");
    await page.goto(`${BASE}/?view=play`);
    await page.getByRole("button", { name: /Start the game/ }).click();
    await winAsWhite(page);
    await page.waitForSelector(".toast", { timeout: 5000 });
    const t = await page.locator(".toast").textContent();
    expect(/Tiro defeated — Miles unlocked/.test(t), `${theme}: toast says "${t}"`);
    expect(/vs Miles/.test(await page.getByRole("button", { name: /New game/ }).first().textContent()), `${theme}: New game · vs Miles`);
    await page.locator(".status").scrollIntoViewIfNeeded();
    await shot("unlock-toast");
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("legio.ladder")));
    expect(saved.step === 1 && saved.best === 1, `${theme}: ladder saved ${JSON.stringify(saved)}`);
    await ctx.close();
  }
  // 5. 360 px: next opponent and the picker
  {
    const { ctx, page, shot } = await open(theme, "360", 360);
    await page.goto(`${BASE}/?view=play`);
    await shot("360-next-opponent");
    await openSheet(page);
    await page.getByRole("switch", { name: /Climb the ladder/ }).click();
    await page.locator(".lvl-pick").scrollIntoViewIfNeeded();
    await shot("360-level-picker");
    await ctx.close();
  }
}
sf.kill();
await browser.close();
if (errors.length) {
  console.log("Problems:\n" + errors.join("\n"));
  process.exit(1);
}
console.log("Levels: no console errors, no overflow, ladder / picker / odds / toast checked.");
