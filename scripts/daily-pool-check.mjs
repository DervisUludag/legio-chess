// Daily pool sanity check: every DAILY_POOL battle passes the position validator and plays 4 fast Stockfish games
// (both sides full strength, a different node budget per game so the games differ), as the app's battle would.
// Prints a table; flags a 4–0 sweep so the battle's `about` can say who wins.
//   node --import ./scripts/ts-register.mjs scripts/daily-pool-check.mjs
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { Chess } from "chess.js";
import { DAILY_POOL } from "../src/lib/dailyPool.ts";
import { fromFen, validate } from "../src/lib/position.ts";

const require = createRequire(import.meta.url);
const ENGINE = require("stockfish").findEngine("lite-single");

function engine() {
  const p = spawn(process.execPath, [ENGINE], { stdio: "pipe" });
  let buf = "";
  let on = null;
  p.stdout.on("data", (d) => {
    buf += d;
    let i;
    while ((i = buf.indexOf("\n")) >= 0) {
      const l = buf.slice(0, i).trim();
      buf = buf.slice(i + 1);
      on?.(l);
    }
  });
  const until = (pre) => new Promise((res) => (on = (l) => l.startsWith(pre) && ((on = null), res(l))));
  return {
    send: (c) => p.stdin.write(c + "\n"),
    until,
    kill: () => p.kill(),
  };
}

const e = engine();
e.send("uci");
await e.until("uciok");
const rows = [];
for (const b of DAILY_POOL) {
  const problems = validate(fromFen(b.fen));
  const res = { A: 0, B: 0, draw: 0 };
  for (const nodes of [6000, 8000, 10000, 12000]) {
    const g = new Chess(b.fen);
    e.send("ucinewgame");
    for (let ply = 0; ply < 300 && !g.isGameOver(); ply++) {
      e.send(`position fen ${g.fen()}`);
      e.send(`go nodes ${nodes}`);
      const m = (await e.until("bestmove")).split(" ")[1];
      if (!m || m === "(none)") break;
      g.move({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] });
    }
    if (g.isCheckmate()) res[g.turn() === "w" ? "B" : "A"]++;
    else res.draw++;
  }
  rows.push({ slug: b.slug, ok: problems.length === 0 ? "ok" : problems.join("; "), ...res, sweep: res.A === 4 ? "A sweeps" : res.B === 4 ? "B sweeps" : "" });
}
e.kill();
console.log("| Battle | Valid | A wins | B wins | Draws | Note |\n|---|---|---|---|---|---|");
for (const r of rows) console.log(`| ${r.slug} | ${r.ok} | ${r.A} | ${r.B} | ${r.draw} | ${r.sweep} |`);
const bad = rows.filter((r) => r.ok !== "ok");
if (bad.length) {
  console.log(`invalid: ${bad.map((r) => r.slug).join(", ")}`);
  process.exit(1);
}
