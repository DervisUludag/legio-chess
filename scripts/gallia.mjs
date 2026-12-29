// Chapter II Gallia and the unlock (Derviş: "finished chapter 1, chapter 2 doesn't unlock"). Scenarios: the six old
// stops done → Italia 6 / 10, a one-time "Italia grew" notice, Gallia locked with "Finish Italia: 3 stops left, then
// beat The Alpine Pass."; Italia complete → Gallia open on The Rhone. Then Gallia played through: pool stops by
// their lines (2 of 3, Gergovia 3 of 5), The Rhine Bridge by its solutions, Alesia's combination, then the game vs
// Miles to mate (our moves from Stockfish via the board's data-fen); XP per stop and the boss's 150; Britannia then
// opens (being prepared). Shots in Dark / Light / Legion wood at 360, 13 themes at 390.
//   BASE=http://localhost:4173 OUT=… node scripts/gallia.mjs
import { mkdirSync, readFileSync } from "node:fs";
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { chromium } from "playwright-core";

const require = createRequire(import.meta.url);
const BASE = process.env.BASE ?? "http://localhost:4173";
const OUT = process.env.OUT ?? new URL("../screenshots/gallia/", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: true });
const errors = [];
const report = [];
const expect = (c, m) => c || errors.push(m);
const THEMES = ["dark", "light", "steel", "neon", "emerald", "ice", "blossom", "mint", "lilac", "legionwood", "walnut", "ebony", "greenwood"];
const WOOD = new Set(["legionwood", "walnut", "ebony", "greenwood"]);
const LINES = new Map();
for (let n = 1; n <= 6; n++) for (const r of JSON.parse(readFileSync(`public/puzzles/v1/band-${n}.json`, "utf8"))) LINES.set(r[0], r[2].split(" ").slice(1));
const SIX = { moves: ["N", "R", "B", "Q", "K"], castling: ["a", "b", "c"], notation: ["a", "b", "c"], values: ["a", "b", "c"], engine: ["a", "b", "c"], tactics: ["a", "b", "c"] };
const ITALIA = { ...SIX, forum: ["a", "b"], gate: ["a", "b"], oath: ["a", "b"], alps: ["win"] };

