// En passant explained (Derviş, 28 Dec 2026): after an en passant capture a short note under the board ("En passant:
// a pawn that moves two squares can be taken as if it moved one.") with "Learn more ›" opening Learn › En passant,
// whose board lets you play it. Not shown after an ordinary capture.   BASE=http://localhost:4174 OUT=… node scripts/en-passant.mjs
import { mkdirSync } from "node:fs";
import { chromium } from "playwright-core";

const BASE = process.env.BASE ?? "http://localhost:4174";
const OUT = process.env.OUT ?? new URL("../screenshots/en-passant/", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: true });
const errors = [];
let passed = 0;
const ok = (c, m) => {
  if (!c) throw new Error(`FAIL ${m}`);
  passed++;
  console.log("ok ", m);
};
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await ctx.addInitScript(() => {
  if (sessionStorage.getItem("seeded")) return;
  sessionStorage.setItem("seeded", "1");
  localStorage.setItem("legio.iconTip", "1");
  localStorage.setItem("legio.coachOffered", "1");
});
const p = await ctx.newPage();
p.on("pageerror", (e) => errors.push(e.message));
const mv = async (a, b) => {
  await p.locator(`.board [data-sq="${a}"]`).click();
  await p.locator(`.board [data-sq="${b}"]`).click();
};
await p.goto(`${BASE}/?view=play`);
await p.getByRole("button", { name: /Play a friend · same phone/ }).click();
await p.waitForSelector(".board--interactive");
for (const [a, b] of [["e2", "e4"], ["d7", "d5"]]) await mv(a, b);
await mv("e4", "d5");
ok(!(await p.locator(".ep-note").count()), "an ordinary capture (exd5): no note");
for (const [a, b] of [["e7", "e5"]]) await mv(a, b);
await mv("d5", "e6");
await p.waitForSelector(".ep-note");
ok((await p.locator(`.board [data-sq="e5"]`).getAttribute("data-label")) === "e5", "dxe6 en passant: the pawn on e5 is gone");
ok(/a pawn that moves two squares can be taken as if it moved one/.test(await p.locator(".ep-note").textContent()), "the note under the board");
await p.screenshot({ path: `${OUT}1-note-after-en-passant.png` });
await mv("a7", "a6");
ok(!(await p.locator(".ep-note").count()), "the next move: the note goes");
// back to the moment, then the lesson
await p.locator(".toolbar .ibtn").first().click();
await p.waitForSelector(".ep-note");
await p.getByRole("button", { name: /Learn more/ }).click();
await p.waitForSelector("#lesson-en-passant");
ok(true, "Learn more › opens Learn › En passant");
await p.locator('#lesson-en-passant .board [data-sq="e5"]').click();
await p.locator('#lesson-en-passant .board [data-sq="d6"]').click();
ok(/en passant\. The pawn on d5 is gone/.test(await p.locator("#lesson-en-passant .status").textContent()), "the lesson's board: e5×d6 en passant works");
await p.screenshot({ path: `${OUT}2-lesson.png`, fullPage: true });
await p.goto(`${BASE}/?view=learn&sec=lessons`);
ok(await p.getByRole("button", { name: /En passant/ }).count(), "Learn › Lessons lists En passant");
await browser.close();
if (errors.length) throw new Error(errors.join("\n"));
console.log(`En passant: all ${passed} checks passed`);
