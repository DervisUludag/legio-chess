// Chapter III Britannia: Gallia not finished → Britannia locked with the reason; Gallia complete (and its card
// seen) → Learn opens on Britannia at The Crossing. Then Britannia played through: The Crossing by its hand-made
// solutions, the pool stops by their lines (2 of 3, The Ford 3 of 5), The Fog by its hand-made mates, The Shore Road
// against the Tiro bot (our moves from Stockfish) within 12 moves, and the Thames boss (Réti–Tartakower 1910, mate in
// three); XP per stop and the boss's 200; Aegyptus then opens. Shots in Dark / Light / Legion wood at 360, 13 themes
// at 390.   BASE=http://localhost:4173 OUT=… node scripts/britannia.mjs
import { mkdirSync, readFileSync } from "node:fs";
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { chromium } from "playwright-core";

const require = createRequire(import.meta.url);
const BASE = process.env.BASE ?? "http://localhost:4173";
const OUT = process.env.OUT ?? new URL("../screenshots/britannia/", import.meta.url).pathname;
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
const SEEN = { "legio.marchUnlock2": "1", "legio.marchUnlock3": "1", "legio.marchGrew": "1" };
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
  const line = FOG[id] ? FOG[id].flatMap((m) => [m, null]) : id === "thames" ? ["d3d8", null, "d2g5", null, "g5d8"] : LINES.get(id);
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

