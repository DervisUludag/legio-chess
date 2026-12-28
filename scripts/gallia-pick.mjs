// Picks the fixed pool puzzles for chapter II Gallia's stops (docs/MARCH_PLAN.md §5): for each stop, its pack and
// rating range, best popularity first by pool order, shortest lines first for the early stops. Prints the ids per
// stop (pasted into src/lib/marchPool.ts). node scripts/gallia-pick.mjs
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
const plan = {
  rhone: pick(["fork"], 600, 950, 3, 4),
  bibracte: pick(["fork"], 750, 1100, 3, 4),
  aedui: pick(["pin"], 700, 1050, 3, 4),
  sequani: pick(["pin"], 900, 1150, 3, 4),
  belgae: pick(["skewer"], 800, 1200, 3, 4),
  veneti: pick(["capturingDefender"], 900, 1300, 3, 4),
  avaricum: pick(["trappedPiece"], 900, 1300, 3, 4),
  gergovia: pick(["fork", "pin", "skewer"], 850, 1200, 5, 4),
  alesia: pick(["fork", "pin"], 1150, 1350, 1, 6).filter((x) => x.moves === 5),
};
console.log(JSON.stringify(plan, null, 1));
