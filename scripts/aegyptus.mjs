// Chapter IV Aegyptus: Britannia not finished → Aegyptus locked with the reason; Britannia complete (and its card
// seen) → Learn opens on Aegyptus at The Harbour. Then Aegyptus played through: the pool stops by their lines (2 of 3,
// The Nile 3 of 5), The Siege Lines by their drawing lines, and the Pharos boss (the Immortal Game's finish, mate in
// three); XP per stop and the boss's 250; Germania then opens. Shots in Dark / Light / Legion wood at 360, 13 themes at
// 390.   BASE=http://localhost:4173 OUT=… node scripts/aegyptus.mjs
import { mkdirSync, readFileSync } from "node:fs";
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { chromium } from "playwright-core";

const require = createRequire(import.meta.url);
const BASE = process.env.BASE ?? "http://localhost:4173";
const OUT = process.env.OUT ?? new URL("../screenshots/aegyptus/", import.meta.url).pathname;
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
const G9 = { ...ITALIA, rhone: ["a", "b"], bibracte: ["a", "b"], aedui: ["a", "b"], sequani: ["a", "b"], belgae: ["a", "b"], veneti: ["a", "b"], "rhine-bridge": ["a", "b"], avaricum: ["a", "b"], gergovia: ["a", "b", "c"] };
const GALLIA = { ...G9, alesia: ["win"] };
const B9 = { ...GALLIA, crossing: ["a", "b"], cliffs: ["a", "b"], dubris: ["a", "b"], surf: ["a", "b"], fog: ["a", "b"], "shore-road": ["win"], cassivellaunus: ["a", "b"], chariots: ["a", "b"], ford: ["a", "b", "c"] };
const BRITANNIA = { ...B9, thames: ["win"] };
const SEEN = { "legio.marchUnlock2": "1", "legio.marchUnlock3": "1", "legio.marchUnlock4": "1", "legio.marchGrew": "1" };
// the fixed lines of src/lib/aegyptus.ts: your moves only
const SIEGE = { EFmqu: ["g7c7", "c7b7", "b7a7"], "00XCT": ["d5h5", "h5h7"], "siege-stalemate": ["g1h1"] };
// the hand-made lines (src/lib/britannia.ts): your moves only
const FOG = { "fog-one": ["g5f7"], "fog-philidor": ["c4g8", "h6f7"], "fog-queenside": ["e5b8", "a6c7"] };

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
  const line = SIEGE[id] ? SIEGE[id].flatMap((m) => [m, null]) : id === "pharos" ? ["f5g7", null, "f3f6", null, "d6e7"] : LINES.get(id);
  for (let i = 0; i < line.length; i += 2) {
    if (!line[i]) continue;
    await p.waitForFunction(() => /Find the best move|Keep going/.test(document.querySelector(".training-board .status")?.textContent ?? ""), null, { timeout: 8000 });
    await move(p, ".training-board", line[i]);
  }
  if (end) await p.waitForSelector(end, { timeout: 8000 });
  else await p.waitForFunction(() => /Solved/.test(document.querySelector(".training-board .status")?.textContent ?? ""), null, { timeout: 8000 });
  // the line's last ply may be a reply (pool lines end with your move; FOG's padding nulls are skipped above)
  return id;
}