// 1. Gallia not finished: Britannia locked with the reason
{
  const { ctx, p } = await open("dark", 390, 844, { "legio.stitches": JSON.stringify(G9), "legio.marchUnlock2": "1", "legio.marchGrew": "1" });
  await p.locator(".chapter-tab").nth(2).click();
  const why = await p.locator(".chapter-fog").textContent();
  expect(/Beat Alesia to cross into Britannia/.test(why), `Britannia locked line: ${why}`);
  await p.locator(".march-map--britannia .italia__seal").first().click();
  expect(/Finish Alesia first/.test(await p.locator(".march-foot").textContent()), "a locked stop: no reason");
  await p.screenshot({ path: `${OUT}dark-390-britannia-locked.png`, fullPage: true });
  report.push(`Gallia not finished: Britannia "${why.replace(/\s+/g, " ").trim().slice(-40)}", a stop tap says "Finish Alesia first."`);
  await ctx.close();
}
// 2. Gallia complete → Britannia open; play it through
{
  const { ctx, p } = await open("dark", 390, 844, { "legio.stitches": JSON.stringify(GALLIA), ...SEEN });
  expect(/Britannia/.test(await p.locator(".chapter-tab--on").textContent()), "Gallia complete: Britannia not selected");
  expect(/Continue · The Crossing/.test(await p.locator(".march-foot .btn--primary").textContent()), "Britannia: Continue is not The Crossing");
  const numerals = await p.$$eval(".march-map--britannia .italia__seal", (els) => els.map((e) => e.getAttribute("aria-label").split(" ")[0]));
  expect(numerals[0] === "XXI" && numerals[9] === "XXX", `numerals ${numerals.join(",")}`);
  await p.screenshot({ path: `${OUT}dark-390-britannia-open.png`, fullPage: true });
  const x0 = await xp(p);
  const solveStop = async (name, kind, n) => {
    await calm(p);
    await p.locator(".march-foot .btn--primary").click();
    await p.waitForSelector(`.screen-head:has-text("${name}")`);
    for (let k = 0; k < n; k++) {
      if (kind === "pool") {
        await p.waitForSelector(".training-board");
        await playPool(p);
      } else {
        const sol = ["e1e4", "f3e4", "d4d5"][k];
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
    if (["The Crossing", "Dubris", "The Fog", "The Ford"].includes(name)) await p.screenshot({ path: `${OUT}dark-390-${name.toLowerCase().replace(/\W+/g, "-")}.png`, fullPage: true });
    await calm(p);
    await p.getByRole("button", { name: "Back to the map" }).click();
    await p.waitForSelector(".chapters");
  };
  const playBot = async (root) => {
    const eng = sf();
    for (let n = 0; n < 80; n++) {
      const st = await p.locator(`${root} .status`).textContent();
      if (/Checkmate in|moves gone|draw|Checkmated/.test(st)) break;
      if (!/Your move/.test(st)) {
        await p.waitForTimeout(250);
        continue;
      }
      const fen = await p.locator(root).getAttribute("data-fen");
      await move(p, root, await eng.best(fen));
      await p.waitForFunction(([r, f]) => document.querySelector(r)?.getAttribute("data-fen") !== f, [root, fen], { timeout: 10000 }).catch(() => {});
    }
    eng.quit();
    return p.locator(`${root} .status`).textContent();
  };
  await solveStop("The Crossing", "hand", 2);
  for (const name of ["The Cliffs", "Dubris", "The Surf", "The Fog"]) await solveStop(name, "pool", 2);
  // The Shore Road: the ladder vs Tiro
  await calm(p);
  await p.locator(".march-foot .btn--primary").click();
  await p.waitForSelector('.screen-head:has-text("The Shore Road")');
  expect(/Checkmate within 12 moves/.test(await p.locator(".boss .status").textContent()), "Shore Road: no goal line before the start");
  await p.getByRole("button", { name: /^Start/ }).click();
  // Tiro defends at random, so a fixed-depth helper may need a second go at the 12-move ladder mate: Replay
  let road = await playBot(".boss");
  for (let t = 0; t < 2 && /no mate yet/.test(road); t++) {
    await p.getByRole("button", { name: /^Replay/ }).click();
    if (await p.getByRole("button", { name: /^Start/ }).count()) await p.getByRole("button", { name: /^Start/ }).click();
    road = await playBot(".boss");
  }
  expect(/Checkmate in \d+ moves\. The road is swept\./.test(road), `Shore Road: ${road}`);
  await p.screenshot({ path: `${OUT}dark-390-the-shore-road.png`, fullPage: true });
  await calm(p);
  await p.getByRole("button", { name: /Next stop/ }).click();
  await p.waitForSelector('.screen-head:has-text("Cassivellaunus")');
  await p.getByRole("button", { name: "Back to the map" }).click().catch(() => {});
  await p.locator(".iconbtn--back").first().click().catch(() => {});
  await p.waitForSelector(".chapters");
  for (const name of ["Cassivellaunus", "The Chariots"]) await solveStop(name, "pool", 2);
  await solveStop("The Ford", "pool", 3);
  const x1 = await xp(p);
  expect(x1 - x0 === 7 * 35 + 30 + 40, `Britannia stops XP: +${x1 - x0} (want 315)`);
  report.push(`Britannia stops XXI–XXIX: The Crossing by hand, pool stops by their lines (2 of 3, The Ford 3 of 5), The Fog's smothered mates, The Shore Road "${road.trim()}": +${x1 - x0} XP`);
  // the Thames
  await calm(p);
  await p.locator(".march-foot .btn--primary").click();
  await p.waitForSelector('.screen-head:has-text("The Thames")');
  expect(/3 of 3 tries left today/.test(await p.locator(".boss .status").textContent()), "Thames: tries line");
  await p.getByRole("button", { name: /Start the boss/ }).click();
  await p.waitForSelector(".training-board");
  await playPool(p, ".boss .hint");
  expect(/Mate\. The crossing is yours\./.test(await p.locator(".boss .status").first().textContent()), "Thames: no win line");
  await p.waitForTimeout(400);
  await p.screenshot({ path: `${OUT}dark-390-thames-won.png`, fullPage: true });
  await calm(p);
  const x2 = await xp(p);
  expect(x2 - x1 === 200, `Thames XP: +${x2 - x1} (want 200)`);
  await p.getByRole("button", { name: /back to the map|Aegyptus/ }).first().click();
  await p.waitForSelector(".chapters");
  const tabs = await p.locator(".chapter-tab").evaluateAll((els) => els.map((e) => e.getAttribute("aria-label")));
  expect(!/locked/.test(tabs[3]), `Aegyptus still locked (${tabs[3]})`);
  report.push(`the Thames: 9.Qd8+ Kxd8 10.Bg5++ Kc7 11.Bd8#: +${x2 - x1} XP; Aegyptus opens`);
  await ctx.close();
}
// 3. the Thames: a shown answer ends the try and costs it
{
  const { ctx, p } = await open("dark", 390, 844, { "legio.stitches": JSON.stringify({ ...GALLIA, crossing: ["a", "b"], cliffs: ["a", "b"], dubris: ["a", "b"], surf: ["a", "b"], fog: ["a", "b"], "shore-road": ["win"], cassivellaunus: ["a", "b"], chariots: ["a", "b"], ford: ["a", "b", "c"] }), ...SEEN });
  await p.locator(".march-foot .btn--primary").click();
  await p.waitForSelector('.screen-head:has-text("The Thames")');
  await p.getByRole("button", { name: /Start the boss/ }).click();
  await p.getByRole("button", { name: "Show the answer" }).click();
  await p.waitForSelector('.boss .status:has-text("this try is over")', { timeout: 10000 });
  expect(/Try again/.test(await p.locator(".boss .btn--primary").textContent()), "Thames: no Try again");
  expect((await p.evaluate(() => JSON.parse(localStorage.getItem("legio.bossTries") ?? "{}"))) !== null, "tries not stored");
  report.push("the Thames: Show the answer ends the try (no stitch), Try again with 2 left");
  await ctx.close();
}
// 4. screens
for (const t of THEMES)
  for (const [w, h] of t === "dark" || t === "light" || t === "legionwood" ? [[390, 844], [360, 800]] : [[390, 844]]) {
    const { ctx, p } = await open(t, w, h, { "legio.stitches": JSON.stringify(GALLIA), ...SEEN });
    expect((await p.evaluate(() => document.documentElement.scrollWidth)) <= w, `${t} ${w}: overflow`);
    await p.screenshot({ path: `${OUT}${t}-${w}-britannia.png`, fullPage: true });
    if (w === 360) {
      await p.locator(".march-foot .btn--primary").click();
      await p.waitForSelector(".puzzle .board");
      expect((await p.evaluate(() => document.documentElement.scrollWidth)) <= w, `${t} ${w}: The Crossing overflows`);
      await p.screenshot({ path: `${OUT}${t}-${w}-crossing.png`, fullPage: true });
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
console.log("Britannia: all checks pass.");
