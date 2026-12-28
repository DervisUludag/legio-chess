// V · Germania's king-and-pawn tasks (XLIII The Square, XLIV The Clearing), generated and checked with Stockfish 19
// (every legal move scored): a task's solution is the set of moves that keep the result (a win, or the draw for the
// defender), and every other move must change it (≥ 4 pawns worse). The Clearing keeps only positions whose one
// winning move takes the opposition (the kings face each other with one square between). Prints candidates;
// the chosen ones are in src/lib/germania.ts.   node scripts/germania-kp.mjs [square|clearing]
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { Chess } from "chess.js";

const require = createRequire(import.meta.url);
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
p.stdin.write("uci\nsetoption name Threads value 2\n");
/** Every legal move with its score for the side to move (centipawns, mate ±100000). */
export const all = (fen, ms = 700) =>
  new Promise((res) => {
    const n = new Chess(fen).moves().length;
    const L = {};
    on = (l) => {
      const m = l.match(/ multipv (\d+) .*score (cp|mate) (-?\d+) .* pv (\S+)/);
      if (m) L[m[1]] = { move: m[4], v: m[2] === "mate" ? (Number(m[3]) > 0 ? 100000 : -100000) : Number(m[3]) };
      if (l.startsWith("bestmove")) (on = null), res(Object.values(L).sort((a, b) => b.v - a.v));
    };
    p.stdin.write(`setoption name MultiPV value ${n}\nucinewgame\nposition fen ${fen}\ngo movetime ${ms}\n`);
  });
const sq = (f, r) => "abcdefgh"[f] + (r + 1);
const kind = process.argv[2] ?? "clearing";
const out = [];
if (kind === "square") {
  for (const fen of ["8/8/8/8/P7/5k2/8/7K b - - 0 1", "8/8/8/1P6/5k2/8/8/7K w - - 0 1", "8/8/8/8/8/6k1/P7/7K b - - 0 1", "8/8/8/8/2P5/8/k7/6K1 b - - 0 1"]) {
    const L = await all(fen, 1500);
    const best = L[0].v;
    const keep = L.filter((x) => Math.abs(x.v - best) < 150);
    const worst = L.filter((x) => !keep.includes(x));
    console.log(fen, "keep:", keep.map((x) => `${x.move} ${x.v}`).join(" "), "| next:", worst.slice(0, 2).map((x) => `${x.move} ${x.v}`).join(" "));
  }
} else {
  // white K + P on the d-file vs black K in front; White to move; one winning move that takes the opposition
  for (let pr = 2; pr <= 4; pr++)
    for (let wf = 1; wf <= 5; wf++)
      for (let wr = pr; wr <= 5; wr++)
        for (let bf = 1; bf <= 5; bf++)
          for (let br = wr + 1; br <= 7; br++) {
            const c = new Chess();
            c.clear();
            c.put({ type: "p", color: "w" }, sq(3, pr));
            if (sq(wf, wr) === sq(3, pr)) continue;
            c.put({ type: "k", color: "w" }, sq(wf, wr));
            c.put({ type: "k", color: "b" }, sq(bf, br));
            const fen = c.fen();
            let ok = true;
            try {
              const g = new Chess(fen);
              if (g.isGameOver() || Math.max(Math.abs(wf - bf), Math.abs(wr - br)) < 2 || g.inCheck()) ok = false;
              const flip = new Chess(fen.replace(" w ", " b "));
              if (flip.inCheck()) ok = false;
            } catch {
              ok = false;
            }
            if (!ok) continue;
            const L = await all(fen, 300);
            if (L.length < 2 || L[0].v < 500 || L[1].v > 150) continue;
            const m = L[0].move;
            const g = new Chess(fen);
            const mv = g.move({ from: m.slice(0, 2), to: m.slice(2, 4) });
            if (mv.piece !== "k") continue;
            const wk = mv.to;
            const bk = sq(bf, br);
            const df = Math.abs(wk.charCodeAt(0) - bk.charCodeAt(0));
            const dr = Math.abs(Number(wk[1]) - Number(bk[1]));
            if (!((df === 0 && dr === 2) || (dr === 0 && df === 2))) continue;
            out.push(`${fen} · ${m} ${L[0].v} · next ${L[1].move} ${L[1].v}`);
            console.log(out.at(-1));
            if (out.length >= 12) break;
          }
}
p.kill();
