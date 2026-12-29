// Drag-and-drop moves (CC / Derviş, 28 Dec 2026): touch drag (CDP touch events, 390 px), mouse drag, an illegal
// drop and an off-board drop snap back, drag-to-promote, the flipped board (you play Black), tap-to-move still
// works, Move by: Tap (no drag) and Drag (no tap-move), no page scroll during a drag, 360 px and desktop.
// Mid-drag screenshots for the report.   BASE=http://localhost:4174 OUT=… node scripts/drag-moves.mjs
import { mkdirSync } from "node:fs";
import { chromium } from "playwright-core";

const BASE = process.env.BASE ?? "http://localhost:4174";
const OUT = process.env.OUT ?? new URL("../screenshots/drag-moves/", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: true });
const errors = [];
const report = [];
const expect = (c, m) => c || errors.push(m);

async function open(seed = {}, w = 390, h = 844, touch = true) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: touch, hasTouch: touch });
  await ctx.route((u) => /(^|\.)(googleapis|firebaseapp)\.com$/.test(u.hostname), (r) => r.abort());
  await ctx.addInitScript((s) => {
    if (sessionStorage.getItem("seeded")) return;
    sessionStorage.setItem("seeded", "1");
    localStorage.setItem("legio.theme", "dark");
    localStorage.setItem("legio.iconTip", "1");
    for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v);
  }, seed);
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && !/502|ERR_FAILED|net::/.test(m.text()) && errors.push(m.text()));
  const cdp = await ctx.newCDPSession(page);
  return { ctx, page, cdp };
}
const sqSel = (s) => `.board [data-sq="${s}"]`;
const centre = async (p, s) => {
  const b = await p.locator(sqSel(s)).boundingBox();
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
};
const pieceOn = (p, s) => p.locator(sqSel(s)).getAttribute("data-label").then((l) => l.split(" ")[1] ?? null);
const tapMove = async (p, a, b) => {
  await p.locator(sqSel(a)).click();
  await p.locator(sqSel(b)).click();
};
const touch = (cdp, type, pt) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: pt ? [{ x: pt.x, y: pt.y, id: 1 }] : [] });
/** A finger drag from a to b (squares or points); shot: screenshot mid-drag over b. Returns the mid-drag facts. */
async function touchDrag(page, cdp, a, b, shot) {
  const p0 = typeof a === "string" ? await centre(page, a) : a;
  const p1 = typeof b === "string" ? await centre(page, b) : b;
  await touch(cdp, "touchStart", p0);
  const steps = 8;
  for (let i = 1; i <= steps; i++) {
    await touch(cdp, "touchMove", { x: p0.x + ((p1.x - p0.x) * i) / steps, y: p0.y + ((p1.y - p0.y) * i) / steps });
    await page.waitForTimeout(16);
  }
  await page.waitForTimeout(60);
  const mid = await page.evaluate(() => ({
    ghost: Boolean(document.querySelector(".drag-ghost:not(.drag-ghost--snap)")),
    from: document.querySelector(".sq--drag-from")?.getAttribute("data-sq") ?? null,
    over: document.querySelector(".sq--drag-over")?.getAttribute("data-sq") ?? null,
    no: Boolean(document.querySelector(".sq--drag-no")),
    dots: document.querySelectorAll(".board .target").length,
    scrollY: window.scrollY,
  }));
  if (shot) await page.screenshot({ path: `${OUT}${shot}.png` });
  await touch(cdp, "touchEnd");
  await page.waitForTimeout(250);
  return mid;
}
async function start(page, friend = true) {
  await page.goto(`${BASE}/?view=play`);
  await page.getByRole("button", { name: friend ? /Play a friend · same phone/ : /Start the game/ }).click();
  await page.waitForSelector(".board--interactive");
  await page.waitForTimeout(300);
}

