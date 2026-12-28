// Rated training (Puzzles): lazy loading (Home fetches nothing from /puzzles/; Puzzles fetches only index.json; Train
// fetches one band), a solve raises the rating and pays 5 XP (3 a day), a wrong move lowers it, the hint rates 0.5,
// the Credits line names the source. Shots: 13 themes at 390, Dark / Light / Legion wood at 360.
//   BASE=http://localhost:4173 OUT=… node scripts/training.mjs
import { mkdirSync, readFileSync } from "node:fs";
import { chromium } from "playwright-core";
import { Chess } from "chess.js";

const BASE = process.env.BASE ?? "http://localhost:4173";
const OUT = process.env.OUT ?? new URL("../screenshots/training/", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: true });
const errors = [];
const report = [];
const expect = (c, m) => c || errors.push(m);
const THEMES = ["dark", "light", "steel", "neon", "emerald", "ice", "blossom", "mint", "lilac", "legionwood", "walnut", "ebony", "greenwood"];
const WOOD = new Set(["legionwood", "walnut", "ebony", "greenwood"]);
const LINES = new Map();
const WRONG = new Map(); // a legal move that is not the answer (and not a mate)
for (let n = 1; n <= 6; n++)
  for (const r of JSON.parse(readFileSync(`public/puzzles/v1/band-${n}.json`, "utf8"))) {
    const m = r[2].split(" ");
    LINES.set(r[0], m.slice(1));
    const c = new Chess(r[1]);
    c.move({ from: m[0].slice(0, 2), to: m[0].slice(2, 4), promotion: m[0][4] });
    const w = c.moves({ verbose: true }).find((x) => `${x.from}${x.to}` !== m[1].slice(0, 4) && !x.san.includes("#"));
    if (w) WRONG.set(r[0], `${w.from}${w.to}`);
  }

async function open(theme, w, h, seed = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await ctx.route((u) => /(^|\.)(googleapis|firebaseapp)\.com$/.test(u.hostname), (r) => r.abort());
  await ctx.addInitScript((s) => {
    if (sessionStorage.getItem("seeded")) return;
    sessionStorage.setItem("seeded", "1");
    localStorage.setItem("legio.iconTip", "1");
    for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v);
  }, { "legio.theme": theme, ...(WOOD.has(theme) ? { "legio.woodbg": "1" } : {}), ...seed });
  const p = await ctx.newPage();
  const fetched = [];
  p.on("request", (r) => new URL(r.url()).pathname.startsWith("/puzzles/") && fetched.push(new URL(r.url()).pathname));
  p.on("pageerror", (e) => errors.push(`${theme}: ${e.message}`));
  p.on("console", (m) => m.type() === "error" && !/502|ERR_|net::|Failed to load resource/.test(m.text()) && errors.push(`${theme}: ${m.text()}`));
  return { ctx, p, fetched };
}
const sq = (p, s) => p.locator(`.training-board .board [aria-label="${s}"], .training-board .board [aria-label^="${s} "]`).first();
const move = async (p, u) => {
  await sq(p, u.slice(0, 2)).click();
  await sq(p, u.slice(2, 4)).click();
};
const state = (p) => p.evaluate(() => JSON.parse(localStorage.getItem("legio.puzzleRating") ?? "null"));
const xp = (p) => p.evaluate(() => Number(localStorage.getItem("legio.xp")) || 0);
const calm = async (p) => {
  const d = p.locator("dialog.rankup[open] .btn--primary");
  if (await d.count()) await d.click();
};
/** Next puzzle: waits until the board shows a different puzzle (the old one stays up while the band loads). */
async function nextPuzzle(p) {
  const old = await p.locator(".training-board").getAttribute("data-puzzle");
  await p.locator(".training .btn--primary").click();
  await p.waitForSelector(`.training-board:not([data-puzzle="${old}"])`);
}
/** Plays the current puzzle's line: your moves from the file, waiting for the replies. */
async function solve(p) {
  const id = await p.locator(".training-board").getAttribute("data-puzzle");
  const line = LINES.get(id);
  for (let i = 0; i < line.length; i += 2) {
    await p.waitForFunction(() => /Find the best move|Keep going/.test(document.querySelector(".training-board .status")?.textContent ?? ""), null, { timeout: 8000 });
    await move(p, line[i]);
  }
  await p.waitForFunction(() => /Solved|the line/.test(document.querySelector(".training-board .status")?.textContent ?? ""), null, { timeout: 8000 }).catch(async (e) => {
    throw new Error(`${id} ${line.join(" ")}: status "${await p.locator(".training-board .status").textContent()}" (${e.message.split("\n")[0]})`);
  });
  return id;
}

