// Builds the rated puzzle pool (docs/PUZZLE_POOL_PLAN.md) from the Lichess open database (CC0):
// .cache/lichess/lichess_db_puzzle.csv.zst → public/puzzles/v1/band-1…6.json + index.json.
// Dev machine only; the CSV is never committed. Steps: stream-filter (quality, short, clean), one primary pack per
// puzzle, a quota per band spread round-robin over the packs (capped per opening), a chess.js replay of every
// line, then a Stockfish 19 re-check of bands 1–3 (the first player move must be best by ≥ 1.5 pawns, or mate).
//   curl -L -o .cache/lichess/lichess_db_puzzle.csv.zst https://database.lichess.org/lichess_db_puzzle.csv.zst
//   SOURCE_DATE=2026-12-24 node scripts/pool-build.mjs
import { spawn } from "node:child_process";
import { createInterface } from "node:readline";
import { createRequire } from "node:module";
import { mkdirSync, writeFileSync } from "node:fs";
import { cpus } from "node:os";
import { Chess } from "chess.js";

const require = createRequire(import.meta.url);
const SRC = ".cache/lichess/lichess_db_puzzle.csv.zst";
const OUT = "public/puzzles/v1/";
const SOURCE_DATE = process.env.SOURCE_DATE ?? "2026-12-24";

export const BANDS = [
  { n: 1, name: "Tiro", min: 400, max: 799, count: 600 },
  { n: 2, name: "Miles", min: 800, max: 1199, count: 900 },
  { n: 3, name: "Optio", min: 1200, max: 1599, count: 900 },
  { n: 4, name: "Centurio", min: 1600, max: 1999, count: 800 },
  { n: 5, name: "Tribunus", min: 2000, max: 2399, count: 500 },
  { n: 6, name: "Legatus", min: 2400, max: 9999, count: 300 },
];
// primary pack: the first of these tags a puzzle carries (our own names; Lichess's tags are CC0 data)
export const PACKS = [
  // the named mating patterns first, so they are not swallowed by "Mate in N"
  ["backRankMate", "Back-rank mates"],
  ["smotheredMate", "Smothered mates"],
  ["nets", "Mating nets"],
  ["mateIn1", "Mate in 1"],
  ["mateIn2", "Mate in 2"],
  ["mateIn3", "Mate in 3"],
  ["fork", "Forks"],
  ["pin", "Pins"],
  ["skewer", "Skewers"],
  ["discoveredAttack", "Discovered attacks"],
  ["doubleCheck", "Double checks"],
  ["hangingPiece", "Free pieces"],
  ["trappedPiece", "Trapped pieces"],
  ["capturingDefender", "Remove the defender"],
  ["deflection", "Deflection"],
  ["attraction", "Decoys"],
  ["clearance", "Clearance"],
  ["interference", "Interference"],
  ["intermezzo", "In-between moves"],
  ["defensiveMove", "Defence"],
  ["sacrifice", "Sacrifices"],
  ["pawnEndgame", "Pawn endings"],
  ["rookEndgame", "Rook endings"],
  ["queenEndgame", "Queen endings"],
  ["endgame", "Other endings"],
];
const PACK_OF = (tags) => {
  for (const [i, [id]] of PACKS.entries()) {
    if (id === "nets" ? tags.has("anastasiaMate") || tags.has("arabianMate") || tags.has("hookMate") : tags.has(id)) return i;
  }
  return -1;
};
const PER_CELL = 160; // candidates kept per band × pack (best first)
const PER_OPENING = 3; // at most this many per opening tag within a cell
const RESERVE = 1.12; // bands 1–3 take extra candidates for the Stockfish re-check

const bandOf = (r) => BANDS.find((b) => r >= b.min && r <= b.max);

