// Chapter V Germania: Aegyptus not finished → Germania locked with the reason; Aegyptus complete (and its card seen)
// → Learn opens on Germania at The Rhine. Then Germania played through: the mates against Tiro (K+Q in 10, K+R in
// 16), the square and the opposition by their solutions, the pawn across the Ems (promote in 20), the pool rook and
// pawn endings by their lines, Philidor's draw held 20 moves against Stockfish, the extra knight converted against
// Stockfish level 3 (mate in 80) and the Lucena boss against full-strength Stockfish (queen the pawn); our moves come
// from Stockfish (depth 12). XP per stop and the boss's 300; the march complete. Shots at 360 / 390.
//   BASE=http://localhost:4173 OUT=… node scripts/germania.mjs
import { mkdirSync, readFileSync } from "node:fs";
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { chromium } from "playwright-core";

const require = createRequire(import.meta.url);
const BASE = process.env.BASE ?? "http://localhost:4173";
const OUT = process.env.OUT ?? new URL("../screenshots/germania/", import.meta.url).pathname;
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
const A9 = { ...BRITANNIA, harbour: ["a", "b"], palace: ["a", "b"], canal: ["a", "b"], library: ["a", "b"], causeway: ["a", "b"], granary: ["a", "b"], "greek-gift": ["a", "b"], "siege-lines": ["a", "b"], nile: ["a", "b", "c"] };
const AEGYPTUS = { ...A9, pharos: ["win"] };
const SEEN = { "legio.marchUnlock2": "1", "legio.marchUnlock3": "1", "legio.marchUnlock4": "1", "legio.marchUnlock5": "1", "legio.marchGrew": "1" };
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
    best: (fen, depth = 12) => new Promise((res) => { on = (l) => l.startsWith("bestmove") && ((on = null), res(l.split(" ")[1])); p.stdin.write(`position fen ${fen}\ngo depth ${depth}\n`); }),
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
// Sturdy moves (test:all, 30 Dec 2026: a tap that missed left a piece selected, and the next "from" tap, a legal target
// of that piece, moved the wrong piece: "A piece fell" in Philidor). A stale selection is cleared first, and the
// second tap waits until the piece is really selected.
const selected = (p, root) => p.evaluate((r) => document.querySelector(`${r} .board .sq--selected`)?.getAttribute("data-sq") ?? null, root);
const move = async (p, root, u) => {
  await calm(p);
  const from = u.slice(0, 2);
  for (let i = 0; i < 3; i++) {
    const s = await selected(p, root);
    if (!s || s === from) break;
    await sq(p, root, s).click();
    await p.waitForTimeout(120);
  }
  for (let i = 0; i < 3 && (await selected(p, root)) !== from; i++) {
    await sq(p, root, from).click();
    await p.waitForFunction(([r, f]) => document.querySelector(`${r} .board .sq--selected`)?.getAttribute("data-sq") === f, [root, from], { timeout: 1500 }).catch(() => {});
  }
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

// 1. Aegyptus not finished: Germania locked with the reason
{
  const { ctx, p } = await open("dark", 390, 844, { "legio.stitches": JSON.stringify(A9), "legio.marchUnlock2": "1", "legio.marchUnlock3": "1", "legio.marchUnlock4": "1", "legio.marchGrew": "1" });
  await p.locator(".chapter-tab").nth(4).click();
  const why = await p.locator(".chapter-fog").textContent();
  expect(/Beat The Pharos to cross into Germania/.test(why), `Germania locked line: ${why}`);
  report.push(`Aegyptus not finished: Germania "${why.replace(/\s+/g, " ").trim().slice(-44)}"`);
  await ctx.close();
}
// 2. Aegyptus complete → Germania open; play it through
{
  const { ctx, p } = await open("dark", 390, 844, { "legio.stitches": JSON.stringify(AEGYPTUS), ...SEEN });
  expect(/Germania/.test(await p.locator(".chapter-tab--on").textContent()), "Aegyptus complete: Germania not selected");
  expect(/Continue · The Rhine/.test(await p.locator(".march-foot .btn--primary").textContent()), "Germania: Continue is not The Rhine");
  await p.screenshot({ path: `${OUT}dark-390-germania-open.png`, fullPage: true });
  const x0 = await xp(p);
  const enter = async (name) => {
    await calm(p);
    await p.locator(".march-foot .btn--primary").click();
    await p.waitForSelector(`.screen-head:has-text("${name}")`);
  };
  const leave = async (name, shot = false) => {
    await p.waitForSelector(`button:has-text("Next stop"), button:has-text("back to the map")`, { timeout: 8000 }).catch(() => errors.push(`${name}: not passed`));
    if (shot) await p.screenshot({ path: `${OUT}dark-390-${name.toLowerCase().replace(/\W+/g, "-")}.png`, fullPage: true });
    await calm(p);
    await p.getByRole("button", { name: "Back to the map" }).click().catch(() => {});
    if (!(await p.$(".chapters"))) await p.locator(".iconbtn--back").first().click();
    await p.waitForSelector(".chapters");
  };
  // depth: our side's search; the Eagles (Lucena vs full-strength Stockfish, 30 moves) needs a deeper one: at depth
  // 12 our side sometimes missed the bridge and ran out of moves (flaky on main too, 30 Dec 2026)
  const playBot = async (root, re, depth = 12) => {
    const eng = sf();
    // a time budget, not a count of polls: full-strength Stockfish on a busy machine used up the 200 polls (each
    // 250 ms while it thinks) before the boss ended ("Eagles: no march-complete button")
    const until = Date.now() + 8 * 60_000;
    for (let n = 0; n < 2000 && Date.now() < until; n++) {
      const st = await p.locator(`${root} .status`).textContent();
      if (re.test(st)) break;
      if (!/Your move/.test(st)) {
        await p.waitForTimeout(250);
        continue;
      }
      const fen = await p.locator(root).getAttribute("data-fen");
      await move(p, root, await eng.best(fen, depth));
      await p.waitForFunction(([r, f]) => document.querySelector(r)?.getAttribute("data-fen") !== f, [root, fen], { timeout: 15000 }).catch(() => {});
    }
    eng.quit();
    return (await p.locator(`${root} .status`).textContent()).trim();
  };
  const END = /Checkmate in|Promoted in|Held for|moves gone|draw|Checkmated|fell|queened/;
  const playout = async (name, want, shot = false) => {
    await enter(name);
    await p.getByRole("button", { name: /^Start/ }).click();
    const st = await playBot(".boss", END);
    expect(want.test(st), `${name}: ${st}`);
    await leave(name, shot);
    return st;
  };
  const puzzles = async (name, sols, shot = false) => {
    await enter(name);
    for (let k = 0; k < 2; k++) {
      await p.waitForSelector(".puzzle .board");
      await move(p, ".puzzle", sols[k]);
      await p.waitForSelector(".verdict--ok");
      await calm(p);
      if (k < 1) await p.getByRole("button", { name: "Next position" }).click();
    }
    await leave(name, shot);
  };
  const pool = async (name, shot = false) => {
    await enter(name);
    for (let k = 0; k < 2; k++) {
      await p.waitForSelector(".training-board");
      await playPool(p);
      await calm(p);
      if (k < 1) {
        const old = await p.locator(".training-board").getAttribute("data-puzzle");
        await p.getByRole("button", { name: "Next position" }).click();
        await p.waitForSelector(`.training-board:not([data-puzzle="${old}"])`);
      }
    }
    await leave(name, shot);
  };
  const res = {};
  res.rhine = await playout("The Rhine", /Checkmate in \d+ moves\. The Rhine is crossed\./);
  res.vetera = await playout("Castra Vetera", /Checkmate in \d+ moves\. The box is closed\./);
  await puzzles("The Square", ["f3e4", "b5b6"], true);
  await puzzles("The Clearing", ["e4e5", "c5c6"], true);
  // a mate on the way to the queen wins too ("Checkmate in 10 moves. Across the ford.")
  res.ems = await playout("The Ford of the Ems", /(Promoted|Checkmate) in \d+ moves\. Across the ford\./, true);
  await pool("The Watchtower");
  // an early draw (repetition, stalemate) before move 20 is held too: the app says "Held for 17 moves. …"
  res.philidor = await playout("Philidor's Line", /Held for \d+ moves\. Philidor's line holds\./, true);
  await pool("The Breakthrough");
  res.weser = await playout("The Weser", /Checkmate in \d+ moves\. The extra piece did the work\./, true);
  const x1 = await xp(p);
  expect(x1 - x0 === 4 * 35 + 5 * 30, `Germania stops XP: +${x1 - x0} (want 290)`);
  report.push(`Germania stops XLI–XLIX: ${Object.entries(res).map(([k, v]) => `${k} "${v.split(".")[0]}"`).join(", ")}; the square, the opposition, rook and pawn endings: +${x1 - x0} XP`);
  // the Eagles
  await enter("The Eagles");
  expect(/3 of 3 tries left today/.test(await p.locator(".boss .status").textContent()), "Eagles: tries line");
  await p.getByRole("button", { name: /Start the boss/ }).click();
  const st = await playBot(".boss", END, 20);
  // (a safe queen, or a mate on the way: both win)
  expect(/(Promoted|Checkmate) in \d+ moves\. The eagle is home\./.test(st), `Eagles: ${st}`);
  await p.waitForTimeout(400);
  await p.screenshot({ path: `${OUT}dark-390-eagles-won.png`, fullPage: true });
  await calm(p);
  const x2 = await xp(p);
  expect(x2 - x1 === 300, `Eagles XP: +${x2 - x1} (want 300)`);
  // (text, not role: the rank-up dialog may still hold the page modal)
  expect((await p.locator("button", { hasText: "The march is complete · back to the map" }).count()) === 1, "Eagles: no march-complete button");
  report.push(`the Eagles (Lucena vs full Stockfish): "${st}": +${x2 - x1} XP; the march is complete`);
  await ctx.close();
}
// 3. a lost Philidor try says why
{
  const { ctx, p } = await open("dark", 390, 844, { "legio.stitches": JSON.stringify({ ...AEGYPTUS, rhine: ["win"], vetera: ["win"], square: ["a", "b"], clearing: ["a", "b"], ems: ["win"], watchtower: ["a", "b"] }), ...SEEN });
  await p.locator(".march-foot .btn--primary").click();
  await p.waitForSelector('.screen-head:has-text("Philidor")');
  expect(/Hold the position for 20 moves against Stockfish/.test(await p.locator(".boss .status").textContent()), "Philidor: no goal line");
  report.push("Philidor: the goal line before the start");
  await ctx.close();
}
// 4. screens
for (const t of THEMES)
  for (const [w, h] of t === "dark" || t === "light" || t === "legionwood" ? [[390, 844], [360, 800]] : [[390, 844]]) {
    const { ctx, p } = await open(t, w, h, { "legio.stitches": JSON.stringify(AEGYPTUS), ...SEEN });
    expect((await p.evaluate(() => document.documentElement.scrollWidth)) <= w, `${t} ${w}: overflow`);
    await p.screenshot({ path: `${OUT}${t}-${w}-germania.png`, fullPage: true });
    await ctx.close();
  }
report.push("13 themes at 390 + Dark/Light/Legion wood at 360: no overflow");
await browser.close();
console.log(report.join("\n"));
if (errors.length) {
  console.log("Problems:\n" + errors.join("\n"));
  process.exit(1);
}
console.log("Germania: all checks pass.");
