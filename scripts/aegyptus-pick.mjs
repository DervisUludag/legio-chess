// Picks the fixed pool puzzles for chapter IV Aegyptus's stops (docs/MARCH_PLAN.md §5), like gallia-pick.mjs. The
// Lichess tags of every pool puzzle are read back from the CC0 CSV (.cache, see pool-build.mjs): The Siege Lines
// take "equality" puzzles (the best move only holds the draw), The Greek Gift takes lines whose first move is the
// bishop sacrifice on h7 / h2 with check. Prints the ids per stop (pasted into src/lib/marchPool.ts).
//   node scripts/aegyptus-pick.mjs
import { spawn } from "node:child_process";
import { createInterface } from "node:readline";
import { readFileSync } from "node:fs";
import { Chess } from "chess.js";

const ix = JSON.parse(readFileSync("public/puzzles/v1/index.json", "utf8"));
const pack = (id) => ix.packs.findIndex((p) => p.id === id);
const rows = [];
for (let n = 1; n <= 6; n++) for (const r of JSON.parse(readFileSync(`public/puzzles/v1/band-${n}.json`, "utf8"))) rows.push([...r, n]);
const used = new Set();
for (const m of readFileSync("src/lib/marchPool.ts", "utf8").matchAll(/"([A-Za-z0-9]{5})"/g)) used.add(m[1]);

const ids = new Set(rows.map((r) => r[0]));
const tags = new Map();
const z = spawn("zstd", ["-dc", ".cache/lichess/lichess_db_puzzle.csv.zst"]);
for await (const line of createInterface({ input: z.stdout })) {
  const id = line.slice(0, line.indexOf(","));
  if (ids.has(id)) tags.set(id, line.split(",")[7].split(" "));
  if (tags.size === ids.size) break;
}
z.kill();
const has = (r, t) => (tags.get(r[0]) ?? []).includes(t);
const moves = (r) => r[2].split(" ");
/** The player's first move is a bishop capturing on h7 (h2 for Black) with check. */
const greek = (r) => {
  const m = moves(r);
  const c = new Chess(r[1]);
  c.move({ from: m[0].slice(0, 2), to: m[0].slice(2, 4), promotion: m[0][4] });
  const u = m[1];
  if (c.get(u.slice(0, 2))?.type !== "b" || !["h7", "h2"].includes(u.slice(2, 4)) || !c.get(u.slice(2, 4))) return false;
  c.move({ from: u.slice(0, 2), to: u.slice(2, 4) });
  return c.inCheck();
};
const pick = (keep, lo, hi, count, maxMoves) => {
  const c = rows.filter((r) => r[3] >= lo && r[3] <= hi && moves(r).length <= maxMoves && !used.has(r[0]) && keep(r));
  c.sort((a, b) => moves(a).length - moves(b).length || a[3] - b[3]);
  const out = [];
  for (let i = 0; i < count && c.length; i++) out.push(c[Math.floor((i * c.length) / count)]);
  out.forEach((r) => used.add(r[0]));
  return { n: c.length, picks: out.map((r) => `${r[0]}/b${r[5]}/${r[3]}/${moves(r).length - 1}/${ix.packs[r[4]].id}`) };
};
const inPack = (...ps) => (r) => ps.map(pack).includes(r[4]);
const plan = {
  harbour: pick(inPack("defensiveMove"), 1000, 1400, 3, 4),
  palace: pick(inPack("intermezzo"), 1100, 1500, 3, 4),
  canal: pick(inPack("deflection"), 1100, 1500, 3, 4),
  library: pick(inPack("attraction"), 1000, 1500, 3, 4),
  causeway: [pick(inPack("clearance"), 1000, 1500, 2, 4), pick(inPack("interference"), 1000, 1600, 1, 4)],
  granary: pick(inPack("deflection", "capturingDefender"), 1200, 1500, 3, 4),
  greekGift: pick(greek, 600, 2400, 3, 6),
  siegeLines: pick((r) => has(r, "equality"), 900, 1600, 3, 4),
  nile: pick(inPack("defensiveMove", "sacrifice", "deflection", "attraction", "intermezzo"), 1200, 1500, 5, 4),
};
console.log(JSON.stringify(plan, null, 1));
