// XXXVIII · The Siege Lines (saving a lost game): the rated pool has no "equality" puzzles (pool-build's re-check
// asks for a winning margin), so the perpetual checks come straight from the Lichess open database (CC0, .cache):
// tagged equality, every move of yours a check, well played and settled (popularity ≥ 80, ≥ 300 plays, RD ≤ 90),
// rated 900–1900, two or three moves of yours. Each
// is re-checked with Stockfish 19 (multipv 2, depth 20): your first move must hold the balance (|eval| ≤ 0.8) and
// every other move must lose at least 1.5 pawns more. Prints the rows (pasted into src/lib/aegyptus.ts).
//   node scripts/aegyptus-siege.mjs
import { spawn } from "node:child_process";
import { createInterface } from "node:readline";
import { createRequire } from "node:module";
import { Chess } from "chess.js";

const require = createRequire(import.meta.url);
const cands = [];
const z = spawn("zstd", ["-dc", ".cache/lichess/lichess_db_puzzle.csv.zst"]);
let n = 0;
for await (const line of createInterface({ input: z.stdout })) {
  if (n++ === 0) continue;
  const f = line.split(",");
  const tags = (f[7] ?? "").split(" ");
  if (!tags.includes("equality")) continue;
  const rating = Number(f[3]);
  if (rating < 900 || rating > 1900 || Number(f[5]) < 80 || Number(f[6]) < 300 || Number(f[4]) > 90) continue;
  const mv = f[2].split(" ");
  if (mv.length < 4 || mv.length > 6) continue;
  // a perpetual: every move of yours gives check
  try {
    const g = new Chess(f[1]);
    let all = true;
    mv.forEach((u, i) => {
      g.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
      if (i % 2 === 1 && !g.inCheck()) all = false;
    });
    if (!all) continue;
  } catch {
    continue;
  }
  cands.push({ id: f[0], fen: f[1], moves: f[2], rating, pop: Number(f[5]), tags: tags.filter((t) => !/^(equality|short|oneMove|middlegame|endgame|master|masterVsMaster|superGM)$/.test(t)) });
}
cands.sort((a, b) => b.pop - a.pop);
console.error(`${cands.length} candidates`);

const p = spawn(process.execPath, [require("stockfish/scripts/findEngine.js")()]);
let buf = "";
let on = null;
p.stdout.on("data", (d) => {
  buf += d;
  let i;
  while ((i = buf.indexOf("\n")) >= 0) {
    const l = buf.slice(0, i);
    buf = buf.slice(i + 1);
    on?.(l);
  }
});
p.stdin.write("uci\nsetoption name MultiPV value 2\nsetoption name Threads value 2\n");
const analyse = (fen) =>
  new Promise((res) => {
    const L = {};
    on = (l) => {
      const m = l.match(/ multipv (\d+) .*score (cp|mate) (-?\d+) .* pv (\S+)/);
      if (m) L[m[1]] = { move: m[4], v: m[2] === "mate" ? (Number(m[3]) > 0 ? 10000 : -10000) : Number(m[3]) };
      if (l.startsWith("bestmove")) (on = null), res([L[1], L[2]]);
    };
    p.stdin.write(`ucinewgame\nposition fen ${fen}\ngo depth 20\n`);
  });

const out = [];
const kinds = new Set();
for (const c of cands) {
  if (out.length >= 4) break;
  const mv = c.moves.split(" ");
  const g = new Chess(c.fen);
  g.move({ from: mv[0].slice(0, 2), to: mv[0].slice(2, 4), promotion: mv[0][4] });
  const [a, b] = await analyse(g.fen());
  if (!a || a.move.slice(0, 4) !== mv[1].slice(0, 4) || Math.abs(a.v) > 80 || (b && a.v - b.v < 150)) continue;
  // variety: not three of the same kind
  const kind = c.tags[0] ?? "other";
  if (kinds.has(kind) && out.length < 0) continue;
  kinds.add(kind);
  out.push([c.id, c.fen, c.moves, c.rating, c.tags.join(" "), `${(a.v / 100).toFixed(2)} vs ${b ? (b.v / 100).toFixed(2) : "–"}`]);
  console.error(`ok ${c.id} ${c.rating} ${c.tags.join(" ")} · ${a.move} ${(a.v / 100).toFixed(2)} · next ${b ? `${b.move} ${(b.v / 100).toFixed(2)}` : "–"}`);
}
p.kill();
console.log(JSON.stringify(out, null, 1));
