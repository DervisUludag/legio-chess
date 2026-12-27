// Self-play check for the beginner ladder (levels round): each level plays the next one up, colours swapping
// every game, and the table shows that every step beats the one below most of the time. Runs Stockfish 19
// (the same lite single-threaded build as the app) in Node, one engine process per player.
//   node scripts/ladder-selfplay.mjs [games per match = 20] [match filter, e.g. "Tiro"]
// Tuning: TUNE='{"centurio":{"temp":40}}' overrides a level's numbers for this run only.
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { Chess } from "chess.js";
import { BEGINNERS, LINES_MAX, lineCollector, pickMove } from "../src/lib/bot.ts";

const require = createRequire(import.meta.url);
const ENGINE = require("stockfish").findEngine("lite-single");
const GAMES = Number(process.argv[2]) || 20;
const ONLY = process.argv[3] ?? "";
const MAX_PLIES = 240;

class Uci {
  constructor() {
    this.p = spawn(process.execPath, [ENGINE], { stdio: "pipe" });
    this.buf = "";
    this.on = null;
    this.p.stdout.on("data", (d) => {
      this.buf += d;
      let i;
      while ((i = this.buf.indexOf("\n")) >= 0) {
        const l = this.buf.slice(0, i).trim();
        this.buf = this.buf.slice(i + 1);
        this.on?.(l);
      }
    });
  }
  send(c) {
    this.p.stdin.write(c + "\n");
  }
  until(prefix, feed) {
    return new Promise((res) => {
      this.on = (l) => {
        feed?.(l);
        if (l.startsWith(prefix)) {
          this.on = null;
          res(l);
        }
      };
    });
  }
  async init() {
    this.send("uci");
    await this.until("uciok");
    this.send("setoption name Hash value 16");
    this.send("isready");
    await this.until("readyok");
  }
  async newGame() {
    this.send("ucinewgame");
    this.send("isready");
    await this.until("readyok");
  }
  kill() {
    this.p.kill();
  }
}

/** Guard-rail counts per beginner: moves, big losses (≥ 7 pawns, i.e. a queen for nothing), free Q/R seen / taken. */
const GUARD = {};
const VALUE = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

/** A player: a beginner (scored lines + the picker) or a Stockfish level (Skill Level + movetime). */
function player(spec) {
  const e = new Uci();
  let opts = "";
  return {
    name: spec.name,
    e,
    async move(fen, game) {
      if (spec.beginner) {
        const b = spec.beginner;
        const n = Math.min(LINES_MAX, game.moves().length);
        const want = `skill20 mpv${n}`;
        if (opts !== want) {
          e.send("setoption name Skill Level value 20");
          e.send(`setoption name MultiPV value ${n}`);
          opts = want;
        }
        const c = lineCollector();
        e.send(`position fen ${fen}`);
        e.send(`go depth ${b.depth}`);
        const line = await e.until("bestmove", (l) => c.feed(l));
        const lines = c.done();
        const m = pickMove(lines, b, (sq) => game.get(sq)) ?? line.split(" ")[1];
        const g = (GUARD[spec.name] ??= { moves: 0, absurd: 0, free: 0, taken: 0 });
        const cl = (x) => Math.max(-1500, Math.min(1500, x));
        const best = Math.max(...lines.map((l) => l.cp));
        const chosen = lines.find((l) => l.move === m);
        g.moves++;
        if (chosen && best < 100000 && cl(best) - cl(chosen.cp) >= 700) g.absurd++;
        const free = lines.filter((l) => cl(best) - cl(l.cp) <= 60 && VALUE[game.get(l.move.slice(2, 4))?.type ?? "p"] >= 5);
        if (free.length) {
          g.free++;
          if (free.some((l) => l.move === m)) g.taken++;
        }
        return m;
      }
      const want = `skill${spec.skill} mpv1`;
      if (opts !== want) {
        e.send(`setoption name Skill Level value ${spec.skill}`);
        e.send("setoption name MultiPV value 1");
        opts = want;
      }
      e.send(`position fen ${fen}`);
      e.send(`go movetime ${spec.movetime}`);
      const line = await e.until("bestmove");
      return line.split(" ")[1];
    },
  };
}

async function playGame(white, black) {
  const g = new Chess();
  await white.e.newGame();
  await black.e.newGame();
  for (let ply = 0; ply < MAX_PLIES && !g.isGameOver(); ply++) {
    const p = g.turn() === "w" ? white : black;
    const m = await p.move(g.fen(), g);
    if (!m || m === "(none)") break;
    const ok = g.move({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] || undefined });
    if (!ok) throw new Error(`illegal move ${m} by ${p.name}`);
  }
  if (g.isCheckmate()) return { result: g.turn() === "w" ? "0-1" : "1-0", plies: g.history().length };
  return { result: "½-½", plies: g.history().length };
}

async function match(aSpec, bSpec) {
  const a = player(aSpec);
  const b = player(bSpec);
  await a.e.init();
  await b.e.init();
  let aw = 0,
    bw = 0,
    dr = 0,
    plies = 0;
  for (let i = 0; i < GAMES; i++) {
    const aWhite = i % 2 === 0;
    const { result, plies: n } = await playGame(aWhite ? a : b, aWhite ? b : a);
    plies += n;
    if (result === "½-½") dr++;
    else if ((result === "1-0") === aWhite) aw++;
    else bw++;
  }
  a.e.kill();
  b.e.kill();
  return { lower: aSpec.name, upper: bSpec.name, lowerWins: aw, upperWins: bw, draws: dr, avgPlies: Math.round(plies / GAMES) };
}

const TUNE = JSON.parse(process.env.TUNE ?? "{}");
const SPECS = [
  ...BEGINNERS.map((b) => ({ name: b.name, beginner: { ...b, ...(TUNE[b.id] ?? {}) } })),
  { name: "Level I (Skill 0, 50 ms)", skill: 0, movetime: 50 },
  { name: "Level II (Skill 2, 80 ms)", skill: 2, movetime: 80 },
];
const pairs = [];
for (let i = 0; i + 1 < SPECS.length; i++) if (!ONLY || SPECS[i].name.startsWith(ONLY)) pairs.push([SPECS[i], SPECS[i + 1]]);

const t0 = Date.now();
const rows = await Promise.all(pairs.map(([a, b]) => match(a, b)));
console.log(`\n${GAMES} games per match, colours swap every game (${((Date.now() - t0) / 60000).toFixed(1)} min)\n`);
console.log("| Higher step | vs lower step | Higher wins | Lower wins | Draws | Higher step's score | Avg. plies |");
console.log("|---|---|---|---|---|---|---|");
for (const r of rows) {
  const score = ((r.upperWins + r.draws / 2) / GAMES) * 100;
  console.log(`| ${r.upper} | ${r.lower} | ${r.upperWins} | ${r.lowerWins} | ${r.draws} | ${score.toFixed(0)} % | ${r.avgPlies} |`);
}
console.log("\nGuard rails (beginner moves in these games)\n");
console.log("| Bot | Moves | Moves losing ≥ 7 pawns (not a missed mate) | Free queen/rook there | Taken |");
console.log("|---|---|---|---|---|");
for (const [n, g] of Object.entries(GUARD)) console.log(`| ${n} | ${g.moves} | ${g.absurd} | ${g.free} | ${g.taken} (${g.free ? Math.round((g.taken / g.free) * 100) : 0} %) |`);