// 1. a friend on this device: touch drag, illegal drop, off-board drop, tap still works, promotion by drag
{
  const { ctx, page, cdp } = await open({ "legio.playMode": "friend" });
  await start(page);
  const y0 = await page.evaluate(() => window.scrollY);
  const m = await touchDrag(page, cdp, "e2", "e4", "1-touch-mid-drag-e2-e4");
  expect(m.ghost, "touch: no lifted piece while dragging");
  expect(m.from === "e2", `touch: origin square not dimmed (${m.from})`);
  expect(m.over === "e4" && !m.no, `touch: hovered target not outlined (${m.over})`);
  expect(m.dots >= 2, "touch: legal target dots not shown while dragging");
  expect(m.scrollY === y0, `touch: the page scrolled during the drag (${y0} → ${m.scrollY})`);
  expect((await pieceOn(page, "e4")) === "wP" && (await pieceOn(page, "e2")) === null, "touch: e2-e4 by drag was not played");
  report.push("touch drag e2→e4: lifted piece, origin dimmed, e4 outlined, dots shown, page did not scroll, move played");

  // illegal drop: Black's e7 pawn onto e4's neighbour e3 → back on e7
  const il = await touchDrag(page, cdp, "e7", "e3", "2-touch-illegal-over-e3");
  expect(il.no, "illegal: hovered non-target not marked as a non-target");
  await page.waitForTimeout(250);
  expect((await pieceOn(page, "e7")) === "bP" && (await pieceOn(page, "e3")) === null, "illegal drop moved the pawn");
  expect(!(await page.locator(".drag-ghost").count()), "illegal: the snap-back ghost stayed on screen");
  // off the board
  const box = await page.locator(".board").boundingBox();
  await touchDrag(page, cdp, "e7", { x: box.x + box.width / 2, y: box.y + box.height + 60 });
  expect((await pieceOn(page, "e7")) === "bP", "off-board drop moved the pawn");
  report.push("illegal drop (e7→e3) and off-board drop: snap back, position unchanged, ghost gone");

  // tap still works
  await tapMove(page, "e7", "e5");
  expect((await pieceOn(page, "e5")) === "bP", "tap: e7-e5 by taps was not played");
  report.push("tap-to-move still works (e7, e5)");

  // promotion: a-pawn runs while Black shuffles, then b7xa8 by drag
  for (const [a, b] of [["a2", "a4"], ["h7", "h5"], ["a4", "a5"], ["h5", "h4"], ["a5", "a6"], ["h4", "h3"], ["a6", "b7"], ["h3", "g2"]]) await tapMove(page, a, b);
  await touchDrag(page, cdp, "b7", "a8", "3-touch-promote-b7-a8");
  // the promotion choice opens on the drop (queen first: one tap)
  await page.waitForSelector(".promo-pick-box");
  await page.locator(".promo-choice--first").tap();
  await page.waitForTimeout(200);
  expect((await pieceOn(page, "a8")) === "wQ", `promote: b7xa8 by drag did not make a queen (${await pieceOn(page, "a8")})`);
  report.push("drag to promote: b7xa8 → the choice opens on the drop → queen");
  await ctx.close();
}

// 2. mouse drag (desktop width)
{
  const { ctx, page } = await open({ "legio.playMode": "friend" }, 1280, 900, false);
  await start(page);
  const a = await centre(page, "d2");
  const b = await centre(page, "d4");
  await page.mouse.move(a.x, a.y);
  await page.mouse.down();
  for (let i = 1; i <= 8; i++) await page.mouse.move(a.x, a.y + ((b.y - a.y) * i) / 8);
  await page.waitForTimeout(60);
  expect(await page.locator(".drag-ghost").count(), "mouse: no lifted piece while dragging");
  await page.screenshot({ path: `${OUT}4-desktop-mouse-mid-drag.png` });
  await page.mouse.up();
  await page.waitForTimeout(200);
  expect((await pieceOn(page, "d4")) === "wP", "mouse: d2-d4 by drag was not played");
  // a mouse click-click still works too
  await tapMove(page, "d7", "d5");
  expect((await pieceOn(page, "d5")) === "bP", "mouse: click-click d7-d5 failed");
  report.push("desktop: mouse drag d2→d4 and click-click d7-d5");
  await ctx.close();
}

