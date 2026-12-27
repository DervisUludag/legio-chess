// Editor "+" locked by the pawn budget (Derviş): tapping it explains why under the row and offers "Promote a pawn";
// the toast has Undo; with no pawn left the note explains instead. Dark + Light, 390 and 360 px.
//   BASE=http://localhost:4173 node scripts/promote-shots.mjs
import { mkdirSync } from "node:fs";
import { chromium } from "playwright-core";

const BASE = process.env.BASE ?? "http://localhost:4173";
const OUT = new URL("../screenshots/promote/", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: true });
const errors = [];
const expect = (c, m) => c || errors.push(m);

async function open(theme, width = 390) {
  const ctx = await browser.newContext({ viewport: { width, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await ctx.addInitScript((t) => {
    localStorage.setItem("legio.theme", t);
    localStorage.setItem("legio.iconTip", "1");
  }, theme);
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(`${theme}: ${e.message}`));
  page.on("console", (m) => m.type() === "error" && errors.push(`${theme}: ${m.text()}`));
  const shot = async (n, sel) => {
    if (sel) await page.locator(sel).first().scrollIntoViewIfNeeded();
    await page.waitForTimeout(250);
    const w = await page.evaluate(() => document.documentElement.scrollWidth);
    if (w > width) errors.push(`${theme} ${n}: page ${w} px wide`);
    await page.screenshot({ path: `${OUT}${theme}-${n}.png` });
  };
  return { ctx, page, shot };
}
const count = async (page, side, kind) => (await page.locator(`.steppers--${side} li`).filter({ has: page.locator(`img[src*="${kind}"]`) }).locator("b").textContent()).trim();

for (const theme of ["dark", "light"])
  for (const width of [390, 360]) {
    const tag = width === 360 ? "360-" : "";
    // normal armies; Black loses its queen, so an extra rook is locked by the pawn budget (8 pawns, 2 rooks)
    const { ctx, page, shot } = await open(theme, width);
    await page.goto(`${BASE}/?view=build&fen=${encodeURIComponent("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR")}`);
    await page.getByRole("button", { name: "One queen fewer for Black" }).click();
    const plusR = page.getByRole("button", { name: /^One more rook for Black/ });
    expect((await plusR.getAttribute("aria-disabled")) === "true", `${theme}: black + rook is locked`);
    await plusR.click({ force: true });
    await page.waitForSelector("#lock-b .lock-note");
    expect(/An extra rook needs a pawn to promote\./.test(await page.locator("#lock-b").textContent()), `${theme}: the note explains the rook`);
    await shot(`${tag}locked-note`, "#lock-b");
    await page.getByRole("button", { name: "Promote a pawn" }).click();
    await page.waitForSelector(".toast");
    expect(/1 pawn promoted to a rook/.test(await page.locator(".toast").textContent()), `${theme}: toast`);
    expect((await count(page, "b", "bR")) === "3" && (await count(page, "b", "bP")) === "7", `${theme}: 3 rooks, 7 pawns after the promotion`);
    await shot(`${tag}promoted-toast`, ".steppers--b");
    await page.locator(".toast").getByRole("button", { name: "Undo" }).click();
    expect((await count(page, "b", "bR")) === "2" && (await count(page, "b", "bP")) === "8", `${theme}: Undo brings the pawn back`);
    await ctx.close();
    // no pawn left and 16 pieces: the note explains, no button
    const t2 = await open(theme, width);
    await t2.page.goto(`${BASE}/?view=build&fen=${encodeURIComponent("qqqqqqqq/qrrbbnnk/8/8/8/8/8/4K3")}`);
    await t2.page.getByRole("button", { name: /^One more rook for Black/ }).click({ force: true });
    await t2.page.waitForSelector("#lock-b .lock-note");
    const txt = await t2.page.locator("#lock-b").textContent();
    expect(/no pawn is left to promote/.test(txt) && !(await t2.page.locator("#lock-b button").count()), `${theme}: no-pawn note without a button (${txt})`);
    await t2.shot(`${tag}no-pawn`, "#lock-b");
    await t2.ctx.close();
  }
await browser.close();
if (errors.length) {
  console.log("Problems:\n" + errors.join("\n"));
  process.exit(1);
}
console.log("Promote: locked + note, Promote a pawn, toast + Undo, no-pawn note; no console errors, no overflow.");