function sf() {
  const p = spawn(process.execPath, [require("stockfish/scripts/findEngine.js")()]);
  let buf = "";
  let on = null;
  p.stdout.on("data", (d) => {
    buf += d;
    let i;
    while ((i = buf.indexOf("\n")) >= 0) {
      const l = buf.slice(0, i);
      buf = buf.slice(i + 1);
      on?.(l);
    }
  });
  p.stdin.write("uci\n");
  return {
    best: (fen) => new Promise((res) => { on = (l) => l.startsWith("bestmove") && ((on = null), res(l.split(" ")[1])); p.stdin.write(`position fen ${fen}\ngo depth 12\n`); }),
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
  await p.goto(`${BASE}/?view=learn`);
  await p.waitForSelector(".chapters");
  return { ctx, p };
}
const calm = async (p) => {
  const d = p.locator("dialog.rankup[open] .btn--primary");
  if (await d.count()) await d.click();
  const u = p.locator('[aria-labelledby="unlock-title"] .unlock-card__close');
  if (await u.count()) await u.click();
};
const sq = (p, root, s) => p.locator(`${root} .board [data-label="${s}"], ${root} .board [data-label^="${s} "]`).first();
const move = async (p, root, u) => {
  await calm(p);
  await sq(p, root, u.slice(0, 2)).click();
  await sq(p, root, u.slice(2, 4)).click();
};
const xp = (p) => p.evaluate(() => Number(localStorage.getItem("legio.xp")) || 0);
async function playPool(p, end = null) {
  const id = await p.locator(".training-board").getAttribute("data-puzzle");
  const line = LINES.get(id);
  for (let i = 0; i < line.length; i += 2) {
    await p.waitForFunction(() => /Find the best move|Keep going/.test(document.querySelector(".training-board .status")?.textContent ?? ""), null, { timeout: 8000 });
    await move(p, ".training-board", line[i]);
  }
  if (end) await p.waitForSelector(end, { timeout: 8000 });
  else await p.waitForFunction(() => /Solved/.test(document.querySelector(".training-board .status")?.textContent ?? ""), null, { timeout: 8000 });
  return id;
}

// 1. the six old stops done: Italia 6 / 10, the notice once, Gallia locked with the reason
{
  const { ctx, p } = await open("dark", 390, 844, { "legio.stitches": JSON.stringify(SIX) });
  expect(/6 \/ 10 stops/.test(await p.locator(".march-strip").textContent()), "old six: strip not 6 / 10");
  expect(/Italia grew/.test(await p.locator(".march-grew").textContent()), "old six: no Italia grew notice");
  await p.screenshot({ path: `${OUT}dark-390-old-six.png` });
  await p.locator(".chapter-tab").nth(1).click();
  const why = await p.locator(".chapter-fog").textContent();
  expect(/Finish Italia: 3 stops left, then beat The Alpine Pass\./.test(why), `Gallia locked line: ${why}`);
  await p.screenshot({ path: `${OUT}dark-390-gallia-locked.png` });
  await p.getByRole("button", { name: "Got it" }).click();
  await p.goto(`${BASE}/?view=learn`);
  await p.waitForSelector(".chapters");
  expect(!(await p.locator(".march-grew").count()), "the notice came back");
  report.push(`old six done: Italia 6 / 10, "Italia grew" once, Gallia: "${why.replace(/\s+/g, " ").trim().slice(-60)}"`);
  await ctx.close();
}
// 2. a new player: no notice
{
  const { ctx, p } = await open("dark", 390, 844, {});
  expect(!(await p.locator(".march-grew").count()), "a new player sees the Italia grew notice");
  await ctx.close();
}
// 3. Italia complete → Gallia open; play it through
{
  const { ctx, p } = await open("dark", 390, 844, { "legio.stitches": JSON.stringify(ITALIA), "legio.marchUnlock2": "1", "legio.marchGrew": "1" });
  expect(/Gallia/.test(await p.locator(".chapter-tab--on").textContent()), "Italia complete: Gallia not selected");
  expect(/Continue · The Rhone/.test(await p.locator(".march-foot .btn--primary").textContent()), "Gallia: Continue is not The Rhone");
  await p.screenshot({ path: `${OUT}dark-390-gallia-open.png`, fullPage: true });
  const x0 = await xp(p);
  const pool = ["The Rhone", "Bibracte", "The Aedui", "The Sequani", "The Belgae", "The Veneti"];
  const solveStop = async (name, kind, n) => {
    await calm(p);
    await p.locator(".march-foot .btn--primary").click();
    await p.waitForSelector(`.screen-head:has-text("${name}")`);
    for (let k = 0; k < n; k++) {
      if (kind === "pool") {
        await p.waitForSelector(".training-board");
        await playPool(p);
      } else {
        const sol = ["c4d5", "d4e5", "f4e5"][k];
        await p.waitForSelector(".puzzle .board");
        await move(p, ".puzzle", sol);
        await p.waitForSelector(".verdict--ok");
      }
      await calm(p);
      if (k < n - 1) {
        const old = kind === "pool" ? await p.locator(".training-board").getAttribute("data-puzzle") : null;
        await p.getByRole("button", { name: "Next position" }).click();
        if (old) await p.waitForSelector(`.training-board:not([data-puzzle="${old}"])`);
      }
    }
    await p.waitForSelector(`button:has-text("Next stop"), button:has-text("back to the map")`, { timeout: 8000 }).catch(() => errors.push(`${name}: not passed`));
    if (name === "The Rhone" || name === "The Rhine Bridge" || name === "Gergovia") await p.screenshot({ path: `${OUT}dark-390-${name.toLowerCase().replace(/\W+/g, "-")}.png`, fullPage: true });
    await calm(p);
    await p.getByRole("button", { name: "Back to the map" }).click();
    await p.waitForSelector(".chapters");
  };
  for (const name of pool) await solveStop(name, "pool", 2);
  await solveStop("The Rhine Bridge", "hand", 2);
  await solveStop("Avaricum", "pool", 2);
  await solveStop("Gergovia", "pool", 3);
  const x1 = await xp(p);
  expect(x1 - x0 === 8 * 35 + 40, `Gallia stops XP: +${x1 - x0} (want 320)`);
  report.push(`Gallia stops XI–XIX played by their lines (2 of 3, Gergovia 3 of 5, the Bridge by hand-made solutions): +${x1 - x0} XP`);
  // Alesia
  await calm(p);
  await p.locator(".march-foot .btn--primary").click();
  await p.waitForSelector('.screen-head:has-text("Alesia")');
  await p.getByRole("button", { name: /Start the boss/ }).click();
  await p.waitForSelector(".training-board");
  await playPool(p, ".boss"); // the combination done, part 2 opens at once
  await p.screenshot({ path: `${OUT}dark-390-alesia-part2.png`, fullPage: true });
  const eng = sf();
  for (let n = 0; n < 80; n++) {
    const st = await p.locator(".boss .status").textContent();
    if (/Checkmate in|moves gone|draw|Checkmated/.test(st)) break;
    if (!/Your move/.test(st)) {
      await p.waitForTimeout(250);
      continue;
    }
    const fen = await p.locator(".boss").getAttribute("data-fen");
    await move(p, ".boss", await eng.best(fen));
    await p.waitForFunction((f) => document.querySelector(".boss")?.getAttribute("data-fen") !== f, fen, { timeout: 10000 }).catch(() => {});
  }
  eng.quit();
  const st = await p.locator(".boss .status").textContent();
  expect(/Checkmate in \d+ moves/.test(st), `Alesia: not won (${st})`);
  await p.waitForTimeout(400);
  await p.screenshot({ path: `${OUT}dark-390-alesia-won.png`, fullPage: true });
  await calm(p);
  const x2 = await xp(p);
  expect(x2 - x1 === 150, `Alesia XP: +${x2 - x1} (want 150)`);
  await p.getByRole("button", { name: /back to the map|Britannia/ }).first().click();
  await p.waitForSelector(".chapters");
  const tabs = await p.locator(".chapter-tab").evaluateAll((els) => els.map((e) => e.getAttribute("aria-label")));
  expect(!/locked/.test(tabs[2]), `Britannia still locked (${tabs[2]})`);
  report.push(`Alesia: the skewer combination, then the game vs Miles "${st.trim()}": +${x2 - x1} XP; Britannia opens (being prepared)`);
  await ctx.close();
}
// 4. screens
for (const t of THEMES)
  for (const [w, h] of t === "dark" || t === "light" || t === "legionwood" ? [[390, 844], [360, 800]] : [[390, 844]]) {
    const { ctx, p } = await open(t, w, h, { "legio.stitches": JSON.stringify(ITALIA), "legio.marchUnlock2": "1", "legio.marchGrew": "1" });
    expect((await p.evaluate(() => document.documentElement.scrollWidth)) <= w, `${t} ${w}: overflow`);
    await p.screenshot({ path: `${OUT}${t}-${w}-gallia.png`, fullPage: true });
    if (w === 360) {
      await p.locator(".march-foot .btn--primary").click();
      await p.waitForSelector(".training-board");
      await p.screenshot({ path: `${OUT}${t}-${w}-rhone.png`, fullPage: true });
    }
    await ctx.close();
  }
report.push("13 themes at 390 + Dark/Light/Legion wood at 360: no overflow");
await browser.close();
console.log(report.join("\n"));
if (errors.length) {
  console.log("Problems:\n" + errors.join("\n"));
  process.exit(1);
}
console.log("Gallia: all checks pass.");