{
  const { ctx, p, fetched } = await open("dark", 390, 844);
  await p.goto(`${BASE}/`);
  await p.waitForSelector(".featured");
  await p.waitForTimeout(800);
  expect(!fetched.length, `Home fetched ${fetched.join(", ")}`);
  await p.goto(`${BASE}/?view=puzzles`);
  await p.waitForSelector(".training .packs");
  expect(fetched.length === 1 && fetched[0] === "/puzzles/v1/index.json", `Puzzles fetched ${fetched.join(", ")} (want only index.json)`);
  await p.screenshot({ path: `${OUT}dark-390-training.png`, fullPage: true });
  await p.locator(".training .btn--primary").click();
  await p.waitForSelector(".training-board");
  expect(fetched.filter((f) => /band-/.test(f)).length === 1, `Train fetched ${fetched.join(", ")} (want one band)`);
  report.push(`lazy: Home fetched nothing; Puzzles fetched only index.json; Train fetched ${fetched.filter((f) => /band-/.test(f))[0]}`);
  const x0 = await xp(p);
  // three solves: +5 XP each, the rating goes up
  for (let k = 0; k < 3; k++) {
    await solve(p);
    await calm(p);
    if (k === 0) await p.screenshot({ path: `${OUT}dark-390-solved.png`, fullPage: true });
    await nextPuzzle(p);
  }
  const s3 = await state(p);
  expect(s3.n === 3 && s3.r > 800 && s3.last.every((x) => x === 1), `after 3 solves: ${JSON.stringify({ n: s3.n, r: s3.r, last: s3.last })}`);
  expect((await xp(p)) - x0 === 15, `XP after 3 solves: +${(await xp(p)) - x0}`);
  // a fourth solve: rating still moves, no more XP today
  await solve(p);
  await calm(p);
  const s4 = await state(p);
  expect(s4.n === 4 && (await xp(p)) - x0 === 15, `4th solve: n ${s4.n}, XP +${(await xp(p)) - x0} (cap 15)`);
  // a wrong move: rated 0, the rating drops
  await nextPuzzle(p);
  // a wrong move first: rated 0 at once, the rating drops
  {
    const r0 = s4.r;
    const id = await p.locator(".training-board").getAttribute("data-puzzle");
    await p.waitForFunction(() => /Find the best move/.test(document.querySelector(".training-board .status")?.textContent ?? ""), null, { timeout: 8000 });
    await move(p, WRONG.get(id));
    await p.waitForSelector(".training-board .status:has-text('Not this one')");
    const sw = await state(p);
    expect(sw.n === 5 && sw.r < r0 && sw.last.at(-1) === 0, `wrong move: n ${sw.n}, r ${r0} → ${sw.r}`);
    report.push(`wrong move: rated 0 at once (${Math.round(r0)} → ${Math.round(sw.r)})`);
    await nextPuzzle(p);
  }
  const before = (await state(p)).r;
  await p.getByRole("button", { name: "Show the answer" }).click();
  await p.waitForFunction(() => /the line/.test(document.querySelector(".training-board .status")?.textContent ?? ""), null, { timeout: 10000 });
  const s5 = await state(p);
  expect(s5.n === 6 && s5.r < before && s5.last.at(-1) === 0, `answer shown: n ${s5.n}, r ${before} → ${s5.r}`);
  await p.screenshot({ path: `${OUT}dark-390-answer.png`, fullPage: true });
  // a hint: rated 0.5
  await nextPuzzle(p);
  await p.getByRole("button", { name: "Hint" }).click();
  await solve(p);
  const s6 = await state(p);
  expect(s6.last.at(-1) === 0.5, `hint: last score ${s6.last.at(-1)}`);
  report.push(`3 solves: rating 800 → ${Math.round(s3.r)}, +15 XP; 4th: no XP (cap); answer shown: ${Math.round(before)} → ${Math.round(s5.r)}; hint rated 0.5 (RD ${Math.round(s6.rd)})`);
  // a reload keeps the rating
  // (the URL drops ?view=puzzles once open, so open it again)
  await p.goto(`${BASE}/?view=puzzles`);
  await p.waitForSelector(".training__rating");
  expect(new RegExp(String(Math.round(s6.r))).test(await p.locator(".training__rating").textContent()), "rating not kept after a reload");
  // a pack: every puzzle served is in it
  await p.locator(".pack", { hasText: "Forks" }).click();
  await p.locator(".training .btn--primary").click();
  await p.waitForSelector(".training-board");
  await p.getByRole("button", { name: "Hint" }).click();
  expect(/Theme: Forks/.test(await p.locator(".training-board").textContent()), "pack Forks: puzzle not a fork");
  report.push("rating kept after a reload; the Forks pack serves forks");
  await ctx.close();
}
// Credits
{
  const { ctx, p } = await open("dark", 390, 844);
  await p.goto(`${BASE}/?view=about`);
  const credits = await p.locator("#settings-credits").locator("xpath=following-sibling::ul[1]").textContent();
  expect(/Lichess open database/.test(credits) && /CC0/.test(credits), `Credits: ${credits}`);
  report.push("Credits line present");
  await ctx.close();
}
for (const t of THEMES)
  for (const [w, h] of t === "dark" || t === "light" || t === "legionwood" ? [[390, 844], [360, 800]] : [[390, 844]]) {
    const { ctx, p } = await open(t, w, h);
    await p.goto(`${BASE}/?view=puzzles`);
    await p.waitForSelector(".training .packs");
    expect((await p.evaluate(() => document.documentElement.scrollWidth)) <= w, `${t} ${w}: overflow`);
    const small = await p.$$eval(".training button", (els) => els.filter((e) => e.getBoundingClientRect().height < 44).map((e) => e.textContent));
    expect(!small.length, `${t} ${w}: small ${small.join(", ")}`);
    await p.locator(".training").screenshot({ path: `${OUT}${t}-${w}-packs.png` });
    await p.locator(".training .btn--primary").click();
    await p.waitForSelector(".training-board");
    await p.locator(".training").screenshot({ path: `${OUT}${t}-${w}-puzzle.png` });
    await ctx.close();
  }
report.push("13 themes at 390 + Dark/Light/Legion wood at 360: no overflow, targets ≥ 44 px");
await browser.close();
console.log(report.join("\n"));
if (errors.length) {
  console.log("Problems:\n" + errors.join("\n"));
  process.exit(1);
}
console.log("Training: all checks pass.");
