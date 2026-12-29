// Blue round 2 screenshots (Derviş): player plates, the advantage bar, the turn edge, the editor while editing
// Black, the "Vexilla" pieces on three board themes, and a 360 px game. Checks: no console errors, nothing
// wider than the phone, plates swap with a flipped board, the eval bar has its "Advantage: …" name.
// Needs `npm run rooms` for the online game. BASE=http://localhost:4173 THEMES=dark,light node scripts/blue2-shots.mjs
import { mkdirSync } from "node:fs";
import { chromium } from "playwright-core";

const BASE = process.env.BASE ?? "http://localhost:4173";
const THEMES = (process.env.THEMES ?? "dark,light").split(",");
const OUT = new URL("../screenshots/blue2/", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: true });
const errors = [];

async function open(theme, tag, { width = 390, init = {} } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await ctx.addInitScript(
    ([t, extra]) => {
      localStorage.setItem("legio.theme", t);
      localStorage.setItem("legio.iconTip", "1");
      for (const [k, v] of Object.entries(extra)) localStorage.setItem(k, v);
    },
    [theme, init],
  );
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(`${theme} ${tag}: ${e.message}`));
  page.on("console", (m) => m.type() === "error" && errors.push(`${theme} ${tag}: ${m.text()}`));
  const shot = async (n) => {
    await page.waitForTimeout(350);
    const w = await page.evaluate(() => document.documentElement.scrollWidth);
    if (w > width) errors.push(`${theme} ${n}: page ${w} px wide`);
    await page.screenshot({ path: `${OUT}${theme}-${n}.png` });
  };
  return { ctx, page, shot };
}
const sq = (page, s) => page.getByRole("button", { name: new RegExp(`^${s}(,|$)`) });
const plates = (page) => page.evaluate(() => [...document.querySelectorAll(".plate")].map((p) => p.textContent.trim()));
const expect = (ok, msg) => ok || errors.push(msg);

// contrast in all nine themes: the blue selection ring on the selected square (marks ≥ 3:1), the text on the
// faint army grounds of the editor's counter columns (≥ 4.5:1), the cream plate text on both cloths (≥ 4.5:1)
{
  const ALL = ["dark", "light", "steel", "neon", "emerald", "ice", "blossom", "mint", "lilac"];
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
    const read = (v) => {
      probe.style.color = v;
      return rgb(getComputedStyle(probe).color);
    };
    const out = [];
    for (const t of themes) {
      document.documentElement.dataset.theme = t;
      const ring = read("color-mix(in oklab, var(--cloth-b) 55%, #3f7fd0)");
      const text = read("var(--text)");
      out.push({
        t,
        ring: ratio(ring, read("var(--board-selected)")),
        colA: ratio(text, read("color-mix(in srgb, var(--cloth-a) 20%, var(--surface))")),
        colB: ratio(text, read("color-mix(in srgb, var(--cloth-b) 22%, var(--surface))")),
        plateA: ratio(read("#fcefd6"), read("var(--cloth-a)")),
        plateB: ratio(read("#fcefd6"), read("var(--cloth-b)")),
      });
    }
    probe.remove();
    return out;
  }, ALL);
  for (const r of rows) {
    const low = r.ring < 3 || r.colA < 4.5 || r.colB < 4.5 || r.plateA < 4.5 || r.plateB < 4.5;
    console.log(`${r.t.padEnd(8)} ring ${r.ring.toFixed(2)}   columns ${r.colA.toFixed(2)} / ${r.colB.toFixed(2)}   plates ${r.plateA.toFixed(2)} / ${r.plateB.toFixed(2)}${low ? "  LOW" : ""}`);
    if (low) errors.push(`contrast ${r.t}: ${JSON.stringify(r)}`);
  }
  await ctx.close();
}

