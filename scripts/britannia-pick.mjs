// Picks the fixed pool puzzles for chapter III Britannia's stops (docs/MARCH_PLAN.md §5), like gallia-pick.mjs: per
// stop its pack(s) and rating range, spread over the range, shortest lines first. Cassivellaunus needs Anastasia's or
// the Arabian mate (the pool's "Mating nets" pack also holds hook mates), so the Lichess tags of the candidates are
// read back from the CSV (.cache, see pool-build.mjs); the Chariots take queen mates (the mating move is the queen's,
// next to the king). Prints the ids per stop (pasted into src/lib/marchPool.ts).   node scripts/britannia-pick.mjs
import { spawn } from "node:child_process";
import { createInterface } from "node:readline";
import { readFileSync } from "node:fs";
import { Chess } from "chess.js";

const ix = JSON.parse(readFileSync("public/puzzles/v1/index.json", "utf8"));
const pack = (id) => ix.packs.findIndex((p) => p.id === id);
const rows = [];
for (let n = 1; n <= 6; n++) for (const r of JSON.parse(readFileSync(`public/puzzles/v1/band-${n}.json`, "utf8"))) rows.push([...r, n]);
// chapter II's picks stay theirs
const used = new Set(Object.values(JSON.parse(process.env.USED ?? "[]")));
for (const m of readFileSync("src/lib/marchPool.ts", "utf8").matchAll(/"([A-Za-z0-9]{5})"/g)) used.add(m[1]);

// the Lichess tags of the nets pack (Anastasia / Arabian / hook)
const nets = new Set(rows.filter((r) => r[4] === pack("nets")).map((r) => r[0]));
const tags = new Map();
const z = spawn("zstd", ["-dc", ".cache/lichess/lichess_db_puzzle.csv.zst"]);
for await (const line of createInterface({ input: z.stdout })) {
  const id = line.slice(0, line.indexOf(","));
  if (nets.has(id)) tags.set(id, line.split(",")[7].split(" "));
  if (tags.size === nets.size) break;
}
z.kill();

const moves = (r) => r[2].split(" ");
/** The last player move is the queen's, landing next to the enemy king (the queen's kiss / a supported queen mate). */
const queenKiss = (r) => {
  const m = moves(r);
  const c = new Chess(r[1]);
  for (const u of m.slice(0, -1)) c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
  const last = m.at(-1);
  if (c.get(last.slice(0, 2))?.type !== "q") return false;
  c.move({ from: last.slice(0, 2), to: last.slice(2, 4), promotion: last[4] });
  if (!c.isCheckmate()) return false;
  const k = c.board().flat().find((p) => p && p.type === "k" && p.color === c.turn());
  const kf = k.square.charCodeAt(0), kr = Number(k.square[1]);
  const qf = last.charCodeAt(2), qr = Number(last[3]);
  return Math.max(Math.abs(kf - qf), Math.abs(kr - qr)) === 1;
};
const pick = (packs, lo, hi, count, maxMoves, keep = () => true) => {
  const ps = packs.map(pack);
  const c = rows.filter((r) => ps.includes(r[4]) && r[3] >= lo && r[3] <= hi && moves(r).length <= maxMoves && !used.has(r[0]) && keep(r));
  c.sort((a, b) => moves(a).length - moves(b).length || a[3] - b[3]);
  const out = [];
  for (let i = 0; i < count && c.length; i++) out.push(c[Math.floor((i * c.length) / count)]);
  out.forEach((r) => used.add(r[0]));
  return { n: c.length, picks: out.map((r) => ({ id: r[0], band: r[5], rating: r[3], moves: moves(r).length - 1, ...(tags.has(r[0]) ? { tags: tags.get(r[0]).filter((t) => /Mate$/.test(t)).join(" ") } : {}) })) };
};
const plan = {
  cliffs: pick(["discoveredAttack"], 900, 1300, 3, 4),
  dubris: pick(["doubleCheck"], 800, 1300, 3, 4),
  surf: pick(["backRankMate"], 700, 1100, 3, 4),
  // two of Anastasia's mate, one Arabian
  cassivellaunus: [pick(["nets"], 800, 1400, 2, 4, (r) => (tags.get(r[0]) ?? []).includes("anastasiaMate")), pick(["nets"], 700, 1500, 1, 4, (r) => (tags.get(r[0]) ?? []).includes("arabianMate"))],
  chariots: pick(["mateIn1", "mateIn2"], 700, 1200, 3, 4, queenKiss),
  ford: pick(["mateIn2"], 900, 1400, 5, 4),
};
console.log(JSON.stringify(plan, null, 1));
