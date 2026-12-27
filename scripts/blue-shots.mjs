// Screenshots of the red/blue army marks (Derviş, "maviyi ekle"): game vs Stockfish, a friend on the same
// device (draw offer), online on two phones, the Daily Puzzle and the result; plus the contrast of the
// army inks against each theme's background (text ≥ 4.5:1) in all nine themes.
// Needs `npm run rooms` for the online game. BASE=http://localhost:4173 THEMES=dark,light node scripts/blue-shots.mjs
import { mkdirSync } from "node:fs";
import { chromium } from "playwright-core";

const BASE = process.env.BASE ?? "http://localhost:4173";
const THEMES = (process.env.THEMES ?? "dark,light").split(",");
const OUT = new URL("../screenshots/blue/", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: true });
const errors = [];

async function open(theme, tag, width = 390) {
  const ctx = await browser.newContext({ viewport: { width, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await ctx.addInitScript((t) => {
    localStorage.setItem("legio.theme", t);
    localStorage.setItem("legio.iconTip", "1");
  }, theme);
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(`${theme} ${tag}: ${e.message}`));
  page.on("console", (m) => m.type() === "error" && errors.push(`${theme} ${tag}: ${m.text()}`));
  const shot = async (n) => {
    await page.waitForTimeout(300);
    const w = await page.evaluate(() => document.documentElement.scrollWidth);
    if (w > width) errors.push(`${theme} ${n}: page ${w} px wide`);
    await page.screenshot({ path: `${OUT}${theme}-${n}.png` });
  };
  return { ctx, page, shot };
}
const sq = (page, s) => page.getByRole("button", { name: new RegExp(`^${s}( |$)`) });

// contrast of --ink-a / --ink-b on --bg, every theme
const ALL = ["dark", "light", "steel", "neon", "emerald", "ice", "blossom", "mint", "lilac"];
{
  const { ctx, page } = await open("dark", "contrast");
  await page.goto(`${BASE}/`);
  const rows = await page.evaluate((themes) => {
    const rgb = (c) => {
      const cv = document.createElement("canvas").getContext("2d");
      cv.fillStyle = c;
      cv.fillRect(0, 0, 1, 1);
      return [...cv.getImageData(0, 0, 1, 1).data].slice(0, 3);
    };
    const lum = ([r, g, b]) => [r, g, b].map((v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((t, v, i) => t + v * [0.2126, 0.7152, 0.0722][i], 0);
    const ratio = (x, y) => {
      const [a, b] = [lum(x), lum(y)].sort((p, q) => q - p);
      return (a + 0.05) / (b + 0.05);
    };
    const probe = document.createElement("span");
    document.body.append(probe);
    const out = [];
    for (const t of themes) {
      document.documentElement.dataset.theme = t;
      const read = (v) => {
        probe.style.color = `var(${v})`;
        return rgb(getComputedStyle(probe).color);
      };
      const bg = read("--bg");
      const sf = read("--surface");
      out.push({ t, a: ratio(read("--ink-a"), bg), b: ratio(read("--ink-b"), bg), aS: ratio(read("--ink-a"), sf), bS: ratio(read("--ink-b"), sf) });
    }
    probe.remove();
    return out;
  }, ALL);
  for (const r of rows) {
    const low = [r.a, r.b, r.aS, r.bS].some((x) => x < 4.5);
    console.log(`${r.t.padEnd(8)} red ${r.a.toFixed(2)} / ${r.aS.toFixed(2)}   blue ${r.b.toFixed(2)} / ${r.bS.toFixed(2)}   (on bg / on surface)${low ? "  < 4.5" : ""}`);
    if (low) errors.push(`contrast ${r.t}: red ${r.a.toFixed(2)}/${r.aS.toFixed(2)}, blue ${r.b.toFixed(2)}/${r.bS.toFixed(2)}`);
  }
  await ctx.close();
}

for (const theme of THEMES) {
  // 1. vs Stockfish: your move (red), Stockfish thinking (blue)
  {
    const { ctx, page, shot } = await open(theme, "game");
    await page.goto(`${BASE}/?view=play`);
    await page.getByRole("button", { name: /Start the game/ }).click();
    await page.locator(".status").scrollIntoViewIfNeeded();
    await shot("game-your-move");
    await sq(page, "e2").click();
    await sq(page, "e4").click();
    await page.waitForTimeout(60);
    await shot("game-stockfish");
    await ctx.close();
  }
  // 2. a friend on the same device: Black to move (blue), then White offers a draw
  {
    const { ctx, page, shot } = await open(theme, "friend");
    await page.goto(`${BASE}/?view=play`);
    await page.locator("details.sheet > summary").first().click();
    await page.getByRole("radio", { name: /same device/ }).click();
    await page.getByRole("button", { name: /^Start/ }).click();
    await sq(page, "e2").click();
    await sq(page, "e4").click();
    await page.getByRole("button", { name: "More: moves, draw, resign" }).click();
    await page.getByRole("button", { name: /Offer a draw/ }).click();
    await page.waitForSelector(".offer");
    await page.locator(".offer").scrollIntoViewIfNeeded();
    await shot("friend-draw-offer");
    await ctx.close();
  }
  // 3. online on two phones
  {
    const one = await open(theme, "online-1");
    await one.page.goto(`${BASE}/?view=play`);
    await one.page.locator("details.sheet > summary").first().click();
    await one.page.getByRole("radio", { name: /online/i }).click();
    await one.page.getByRole("radio", { name: "White" }).click();
    await one.page.getByRole("button", { name: /Create a game link/ }).click();
    await one.page.waitForSelector(".invite input.code", { timeout: 20000 });
    const link = await one.page.locator(".invite input.code").inputValue();
    const two = await open(theme, "online-2");
    await two.page.goto(link.replace(/^https?:\/\/[^/]+/, BASE));
    await one.page.waitForSelector(".invite", { state: "detached", timeout: 20000 });
    await sq(one.page, "e2").click();
    await sq(one.page, "e4").click();
    await two.page.waitForFunction(() => /Your move/.test(document.querySelector(".status")?.textContent ?? ""), null, { timeout: 20000 });
    await one.page.waitForTimeout(500);
    await one.shot("online-phone1-white");
    await two.shot("online-phone2-black");
    await one.page.getByRole("button", { name: /Offer a draw/ }).click();
    await two.page.waitForSelector(".offer", { timeout: 20000 });
    await two.page.locator(".offer").scrollIntoViewIfNeeded();
    await two.shot("online-phone2-draw-offer");
    await two.page.getByRole("button", { name: "Decline" }).click();
    await two.page.getByRole("button", { name: "Resign" }).click();
    await two.page.getByRole("button", { name: /Tap again/ }).click();
    await one.page.waitForSelector(".status--end", { timeout: 20000 });
    await one.shot("online-phone1-result");
    await one.ctx.close();
    await two.ctx.close();
  }
  // 4. the Daily Puzzle
  {
    const { ctx, page, shot } = await open(theme, "puzzle");
    await page.goto(`${BASE}/`);
    await page.getByRole("button", { name: "Menu" }).tap();
    await page.getByRole("button", { name: /^Puzzles/ }).click();
    await page.waitForSelector(".side-pill");
    await page.locator(".puzzle .status").scrollIntoViewIfNeeded();
    await page.evaluate(() => window.scrollBy(0, -80));
    await shot("puzzle");
    await ctx.close();
  }
  // 5. the result (A wins 2–0): the loser keeps its blue
  {
    const { ctx, page, shot } = await open(theme, "result");
    await page.goto(`${BASE}/?fen=${encodeURIComponent("nb2k3/ppp5/8/8/8/8/3PPPP1/R1BQKBNR")}`);
    await page.getByRole("button", { name: /Watch the fight/ }).click();
    await page.getByRole("button", { name: "Show the final result" }).click({ timeout: 20000 });
    await page.waitForSelector(".result-vex", { timeout: 180000 });
    await page.evaluate(() => document.fonts.ready);
    await page.evaluate(() => window.scrollTo(0, 0));
    await shot("result");
    await page.getByText("Review the games").click();
    await page.getByRole("button", { name: "Replay game 1" }).click();
    await page.waitForSelector(".replay");
    await page.locator(".san").scrollIntoViewIfNeeded();
    await shot("replay");
    await ctx.close();
  }
}
await browser.close();
if (errors.length) {
  console.log("Problems:\n" + errors.join("\n"));
  process.exit(1);
}
console.log("Blue: no console errors, no overflow, army inks ≥ 4.5:1 in every theme.");
