// Captured pieces on the plates (CC / Derviş, 28 Dec 2026). Seeded Play games (a friend on this device):
// a short exchange, a promoted queen that is then taken (the queen shows although White still has its own: derived
// from the moves), a crowded game at 360 px (one line, "+k" fold, the plate keeps its height, the board does not
// move down), the Battle replay's plates, and the plates' spoken text. 360 / 390 / desktop screenshots.
//   BASE=http://localhost:4174 OUT=… node --import ./scripts/ts-register.mjs scripts/captures.mjs
import { mkdirSync } from "node:fs";
import { Chess } from "chess.js";
import { chromium } from "playwright-core";
import { capturesOf, materialLead } from "../src/lib/captures.ts";
import { fromFen } from "../src/lib/position.ts";

const BASE = process.env.BASE ?? "http://localhost:4174";
const OUT = process.env.OUT ?? new URL("../screenshots/captures/", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: true });
const errors = [];
const report = [];
const expect = (c, m) => c || errors.push(m);
const START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

const game = (uci, mode = "friend") => ({
  v: 1, startFen: START, startFrom: "standard", nameW: "White", nameB: "Black", mode, side: "w", odds: "none", exactDepth: 0,
  gameStep: null, ladderGame: false, uci, evals: {}, outcome: null, undos: 0, paid: false, ladderLine: "", hint: null, evalText: "", flipped: false,
});
const sanToUci = (sans) => {
  const c = new Chess();
  return sans.split(" ").map((s) => {
    const m = c.move(s);
    return m.from + m.to + (m.promotion ?? "");
  });
};
/** What the plates should say, worked out here with the same module. */
const want = (uci) => {
  const c = new Chess();
  for (const u of uci) c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
  const caps = capturesOf(c.history({ verbose: true }));
  const lead = materialLead(fromFen(c.fen()));
  return { caps, lead };
};
// a capture-heavy game: always take something when possible (the cheapest taker first), else a quiet move
function greedy(plies) {
  const c = new Chess();
  const out = [];
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < plies && !c.isGameOver(); i++) {
    const ms = c.moves({ verbose: true });
    const caps = ms.filter((m) => m.captured && m.captured !== "k");
    const m = caps.length ? caps[Math.floor(rnd() * caps.length)] : ms[Math.floor(rnd() * ms.length)];
    c.move(m);
    out.push(m.from + m.to + (m.promotion ?? ""));
  }
  return out;
}

async function open(uci, w = 390, h = 844, mobile = true, mode = "friend") {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: mobile, hasTouch: mobile });
  await ctx.route((u) => /(^|\.)(googleapis|firebaseapp)\.com$/.test(u.hostname), (r) => r.abort());
  await ctx.addInitScript((g) => {
    if (sessionStorage.getItem("seeded")) return;
    sessionStorage.setItem("seeded", "1");
    localStorage.setItem("legio.theme", "dark");
    localStorage.setItem("legio.iconTip", "1");
    localStorage.setItem("legio.playMode", g?.mode ?? "friend");
    if (g) localStorage.setItem("legio.playGame", JSON.stringify(g));
  }, uci ? game(uci, mode) : null);
  const p = await ctx.newPage();
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => m.type() === "error" && !/502|ERR_FAILED|net::/.test(m.text()) && errors.push(m.text()));
  await p.goto(`${BASE}/?view=play`);
  await p.waitForSelector(".stage .plate");
  await p.waitForTimeout(400);
  return { ctx, p };
}
/** The two plates as read from the page (top = Black here, bottom = White). */
const plates = (p) =>
  p.$$eval(".stage .plate", (els) =>
    els.map((e) => ({
      pieces: [...e.querySelectorAll(".caps__p")].map((i) => i.getAttribute("src").match(/([wb][PNBRQ])\.svg$/)[1]),
      more: Number(e.querySelector(".caps__more")?.textContent.slice(1) ?? 0),
      lead: Number(e.querySelector(".caps__lead")?.textContent.slice(1) ?? 0),
      said: e.querySelector(".caps .sr-only")?.textContent ?? "",
      h: e.querySelector(".plate__body").getBoundingClientRect().height,
      overflow: (() => {
        const c = e.querySelector(".caps");
        return c ? c.scrollWidth > c.clientWidth + 1 : false;
      })(),
    })),
  );
const check = async (p, uci, label) => {
  const w = want(uci);
  const [top, bottom] = await plates(p);
  const got = { b: top, w: bottom };
  for (const c of ["w", "b"]) {
    const g = got[c];
    const all = g.more ? w.caps[c].slice(g.more) : w.caps[c];
    expect(JSON.stringify(g.pieces) === JSON.stringify(all), `${label}: ${c} plate shows ${g.pieces.join(" ")} (+${g.more}), want ${w.caps[c].join(" ")}`);
    const lead = Math.max(0, w.lead * (c === "w" ? 1 : -1));
    expect(g.lead === lead, `${label}: ${c} lead +${g.lead}, want +${lead}`);
    expect(!g.overflow, `${label}: ${c} strip overflows its line`);
  }
  return got;
};

// 1. a short exchange: 1.e4 d5 2.exd5 Qxd5 3.Nc3 Qxa2 4.Rxa2 (White +8: took 10, lost 2 pawns)
{
  const uci = sanToUci("e4 d5 exd5 Qxd5 Nc3 Qxa2 Rxa2");
  const { ctx, p } = await open(uci);
  const g = await check(p, uci, "exchange");
  expect(g.w.lead === 8 && g.b.lead === 0, `exchange: leads ${g.w.lead}/${g.b.lead}`);
  expect(/Took 1 pawn, 1 queen\. Ahead by 8\./.test(g.w.said), `exchange: spoken "${g.w.said}"`);
  await p.locator(".stage").screenshot({ path: `${OUT}1-exchange-390-stage.png` });
  await p.screenshot({ path: `${OUT}1-exchange-390.png` });
  report.push(`exchange: White took P Q (+8), Black took P P · spoken "${g.w.said.trim()}"`);
  await ctx.close();
}