for (const theme of THEMES) {
  // 1. vs Stockfish (exact depth 20, so its thinking shows): your move, Stockfish to move, then the eval bar
  for (const width of [390, 360]) {
    const { ctx, page, shot } = await open(theme, `game ${width}`, { width, init: { "legio.playMode": "engine", "legio.playDepth": "20" } });
    await page.goto(`${BASE}/?view=play`);
    await page.getByRole("button", { name: /Start the game/ }).click();
    await page.evaluate(() => window.scrollTo(0, 0));
    const p0 = await plates(page);
    expect(/Stockfish/.test(p0[0]) && /^You/.test(p0[1]) && /Your move/i.test(p0[1]), `${theme} game: plates ${JSON.stringify(p0)}`);
    if (width === 360) {
      await shot("game-360");
      await ctx.close();
      continue;
    }
    await shot("game-your-move");
    await sq(page, "e2").click();
    await sq(page, "e4").click();
    await page.waitForFunction(() => /Thinking/i.test(document.querySelector(".plate--top")?.textContent ?? ""), null, { timeout: 5000 });
    await shot("game-stockfish-to-move");
    await page.waitForFunction(() => /Your move/i.test(document.querySelector(".plate--bottom")?.textContent ?? ""), null, { timeout: 60000 });
    const label = await page.locator(".evalbar").getAttribute("aria-label");
    expect(/^Advantage: (Red|Blue|even)/.test(label ?? ""), `${theme} game: eval bar "${label}"`);
    await page.locator(".evalbar").tap();
    await shot("game-eval-bar");
    await ctx.close();
  }
  // 2. a friend on the same device: plates swap with the flipped board
  {
    const { ctx, page, shot } = await open(theme, "friend", { init: { "legio.playMode": "friend" } });
    await page.goto(`${BASE}/?view=play`);
    await page.getByRole("button", { name: /^Start/ }).click();
    await sq(page, "e2").click();
    await sq(page, "e4").click();
    await page.getByRole("button", { name: "Flip board orientation" }).click();
    const p = await plates(page);
    expect(/^White/.test(p[0]) && /^Black/.test(p[1]) && /To move/i.test(p[1]), `${theme} friend flipped: plates ${JSON.stringify(p)}`);
    await page.evaluate(() => window.scrollTo(0, 0));
    await shot("friend-flipped");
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
    await two.page.waitForFunction(() => /Your move/i.test(document.querySelector(".plate--bottom")?.textContent ?? ""), null, { timeout: 20000 });
    await one.page.waitForTimeout(500);
    const p1 = await plates(one.page);
    const p2 = await plates(two.page);
    expect(/^Friend/.test(p1[0]) && /^You/.test(p1[1]) && /^Friend/.test(p2[0]) && /^You/.test(p2[1]), `${theme} online: plates ${JSON.stringify([p1, p2])}`);
    await one.page.evaluate(() => window.scrollTo(0, 0));
    await two.page.evaluate(() => window.scrollTo(0, 0));
    await one.shot("online-phone1-white");
    await two.shot("online-phone2-black");
    await one.ctx.close();
    await two.ctx.close();
  }
  // 4. replay with the eval bar (A wins 2–0)
  {
    const { ctx, page, shot } = await open(theme, "replay");
    await page.goto(`${BASE}/?fen=${encodeURIComponent("nb2k3/ppp5/8/8/8/8/3PPPP1/R1BQKBNR")}`);
    await page.getByRole("button", { name: /Watch the fight/ }).click();
    await page.getByRole("button", { name: "Show the final result" }).click({ timeout: 20000 });
    await page.waitForSelector(".result-vex", { timeout: 180000 });
    await page.getByText("Review the games").click();
    await page.getByRole("button", { name: "Replay game 2" }).click();
    await page.waitForSelector(".replay");
    await page.getByRole("button", { name: "Back one move" }).click();
    for (let i = 0; i < 6; i++) await page.getByRole("button", { name: "Back one move" }).click();
    await page.locator(".replay").scrollIntoViewIfNeeded();
    await page.locator(".evalbar").tap();
    await shot("replay-eval-bar");
    await ctx.close();
  }
  // 5. editor while editing Black: blue tray, blue ring, "Editing Black" label
  {
    const { ctx, page, shot } = await open(theme, "editor");
    await page.goto(`${BASE}/?battle=queen-vs-3-minors`);
    await page.waitForSelector(".edit-tools");
    await page.getByRole("button", { name: /^Edit Black/ }).click();
    const black = page.getByRole("button", { name: /^[a-h][1-8] b[QRBN]$/ }).first();
    await black.tap();
    await page.locator(".duel-steps").scrollIntoViewIfNeeded();
    await shot("editor-black-columns");
    await page.locator(".edit-hint").scrollIntoViewIfNeeded();
    await page.evaluate(() => window.scrollBy(0, -10));
    await shot("editor-black-board");
    await page.locator(".tray").scrollIntoViewIfNeeded();
    await page.evaluate(() => window.scrollBy(0, 120));
    await shot("editor-black-tray");
    await ctx.close();
  }
}
// 6. Vexilla pieces on three board themes, and the picker thumbnail
for (const theme of ["dark", "ice", "emerald", "light"]) {
  const { ctx, page, shot } = await open(theme, "vexilla", { init: { "legio.pieces": "vexilla", "legio.playMode": "friend" } });
  await page.goto(`${BASE}/?view=play`);
  await page.getByRole("button", { name: /^Start/ }).click();
  for (const [a, b] of [["e2", "e4"], ["e7", "e5"], ["g1", "f3"], ["b8", "c6"]]) {
    await sq(page, a).click();
    await sq(page, b).click();
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  await shot("vexilla-board");
  if (theme === "dark" || theme === "light") {
    await page.goto(`${BASE}/?view=about`);
    await page.locator("#settings-pieces").scrollIntoViewIfNeeded();
    await page.evaluate(() => window.scrollBy(0, -20));
    await shot("vexilla-picker");
  }
  await ctx.close();
}
await browser.close();
if (errors.length) {
  console.log("Problems:\n" + errors.join("\n"));
  process.exit(1);
}
console.log("Blue 2: no console errors, no overflow, plates follow the board, eval bar named.");
