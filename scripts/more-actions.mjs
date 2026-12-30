// Play › More (moves, draw, resign) on a phone (CC, 29 Dec 2026, from the monkey's note): with the board sticky at
// the top, More's actions could sit in a thin band between the board and the tab bar, or under the board. Checks at
// 360 and 390 wide (Chrome Pixel 7, WebKit iPhone 13), in games of 40 and 160 plies vs Tiro (the second: the More panel is taller than the screen): one tap
// on the More button, and without any other scrolling "Offer a draw", "Resign" and More's "New game" are fully on
// screen, clear of the board and the tab bar (the point a finger taps hits the button), at least 44 px tall; Resign
// works by two taps from there; closing More gives the sticky board back.   BASE=… OUT=… node scripts/more-actions.mjs
import { mkdirSync } from "node:fs";
import { Chess } from "chess.js";
import { chromium, devices, webkit } from "playwright-core";

const BASE = (process.env.BASE ?? "http://localhost:4173").replace(/\/$/, "");
const OUT = process.env.OUT ?? new URL("../screenshots/more-actions/", import.meta.url).pathname;
const TAG = process.env.TAG ?? "";
mkdirSync(OUT, { recursive: true });
let passed = 0;
const failures = [];
const ok = (c, m) => {
  if (!c) failures.push(m);
  else passed++;
  console.log(c ? "ok  " : "FAIL", m);
};

// games with no ending: a fixed walk (a quiet move that keeps the game going, rotating through the list); 40 plies
// (the move list fits) and 160 (the More panel is taller than the screen)
const START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
function walk(n) {
  const c = new Chess();
  const uci = [];
  for (let i = 0; uci.length < n && i < 5000; i++) {
    const ms = c.moves({ verbose: true });
    const fine = (x) => {
      c.move(x);
      const good = !c.isGameOver() && !c.inCheck();
      c.undo();
      return good;
    };
    const quiet = ms.filter((x) => !x.captured && fine(x));
    const m = (quiet.length ? quiet : ms.filter(fine))[i % Math.max(1, (quiet.length ? quiet : ms.filter(fine)).length)];
    if (!m) break;
    c.move(m);
    uci.push(m.from + m.to + (m.promotion ?? ""));
  }
  if (uci.length < n) throw new Error(`the walk stopped at ${uci.length} plies`);
  return uci;
}
const game = (uci) => ({ v: 1, mode: "engine", startFen: START, startFrom: "standard", nameW: "You", nameB: "Tiro", side: "w", odds: "none", exactDepth: 0, gameStep: 0, ladderGame: false, uci, evals: {}, outcome: null, undos: 0, paid: false, ladderLine: "", hint: null, evalText: "", flipped: false });
const GAMES = [
  ["40", game(walk(40))],
  ["160", game(walk(160))],
];

async function run(name, launch, device) {
  const browser = await launch();
  for (const [w, h, plies, GAME] of [
    [360, 740, ...GAMES[0]],
    [390, 844, ...GAMES[0]],
    [360, 740, ...GAMES[1]],
    [390, 844, ...GAMES[1]],
  ]) {
    const ctx = await browser.newContext({ ...device, viewport: { width: w, height: h }, serviceWorkers: "block" });
    await ctx.addInitScript((g) => {
      if (sessionStorage.getItem("seeded")) return;
      sessionStorage.setItem("seeded", "1");
      localStorage.setItem("legio.iconTip", "1");
      localStorage.setItem("legio.coachOffered", "1");
      localStorage.setItem("legio.playGame", JSON.stringify(g));
    }, GAME);
    const p = await ctx.newPage();
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.goto(`${BASE}/?view=play`);
    await p.waitForSelector(".view.play .toolbar--icons");
    await p.waitForTimeout(500);
    const tag = `${name} ${w} · ${plies} plies`;
    // like a player: the board at the top, then one tap on More
    const more = p.locator(".view.play .toolbar").getByRole("button", { name: /More: moves, draw, resign/ });
    const mb = await more.boundingBox();
    await p.touchscreen.tap(mb.x + mb.width / 2, mb.y + mb.height / 2);
    await p.waitForTimeout(900);
    await p.screenshot({ path: `${OUT}${TAG}${name}-${w}-${plies}-more-open.png` });
    const sheet = p.locator("#play-more");
    for (const label of [/^Offer a draw/, /^Resign/, /^New game$/]) {
      const b = sheet.getByRole("button", { name: label });
      const r = await b.evaluate((e) => {
        const q = e.getBoundingClientRect();
        const bar = document.querySelector(".tabbar")?.getBoundingClientRect();
        const hit = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2);
        return { top: q.top, bottom: q.bottom, h: q.height, barTop: bar ? bar.top : innerHeight, vh: innerHeight, mine: Boolean(hit && (hit === e || e.contains(hit))) };
      });
      ok(r.top >= 0 && r.bottom <= r.barTop + 0.5 && r.mine && r.h >= 44, `${tag}: "${label.source.replace(/[\^$]/g, "")}" fully on screen above the tab bar, not under the board (top ${Math.round(r.top)}, bottom ${Math.round(r.bottom)}, tab bar ${Math.round(r.barTop)}, ${Math.round(r.h)} px tall, hit ${r.mine})`);
    }
    // Resign by two taps from where it is
    const res = sheet.getByRole("button", { name: /^Resign/ });
    let rb = await res.boundingBox();
    await p.touchscreen.tap(rb.x + rb.width / 2, rb.y + rb.height / 2);
    await p.waitForTimeout(300);
    const again = sheet.getByRole("button", { name: "Tap again to resign" });
    ok((await again.count()) === 1, `${tag}: the first tap asks "Tap again to resign"`);
    rb = await again.boundingBox();
    await p.touchscreen.tap(rb.x + rb.width / 2, rb.y + rb.height / 2);
    await p.waitForTimeout(400);
    ok(/You resigned\. Tiro wins\./.test((await p.locator(".view.play .status").first().textContent()) ?? ""), `${tag}: resigned ("You resigned. Tiro wins.")`);
    await p.screenshot({ path: `${OUT}${TAG}${name}-${w}-${plies}-resigned.png` });
    // a new game, More open and closed again: the board is sticky again
    await p.locator(".view.play").getByRole("button", { name: /^New game/ }).first().click();
    await p.waitForSelector(".view.play .toolbar--icons");
    const m2 = await more.boundingBox();
    await p.touchscreen.tap(m2.x + m2.width / 2, m2.y + m2.height / 2);
    await p.waitForTimeout(600);
    const m3 = await more.boundingBox().catch(() => null);
    if (m3 && m3.y > 0 && m3.y + m3.height < h) await p.touchscreen.tap(m3.x + m3.width / 2, m3.y + m3.height / 2);
    else await more.click();
    await p.waitForTimeout(500);
    ok(!(await sheet.evaluate((e) => e.open)) && (await p.locator(".view.play .board-wrap--sticky").count()) === 1, `${tag}: More closed → the board is sticky again`);
    const over = await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);
    ok(over, `${tag}: no horizontal overflow`);
    if (errors.length) ok(false, `${tag}: page errors ${errors.join("; ")}`);
    await ctx.close();
  }
  await browser.close();
}

await run("chrome", () => chromium.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" }), devices["Pixel 7"]);
await run("webkit", () => webkit.launch(), devices["iPhone 13"]);
if (failures.length) {
  console.log(`FAIL ${failures.length} of ${passed + failures.length} checks`);
  process.exit(1);
}
console.log(`More actions: all ${passed} checks passed`);
