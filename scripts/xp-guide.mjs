// "How XP works" (/?view=xp): the page shows the same numbers the game pays with (read here from the same modules:
// xpRules.ts, RANKS, the boss bonuses, the beginner bots); the three ways in (rank sheet, Settings, the drawer's rank
// row) and Back; 13 themes at 390, Dark / Light / Legion wood at 360 (no overflow), desktop 1280 in two columns;
// the "+N XP" toast for a stitch (+5) and for a stitch + its stop (+30 in one toast).
//   node --import ./scripts/ts-register.mjs scripts/xp-guide.mjs   (BASE=http://localhost:4174, a vite preview of dist)
import { mkdirSync } from "node:fs";
import { chromium } from "playwright-core";

globalThis.localStorage ??= { getItem: () => null, setItem: () => {}, removeItem: () => {} };
const { XP_RULES: R } = await import("../src/lib/xpRules.ts");
const { RANKS } = await import("../src/lib/xp.ts");
const { LESSON_LIST } = await import("../src/lib/progress.ts");
const { BEGINNERS } = await import("../src/lib/bot.ts");

const BASE = process.env.BASE ?? "http://localhost:4174";
const OUT = process.env.OUT ?? new URL("../screenshots/xp-guide/", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: true });
const errors = [];
const report = [];
const expect = (c, m) => c || errors.push(m);
const THEMES = ["dark", "light", "steel", "neon", "emerald", "ice", "blossom", "mint", "lilac", "legionwood", "walnut", "ebony", "greenwood"];
const WOOD = new Set(["legionwood", "walnut", "ebony", "greenwood"]);
const OLD = { moves: ["N", "R", "B", "Q", "K"], castling: ["short", "long", "blocked"], notation: ["a", "b", "c"], values: ["a", "b", "c"], engine: ["a", "b", "c"], tactics: ["fork-knight", "fork-pawn", "pin-bishop"] };

async function open(theme, w, h, seed = {}, mobile = true) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: mobile ? 2 : 1, isMobile: mobile, hasTouch: mobile });
  await ctx.route((u) => /(^|\.)(googleapis|firebaseapp)\.com$/.test(u.hostname), (r) => r.abort());
  await ctx.addInitScript((s) => {
    if (sessionStorage.getItem("seeded")) return;
    sessionStorage.setItem("seeded", "1");
    localStorage.setItem("legio.iconTip", "1");
    for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v);
  }, { "legio.theme": theme, ...(WOOD.has(theme) ? { "legio.woodbg": "1" } : {}), "legio.xp": "1500", ...seed });
  const p = await ctx.newPage();
  p.on("pageerror", (e) => errors.push(`${theme}: ${e.message}`));
  p.on("console", (m) => m.type() === "error" && !/502|ERR_|net::|Failed to load resource/.test(m.text()) && errors.push(`${theme}: ${m.text()}`));
  return { ctx, p };
}
const overflow = (p) => p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

// 1. content = the rules (Dark 390)
{
  const { ctx, p } = await open("dark", 390, 844);
  await p.goto(`${BASE}/?view=xp`);
  await p.waitForSelector(".xp-guide .xpg-group");
  const text = (await p.locator(".xp-guide").textContent()).replace(/\s+/g, " ");
  // each table row as "name|xp"
  const rows = await p.locator(".xpg-table tbody tr").evaluateAll((trs) => trs.map((tr) => `${tr.querySelector("th b").textContent.trim()}|${tr.querySelector("td").textContent.trim()}`));
  const has = (s, what) => {
    const hit = s.includes("|") ? rows.includes(s) : text.includes(s);
    expect(hit, `guide is missing ${what}: "${s}"`);
    return hit;
  };
  has(`A stitch|+${R.stitch}`, "the stitch");
  has(`A stop done|+${R.stopDone}`, "a stop done");
  for (const b of LESSON_LIST.filter((l) => l.boss)) has(`Boss · ${b.stop}|+${b.bonus}`, `boss ${b.stop}`);
  has(`Gold lamp|+${R.lampGold}`, "gold lamp");
  has(`Bronze lamp|+${R.lampBronze}`, "bronze lamp");
  has(`A span of ${R.spanLength} lamps|+${R.span}`, "the span");
  has(`Extra puzzle|+${R.extra}`, "extra puzzle");
  has(`${R.extraHint} with a hint`, "extra with a hint");
  has(`A solve|+${R.training}`, "training");
  has(`${R.trainingPerDay} paid a day (${R.training * R.trainingPerDay} XP)`, "training cap");
  has(`A battle watched|+${R.battle}`, "battle");
  has(`${R.battlesPerDay} paid a day (${R.battle * R.battlesPerDay} XP)`, "battle cap");
  for (const b of BEGINNERS) has(`Win vs ${b.name}|+${b.xp}`, `bot ${b.name}`);
  has(`+${R.stockfishPerLevel} × N`, "Stockfish level");
  has(`more than ${R.maxUndos} undos`, "the undo rule");
  has("An online game|0", "online games");
  RANKS.forEach((r, n) => has(`${["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"][n]} · ${r.name}|${r.xp.toLocaleString("en-US")} XP`, `rank ${r.name}`));
  for (const r of RANKS) has(r.note, `the note for ${r.name}`);
  expect((await p.locator(".xpg-ranks tbody tr").count()) === RANKS.length, "ranks table rows");
  expect((await p.locator(".xpg-ranks .xpg-on").count()) === 1, "your rank is not marked");
  has("Aquilifer · a title, not a rank", "the Aquilifer title");
  expect((await p.locator(".xpg-group__head .icon-list__tile svg, .xpg-group__head img").count()) === 7, "an icon per group");
  await p.screenshot({ path: `${OUT}dark-390-full.png`, fullPage: true });
  report.push(`content: every number from xpRules / RANKS / bosses / bots on the page (${RANKS.length} ranks, ${BEGINNERS.length} bots)`);

  // 2. the three ways in, and Back
  await p.goto(`${BASE}/`);
  await p.locator(".rank-btn").first().click();
  await p.getByRole("button", { name: "How to earn XP ›" }).click();
  await p.waitForSelector(".xp-guide");
  expect(new URL(p.url()).searchParams.get("view") === "xp", "rank sheet: URL is not ?view=xp");
  await p.getByRole("button", { name: "Back" }).first().click();
  await p.waitForSelector(".xp-guide", { state: "detached" });
  expect(new URL(p.url()).searchParams.get("view") !== "xp", "Back did not leave the guide");
  await p.goto(`${BASE}/?view=about`);
  await p.getByRole("button", { name: /How XP works/ }).click();
  await p.waitForSelector(".xp-guide");
  await p.goto(`${BASE}/`);
  await p.locator(".menu-btn").click();
  await p.waitForTimeout(400);
  await p.locator("button.drawer__rank").click();
  await p.waitForSelector(".xp-guide");
  expect(!(await p.locator(".drawer--open").count()), "drawer did not close");
  report.push("ways in: rank sheet › How to earn XP, Settings › How XP works, drawer rank row; Back returns");
  await ctx.close();
}

