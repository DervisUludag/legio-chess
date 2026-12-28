// Picks the fixed pool puzzles for chapter V Germania's pool stops (docs/MARCH_PLAN.md §5), like gallia-pick.mjs: its pack and
// rating range, shortest lines first, spread over the range. Prints the ids per stop (pasted into src/lib/marchPool.ts).
//   node scripts/germania-pick.mjs
import { readFileSync } from "node:fs";
const ix = JSON.parse(readFileSync("public/puzzles/v1/index.json", "utf8"));
const pack = (id) => ix.packs.findIndex((p) => p.id === id);
const rows = [];
for (let n = 1; n <= 6; n++) for (const r of JSON.parse(readFileSync(`public/puzzles/v1/band-${n}.json`, "utf8"))) rows.push([...r, n]);
const used = new Set();
const pick = (packs, lo, hi, count, maxMoves) => {
  const ps = packs.map(pack);
  const c = rows.filter((r) => ps.includes(r[4]) && r[3] >= lo && r[3] <= hi && r[2].split(" ").length <= maxMoves && !used.has(r[0]));
  c.sort((a, b) => a[2].split(" ").length - b[2].split(" ").length || a[3] - b[3]);
  // spread over the rating range
  const out = [];
  for (let i = 0; i < count && c.length; i++) out.push(c[Math.floor((i * c.length) / count)]);
  out.forEach((r) => used.add(r[0]));
  return out.map((r) => ({ id: r[0], band: r[5], rating: r[3], moves: r[2].split(" ").length - 1 }));
};
// chapter II–IV picks stay theirs
for (const m of readFileSync("src/lib/marchPool.ts", "utf8").matchAll(/"([A-Za-z0-9]{5})"/g)) used.add(m[1]);
const plan = {
  watchtower: pick(["rookEndgame"], 1000, 1500, 3, 4),
  breakthrough: pick(["pawnEndgame"], 1000, 1600, 3, 6),
};
console.log(JSON.stringify(plan, null, 1));