// 3. the flipped board: you play Black against the engine
{
  const { ctx, page, cdp } = await open({ "legio.playMode": "engine", "legio.playSide": "b" });
  await start(page, false);
  await page.waitForSelector(".status:has-text('Your move')", { timeout: 20000 });
  const e7 = await centre(page, "e7");
  const e2 = await centre(page, "e2");
  expect(e7.y > e2.y, "flipped: Black is not at the bottom");
  const m = await touchDrag(page, cdp, "e7", "e5", "5-flipped-mid-drag-e7-e5");
  expect(m.over === "e5", `flipped: hovered square is ${m.over}, not e5`);
  expect((await pieceOn(page, "e5")) === "bP", "flipped: e7-e5 by drag was not played");
  // the engine's turn: a drag of your piece does nothing
  const busy = await touchDrag(page, cdp, "d7", "d5");
  expect(!busy.ghost || (await pieceOn(page, "d7")) === "bP", "flipped: a drag on the engine's turn moved a piece");
  report.push("flipped board (Black at the bottom): drag e7→e5 hovers and lands on the right squares");
  await ctx.close();
}

// 4. Move by: Tap (no drag) and Drag (taps do not move)
{
  const { ctx, page, cdp } = await open({ "legio.playMode": "friend", "legio.moveBy": "tap" });
  await start(page);
  const m = await touchDrag(page, cdp, "e2", "e4");
  expect(!m.ghost, "Tap mode: a piece lifted on drag");
  expect((await pieceOn(page, "e2")) === "wP", "Tap mode: a drag moved the pawn");
  await tapMove(page, "e2", "e4");
  expect((await pieceOn(page, "e4")) === "wP", "Tap mode: taps did not move");
  await page.evaluate(() => localStorage.setItem("legio.moveBy", "drag"));
  await page.reload();
  await page.waitForSelector(".board--interactive");
  await tapMove(page, "e7", "e5");
  expect((await pieceOn(page, "e7")) === "bP", "Drag mode: a tap moved the pawn");
  await touchDrag(page, cdp, "e7", "e5");
  expect((await pieceOn(page, "e5")) === "bP", "Drag mode: the drag did not move");
  // keyboard still moves in Drag mode
  await page.locator(sqSel("g1")).focus();
  await page.keyboard.press("Enter");
  await page.locator(sqSel("f3")).focus();
  await page.keyboard.press("Enter");
  expect((await pieceOn(page, "f3")) === "wN", "keyboard: Enter, Enter did not move Ng1-f3");
  report.push("Move by Tap: no drag, taps move · Drag: taps don't move, drags do · keyboard Enter still moves");
  await ctx.close();
}

// 5. Settings: the Move by switch, saved
{
  const { ctx, page } = await open({});
  await page.goto(`${BASE}/?view=about`);
  const seg = page.getByRole("radiogroup", { name: "Move by" });
  await seg.scrollIntoViewIfNeeded();
  expect((await seg.getByRole("radio", { checked: true }).textContent()) === "Both", "Settings: default is not Both");
  await seg.getByRole("radio", { name: "Drag" }).click();
  expect((await page.evaluate(() => localStorage.getItem("legio.moveBy"))) === "drag", "Settings: Drag was not saved");
  // centred, and a moment for the paint after the scroll (a shot taken at once shows unpainted black)
  await seg.evaluate((e) => e.scrollIntoView({ block: "center" }));
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${OUT}6-settings-move-by.png` });
  report.push("Settings › Move by: Tap · Drag · Both (default Both), saved");
  await ctx.close();
}

// 6. 360 px: a drag, no overflow
{
  const { ctx, page, cdp } = await open({ "legio.playMode": "friend" }, 360, 780);
  await start(page);
  await touchDrag(page, cdp, "g1", "f3", "7-360-mid-drag-g1-f3");
  expect((await pieceOn(page, "f3")) === "wN", "360: Ng1-f3 by drag was not played");
  expect(!(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)), "360: horizontal overflow");
  report.push("360 px: drag Ng1-f3, no overflow");
  await ctx.close();
}

await browser.close();
console.log(report.join("\n"));
if (errors.length) {
  console.log("FAIL\n" + errors.join("\n"));
  process.exit(1);
}
console.log("PASS");
