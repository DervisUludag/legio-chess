// Edit armies keeps the page still (Derviş, iPhone: every edit jumped to the top). WebKit with the iPhone 13 profile
// (390×844, touch) and Chrome with a Pixel profile: scroll the board into view, then select, remove, swap, move to an
// empty square, undo and switch side by tapping a black piece. scrollY must stay within ±2 px after each.
// Before/after screenshots.   BASE=http://localhost:4174 OUT=… node scripts/builder-scroll.mjs
import { mkdirSync } from "node:fs";
import { chromium, devices, webkit } from "playwright-core";

const BASE = process.env.BASE ?? "http://localhost:4174";
const OUT = process.env.OUT ?? new URL("../screenshots/builder-scroll/", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const errors = [];
const report = [];
const expect = (c, m) => c || errors.push(m);

async function run(name, launch, device) {
  const browser = await launch();
  const ctx = await browser.newContext({ ...device });
  await ctx.addInitScript(() => {
    localStorage.setItem("legio.theme", "dark");
    localStorage.setItem("legio.iconTip", "1");
  });
  const p = await ctx.newPage();
  p.on("pageerror", (e) => errors.push(`${name}: ${e.message}`));
  await p.goto(`${BASE}/?battle=queen-vs-2-rooks`);
  await p.waitForSelector(".board--interactive");
  await p.waitForTimeout(500);
  // the player scrolls down to the board
  await p.locator(".edit-hint").evaluate((e) => e.scrollIntoView({ block: "start" }));
  await p.waitForTimeout(400);
  const y0 = await p.evaluate(() => scrollY);
  const top0 = await p.evaluate(() => document.querySelector(".board").getBoundingClientRect().top);
  expect(y0 > 50, `${name}: the page did not scroll down to the board (${y0})`);
  await p.screenshot({ path: `${OUT}${name}-1-scrolled-to-board.png` });
  const sq = (s) => p.locator(`.board [data-sq="${s}"]`);
  const pieceAt = async (s) => (await sq(s).getAttribute("aria-label")).split(" ")[1] ?? null;
  const whites = async () => p.$$eval(".board [data-sq]", (els) => els.map((e) => e.getAttribute("aria-label")).filter((l) => / w[QRBNP]$/.test(l)).map((l) => l.split(" ")[0]));
  const blacks = async () => p.$$eval(".board [data-sq]", (els) => els.map((e) => e.getAttribute("aria-label")).filter((l) => / b[QRBNPK]$/.test(l)).map((l) => l.split(" ")[0]));
  const empty = async () => p.$$eval(".board [data-sq]", (els) => els.filter((e) => !/ [wb][QRBNPK]$/.test(e.getAttribute("aria-label"))).map((e) => e.getAttribute("data-sq")).filter((s) => !/[18]$/.test(s)));
  // a tap where the finger is: no automatic scrolling into view (as a real thumb); the target must be on screen
  const tapAt = async (loc, what) => {
    const b = await loc.boundingBox();
    const vh = p.viewportSize().height;
    expect(b && b.y >= 0 && b.y + b.height <= vh, `${name}: ${what} is off screen (board + edit row + tray don't fit)`);
    await p.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2);
  };
  const still = async (what) => {
    await p.waitForTimeout(350);
    const y = await p.evaluate(() => scrollY);
    const top = await p.evaluate(() => document.querySelector(".board").getBoundingClientRect().top);
    expect(Math.abs(y - y0) <= 2, `${name}: ${what} scrolled the page (${y0} → ${y})`);
    expect(Math.abs(top - top0) <= 2, `${name}: ${what} moved the board on screen (${Math.round(top0)} → ${Math.round(top)})`);
    return y;
  };
  // select a white piece
  let w = await whites();
  await tapAt(sq(w[0]), "a white piece");
  await still("selecting a piece");
  // remove it
  await tapAt(p.locator(".edit-acts .ibtn").first(), "Remove");
  expect((await pieceAt(w[0])) === null, `${name}: remove did not remove`);
  await still("remove");
  // swap: select another, Swap, pick a knight in the tray
  w = await whites();
  await tapAt(sq(w[0]), "a white piece");
  await tapAt(p.locator(".edit-acts .ibtn").nth(1), "Swap");
  await tapAt(p.locator(".tray .chip-piece").nth(3), "a tray piece");
  await still("swap");
  // move the selected piece to an empty square
  w = await whites();
  await tapAt(sq(w[0]), "a white piece");
  const e = await empty();
  await tapAt(sq(e[Math.floor(e.length / 2)]), "an empty square");
  await still("moving to an empty square");
  // undo
  await tapAt(p.locator(".edit-acts .ibtn").nth(2), "Undo");
  await still("undo");
  // switch side: tap a black piece
  const b = await blacks();
  await tapAt(sq(b[b.length - 1]), "a black piece");
  expect(/Editing Black/.test(await p.locator(".edit-hint").textContent()), `${name}: tapping a black piece did not switch to Black`);
  const yEnd = await still("switching side");
  await p.screenshot({ path: `${OUT}${name}-2-after-edits.png` });
  report.push(`${name}: select, remove, swap, move, undo, switch side: scrollY ${y0} → ${yEnd}`);
  // half-way: the board's top rows on screen, the tray below it off screen; the first touch brings board + edit row +
  // tray in once, then stillness
  await p.reload();
  await p.waitForSelector(".board--interactive");
  await p.evaluate(() => scrollTo(0, scrollY + document.querySelector(".edit-hint").getBoundingClientRect().top - innerHeight * 0.55));
  await p.waitForTimeout(400);
  const vis = await p.evaluate(() => {
    const r = document.querySelector(".board").getBoundingClientRect();
    return r.top < innerHeight - 40;
  });
  expect(vis, `${name}: the board's first row is not on screen`);
  const first = p.locator(".board [data-sq='a8']");
  const fb = await first.boundingBox();
  await p.touchscreen.tap(fb.x + fb.width / 2, fb.y + fb.height / 2);
  await p.waitForTimeout(400);
  const placed = await p.evaluate(() => ({ y: scrollY, hint: document.querySelector(".edit-hint").getBoundingClientRect().top, tray: document.querySelector(".tray").getBoundingClientRect().bottom, vh: innerHeight }));
  expect(placed.hint >= 0 && placed.tray <= placed.vh, `${name}: after the first touch the tray is not on screen (${JSON.stringify(placed)})`);
  await p.screenshot({ path: `${OUT}${name}-3-first-touch-placed.png` });
  const y1 = placed.y;
  const b1 = await p.locator(".board [data-sq='b8']").boundingBox();
  await p.touchscreen.tap(b1.x + b1.width / 2, b1.y + b1.height / 2);
  await p.waitForTimeout(350);
  await p.locator(".edit-acts .ibtn").first().boundingBox().then((b) => p.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2));
  await p.waitForTimeout(350);
  const y2 = await p.evaluate(() => scrollY);
  expect(Math.abs(y2 - y1) <= 2, `${name}: after the one placement the page moved again (${y1} → ${y2})`);
  report.push(`${name}: half-way down, the first touch placed board + tray once (→ scrollY ${y1}), then still (${y2})`);
  await browser.close();
}

const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
await run("webkit-iphone13", () => webkit.launch(), devices["iPhone 13"]);
await run("chrome-pixel7", () => chromium.launch({ executablePath: CHROME }), devices["Pixel 7"]);
console.log(report.join("\n"));
if (errors.length) {
  console.log("FAIL\n" + errors.join("\n"));
  process.exit(1);
}
console.log("PASS");