// 1. Britannia not finished: Aegyptus locked with the reason
{
  const { ctx, p } = await open("dark", 390, 844, { "legio.stitches": JSON.stringify(B9), "legio.marchUnlock2": "1", "legio.marchUnlock3": "1", "legio.marchGrew": "1" });
  await p.locator(".chapter-tab").nth(3).click();
  const why = await p.locator(".chapter-fog").textContent();
  expect(/Beat The Thames to cross into Aegyptus/.test(why), `Aegyptus locked line: ${why}`);
  await p.screenshot({ path: `${OUT}dark-390-aegyptus-locked.png`, fullPage: true });
  report.push(`Britannia not finished: Aegyptus "${why.replace(/\s+/g, " ").trim().slice(-42)}"`);
  await ctx.close();
}
// 2. Britannia complete → Aegyptus open; play it through
{
  const { ctx, p } = await open("dark", 390, 844, { "legio.stitches": JSON.stringify(BRITANNIA), ...SEEN });
  expect(/Aegyptus/.test(await p.locator(".chapter-tab--on").textContent()), "Britannia complete: Aegyptus not selected");
  expect(/Continue · The Harbour/.test(await p.locator(".march-foot .btn--primary").textContent()), "Aegyptus: Continue is not The Harbour");
  await p.screenshot({ path: `${OUT}dark-390-aegyptus-open.png`, fullPage: true });
  const x0 = await xp(p);
  const solveStop = async (name, n) => {
    await calm(p);
    await p.locator(".march-foot .btn--primary").click();
    await p.waitForSelector(`.screen-head:has-text("${name}")`);
    for (let k = 0; k < n; k++) {
      await p.waitForSelector(".training-board");
      await playPool(p);
      await calm(p);
      if (k < n - 1) {
        const old = await p.locator(".training-board").getAttribute("data-puzzle");
        await p.getByRole("button", { name: "Next position" }).click();
        await p.waitForSelector(`.training-board:not([data-puzzle="${old}"])`);
      }
    }
    await p.waitForSelector(`button:has-text("Next stop"), button:has-text("back to the map")`, { timeout: 8000 }).catch(() => errors.push(`${name}: not passed`));
    if (["The Harbour", "The Greek Gift", "The Siege Lines", "The Nile"].includes(name)) await p.screenshot({ path: `${OUT}dark-390-${name.toLowerCase().replace(/\W+/g, "-")}.png`, fullPage: true });
    await calm(p);
    await p.getByRole("button", { name: "Back to the map" }).click();
    await p.waitForSelector(".chapters");
  };
  for (const name of ["The Harbour", "The Palace", "The Canal", "The Library", "The Causeway", "The Granary", "The Greek Gift", "The Siege Lines"]) await solveStop(name, 2);
  await solveStop("The Nile", 3);
  const x1 = await xp(p);
  expect(x1 - x0 === 8 * 35 + 40, `Aegyptus stops XP: +${x1 - x0} (want 320)`);
  report.push(`Aegyptus stops XXXI–XXXIX played by their lines (2 of 3, The Nile 3 of 5; the Siege Lines by their drawing lines): +${x1 - x0} XP`);
  // the Pharos
  await calm(p);
  await p.locator(".march-foot .btn--primary").click();
  await p.waitForSelector('.screen-head:has-text("The Pharos")');
  expect(/Mate in three\. 3 of 3 tries left today/.test(await p.locator(".boss .status").textContent()), "Pharos: tries line");
  await p.getByRole("button", { name: /Start the boss/ }).click();
  await p.waitForSelector(".training-board");
  await playPool(p, ".boss .hint");
  expect(/Mate\. The lighthouse is yours\./.test(await p.locator(".boss .status").first().textContent()), "Pharos: no win line");
  await p.waitForTimeout(400);
  await p.screenshot({ path: `${OUT}dark-390-pharos-won.png`, fullPage: true });
  await calm(p);
  const x2 = await xp(p);
  expect(x2 - x1 === 250, `Pharos XP: +${x2 - x1} (want 250)`);
  await p.getByRole("button", { name: /back to the map|Germania/ }).first().click();
  await p.waitForSelector(".chapters");
  const tabs = await p.locator(".chapter-tab").evaluateAll((els) => els.map((e) => e.getAttribute("aria-label")));
  expect(!/locked/.test(tabs[4]), `Germania still locked (${tabs[4]})`);
  report.push(`the Pharos: 21.Nxg7+ Kd8 22.Qf6+ Nxf6 23.Be7#: +${x2 - x1} XP; Germania opens`);
  await ctx.close();
}
// 3. screens
for (const t of THEMES)
  for (const [w, h] of t === "dark" || t === "light" || t === "legionwood" ? [[390, 844], [360, 800]] : [[390, 844]]) {
    const { ctx, p } = await open(t, w, h, { "legio.stitches": JSON.stringify(BRITANNIA), ...SEEN });
    expect((await p.evaluate(() => document.documentElement.scrollWidth)) <= w, `${t} ${w}: overflow`);
    await p.screenshot({ path: `${OUT}${t}-${w}-aegyptus.png`, fullPage: true });
    if (w === 360) {
      await p.locator(".march-foot .btn--primary").click();
      await p.waitForSelector(".training-board");
      expect((await p.evaluate(() => document.documentElement.scrollWidth)) <= w, `${t} ${w}: The Harbour overflows`);
      await p.screenshot({ path: `${OUT}${t}-${w}-harbour.png`, fullPage: true });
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
console.log("Aegyptus: all checks pass.");
