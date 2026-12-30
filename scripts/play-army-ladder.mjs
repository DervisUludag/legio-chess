// Regression for two bugs Derviş saw (28 Dec 2026):
// 1. an army edited in Battle › Edit armies leaked into Play (Play vs the computer started from it, even after a
//    reload while editing); "Play this army" and a ?fen=…&view=play link still start from the army;
// 2. with the ladder on, a win must move to the next opponent ("New game · vs Miles"), a loss one step down, a draw
//    stays; Centurio → Level I (bots → Stockfish); from Level V two wins in a row; the top stays; a custom-army game
//    leaves the ladder and says so. Games are seeded one move before the end (Qxf7# from a saved game).
//   BASE=http://localhost:4174 OUT=… node --import ./scripts/ts-register.mjs scripts/play-army-ladder.mjs
import { mkdirSync } from "node:fs";
import { chromium } from "playwright-core";
import { STEPS, TOP, TWO_WINS_FROM } from "../src/lib/ladder.ts";

const BASE = process.env.BASE ?? "http://localhost:4174";
const OUT = process.env.OUT ?? new URL("../screenshots/play-army-ladder/", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: true });
const errors = [];
let passed = 0;
const ok = (c, m) => {
  if (!c) throw new Error(`FAIL ${m}`);
  passed++;
  console.log("ok ", m);
};
const START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

async function open(seed = {}) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await ctx.route((u) => /(^|\.)(googleapis|firebaseapp)\.com$/.test(u.hostname), (r) => r.abort());
  await ctx.addInitScript((s) => {
    if (sessionStorage.getItem("seeded")) return;
    sessionStorage.setItem("seeded", "1");
    localStorage.setItem("legio.theme", "dark");
    localStorage.setItem("legio.iconTip", "1");
    localStorage.setItem("legio.coachOffered", "1");
    for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v);
  }, seed);
  const p = await ctx.newPage();
  p.on("pageerror", (e) => errors.push(e.message));
  p.ctx = ctx;
  return p;
}
const pieces = (p) => p.$$eval(".board [data-sq]", (els) => els.filter((e) => / [wb][KQRBNP]$/.test(e.getAttribute("data-label"))).length);
const at = (p, s) => p.locator(`.board [data-sq="${s}"]`).getAttribute("data-label").then((l) => l.split(" ")[1] ?? null);