// 2. a promoted queen is taken: Black's strip shows a queen while White's own queen is still on d1
{
  const uci = sanToUci("a4 h5 a5 h4 a6 h3 axb7 hxg2 bxa8=Q Bb7 Nc3 Bxa8");
  const { ctx, p } = await open(uci);
  const g = await check(p, uci, "promotion");
  expect(g.b.pieces.includes("wQ"), "promotion: Black's strip has no queen");
  expect(await p.locator('[data-sq="d1"][aria-label="d1 wQ"]').count(), "promotion: White's own queen is not on d1");
  await p.locator(".stage").screenshot({ path: `${OUT}2-promoted-queen-taken-390-stage.png` });
  report.push(`promoted queen taken: Black shows ${g.b.pieces.join(" ")} (White's own queen still on d1); White +${g.w.lead}`);
  await ctx.close();
}

// 3. crowded at 360 (and 390): one line, the fold, the plate height and the board position unchanged
{
  const uci = greedy(70);
  const empty = await open(null, 360, 780);
  await empty.p.getByRole("button", { name: /Play a friend · same phone/ }).click();
  await empty.p.waitForSelector(".board--interactive");
  await empty.p.waitForTimeout(300);
  const ref = await empty.p.evaluate(() => ({ board: document.querySelector(".stage .board").getBoundingClientRect().top + scrollY, h: document.querySelector(".plate__body").getBoundingClientRect().height }));
  await empty.ctx.close();
  for (const [w, h] of [[360, 780], [390, 844]]) {
    const { ctx, p } = await open(uci, w, h);
    const g = await check(p, uci, `crowded ${w}`);
    const now = await p.evaluate(() => ({ board: document.querySelector(".stage .board").getBoundingClientRect().top + scrollY }));
    expect(Math.abs(now.board - ref.board) < 1, `crowded ${w}: the board moved from ${ref.board} to ${now.board}`);
    expect(g.w.h === ref.h && g.b.h === ref.h, `crowded ${w}: plate height ${g.w.h}/${g.b.h}, want ${ref.h}`);
    expect(!(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth)), `crowded ${w}: page overflow`);
    await p.locator(".stage").screenshot({ path: `${OUT}3-crowded-${w}-stage.png` });
    await p.screenshot({ path: `${OUT}3-crowded-${w}.png` });
    report.push(`crowded ${w}: White ${want(uci).caps.w.length} taken (${g.w.pieces.length} shown, +${g.w.more} folded), Black ${want(uci).caps.b.length} (${g.b.pieces.length} shown, +${g.b.more}); one line, plate ${ref.h}px, board not moved`);
    await ctx.close();
  }
}

// 3b. the fullest plates: vs the computer at 360 (opponent name, "beginner bot", the dial; "You", "Your move")
{
  const uci = greedy(70);
  const { ctx, p } = await open(uci, 360, 780, true, "engine");
  const g = await check(p, uci, "crowded engine 360");
  expect(g.w.more + g.b.more > 0, "crowded engine 360: nothing folded into +k (the test should be crowded enough)");
  await p.locator(".stage").screenshot({ path: `${OUT}3b-crowded-engine-360-stage.png` });
  report.push(`crowded vs computer 360: You ${g.w.pieces.length} shown +${g.w.more} folded, bot ${g.b.pieces.length} shown +${g.b.more} folded; one line, no overflow`);
  await ctx.close();
}

// 4. desktop
{
  const uci = sanToUci("e4 d5 exd5 Qxd5 Nc3 Qxa2 Rxa2 Nc6 Bb5 Bd7 Bxc6 Bxc6");
  const { ctx, p } = await open(uci, 1440, 900, false);
  await check(p, uci, "desktop");
  await p.screenshot({ path: `${OUT}4-desktop-1440.png` });
  report.push("desktop 1440: the same strips");
  await ctx.close();
}

// 5. the Battle replay's plates
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await ctx.addInitScript(() => localStorage.setItem("legio.iconTip", "1"));
  const p = await ctx.newPage();
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto(`${BASE}/?battle=queen-vs-2-rooks&watch=1`);
  for (let i = 0; i < 240 && !(await p.$("[aria-label^='Replay game']")); i++) {
    const skip = p.getByRole("button", { name: "Show the final result" }).first();
    if (await skip.isVisible().catch(() => false)) await skip.click().catch(() => {});
    await p.waitForTimeout(500);
  }
  const btn = p.locator("[aria-label^='Replay game']").first();
  if (await btn.count()) {
    await p.getByText("Review the games").click();
    await p.waitForTimeout(300);
    await btn.click();
    await p.waitForSelector(".replay");
    await p.waitForTimeout(500);
    const [top, bottom] = await plates(p);
    expect(top.pieces.length + bottom.pieces.length + top.lead + bottom.lead > 0, "replay: no captures or lead shown at the end of the game");
    expect(!top.overflow && !bottom.overflow, "replay: a strip overflows");
    await p.locator(".replay .stage").screenshot({ path: `${OUT}5-battle-replay-390-stage.png` });
    report.push(`Battle replay (end of game 1): top ${top.pieces.join(" ")} +${top.lead}, bottom ${bottom.pieces.join(" ")} +${bottom.lead}`);
  } else errors.push("replay: the fight did not finish in time");
  await ctx.close();
}

await browser.close();
console.log(report.join("\n"));
if (errors.length) {
  console.log("FAIL\n" + errors.join("\n"));
  process.exit(1);
}
console.log("PASS");
