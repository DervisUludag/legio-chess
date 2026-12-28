// Signifer's March chapter I (docs/MARCH_PLAN.md, step 1): old progress (the six stops done) carries over to I·1–6,
// the march opens on VII The Forum; VII–IX solved by taps; the Alpine Pass boss played to mate against Tiro (our
// moves from Stockfish, read off the boss board's data-fen); a give-up costs a try (3 a day); the boss pays 100 XP
// once; chapter II opens (under fog, coming soon). Shots: 13 themes at 390, Dark / Light / Legion wood at 360.
//   BASE=http://localhost:4173 OUT=… node scripts/march-ch1.mjs
import { mkdirSync } from "node:fs";
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { chromium } from "playwright-core";

const require = createRequire(import.meta.url);
const enginePath = require("stockfish/scripts/findEngine.js")();
const BASE = process.env.BASE ?? "http://localhost:4173";
const OUT = process.env.OUT ?? new URL("../screenshots/march/", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: true });
const errors = [];
const report = [];
const expect = (c, m) => c || errors.push(m);
const THEMES = ["dark", "light", "steel", "neon", "emerald", "ice", "blossom", "mint", "lilac", "legionwood", "walnut", "ebony", "greenwood"];
const WOOD = new Set(["legionwood", "walnut", "ebony", "greenwood"]);
// what a player who finished today's six stops has on the device
const OLD = { moves: ["N", "R", "B", "Q", "K"], castling: ["short", "long", "blocked"], notation: ["a", "b", "c"], values: ["a", "b", "c"], engine: ["a", "b", "c"], tactics: ["fork-knight", "fork-pawn", "pin-bishop"] };

function sf() {
  const p = spawn(process.execPath, [enginePath]);
  let buf = "";
  const waiters = [];
  p.stdout.on("data", (d) => {
    buf += d;
    let i;
    while ((i = buf.indexOf("\n")) >= 0) {
      const line = buf.slice(0, i);
      buf = buf.slice(i + 1);
      for (const w of [...waiters]) if (w.test(line)) (waiters.splice(waiters.indexOf(w), 1), w.done(line));
    }
  });
  const until = (re) => new Promise((done) => waiters.push({ test: (l) => re.test(l), done }));
  p.stdin.write("uci\n");
  return {
    best: async (fen) => {
      p.stdin.write(`position fen ${fen}\ngo depth 12\n`);
      return (await until(/^bestmove/)).split(" ")[1];
    },
    quit: () => p.kill(),
  };
}

async function open(theme, w, h, seed) {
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
  return { ctx, p };
}
const sq = (p, s) => p.locator(`.board [aria-label="${s}"], .board [aria-label^="${s} "]`).first();
// a rank-up dialog may open after a stitch: close it first
const calm = async (p) => {
  const d = p.locator("dialog.rankup[open] .btn--primary");
  if (await d.count()) await d.click();
  const u = p.locator('[aria-labelledby="unlock-title"] .unlock-card__close');
  if (await u.count()) await u.click();
};
const move = async (p, u) => {
  await calm(p);
  await sq(p, u.slice(0, 2)).click();
  await sq(p, u.slice(2, 4)).click();
};
const xp = (p) => p.evaluate(() => Number(localStorage.getItem("legio.xp")) || 0);