// 1. the editor's army stays in Battle
{
  const p = await open();
  await p.goto(`${BASE}/?battle=queen-vs-2-rooks`);
  await p.waitForSelector(".board--interactive");
  const armyPieces = await pieces(p);
  // edit: remove a white piece
  const w = await p.$$eval(".board [data-sq]", (els) => els.map((e) => e.getAttribute("data-label")).filter((l) => / w[QRBN]$/.test(l)).map((l) => l.split(" ")[0]));
  await p.locator(`.board [data-sq="${w[0]}"]`).click();
  await p.locator(".edit-acts .ibtn").first().click();
  ok((await pieces(p)) === armyPieces - 1, "edited the army in Battle › Edit armies");
  // a reload while editing (the address bar carries the army), then the Play tab
  await p.reload();
  await p.waitForSelector(".board--interactive");
  await p.locator(".tabbar").getByRole("button", { name: "Play" }).click();
  await p.getByRole("button", { name: /Start the game/ }).click();
  await p.waitForSelector(".stage .board");
  await p.waitForTimeout(300);
  ok((await pieces(p)) === 32 && (await at(p, "e2")) === "wP" && (await at(p, "d8")) === "bQ", "Play vs the computer starts from normal chess, not the edited army");
  await p.screenshot({ path: `${OUT}1-play-standard-after-edit.png` });
  // a reload on Play's setup (the Battle army is still in the address): normal chess again (monkey, 29 Dec 2026)
  await p.evaluate(() => localStorage.removeItem("legio.playGame"));
  await p.goto(`${BASE}/?battle=queen-vs-2-rooks`);
  await p.waitForSelector(".board--interactive");
  await p.locator(`.board [data-sq="${w[0]}"]`).click();
  await p.locator(".edit-acts .ibtn").first().click();
  await p.locator(".tabbar").getByRole("button", { name: "Play" }).click();
  await p.getByRole("button", { name: /Start the game/ }).waitFor();
  const playUrl = p.url();
  ok(/[?&]fen=/.test(playUrl) && /army=0/.test(playUrl), `Play's address keeps the Battle army but says army=0 (${playUrl.replace(BASE, "")})`);
  await p.reload();
  await p.getByRole("button", { name: /Start the game/ }).click();
  await p.waitForSelector(".stage .board");
  await p.waitForTimeout(300);
  ok((await pieces(p)) === 32 && (await at(p, "d8")) === "bQ", "a reload on Play's setup, then Start: normal chess, not the Battle army");
  ok(JSON.parse(await p.evaluate(() => localStorage.getItem("legio.playGame"))).startFrom === "standard", "the saved game says startFrom standard");
  await p.locator(".tabbar").getByRole("button", { name: "Battle" }).click();
  await p.waitForSelector(".board--interactive");
  ok((await pieces(p)) === armyPieces - 1, "and Battle still has the edited army after that reload");
  await p.screenshot({ path: `${OUT}1b-reload-on-play-standard.png` });
  // Home's Play now: normal chess too
  await p.evaluate(() => localStorage.removeItem("legio.playGame"));
  await p.goto(`${BASE}/`);
  await p.getByRole("button", { name: /Play now/ }).click();
  await p.waitForSelector(".stage .board");
  await p.waitForTimeout(300);
  ok((await pieces(p)) === 32, "Home › Play now: normal chess");
  // "Play this army" from the editor: the army
  await p.evaluate(() => localStorage.removeItem("legio.playGame"));
  await p.goto(`${BASE}/?battle=queen-vs-2-rooks`);
  await p.waitForSelector(".board--interactive");
  const n = await pieces(p);
  await p.getByRole("button", { name: /Play (this army|it yourself)/i }).first().click();
  if (await p.getByRole("button", { name: /Start the game/ }).count()) await p.getByRole("button", { name: /Start the game/ }).click();
  await p.waitForSelector(".stage .board");
  await p.waitForTimeout(300);
  ok((await pieces(p)) === n, `"Play this army" starts from the army (${n} pieces)`);
  // the army game's address has no army=0: a reload (no saved game yet to resume) starts from the army again
  ok(!/army=0/.test(p.url()), `the army game's address has no army=0 (${p.url().replace(BASE, "")})`);
  await p.evaluate(() => localStorage.removeItem("legio.playGame"));
  await p.reload();
  if (await p.getByRole("button", { name: /Start the game/ }).count()) await p.getByRole("button", { name: /Start the game/ }).click();
  await p.waitForSelector(".stage .board");
  await p.waitForTimeout(300);
  ok((await pieces(p)) === n, `a reload of the army game's Play: the army again (${n} pieces)`);
  // a ?fen=…&view=play link: the army
  await p.evaluate(() => localStorage.removeItem("legio.playGame"));
  await p.goto(`${BASE}/?fen=${encodeURIComponent("4k3/8/2n1p3/8/3Q4/8/8/4K3")}&view=play`);
  await p.getByRole("button", { name: /Start the game/ }).click();
  await p.waitForSelector(".stage .board");
  ok((await pieces(p)) === 5, "a ?fen=…&view=play link starts from that position");
  await p.ctx.close();
}

