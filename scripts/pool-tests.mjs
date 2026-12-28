// Unit tests for the puzzle rating (src/lib/puzzleRating.ts) and, when the pool is built, the pool files:
// every row legal (chess.js), every line replays, the presented position not over, sizes in budget.
//   node scripts/pool-tests.mjs
import { existsSync, readFileSync, statSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { Chess } from "chess.js";
import { aged, expected, pickNext, RD_FLOOR, RD_MAX, RD_START, START, target, update } from "../src/lib/puzzleRating.ts";

const errors = [];
const report = [];
const expect = (c, m) => c || errors.push(m);
const near = (a, b, tol) => Math.abs(a - b) <= tol;

// rating
expect(near(expected(1500, 1500), 0.5, 1e-9), "expected: equal ratings ≠ 0.5");
expect(expected(1700, 1500) > 0.7 && expected(1300, 1500) < 0.3, "expected: 200 points apart is not lopsided enough");
const t0 = 1_000_000_000_000;
const me = { r: START, rd: RD_START, at: t0 };
const win = update(me, 800, 1, t0);
const loss = update(me, 800, 0, t0);
const half = update(me, 800, 0.5, t0);
expect(win.r > me.r && loss.r < me.r && near(half.r, me.r, 0.5), `update at equal rating: win ${win.r}, loss ${loss.r}, half ${half.r}`);
expect(near(win.r - me.r, me.r - loss.r, 0.2), "update: win and loss not symmetric");
expect(win.rd < me.rd, "update: RD does not shrink");
expect(win.r - me.r > 100 && win.r - me.r < 250, `update: first win moves ${win.r - me.r} (want a big early step, 100–250)`);
// a beaten underdog puzzle moves the rating little; an upset moves it more
const easy = update({ r: 1500, rd: 80, at: t0 }, 1000, 1, t0);
const upset = update({ r: 1500, rd: 80, at: t0 }, 2000, 1, t0);
expect(easy.r - 1500 < 3 && upset.r - 1500 > 10, `update: easy +${(easy.r - 1500).toFixed(1)}, upset +${(upset.r - 1500).toFixed(1)}`);
// RD floor and idle growth
let s = me;
for (let i = 0; i < 400; i++) s = update(s, s.r, i % 2 ? 1 : 0, t0);
expect(s.rd >= RD_FLOOR && near(s.rd, RD_FLOOR, 1), `RD floor: ${s.rd}`);
expect(near(aged(60, 7 * 86400000), 70, 1e-6) && aged(340, 30 * 86400000) === RD_MAX, "aged: +10 a week, capped");
// convergence: a 1400 player vs puzzles around their target settles near 1400
let rnd = 7;
const rand = () => ((rnd = (rnd * 16807) % 2147483647) / 2147483647);
let p = { r: START, rd: RD_START, at: t0 };
for (let i = 0; i < 300; i++) {
  const R = target(p.r) + (rand() - 0.5) * 300;
  p = update(p, R, rand() < expected(1400, R) ? 1 : 0, t0);
}
expect(near(p.r, 1400, 120), `convergence: settled at ${p.r.toFixed(0)} (want ~1400)`);
report.push(`rating: first solve +${(win.r - me.r).toFixed(0)}, first miss ${(loss.r - me.r).toFixed(0)}, RD ${me.rd}→${win.rd.toFixed(0)}; a 1400 player settles at ${p.r.toFixed(0)} in 300 puzzles`);

// pickNext
const rows = Array.from({ length: 200 }, (_, i) => [`p${i}`, "", "", 400 + i * 10, i % 5]);
const pick = pickNext(rows, { r: 1000, seen: [] }, { rnd: () => 0.5 });
expect(pick && Math.abs(pick[3] - 900) <= 150, `pickNext: ${pick?.[3]} not near 900`);
const packed = pickNext(rows, { r: 1000, seen: [] }, { pack: 3, rnd: () => 0.1 });
expect(packed && packed[4] === 3, "pickNext: pack ignored");
const allSeen = rows.filter((r) => Math.abs(r[3] - 900) <= 150).map((r) => r[0]);
const fresh = pickNext(rows, { r: 1000, seen: allSeen }, { rnd: () => 0.5 });
expect(fresh && !allSeen.includes(fresh[0]), "pickNext: returned a seen puzzle while unseen ones exist");
const harder = pickNext(rows, { r: 1000, seen: [] }, { nudge: 1, rnd: () => 0.5 });
expect(harder && harder[3] > 950, `pickNext: Harder gave ${harder?.[3]}`);
report.push("pickNext: near the target, keeps the pack, skips seen puzzles, Harder goes up");

// the pool files (once built)
const DIR = "public/puzzles/v1/";
if (existsSync(`${DIR}index.json`)) {
  const ix = JSON.parse(readFileSync(`${DIR}index.json`, "utf8"));
  let raw = 0;
  let gz = 0;
  let n = 0;
  const ids = new Set();
  for (const b of ix.bands) {
    const file = `${DIR}band-${b.n}.json`;
    const text = readFileSync(file, "utf8");
    raw += statSync(file).size;
    gz += gzipSync(text).length;
    const list = JSON.parse(text);
    expect(list.length === b.count, `band ${b.n}: ${list.length} rows, index says ${b.count}`);
    for (const [id, fen, moves, rating, pack] of list) {
      n++;
      expect(!ids.has(id), `duplicate id ${id}`);
      ids.add(id);
      expect(rating >= b.min && (b.max === null || rating <= b.max), `${id}: rating ${rating} outside band ${b.n}`);
      expect(pack >= 0 && pack < ix.packs.length, `${id}: pack ${pack}`);
      try {
        const c = new Chess(fen);
        const m = moves.split(" ");
        expect(m.length >= 2 && m.length <= 6, `${id}: ${m.length} moves`);
        c.move({ from: m[0].slice(0, 2), to: m[0].slice(2, 4), promotion: m[0][4] });
        expect(!c.isGameOver(), `${id}: the presented position is already over`);
        for (const u of m.slice(1)) c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
      } catch (e) {
        errors.push(`${id}: illegal line (${e.message})`);
      }
    }
  }
  const ixSize = statSync(`${DIR}index.json`).size;
  expect(n === ix.total, `index total ${ix.total} ≠ ${n}`);
  expect(raw <= 600 * 1024 && gz <= 200 * 1024 && ixSize <= 8 * 1024, `size: ${raw} raw, ${gz} gz, index ${ixSize}`);
  report.push(`pool: ${n} puzzles in ${ix.bands.length} bands, all lines legal (chess.js); ${(raw / 1024).toFixed(0)} KB raw, ${(gz / 1024).toFixed(0)} KB gzipped, index ${(ixSize / 1024).toFixed(1)} KB`);
} else report.push("pool: not built yet (run scripts/pool-build.mjs)");

console.log(report.join("\n"));
if (errors.length) {
  console.log(`Problems (${errors.length}):\n` + errors.slice(0, 30).join("\n"));
  process.exit(1);
}
console.log("Pool tests: all pass.");