// 1. migration + VII–IX + boss, Dark 390
{
  const { ctx, p } = await open("dark", 390, 844, { "legio.stitches": JSON.stringify(OLD) });
  await p.goto(`${BASE}/?view=learn`);
  await p.waitForSelector(".chapters");
  const labels = await p.locator(".italia__seal").evaluateAll((els) => els.map((e) => e.getAttribute("aria-label")));
  expect(labels.length === 10 && labels.slice(0, 6).every((l) => /: done,/.test(l)), `migration: map stops not all done (${labels.join(" | ")})`);
  expect(/Continue · The Forum/.test(await p.locator(".march-foot .btn--primary").textContent()), "migration: Continue is not The Forum");
  const tabs = await p.locator(".chapter-tab").evaluateAll((els) => els.map((e) => e.getAttribute("aria-label")));
  expect(tabs.length === 5 && tabs.slice(1).every((t) => /locked/.test(t)), `chapters II–V not locked (${tabs.join(" | ")})`);
  await p.screenshot({ path: `${OUT}dark-390-migrated.png`, fullPage: true });
  report.push("migration: six old stops → I·1–6 done, Continue · The Forum, chapters II–V locked");

  const solve = async (stop, moves) => {
    await p.locator(".march-foot .btn--primary").click();
    await p.waitForSelector(`.screen-head:has-text("${stop}")`);
    for (const [i, u] of moves.entries()) {
      await move(p, u);
      await p.waitForSelector(".verdict, .pz-explain, text=/Right|Solved|Correct/", { timeout: 5000 }).catch(() => {});
      await calm(p);
      if (i < moves.length - 1) await p.getByRole("button", { name: "Next position" }).click();
    }
    await p.waitForSelector(`button:has-text("Next stop"), button:has-text("back to the map")`, { timeout: 5000 }).catch(() => errors.push(`${stop}: not passed after ${moves.length} solves`));
    await p.screenshot({ path: `${OUT}dark-390-${stop.toLowerCase().replace(/\W+/g, "-")}.png`, fullPage: true });
    await calm(p);
    await p.getByRole("button", { name: "Back to the map" }).click();
    await p.waitForSelector(".chapters");
  };
  const before = await xp(p);
  await solve("The Forum", ["d1d5", "d1g4"]);
  await solve("The Gate", ["e1d2", "d2f1"]);
  await solve("The Oath", ["b1b8", "h1a1"]);
  const afterStops = await xp(p);
  expect(afterStops - before === 3 * (2 * 5 + 25), `VII–IX XP: ${afterStops - before} (want 105)`);
  report.push(`VII–IX solved by taps (2 of 3 each): +${afterStops - before} XP`);

  // the boss: one give-up (a try spent), then a real win
  await calm(p);
  await p.locator(".march-foot .btn--primary").click();
  await p.waitForSelector(".boss");
  expect(/3 of 3 tries left/.test(await p.locator(".boss .status").textContent()), "boss: not 3 tries at first");
  await p.getByRole("button", { name: /Start the boss/ }).click();
  await p.getByRole("button", { name: "Give up this try" }).click();
  await p.waitForSelector(".boss button:has-text('Try again')");
  expect((await p.evaluate(() => JSON.parse(localStorage.getItem("legio.bossTries")).alps)) === 1, "boss: give-up did not spend a try");
  await p.getByRole("button", { name: /Try again/ }).click();
  const eng = sf();
  let plies = 0;
  for (let n = 0; n < 60; n++) {
    const st = await p.locator(".boss .status").textContent();
    if (/Checkmate in|moves gone|draw|Checkmated/.test(st)) break;
    if (!/Your move/.test(st)) {
      await p.waitForTimeout(250);
      continue;
    }
    const fen = await p.locator(".boss").getAttribute("data-fen");
    const u = await eng.best(fen);
    await move(p, u);
    plies++;
    await p.waitForFunction((f) => document.querySelector(".boss")?.getAttribute("data-fen") !== f, fen, { timeout: 10000 }).catch(() => {});
  }
  eng.quit();
  const st = await p.locator(".boss .status").textContent();
  expect(/Checkmate in \d+ moves/.test(st), `boss: not won (${st})`);
  await p.waitForTimeout(400);
  await p.screenshot({ path: `${OUT}dark-390-boss-won.png`, fullPage: true });
  await calm(p);
  const afterBoss = await xp(p);
  expect(afterBoss - afterStops === 100, `boss XP: ${afterBoss - afterStops} (want 100)`);
  report.push(`Alpine Pass: a give-up spends a try (2 left), then a mate vs Tiro (${plies} taps sent): +${afterBoss - afterStops} XP, "${st.trim()}"`);
  // replays pay nothing; chapter II opens
  // the boss beaten: back to the Italia map, where Gallia's unlock card plays
  await p.getByRole("button", { name: /Gallia is open · back to the map/ }).click();
  await p.waitForSelector('[aria-labelledby="unlock-title"]', { timeout: 5000 }).catch(() => errors.push("boss beaten: no unlock card on the map"));
  await p.screenshot({ path: `${OUT}dark-390-unlock.png` });
  await calm(p);
  const tab2 = await p.locator(".chapter-tab").nth(1).getAttribute("aria-label");
  expect(!/locked/.test(tab2), `chapter II still locked (${tab2})`);
  await p.locator(".chapter-tab").nth(1).click();
  // Gallia has its own map now (scripts/gallia-map.mjs): open = XI is the next stop, the walker on it
  await p.waitForSelector(".march-map--gallia .italia__base");
  const g = await p.$$eval(".italia__stop img", (els) => els.map((e) => e.getAttribute("src").replace(/.*seal-/, "")));
  expect(g[0] === "1-next.svg" && (await p.locator(".italia__walker").count()) === 1, `chapter II: not open (${g[0]})`);
  await p.screenshot({ path: `${OUT}dark-390-gallia-open.png`, fullPage: true });
  report.push("chapter II Gallia opens after the boss");
  await ctx.close();
}