// 1. stream-filter
const cells = new Map(); // `${band}:${pack}` → rows sorted best first
const seen = new Set();
let read = 0;
let kept = 0;
const z = spawn("zstd", ["-dc", SRC]);
const rl = createInterface({ input: z.stdout });
for await (const line of rl) {
  if (read++ === 0) continue; // header
  const f = line.split(",");
  if (f.length < 8) continue;
  const [id, fen, movesStr, ratingS, rdS, popS, playsS, themesS] = f;
  const rating = Number(ratingS);
  if (Number(popS) < 80 || Number(playsS) < 300 || Number(rdS) > 90) continue;
  const moves = movesStr.split(" ");
  if (moves.length < 2 || moves.length > 6) continue; // the opponent's move + at most 3 of yours
  const tags = new Set(themesS.split(" "));
  if ((tags.has("long") || tags.has("veryLong")) && !tags.has("mateIn3")) continue;
  if (moves.some((m, i) => i % 2 === 1 && m.length === 5 && m[4] !== "q")) continue; // no underpromotion in the solution
  const band = bandOf(rating);
  const pack = PACK_OF(tags);
  if (!band || pack < 0) continue;
  const key = `${band.n}:${pack}`;
  const cell = cells.get(key) ?? [];
  const opening = f[9] ? f[9].split(" ")[0] : "";
  cell.push({ id, fen, moves: movesStr, rating, pack, pop: Number(popS), plays: Number(playsS), opening });
  if (cell.length > PER_CELL * 4) {
    cell.sort((a, b) => b.pop - a.pop || b.plays - a.plays);
    cell.length = PER_CELL * 2;
  }
  cells.set(key, cell);
  kept++;
}
console.log(`read ${read - 1} puzzles, ${kept} passed the filters, ${cells.size} band × pack cells`);

// a chess.js replay: legal, and the presented position is not already over
function replays(p) {
  try {
    const c = new Chess(p.fen);
    for (const m of p.moves.split(" ")) c.move({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] });
    return true;
  } catch {
    return false;
  }
}

// 2. per band: round-robin over the packs, best first, at most PER_OPENING per opening per cell, no duplicate FEN
const chosen = new Map(); // band → rows
for (const b of BANDS) {
  const want = Math.round(b.count * (b.n <= 3 ? RESERVE : 1));
  const queues = PACKS.map((_, i) => {
    const cell = (cells.get(`${b.n}:${i}`) ?? []).sort((x, y) => y.pop - x.pop || y.plays - x.plays);
    const byOpening = new Map();
    return cell.filter((p) => {
      const n = byOpening.get(p.opening) ?? 0;
      if (p.opening && n >= PER_OPENING) return false;
      byOpening.set(p.opening, n + 1);
      return true;
    });
  });
  const out = [];
  for (let round = 0; out.length < want && queues.some((q) => q.length); round++)
    for (const q of queues) {
      if (out.length >= want) break;
      while (q.length) {
        const p = q.shift();
        const pos = p.fen.split(" ").slice(0, 4).join(" ");
        if (seen.has(pos) || !replays(p)) continue;
        seen.add(pos);
        out.push(p);
        break;
      }
    }
  chosen.set(b.n, out);
  console.log(`band ${b.n} ${b.name}: ${out.length} picked`);
}

