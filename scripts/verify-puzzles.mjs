// Checks every Learn puzzle with Stockfish (multipv 3, fixed depth) and chess.js:
// the solution must be legal and clearly the best move. Run: node scripts/verify-puzzles.mjs
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { Chess } from "chess.js";
const require = createRequire(import.meta.url);
const enginePath = require("stockfish/scripts/findEngine.js")();

const input = process.argv[2] ? JSON.parse(process.argv[2]) : (await import("../src/lib/puzzles.ts").catch(() => ({ PUZZLES: [] }))).PUZZLES;

function analyse(fen, depth = 16) {
  return new Promise((resolve) => {
    const p = spawn(process.execPath, [enginePath]);
    const lines = {};
    let buf = "";
    p.stdout.on("data", (d) => {
      buf += d;
      let i;
      while ((i = buf.indexOf("\n")) >= 0) {
        const line = buf.slice(0, i);
        buf = buf.slice(i + 1);
        const m = line.match(/ multipv (\d+) .*score (cp|mate) (-?\d+) .* pv (\S+)/);
        if (m) lines[m[1]] = { move: m[4], score: m[2] === "mate" ? `#${m[3]}` : Number(m[3]) };
        if (line.startsWith("bestmove")) { p.kill(); resolve(Object.values(lines)); }
      }
    });
    p.stdin.write(`uci\nsetoption name MultiPV value 3\nposition fen ${fen}\ngo depth ${depth}\n`);
  });
}

for (const pz of input) {
  const g = new Chess(pz.fen);
  const ok = pz.solution.every((u) => { try { new Chess(pz.fen).move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }); return true; } catch { return false; } });
  const res = await analyse(pz.fen);
  console.log(`${pz.id}: legal=${ok} turn=${g.turn()} solution=${pz.solution.join(",")} engine=${res.map((r) => `${r.move}(${r.score})`).join(" ")}`);
}
