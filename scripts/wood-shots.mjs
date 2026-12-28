// Wood boards (Astra W1 Walnut, W2 Ebony): the theme picker, Play with every overlay (last move, check, selection,
// legal dot, capture ring), a game vs Stockfish (plates + eval bar), metal off, the editor, the replay, the puzzle,
// Vexilla and Classic pieces, and 360 px. Checks: no console errors, no overflow, the wood image is the board
// background, squares are exact eighths, and the wood images load only when a wood theme is active.
//   BASE=http://localhost:4173 OUT=… node scripts/wood-shots.mjs
import { mkdirSync } from "node:fs";
import { chromium } from "playwright-core";

const BASE = process.env.BASE ?? "http://localhost:4173";
const OUT = process.env.OUT ?? new URL("../screenshots/wood/", import.meta.url).pathname;
const WOODS = (process.env.WOODS ?? "walnut,ebony").split(",");
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: true });
const errors = [];
const expect = (c, m) => c || errors.push(m);

async function open(theme, width = 390, ls = {}) {
  const ctx = await browser.newContext({ viewport: { width, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await ctx.addInitScript(
    ([t, extra]) => {
      if (sessionStorage.getItem("seeded")) return;
      sessionStorage.setItem("seeded", "1");
      localStorage.setItem("legio.theme", t);
      localStorage.setItem("legio.iconTip", "1");
      for (const [k, v] of Object.entries(extra)) localStorage.setItem(k, v);
    },
    [theme, ls],
  );
  const page = await ctx.newPage();
  const woodHits = [];
  page.on("request", (r) => r.url().includes("/wood/") && woodHits.push(new URL(r.url()).pathname));
  page.on("pageerror", (e) => errors.push(`${theme}: ${e.message}`));
  page.on("console", (m) => m.type() === "error" && !/502|ERR_|net::/.test(m.text()) && errors.push(`${theme}: ${m.text()}`));
  const shot = async (n, sel) => {
    if (sel) await page.locator(sel).first().evaluate((e) => e.scrollIntoView({ block: "start" }));
    await page.waitForTimeout(400);
    const w = await page.evaluate(() => document.documentElement.scrollWidth);
    if (w > width) errors.push(`${theme} ${width} ${n}: page ${w} px wide`);
    await page.screenshot({ path: `${OUT}${theme}-${width === 360 ? "360-" : ""}${n}.png` });
  };
  return { ctx, page, shot, woodHits };
}
const sq = (page, s) => page.getByRole("button", { name: new RegExp(`^${s}( |$)`) });
const moves = async (page, list) => {
  for (const m of list) {
    await sq(page, m.slice(0, 2)).click();
    await sq(page, m.slice(2, 4)).click();
  }
};
/** The board uses the wood image, and each square is an exact eighth of the board. */
const checkBoard = (page, theme) =>
  page.evaluate((t) => {
    const b = document.querySelector(".frame .board");
    const bg = getComputedStyle(b).backgroundImage;
    const r = b.getBoundingClientRect();
    const cells = [...b.querySelectorAll(".sq")].map((s) => s.getBoundingClientRect());
    const eighth = r.width / 8;
    const exact = cells.every((c) => Math.abs(c.width - eighth) < 0.6 && Math.abs(c.height - eighth) < 0.6);
    return { wood: bg.includes(`/wood/${t}/board.webp`), exact };
  }, theme);

// a flat theme never downloads wood images
{
  const { ctx, page, woodHits } = await open("dark");
  await page.goto(`${BASE}/?view=play`);
  await page.waitForTimeout(800);
  expect(woodHits.length === 0, `dark: no wood image requested (${woodHits.join(", ")})`);
  await ctx.close();
}

for (const theme of WOODS) {
  // 1. the theme picker (Wood group)
  {
    const { ctx, page, shot, woodHits } = await open(theme);
    await page.goto(`${BASE}/?view=about`);
    await page.getByText("Wood", { exact: true }).first().waitFor();
    await shot("picker", 'h3.theme-group__h:text-is("Wood")');
    expect(!woodHits.some((h) => h.endsWith("board.webp") && !h.includes(theme)), `${theme}: the picker loads only thumbnails of other woods (${woodHits.join(", ")})`);
    await ctx.close();
  }
  // 2. Play (a friend): check, then last move + selection + legal dot + capture ring
  {
    const { ctx, page, shot, woodHits } = await open(theme, 390, { "legio.playMode": "friend" });
    await page.goto(`${BASE}/?view=play`);
    // the Play menu (7fb227f): a friend game starts from its row
    await page.getByRole("button", { name: /Play a friend · same phone/ }).click();
    await moves(page, ["e2e4", "d7d5", "f1b5"]);
    await page.waitForSelector(".sq--check");
    const b = await checkBoard(page, theme);
    expect(b.wood && b.exact, `${theme}: wood board ${JSON.stringify(b)}`);
    expect(woodHits.some((h) => h === `/wood/${theme}/board.webp`) && woodHits.some((h) => h === `/wood/${theme}/frame.webp`), `${theme}: board + frame loaded`);
    await shot("play-check", ".board-wrap");
    await moves(page, ["c7c6"]);
    await sq(page, "e4").click();
    await page.waitForSelector(".target--capture");
    await shot("play-overlays", ".board-wrap");
    await ctx.close();
  }
  // 3. vs Stockfish: plates + eval bar; and with the metal finish off
  for (const metal of ["1", "0"]) {
    const { ctx, page, shot } = await open(theme, 390, { [`legio.metal.${theme}`]: metal });
    await page.goto(`${BASE}/?view=play`);
    await page.getByRole("button", { name: /Start the game/ }).click();
    await moves(page, ["e2e4"]);
    await page.waitForFunction(() => /Your move/.test(document.querySelector(".status")?.textContent ?? ""), null, { timeout: 20000 });
    await page.waitForSelector(".evalbar");
    await shot(metal === "1" ? "play-engine" : "play-engine-flat", ".board-wrap");
    await ctx.close();
  }
  // 4. the editor
  {
    const { ctx, page, shot } = await open(theme);
    await page.goto(`${BASE}/?view=build`);
    await page.waitForSelector(".board");
    await shot("editor", ".duel-steps");
    await shot("editor-board", ".builder .frame");
    await ctx.close();
  }
  // 5. the puzzle
  {
    const { ctx, page, shot } = await open(theme);
    await page.goto(`${BASE}/`);
    await page.getByRole("button", { name: "Menu" }).tap();
    await page.getByRole("button", { name: /^Puzzles/ }).click();
    await page.waitForSelector(".puzzle .board");
    await shot("puzzle", ".puzzle .frame");
    await ctx.close();
  }
  // 6. Vexilla and Classic pieces
  for (const set of ["vexilla", "classic"]) {
    const { ctx, page, shot } = await open(theme, 390, { "legio.pieces": set, "legio.playMode": "friend" });
    await page.goto(`${BASE}/?view=play`);
    await page.getByRole("button", { name: /^Start/ }).click();
    await moves(page, ["e2e4", "e7e5", "g1f3", "b8c6"]);
    await shot(`pieces-${set}`, ".board-wrap");
    await ctx.close();
  }
  // 7. the replay (a short fight, then Replay game 1)
  {
    const { ctx, page, shot } = await open(theme);
    await page.goto(`${BASE}/?fen=${encodeURIComponent("nb2k3/ppp5/8/8/8/8/3PPPP1/R1BQKBNR")}`);
    await page.getByRole("button", { name: /Watch the fight/ }).click();
    await page.getByRole("button", { name: "Show the final result" }).click({ timeout: 20000 });
    await page.waitForSelector(".result-vex", { timeout: 180000 });
    await page.getByText("Review the games").click();
    await page.getByRole("button", { name: "Replay game 1" }).click();
    await page.waitForSelector(".replay .board");
    await shot("replay", ".replay .stage");
    await ctx.close();
  }
  // 8. 360 px
  {
    const { ctx, page, shot } = await open(theme, 360, { "legio.playMode": "friend" });
    await page.goto(`${BASE}/?view=play`);
    await page.getByRole("button", { name: /^Start/ }).click();
    await moves(page, ["e2e4", "d7d5"]);
    await sq(page, "e4").click();
    const b = await checkBoard(page, theme);
    expect(b.wood && b.exact, `${theme} 360: wood board ${JSON.stringify(b)}`);
    await shot("play", ".board-wrap");
    await ctx.close();
  }
}
await browser.close();
if (errors.length) {
  console.log("Problems:\n" + errors.join("\n"));
  process.exit(1);
}
console.log("Wood: picker, play overlays, engine (plates, eval bar, metal on/off), editor, puzzle, pieces, replay, 360; exact eighths, lazy images, no console errors, no overflow.");
