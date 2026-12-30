// Learn hub (Derviş, option A, 28 Dec 2026): [ March ][ Puzzles ][ Lessons ] at the top of Learn. Checks: the
// section is remembered across visits; ?view=learn&sec=… and the old ?view=puzzles open the right section; the drawer
// rows (Signifer's March, Puzzles) and Home's Daily Puzzle card deep-link; every old lesson opens with its content
// (the seven lessons incl. en passant, the tactics practice) and the Explained cards show "coming soon" without a URL; 13 themes at 360
// and 390: no horizontal overflow, controls ≥ 44 px. Shots of each section: Dark, Light, Legion wood at 360.
//   BASE=http://localhost:4173 OUT=… node scripts/learn-hub.mjs
import { mkdirSync } from "node:fs";
import { chromium } from "playwright-core";

const BASE = process.env.BASE ?? "http://localhost:4173";
const OUT = process.env.OUT ?? new URL("../screenshots/learn-hub/", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: true });
const errors = [];
const report = [];
const expect = (c, m) => c || errors.push(m);
const THEMES = ["dark", "light", "steel", "neon", "emerald", "ice", "blossom", "mint", "lilac", "legionwood", "walnut", "ebony", "greenwood"];
const WOOD = new Set(["legionwood", "walnut", "ebony", "greenwood"]);

async function open(theme, w, path = "/?view=learn", seed = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: 780 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await ctx.route((u) => /(^|\.)(googleapis|firebaseapp)\.com$/.test(u.hostname), (r) => r.abort());
  await ctx.addInitScript((s) => {
    if (sessionStorage.getItem("seeded")) return;
    sessionStorage.setItem("seeded", "1");
    localStorage.setItem("legio.iconTip", "1");
    for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v);
  }, { "legio.theme": theme, ...(WOOD.has(theme) ? { "legio.woodbg": "1" } : {}), ...seed });
  const p = await ctx.newPage();
  p.on("pageerror", (e) => errors.push(`${theme}: ${e.message}`));
  p.on("console", (m) => m.type() === "error" && !/502|ERR_|net::|Failed to load resource/.test(m.text()) && errors.push(`${theme}: ${m.text()}`));
  await p.goto(`${BASE}${path}`);
  await p.waitForTimeout(300);
  return { ctx, p };
}
const secOn = (p) => p.$eval('.learn-hub [role="radio"][aria-checked="true"]', (e) => e.textContent.trim());
const tapSec = async (p, name) => {
  await p.locator(".learn-hub [role=radio]", { hasText: name }).click();
  await p.waitForTimeout(250);
};
/** Horizontal overflow and tap targets under 44 px (visible buttons/links of the view). */
const layout = (p) =>
  p.evaluate(() => {
    const over = document.documentElement.scrollWidth > innerWidth + 1;
    const small = [...document.querySelectorAll("main .view button, main .view a")]
      .filter((e) => e.offsetParent && !e.closest(".board, .sq, .italia__canvas, .stitches, .seg, .ticks, .screen-head__end"))
      .map((e) => ({ e, r: e.getBoundingClientRect() }))
      .filter(({ r }) => r.width > 0 && (r.height < 43.5 || r.width < 43.5))
      .map(({ e, r }) => `${e.className || e.tagName}:"${e.textContent.trim().slice(0, 24)}" ${Math.round(r.width)}×${Math.round(r.height)}`);
    const cut = [...document.querySelectorAll("main .view *")].filter((e) => e.children.length === 0 && e.offsetParent && !e.closest(".sr-only") && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow !== "visible").map((e) => `${e.className}:${e.textContent.slice(0, 20)}`);
    return { over, small, cut };
  });

// 1. default March, remembered section, deep links, the old ?view=puzzles
{
  const { ctx, p } = await open("dark", 390);
  expect((await secOn(p)) === "March", `default section ${await secOn(p)}`);
  expect(await p.$(".italia"), "March: no Italia map");
  await tapSec(p, "Lessons");
  await p.goto(`${BASE}/?view=learn`);
  await p.waitForTimeout(300);
  expect((await secOn(p)) === "Lessons", `remembered: ${await secOn(p)}`);
  for (const [q, want, sel] of [["?view=learn&sec=puzzles", "Puzzles", ".lamps"], ["?view=learn&sec=march", "March", ".italia"], ["?view=learn&sec=lessons", "Lessons", ".badge-list"], ["?view=puzzles", "Puzzles", ".training, .lamps"]]) {
    await p.goto(`${BASE}/${q}`);
    await p.waitForTimeout(300);
    expect((await secOn(p)) === want, `${q} → ${await secOn(p)}`);
    expect(await p.$(sel), `${q}: ${sel} missing`);
  }
  report.push("sections: default March, remembered, sec= deep links and ?view=puzzles OK");
  // the tab bar's Learn: the last section
  await p.goto(`${BASE}/`);
  await p.waitForTimeout(300);
  await p.locator(".tabbar__item", { hasText: "Learn" }).click();
  await p.waitForTimeout(300);
  expect((await secOn(p)) === "Puzzles", `tab bar Learn → ${await secOn(p)} (want the last, Puzzles)`);
  // Home's Learn card, Puzzles part (it replaced the Daily Puzzle card)
  await p.goto(`${BASE}/?view=learn&sec=lessons`);
  await p.waitForTimeout(200);
  await p.goto(`${BASE}/`);
  await p.waitForSelector(".learn-card");
  await p.locator(".learn-card .seg-go__b", { hasText: "Puzzles" }).click();
  await p.waitForTimeout(300);
  expect((await secOn(p)) === "Puzzles", `Home Daily Puzzle → ${await secOn(p)}`);
  // the Menu sheet's tiles (phones: design pack 1; the side drawer's rows on desktop)
  for (const [row, want] of [["Signifer's March", "March"], ["Puzzles", "Puzzles"]]) {
    await p.locator(".menu-btn").first().click();
    await p.waitForSelector(".drawer--open");
    await p.locator("#drawer").getByRole("button", { name: new RegExp(`^${row}`) }).click();
    await p.waitForTimeout(350);
    expect((await secOn(p)) === want, `drawer ${row} → ${await secOn(p)}`);
    await p.locator(".menu-btn").first().click();
    await p.waitForSelector(".drawer--open");
    const on = await p.$$eval("#drawer .drawer__item--on", (els) => els.map((e) => e.textContent.trim()));
    expect(on.length === 1 && on[0].startsWith(row), `drawer highlight after ${row}: ${on.join(" | ")}`);
    await p.keyboard.press("Escape");
    await p.waitForTimeout(200);
  }
  report.push("deep links: tab bar (last section), Home Daily Puzzle, drawer March / Puzzles (+ highlight) OK");
  await ctx.close();
}

