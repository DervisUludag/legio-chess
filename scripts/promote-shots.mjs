// Editor promotion, compact (Derviş): a promote button on each pawn row (no note box), a chooser card (Q R B N),
// the result card with Undo, and short toasts for a locked "+" (the promote button pulses). Dark + Light, 390 + 360.
//   BASE=http://localhost:4173 node scripts/promote-shots.mjs
import { mkdirSync } from "node:fs";
import { chromium } from "playwright-core";

const BASE = process.env.BASE ?? "http://localhost:4173";
const OUT = process.env.OUT ?? new URL("../screenshots/promote2/", import.meta.url).pathname;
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
const count = async (page, side, kind) => {
  const rows = page.locator(`.steppers--${side} li`);
  const i = ["Q", "R", "B", "N", "P"].indexOf(kind);
  return (await rows.nth(i).locator("b").textContent()).trim();
};
const rowTops = (page) => page.$$eval(".steppers--b li", (els) => els.map((e) => Math.round(e.getBoundingClientRect().top)).join(","));

for (const theme of ["dark", "light"])
  for (const width of [390, 360]) {
    const tag = width === 360 ? "360-" : "";
    const { ctx, page, shot } = await open(theme, width);
    await page.goto(`${BASE}/?view=build&fen=${encodeURIComponent("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR")}`);
    await page.getByRole("button", { name: "One queen fewer for Black" }).click();
    const before = await rowTops(page);
    await shot(`${tag}pawn-row`, ".duel-steps");
    // a locked "+": a short toast, the promote button pulses, no box (the rows don't move)
    await page.getByRole("button", { name: /^One more rook for Black/ }).click({ force: true });
    await page.waitForSelector(".promo-card");
    expect(/Needs a promotion — tap ⬆\uFE0E? on the pawn row\./.test(await page.locator(".promo-card").textContent()), `${theme}: locked toast`);
    expect((await page.locator(".steppers--b .promote-btn--pulse").count()) === 1, `${theme}: promote button pulses`);
    expect((await rowTops(page)) === before, `${theme}: the counter grid does not move`);
    await shot(`${tag}locked-toast`, ".duel-steps");
    // the chooser card, then the result with Undo
    await page.getByRole("button", { name: "Promote a Black pawn" }).click();
    await page.waitForSelector(".promo-card--choose");
    expect((await page.locator(".promo-pick").count()) === 4, `${theme}: four choices`);
    await shot(`${tag}chooser`, ".duel-steps");
    await page.getByRole("button", { name: "Rook", exact: true }).click();
    await page.waitForSelector("text=1 pawn promoted to a rook");
    expect((await count(page, "b", "R")) === "3" && (await count(page, "b", "P")) === "7", `${theme}: 3 rooks, 7 pawns`);
    expect((await rowTops(page)) === before, `${theme}: grid unchanged after the promotion`);
    await shot(`${tag}result`, ".duel-steps");
    await page.locator(".promo-card").getByRole("button", { name: "Undo" }).click();
    expect((await count(page, "b", "R")) === "2" && (await count(page, "b", "P")) === "8", `${theme}: Undo`);
    // tap outside closes the chooser
    await page.getByRole("button", { name: "Promote a White pawn" }).click();
    await page.waitForSelector(".promo-card--choose");
    await page.locator(".compare").click();
    expect((await page.locator(".promo-card--choose").count()) === 0, `${theme}: tap outside closes the chooser`);
    await ctx.close();
    // no pawn, 16 pieces: the promote button is disabled and a "+" explains in a short toast
    const t2 = await open(theme, width);
    await t2.page.goto(`${BASE}/?view=build&fen=${encodeURIComponent("qqqqqqqq/qrrbbnnk/8/8/8/8/8/4K3")}`);
    expect((await t2.page.getByRole("button", { name: /Promote a Black pawn \(no pawn left\)/ }).getAttribute("aria-disabled")) === "true", `${theme}: promote disabled without pawns`);
    await t2.page.getByRole("button", { name: /^One more rook for Black/ }).click({ force: true });
    await t2.page.waitForSelector(".promo-card");
    expect(/16 pieces is the maximum\./.test(await t2.page.locator(".promo-card").textContent()), `${theme}: 16-piece toast`);
    await t2.shot(`${tag}no-pawn`, ".duel-steps");
    await t2.ctx.close();
  }
// the open (pressed) promote button keeps its glyph readable (≥ 3:1) for both armies in all nine themes
for (const theme of ["dark", "light", "steel", "neon", "emerald", "ice", "blossom", "mint", "lilac"]) {
  const { ctx, page } = await open(theme, 390);
  await page.goto(`${BASE}/?view=build&fen=${encodeURIComponent("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR")}`);
  const ratios = [];
  for (const who of ["White", "Black"]) {
    await page.getByRole("button", { name: `Promote a ${who} pawn` }).click();
    await page.waitForSelector(".promote-btn--open");
    ratios.push(
      await page.evaluate(() => {
        const b = document.querySelector(".promote-btn--open");
        const rgb = (c) => {
          const cv = document.createElement("canvas").getContext("2d");
          cv.fillStyle = c;
          cv.fillRect(0, 0, 1, 1);
          return [...cv.getImageData(0, 0, 1, 1).data].slice(0, 3);
        };
        const lum = ([r, g, bl]) => [r, g, bl].map((v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((t, v, i) => t + v * [0.2126, 0.7152, 0.0722][i], 0);
        const st = getComputedStyle(b);
        const [x, y] = [lum(rgb(st.color)), lum(rgb(st.backgroundColor))].sort((p, q) => q - p);
        return (x + 0.05) / (y + 0.05);
      }),
    );
    await page.keyboard.press("Escape");
  }
  console.log(`${theme.padEnd(8)} open promote glyph  White ${ratios[0].toFixed(2)}  Black ${ratios[1].toFixed(2)}`);
  if (ratios.some((r) => r < 3)) errors.push(`${theme}: open promote glyph contrast ${ratios.map((r) => r.toFixed(2)).join(" / ")} < 3`);
  await ctx.close();
}

await browser.close();
if (errors.length) {
  console.log("Problems:\n" + errors.join("\n"));
  process.exit(1);
}
console.log("Promote 2: pawn-row button, locked toast + pulse, chooser, result + Undo, outside tap, no-pawn; no console errors, no overflow, no grid shift.");
