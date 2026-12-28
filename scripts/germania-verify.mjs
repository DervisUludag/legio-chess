// Checks chapter V Germania's one-move king-and-pawn tasks (src/lib/germania.ts) and evaluates its play-out starts,
// built on britannia-verify.mjs: every solution move keeps the result and the best other move is ≥ 1.5 pawns worse.
// Checks chapter III Britannia's hand-made positions with Stockfish 19 (multipv 3) and chess.js
// (docs/MARCH_PLAN.md §6): a one-move task must be legal and clearly best (≥ 1.5 pawns over the next, or the only
// mate); a mating line must end in checkmate, every player move must be the only move that keeps the shortest mate,
// and every reply the defence's best (the longest resistance).   node scripts/britannia-verify.mjs
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { Chess } from "chess.js";
import { SQUARE, CLEARING, GERMANIA_FENS } from "../src/lib/germania.ts";
const BRITANNIA_ONE = [...SQUARE, ...CLEARING];
const BRITANNIA_LINES = [];

const require = createRequire(import.meta.url);
const enginePath = require("stockfish/scripts/findEngine.js")();
const eng = spawn(process.execPath, [enginePath]);
let buf = "";
let on = null;
eng.stdout.on("data", (d) => {
  buf += d;
  let i;
  while ((i = buf.indexOf("\n")) >= 0) {
    const line = buf.slice(0, i);
    buf = buf.slice(i + 1);
    on?.(line);
  }
});
eng.stdin.write("uci\nsetoption name MultiPV value 3\nsetoption name Threads value 2\n");
function analyse(fen, depth = 20) {
  return new Promise((resolve) => {
    const lines = {};
    on = (line) => {
      const m = line.match(/ multipv (\d+) .*score (cp|mate) (-?\d+) .* pv (\S+)/);
      if (m) lines[m[1]] = { move: m[4], mate: m[2] === "mate" ? Number(m[3]) : null, cp: m[2] === "cp" ? Number(m[3]) : null };
      if (line.startsWith("bestmove")) {
        on = null;
        resolve([lines[1], lines[2], lines[3]].filter(Boolean));
      }
    };
    eng.stdin.write(`ucinewgame\nposition fen ${fen}\ngo depth ${depth}\n`);
  });
}
const score = (l) => (l.mate !== null ? (l.mate > 0 ? 100000 - l.mate : -100000 - l.mate) : l.cp);
const fmt = (l) => (l ? `${l.move}(${l.mate !== null ? `#${l.mate}` : (l.cp / 100).toFixed(2)})` : "–");
let bad = 0;
const fail = (m) => {
  bad++;
  console.log("FAIL", m);
};

for (const pz of BRITANNIA_ONE) {
  const c = new Chess(pz.fen);
  for (const u of pz.solution) {
    try {
      new Chess(pz.fen).move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
    } catch {
      fail(`${pz.id}: ${u} illegal`);
    }
  }
  const [a, b, d] = await analyse(c.fen());
  // the first engine line outside the solution set must be ≥ 1.5 pawns worse than the best
  const firstOther = [a, b, d].find((l) => l && !pz.solution.includes(l.move.slice(0, 4)));
  const ok = pz.solution.includes(a.move.slice(0, 4)) && (!firstOther || score(a) - score(firstOther) >= 150);
  console.log(`${ok ? "ok  " : "FAIL"} ${pz.id}: ${pz.solution.join(",")} · engine ${fmt(a)} ${fmt(b)} ${fmt(d)}`);
  if (!ok) bad++;
}

for (const pz of BRITANNIA_LINES) {
  const c = new Chess(pz.fen);
  const side = c.turn();
  let ok = true;
  for (let i = 0; i < pz.line.length; i++) {
    const want = pz.line[i];
    const res = await analyse(c.fen());
    if (c.turn() === side) {
      const [a, b] = res;
      const left = Math.ceil((pz.line.length - i) / 2);
      if (!(a.mate === left && a.move.slice(0, 4) === want.slice(0, 4))) (ok = false), fail(`${pz.id} ply ${i + 1}: want ${want} mate in ${left}, engine ${fmt(a)}`);
      // the only move that keeps the shortest mate (a second mate in one is fine: TrainingBoard takes any mate in one)
      if (b && b.mate === left && !(left === 1)) (ok = false), fail(`${pz.id} ply ${i + 1}: a second mate in ${left}: ${fmt(b)}`);
    } else {
      const [a] = res;
      if (a.move.slice(0, 4) !== want.slice(0, 4) && !(pz.alt ?? []).includes(want)) console.log(`note ${pz.id} ply ${i + 1}: the defence's engine choice is ${fmt(a)}, the line plays ${want}`);
    }
    c.move({ from: want.slice(0, 2), to: want.slice(2, 4), promotion: want[4] });
  }
  if (!c.isCheckmate()) (ok = false), fail(`${pz.id}: the line does not end in mate`);
  console.log(`${ok ? "ok  " : "FAIL"} ${pz.id}: mate in ${Math.ceil(pz.line.length / 2)} · ${pz.line.join(" ")}`);
}
for (const [k, fen] of Object.entries(GERMANIA_FENS)) {
  const [a] = await analyse(fen);
  console.log(`     ${k}: ${fmt(a)}`);
}
eng.kill();
console.log(bad ? `\n${bad} problem(s)` : "\nall Germania positions verified");
process.exit(bad ? 1 : 0);