// 2. the ladder: a game seeded one move before the end
const UCI = ["e2e4", "e7e5", "f1c4", "b8c6", "d1h5", "g8f6"];
const game = (step, extra = {}) => ({
  v: 1, startFen: START, startFrom: "standard", nameW: "White", nameB: "Black", mode: "engine", side: "w", odds: "none", exactDepth: 0,
  gameStep: step, ladderGame: true, uci: UCI, evals: {}, outcome: null, undos: 0, paid: false, ladderLine: "", hint: null, evalText: "", flipped: false, ...extra,
});
async function finish(step, how, ladder = { step, best: step, streak: 0, at: 1 }, extra = {}) {
  const p = await open({ "legio.ladderOn": "1", "legio.ladder": JSON.stringify(ladder), "legio.playGame": JSON.stringify(game(step, extra)), "legio.playMode": "engine" });
  await p.goto(`${BASE}/?view=play`);
  await p.waitForSelector(".stage .board--interactive");
  if (how === "win") {
    await p.locator('.board [data-sq="h5"]').click();
    await p.locator('.board [data-sq="f7"]').click();
  } else {
    await p.locator(".toolbar .ibtn").last().click();
    await p.getByRole("button", { name: /^Resign/ }).click();
    await p.getByRole("button", { name: /Tap again to resign/ }).click();
  }
  await p.waitForSelector(".status--end", { timeout: 10000 });
  await p.waitForTimeout(400);
  const btn = (await p.locator(".btn--primary", { hasText: "New game" }).first().textContent()).trim();
  const now = JSON.parse(await p.evaluate(() => localStorage.getItem("legio.ladder")));
  const line = (await p.locator(".ladder-line").textContent().catch(() => "")) ?? "";
  return { p, btn, now, line };
}
{
  let r = await finish(0, "win");
  ok(r.now.step === 1 && /vs Miles/.test(r.btn), `beat Tiro → "${r.btn}" (step ${r.now.step})`);
  await r.p.screenshot({ path: `${OUT}2-beat-tiro-next-miles.png` });
  await r.p.getByRole("button", { name: /New game · vs Miles/ }).click();
  await r.p.waitForSelector(".plate--top .plate__name");
  ok((await r.p.locator(".plate--top .plate__name").textContent()).trim() === "Miles", "the next game is against Miles");
  await r.p.ctx.close();
  r = await finish(1, "loss");
  ok(r.now.step === 0 && /vs Tiro/.test(r.btn), `lost to Miles → one step down: "${r.btn}"`);
  await r.p.ctx.close();
  r = await finish(3, "win");
  ok(r.now.step === 4 && r.btn.includes(STEPS[4].name), `beat Centurio (the last bot) → Stockfish: "${r.btn}"`);
  await r.p.ctx.close();
  r = await finish(TWO_WINS_FROM, "win");
  ok(r.now.step === TWO_WINS_FROM && r.now.streak === 1 && /once more/.test(r.line), `${STEPS[TWO_WINS_FROM].name}: one win → "${r.line.trim()}"`);
  await r.p.ctx.close();
  r = await finish(TWO_WINS_FROM, "win", { step: TWO_WINS_FROM, best: TWO_WINS_FROM, streak: 1, at: 1 });
  ok(r.now.step === TWO_WINS_FROM + 1, `${STEPS[TWO_WINS_FROM].name}: the second win in a row → ${STEPS[TWO_WINS_FROM + 1].name}`);
  await r.p.ctx.close();
  r = await finish(TOP, "win", { step: TOP, best: TOP, streak: 1, at: 1 });
  ok(r.now.step === TOP && /strongest/.test(r.line), `the top (${STEPS[TOP].name}): stays, "${r.line.trim()}"`);
  await r.p.ctx.close();
  // a custom-army game with the ladder on: no move, and it says why
  r = await finish(0, "win", { step: 0, best: 0, streak: 0, at: 1 }, { startFrom: "battle", ladderGame: false });
  ok(r.now.step === 0, "a custom-army win leaves the ladder where it was");
  ok(await r.p.locator("text=Custom armies: the ladder doesn't move").count(), "and says: Custom armies: the ladder doesn't move.");
  await r.p.screenshot({ path: `${OUT}3-custom-army-no-ladder.png` });
  await r.p.ctx.close();
}

await browser.close();
if (errors.length) {
  console.log("FAIL\n" + errors.join("\n"));
  process.exit(1);
}
console.log(`Play army + ladder: all ${passed} checks passed`);