// 2. every old lesson opens with its content; Explained cards
{
  const { ctx, p } = await open("dark", 390, "/?view=learn&sec=lessons");
  const rows = await p.$$eval(".learn--lessons .badge-row strong", (els) => els.map((e) => e.textContent.trim()));
  expect(rows.length === 7, `lessons: ${rows.length}`);
  const want = {
    "How the pieces move": ["Knight:", "reaches"],
    Castling: ["FIDE Laws of Chess", "Only the king's squares count"],
    "Chess notation": ["Tap ", "exd5"],
    "Piece values: classic vs Kaufman": ["Kaufman 1999", "CHS-007", "Chess Life, March 1999"],
    "Stockfish: depth and eval": ["561,898", "Stockfish 15.1"],
    "Tactics: fork, pin, skewer, discovery": ["A fork attacks", "Next puzzle"],
    "En passant": ["as if it had moved only one square", "FIDE Laws of Chess"],
  };
  // lessons with a short of their own (en passant has none yet)
  const noShort = new Set(["En passant"]);
  for (const t of rows) {
    await p.locator(".learn--lessons .badge-row", { hasText: t }).click();
    await p.waitForTimeout(250);
    const text = await p.$eval("main .view", (e) => e.textContent);
    for (const w of want[t] ?? ["??"]) expect(text.includes(w), `lesson "${t}": "${w}" missing`);
    if (!noShort.has(t)) expect(/coming soon|Watch the short/.test(text), `lesson "${t}": no short line`);
    if (t.startsWith("Tactics")) {
      // solve the first puzzle (Nc7+): the explanation and the Stockfish check show
      await p.locator('.board [data-label^="b5"]').first().click();
      await p.locator('.board [data-label^="c7"]').first().click();
      await p.waitForTimeout(200);
      const t2 = await p.$eval("main .view", (e) => e.textContent);
      expect(t2.includes("Checked by Stockfish 19"), "tactics: no Stockfish check after the right move");
    }
    await p.locator(".iconbtn--back").first().click();
    await p.waitForTimeout(200);
  }
  const cards = await p.$$eval(".explained__card", (els) => els.map((e) => e.textContent));
  expect(cards.length === 3, `explained cards ${cards.length}`);
  for (const c of ["CHS-016", "EXP-02", "EXP-03"]) expect(cards.some((t) => t.includes(c) && /coming soon|Watch the short/.test(t)), `card ${c}`);
  await p.locator(".explained__card", { hasText: "EXP-03" }).locator("button", { hasText: "Read the lesson" }).click();
  await p.waitForTimeout(200);
  expect((await p.$eval(".screen-title", (e) => e.textContent)).includes("Castling"), "EXP-03 → Read the lesson does not open Castling");
  report.push(`lessons: ${rows.length} open with their content (sources, tables, try-it boards, tactics + Stockfish check); Explained ${cards.length} cards`);
  await ctx.close();
}

// 3. themes × widths: overflow and tap targets in each section; shots Dark / Light / Legion wood at 360
for (const w of [360, 390])
  for (const theme of THEMES) {
    const { ctx, p } = await open(theme, w);
    for (const s of ["March", "Puzzles", "Lessons"]) {
      await tapSec(p, s);
      await p.waitForTimeout(s === "March" ? 500 : 250);
      const l = await layout(p);
      expect(!l.over, `${theme} ${w} ${s}: horizontal overflow`);
      expect(!l.small.length, `${theme} ${w} ${s}: small targets ${l.small.slice(0, 4).join("; ")}`);
      expect(!l.cut.length, `${theme} ${w} ${s}: cut text ${l.cut.slice(0, 3).join("; ")}`);
      if (w === 360 && ["dark", "light", "legionwood"].includes(theme)) {
        await p.evaluate(() => scrollTo(0, 0));
        await p.screenshot({ path: `${OUT}${s.toLowerCase()}-${theme}-360.png` });
        if (s !== "March") await p.screenshot({ path: `${OUT}${s.toLowerCase()}-${theme}-360-full.png`, fullPage: true });
      }
    }
    await ctx.close();
  }
report.push(`layout: ${THEMES.length} themes × 360/390 × 3 sections, no overflow, targets ≥ 44 px`);

await browser.close();
console.log(report.join("\n"));
if (errors.length) {
  console.log(`\nFAIL (${errors.length}):\n` + errors.slice(0, 40).join("\n"));
  process.exit(1);
}
console.log("\nPASS");