// 3. Stockfish re-check of bands 1–3, in parallel engines
const enginePath = require("stockfish/scripts/findEngine.js")();
function engine() {
  const p = spawn(process.execPath, [enginePath]);
  let buf = "";
  let on = null;
  p.stdout.on("data", (d) => {
    buf += d;
    let i;
    while ((i = buf.indexOf("\n")) >= 0) {
      const line = buf.slice(0, i);
      buf = buf.slice(i + 1);
      on?.(line);
    }
  });
  p.stdin.write("uci\nsetoption name MultiPV value 2\nsetoption name Threads value 1\n");
  return {
    check(fen) {
      return new Promise((resolve) => {
        const lines = {};
        on = (line) => {
          const m = line.match(/ multipv (\d+) .*score (cp|mate) (-?\d+) .* pv (\S+)/);
          if (m) lines[m[1]] = { move: m[4], mate: m[2] === "mate" ? Number(m[3]) : null, cp: m[2] === "cp" ? Number(m[3]) : null };
          if (line.startsWith("bestmove")) {
            on = null;
            resolve([lines[1], lines[2]].filter(Boolean));
          }
        };
        p.stdin.write(`position fen ${fen}\ngo movetime 300\n`);
      });
    },
    quit: () => p.kill(),
  };
}
const score = (l) => (l.mate !== null ? (l.mate > 0 ? 100000 - l.mate : -100000 - l.mate) : l.cp);
async function verify(list) {
  const n = Math.max(2, Math.min(6, cpus().length - 2));
  const engines = Array.from({ length: n }, engine);
  const ok = new Array(list.length).fill(false);
  let next = 0;
  let done = 0;
  await Promise.all(
    engines.map(async (e) => {
      while (next < list.length) {
        const i = next++;
        const p = list[i];
        const moves = p.moves.split(" ");
        const c = new Chess(p.fen);
        c.move({ from: moves[0].slice(0, 2), to: moves[0].slice(2, 4), promotion: moves[0][4] });
        const want = moves[1];
        // a mate in one: any mate counts, so the puzzle's mate is right whatever the engine lists first
        const mated = new Chess(c.fen());
        mated.move({ from: want.slice(0, 2), to: want.slice(2, 4), promotion: want[4] });
        if (moves.length === 2 && mated.isCheckmate()) {
          ok[i] = true;
          done++;
          continue;
        }
        const res = await e.check(c.fen());
        const [a, b] = res;
        if (a && a.move.slice(0, 4) === want.slice(0, 4)) {
          // mate in one: any mate counts (a second mating move is fine)
          const alt = b ? score(b) : -Infinity;
          ok[i] = a.mate !== null && a.mate > 0 ? true : score(a) - alt >= 150;
        }
        if (++done % 250 === 0) console.log(`  checked ${done} / ${list.length}`);
      }
    }),
  );
  engines.forEach((e) => e.quit());
  return ok;
}
for (const b of BANDS.filter((x) => x.n <= 3)) {
  const list = chosen.get(b.n);
  const ok = await verify(list);
  const good = list.filter((_, i) => ok[i]);
  console.log(`band ${b.n}: Stockfish agrees on ${good.length} of ${list.length}`);
  chosen.set(b.n, good.slice(0, b.count));
}

// 4. write
mkdirSync(OUT, { recursive: true });
const index = {
  version: 1,
  source: "Lichess open database, lichess_db_puzzle.csv (database.lichess.org), CC0",
  sourceDate: SOURCE_DATE,
  built: new Date().toISOString().slice(0, 10),
  format: "rows: [id, fen before the opponent's move, uci moves (first = the opponent's), rating, pack]",
  packs: PACKS.map(([id, name]) => ({ id, name })),
  bands: [],
  total: 0,
};
for (const b of BANDS) {
  const rows = chosen.get(b.n).sort((x, y) => x.rating - y.rating).map((p) => [p.id, p.fen, p.moves, p.rating, p.pack]);
  writeFileSync(`${OUT}band-${b.n}.json`, JSON.stringify(rows));
  const perPack = {};
  for (const r of rows) perPack[r[4]] = (perPack[r[4]] ?? 0) + 1;
  index.bands.push({ n: b.n, name: b.name, min: b.min, max: b.max === 9999 ? null : b.max, count: rows.length, perPack });
  index.total += rows.length;
}
writeFileSync(`${OUT}index.json`, JSON.stringify(index));
writeFileSync(
  "src/lib/poolCredit.ts",
  `// The puzzle pool's Credits line (Settings › Credits): written by scripts/pool-build.mjs with the selection.\nexport const POOL_CREDIT = { count: ${index.total}, date: "${SOURCE_DATE}" } as const;\n`,
);
console.log(`wrote ${index.total} puzzles in ${BANDS.length} bands → ${OUT}`);