// 2. 13 themes at 390 (old progress), and 360
for (const t of THEMES)
  for (const [w, h] of t === "dark" || t === "light" || t === "legionwood" ? [[390, 844], [360, 800]] : [[390, 844]]) {
    const { ctx, p } = await open(t, w, h, { "legio.stitches": JSON.stringify(OLD) });
    await p.goto(`${BASE}/?view=learn`);
    await p.waitForSelector(".chapters");
    expect((await p.evaluate(() => document.documentElement.scrollWidth)) <= w, `${t} ${w}: Learn overflows`);
    const small = await p.$$eval(".chapter-tab, .italia__seal", (els) => els.filter((e) => e.getBoundingClientRect().height < 44).length);
    expect(!small, `${t} ${w}: ${small} small targets`);
    await p.screenshot({ path: `${OUT}${t}-${w}-learn.png`, fullPage: true });
    if (w === 360) {
      await p.locator(".chapter-tab").nth(2).click();
      await p.screenshot({ path: `${OUT}${t}-${w}-britannia-locked.png`, fullPage: true });
      await p.locator(".chapter-tab").nth(0).click();
      await p.locator(".italia__seal").nth(6).click();
      await p.waitForSelector(".board");
      await p.screenshot({ path: `${OUT}${t}-${w}-forum.png`, fullPage: true });
    }
    await ctx.close();
  }
report.push("13 themes at 390 + Dark/Light/Legion wood at 360: no overflow, targets ≥ 44 px");

// 3. a new player: stop I is current, everything after locked
{
  const { ctx, p } = await open("dark", 390, 844, {});
  await p.goto(`${BASE}/?view=learn`);
  await p.waitForSelector(".chapters");
  expect(/Start · The March/.test(await p.locator(".march-foot .btn--primary").textContent()), "new player: not Start · The March");
  const road = await p.locator(".italia__stop").evaluateAll((els) => els.slice(6).map((e) => e.className));
  expect(road.length === 4 && road.every((c) => /locked/.test(c)), "new player: VII–X not locked");
  report.push("new player: Start · The March, VII–X locked");
  await ctx.close();
}

await browser.close();
console.log(report.join("\n"));
if (errors.length) {
  console.log("Problems:\n" + errors.join("\n"));
  process.exit(1);
}
console.log("March chapter I: all checks pass.");