// 3. themes and widths
for (const t of THEMES) {
  const { ctx, p } = await open(t, 390, 844, { "legio.stitches": JSON.stringify({ eagles: ["x"] }) });
  await p.goto(`${BASE}/?view=xp`);
  await p.waitForSelector(".xpg-ranks");
  await p.waitForTimeout(300);
  expect((await overflow(p)) <= 0, `${t} 390: overflow`);
  await p.screenshot({ path: `${OUT}${t}-390.png`, fullPage: true });
  await ctx.close();
}
for (const t of ["dark", "light", "legionwood"]) {
  const { ctx, p } = await open(t, 360, 760);
  await p.goto(`${BASE}/?view=xp`);
  await p.waitForSelector(".xpg-ranks");
  expect((await overflow(p)) <= 0, `${t} 360: overflow`);
  await p.screenshot({ path: `${OUT}${t}-360.png`, fullPage: true });
  await ctx.close();
}
{
  const { ctx, p } = await open("dark", 1280, 800, {}, false);
  await p.goto(`${BASE}/?view=xp`);
  await p.waitForSelector(".xpg-ranks");
  const xs = await p.locator(".xpg-group").evaluateAll((els) => [...new Set(els.map((e) => Math.round(e.getBoundingClientRect().left)))]);
  expect(xs.length === 2, `desktop: ${xs.length} columns`);
  expect((await overflow(p)) <= 0, "desktop overflow");
  await p.screenshot({ path: `${OUT}desktop-1280.png`, fullPage: true });
  report.push(`13 themes at 390, 3 at 360: no overflow; desktop 1280: ${xs.length} columns`);
  await ctx.close();
}

// 4. the +N XP toast: one stitch (+5), then a stitch and its stop together (+30)
{
  const { ctx, p } = await open("light", 390, 844, { "legio.stitches": JSON.stringify(OLD) });
  const sq = (s) => p.locator(`.board [aria-label="${s}"], .board [aria-label^="${s} "]`).first();
  await p.goto(`${BASE}/?view=learn`);
  await p.waitForSelector(".chapters");
  await p.locator(".march-foot .btn--primary").click();
  await p.waitForSelector('.screen-head:has-text("The Forum")');
  await sq("d1").click();
  await sq("d5").click();
  await p.waitForSelector(".xp-toast", { timeout: 4000 });
  const t1 = (await p.locator(".xp-toast").textContent()).replace(/\s+/g, " ");
  expect(new RegExp(`^\\+${R.stitch} XP`).test(t1), `toast after a stitch: "${t1}"`);
  await p.screenshot({ path: `${OUT}toast-stitch.png` });
  await p.waitForSelector(".xp-toast", { state: "detached", timeout: 5000 });
  await p.getByRole("button", { name: "Next position" }).click();
  await sq("d1").click();
  await sq("g4").click();
  await p.waitForTimeout(800);
  const t2 = (await p.locator(".xp-toast").textContent()).replace(/\s+/g, " ");
  expect(new RegExp(`^\\+${R.stitch + R.stopDone} XP`).test(t2), `toast after stitch + stop: "${t2}"`);
  expect((await p.locator(".xp-toast-region[aria-live=polite]").count()) === 1, "toast region not polite");
  await p.screenshot({ path: `${OUT}toast-stop.png` });
  report.push(`toast: "${t1}" then "${t2}"`);
  await ctx.close();
}

await browser.close();
console.log(report.join("\n"));
if (errors.length) {
  console.log("Problems:\n" + errors.join("\n"));
  process.exit(1);
}
console.log("XP guide: all checks pass.");
