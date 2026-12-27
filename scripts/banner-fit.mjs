// Banner fit test: ~20 random legal custom armies (1 to 6 piece types per side counting the king,
// a lone king, long names) rendered at three banner widths; fails if any text or row spills out of the
// cloth. Needs the dev server (tests/vex-fit.html is not in the app build):
//   npx vite --port 5173 &  BASE=http://localhost:5173 node scripts/banner-fit.mjs
import { chromium } from "playwright-core";

const BASE = process.env.BASE ?? "http://localhost:5173";
let seed = Number(process.env.SEED ?? 20261226);
const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
const int = (a, b) => a + Math.floor(rnd() * (b - a + 1));
const shuffle = (a) => a.map((v) => [rnd(), v]).sort((x, y) => x[0] - y[0]).map((x) => x[1]);

/** A random army within the app's limits: ≤ 8 pawns, ≤ 16 pieces with the king, extras paid by pawns. */
function army(types) {
  const kinds = shuffle(["Q", "R", "B", "N", "P"]).slice(0, types);
  const c = { Q: 0, R: 0, B: 0, N: 0, P: 0 };
  for (const k of kinds) c[k] = 1;
  for (let tries = 0; tries < 40; tries++) {
    const k = kinds[int(0, kinds.length - 1)];
    if (!k) break;
    const n = { ...c, [k]: c[k] + 1 };
    const total = 1 + n.Q + n.R + n.B + n.N + n.P;
    const extra = Math.max(0, n.Q - 1) + Math.max(0, n.R - 2) + Math.max(0, n.B - 2) + Math.max(0, n.N - 2);
    if (n.P <= 8 && total <= 16 && extra <= 8 - n.P && rnd() < 0.8) Object.assign(c, n);
  }
  return c;
}

/** Places both armies on a board (pawns on ranks 2–7 only) and returns the FEN's piece field. */
function fen(w, b) {
  const sq = {};
  sq["e1"] = "K";
  sq["e8"] = "k";
  const free = (ranks) => shuffle(ranks.flatMap((r) => "abcdefgh".split("").map((f) => f + r))).filter((s) => !sq[s]);
  for (const [c, upper, ranks, pawnRanks] of [
    [w, true, [1, 2, 3, 4], [2, 3, 4]],
    [b, false, [8, 7, 6, 5], [7, 6, 5]],
  ]) {
    for (const k of ["Q", "R", "B", "N", "P"])
      for (let i = 0; i < c[k]; i++) {
        const s = free(k === "P" ? pawnRanks : ranks)[0];
        sq[s] = upper ? k : k.toLowerCase();
      }
  }
  const rows = [];
  for (let r = 8; r >= 1; r--) {
    let row = "";
    let gap = 0;
    for (const f of "abcdefgh") {
      const p = sq[f + r];
      if (p) {
        row += (gap || "") + p;
        gap = 0;
      } else gap++;
    }
    rows.push(row + (gap || ""));
  }
  return rows.join("/");
}

const LONG = ["Knight + Bishop + 3 Pawns", "White's 9 queens", "The Immortal Legion of the North", "Supercalifragilistic", "Queen + 8 Pawns", "Three Minor Pieces"];
const cases = [];
for (let i = 0; i < 20; i++) {
  const tw = i === 0 ? 0 : int(0, 5); // non-king types; 0 = lone king
  const tb = i === 1 ? 5 : int(0, 5);
  const c = { fen: fen(army(tw), army(tb)) };
  if (i % 3 === 0) c.nameA = LONG[i % LONG.length];
  if (i % 4 === 1) c.nameB = LONG[(i + 2) % LONG.length];
  cases.push(c);
}
// fixed edge cases: lone kings, all five types with the longest names
cases.push({ fen: "4k3/8/8/8/8/8/8/4K3" });
cases.push({ fen: fen({ Q: 1, R: 2, B: 2, N: 2, P: 8 }, { Q: 1, R: 2, B: 2, N: 2, P: 8 }), nameA: LONG[2], nameB: LONG[0] });

const browser = await chromium.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: true });
const ctx = await browser.newContext({ viewport: { width: 1200, height: 900 }, deviceScaleFactor: 1 });
await ctx.addInitScript((c) => Object.assign(window, { __cases: c }), cases);
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
await page.goto(`${BASE}/tests/vex-fit.html`);
await page.waitForSelector(".vex");
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(300);
const problems = await page.evaluate(() => window.__check());
if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT, fullPage: true });
await browser.close();
console.log(`${cases.length} battles × 3 widths × 2 banners checked.`);
if (errors.length || problems.length) {
  console.log([...errors, ...problems].join("\n"));
  process.exit(1);
}
console.log("Banner fit: nothing overflows.");
