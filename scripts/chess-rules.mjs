// The rules of chess where the server referees (worker/src/index.ts Room for live friend games, worker/src/daily.ts
// for Daily games) and on the app's own end-of-game check (src/lib/sim.ts endOf, used by Play), the same positions:
// en passant (only at once), castling both sides, castling out of / through / into check refused, castling after
// the king moved refused, promotion to a queen and an underpromotion to a knight, checkmate, stalemate, threefold
// repetition, the 50-move rule, insufficient material, and a custom army (no castling rights in its FEN).
// Needs: npm run rooms:auth (8787) and the auth emulator (9099).   node --import ./scripts/ts-register.mjs scripts/chess-rules.mjs
import { execFileSync } from "node:child_process";
import { Chess } from "chess.js";
import { endOf, applyUci } from "../src/lib/sim.ts";

const HTTP = "http://127.0.0.1:8787/api";
const WS = "ws://127.0.0.1:8787/api";
const EMU = "http://127.0.0.1:9099";
let passed = 0;
const ok = (c, m) => {
  if (!c) throw new Error(`FAIL ${m}`);
  passed++;
  console.log("ok ", m);
};

// ——— cases: a start FEN, moves (uci) that must be accepted, a move that must be refused or the expected end
const CASES = [
  { name: "en passant right after the double step", fen: "4k3/3p4/8/4P3/8/8/8/4K3 b - - 0 1", moves: ["d7d5", "e5d6"], check: (c) => !c.get("d5") && c.get("d6")?.type === "p" },
  { name: "en passant one move late is refused", fen: "4k3/3p4/8/4P3/8/8/8/4K3 b - - 0 1", moves: ["d7d5", "e1e2", "e8e7"], refuse: "e5d6" },
  { name: "castling short", fen: "4k3/8/8/8/8/8/8/R3K2R w KQ - 0 1", moves: ["e1g1"], check: (c) => c.get("g1")?.type === "k" && c.get("f1")?.type === "r" },
  { name: "castling long", fen: "4k3/8/8/8/8/8/8/R3K2R w KQ - 0 1", moves: ["e1c1"], check: (c) => c.get("c1")?.type === "k" && c.get("d1")?.type === "r" },
  { name: "castling out of check is refused", fen: "4k3/4r3/8/8/8/8/8/R3K2R w KQ - 0 1", refuse: "e1g1" },
  { name: "castling through check is refused", fen: "4k3/5r2/8/8/8/8/8/R3K2R w KQ - 0 1", refuse: "e1g1" },
  { name: "castling into check is refused", fen: "4k3/6r1/8/8/8/8/8/R3K2R w KQ - 0 1", refuse: "e1g1" },
  { name: "long castling with b1 attacked is legal", fen: "4k3/8/8/8/4b3/8/8/R3K3 w Q - 0 1", moves: ["e1c1"], check: (c) => c.get("c1")?.type === "k" },
  { name: "castling after the king moved is refused", fen: "4k3/8/8/8/8/8/8/R3K2R w KQ - 0 1", moves: ["e1f1", "e8d8", "f1e1", "d8e8"], refuse: "e1g1" },
  { name: "promotion to a queen", fen: "8/4P3/8/8/8/8/k7/4K3 w - - 0 1", moves: ["e7e8q"], check: (c) => c.get("e8")?.type === "q" },
  { name: "underpromotion to a knight", fen: "8/4P3/8/8/8/8/k7/4K3 w - - 0 1", moves: ["e7e8n"], check: (c) => c.get("e8")?.type === "n" },
  { name: "a pawn move to the last rank without a piece is refused", fen: "8/4P3/8/8/8/8/k7/4K3 w - - 0 1", refuse: "e7e8" },
  { name: "checkmate", fen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1", moves: ["f2f3", "e7e5", "g2g4", "d8h4"], end: { winner: "b", reason: "checkmate" } },
  { name: "stalemate", fen: "7k/8/8/6Q1/8/8/8/K7 w - - 0 1", moves: ["g5g6"], end: { winner: null, reason: "stalemate" } },
  { name: "threefold repetition", fen: "4k2r/8/8/8/8/8/8/R3K3 w - - 0 1", moves: ["a1a2", "e8d8", "a2a1", "d8e8", "a1a2", "e8d8", "a2a1", "d8e8"], end: { winner: null, reason: "repetition" } },
  { name: "the 50-move rule", fen: "4k3/8/8/8/8/8/8/R3K3 w - - 99 80", moves: ["a1a2"], end: { winner: null, reason: "50-move rule" } },
  { name: "insufficient material (K+B vs K after a capture)", fen: "4k3/8/8/8/8/8/3r4/2B1K3 w - - 0 1", moves: ["e1d2"], end: { winner: null, reason: "insufficient material" } },
  { name: "a custom army has no castling rights", fen: "4k3/8/8/8/8/8/8/R3K2R w - - 0 1", refuse: "e1g1" },
];
const cases = CASES;

// ——— 1. the app's own check (Play, the battle viewer): chess.js + endOf
for (const c of cases) {
  const g = new Chess(c.fen);
  for (const m of c.moves ?? []) ok(applyUci(g, m) !== null, `app: ${c.name}: ${m} accepted`);
  if (c.refuse) ok(applyUci(g, c.refuse) === null, `app: ${c.name}: ${c.refuse} refused`);
  if (c.check) ok(c.check(g), `app: ${c.name}: the position is right`);
  if (c.end !== undefined) {
    const e = endOf(g, (c.moves ?? []).length);
    const want = c.end ? c.end.reason : null;
    ok((e ?? null) === want, `app: ${c.name}: ends as ${want ?? "nothing"} (${e})`);
  }
}

// ——— 2. live friend games: the Room Durable Object referees
function seat(code, secret) {
  const ws = new WebSocket(`${WS}/room/${code}/ws`);
  const box = [];
  const waiters = [];
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    const w = waiters.find((x) => x.f(m));
    if (w) (waiters.splice(waiters.indexOf(w), 1), w.r(m));
    else box.push(m);
  };
  const s = {
    open: new Promise((r) => (ws.onopen = r)),
    send: (m) => ws.send(JSON.stringify(m)),
    wait: (f, ms = 6000) =>
      new Promise((res, rej) => {
        const hit = box.find(f);
        if (hit) return (box.splice(box.indexOf(hit), 1), res(hit));
        waiters.push({ f, r: res });
        setTimeout(() => rej(new Error("timeout")), ms);
      }),
    close: () => ws.close(),
  };
  s.hello = async () => {
    await s.open;
    s.send({ t: "hello", secret });
    return s.wait((m) => m.t === "state");
  };
  return s;
}
for (const c of cases) {
  const side = c.fen.split(" ")[1];
  const r = await fetch(`${HTTP}/room`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ fen: c.fen, color: side }) }).then((x) => x.json());
  const A = seat(r.code, r.secret);
  await A.hello();
  const B = seat(r.code);
  await B.hello();
  const by = (k) => ((k % 2 === 0) === true ? A : B);
  let last = null;
  for (const [k, m] of (c.moves ?? []).entries()) {
    by(k).send({ t: "move", uci: m, ply: k });
    last = await by(k).wait((x) => (x.t === "move" && x.ply === k + 1) || x.t === "rejected" || x.t === "error");
    ok(last.t === "move" && last.uci === m, `live: ${c.name}: ${m} accepted (ply ${k + 1}: ${JSON.stringify(last).slice(0, 160)})`);
  }
  if (c.refuse) {
    const k = (c.moves ?? []).length;
    by(k).send({ t: "move", uci: c.refuse, ply: k });
    const rep = await by(k).wait((x) => (x.t === "move" && x.uci === c.refuse) || x.t === "rejected" || x.t === "error");
    ok(rep.t !== "move", `live: ${c.name}: ${c.refuse} refused (${rep.t}${rep.error ? `: ${rep.error}` : ""})`);
  }
  if (c.end !== undefined) {
    const res = last?.result ?? null;
    ok(JSON.stringify(res) === JSON.stringify(c.end), `live: ${c.name}: result ${JSON.stringify(res)}`);
  }
  A.close();
  B.close();
}

// ——— 3. Daily games: the Worker referees (standard start only: Daily games start from the normal position)
const stamp = Date.now() % 100000;
const user = async (tag) => {
  const r = await fetch(`${EMU}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=fake`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: `${tag}${stamp}@example.com`, password: "Legio-test-2026", returnSecureToken: true }) }).then((x) => x.json());
  const u = { token: r.idToken };
  u.call = (path, method = "GET", body) => fetch(`${HTTP}/${path}`, { method, headers: { authorization: `Bearer ${u.token}`, ...(body ? { "content-type": "application/json" } : {}) }, body: body ? JSON.stringify(body) : undefined }).then((x) => x.json());
  await u.call("me/register", "POST", { age: "13+", terms: "2026-12-27" });
  // a name clash with an earlier run (or a busy moment) gets a fresh name
  for (let i = 0; i < 4 && !u.code; i++) {
    const r2 = await u.call("social/username", "POST", { name: `${tag}_${stamp}${i ? `_${Math.floor(Math.random() * 999)}` : ""}` });
    u.code = r2.friendCode;
    if (!u.code) console.log(`  (username retry: ${r2.error ?? JSON.stringify(r2).slice(0, 80)})`);
  }
  if (!u.code) throw new Error(`FAIL could not make the test user ${tag}`);
  return u;
};
const a = await user("crA");
const b = await user("crB");
await a.call("social/request", "POST", { code: b.code });
await b.call("social/respond", "POST", { code: a.code, accept: true });
const d1 = (sql) => JSON.parse(execFileSync("npx", ["wrangler", "d1", "execute", "legio", "--local", "--json", "--command", sql], { cwd: new URL("../worker/", import.meta.url).pathname, encoding: "utf8" }))[0].results;
// one Daily game per case, from its position (set in D1: Daily games themselves always start normally)
for (const c of cases) {
  const inv = await a.call("daily/invite", "POST", { code: b.code, days: 3 });
  const g = await b.call("daily/invite/answer", "POST", { id: inv.id, accept: true });
  const side = c.fen.split(" ")[1];
  d1(`UPDATE daily_games SET start_fen = '${c.fen}', fen = '${c.fen}', turn = '${side}' WHERE id = '${g.game}'`);
  const w = (await a.call(`daily/${g.game}`)).you === side ? a : b;
  const o = w === a ? b : a;
  let res = null;
  for (const [k, m] of (c.moves ?? []).entries()) {
    const r = await (k % 2 === 0 ? w : o).call(`daily/${g.game}/move`, "POST", { uci: m, ply: k });
    ok(!r.error && r.game, `daily: ${c.name}: ${m} accepted${r.error ? ` (${r.error})` : ""}`);
    res = r.game?.result ?? null;
  }
  if (c.refuse) {
    const k = (c.moves ?? []).length;
    const r = await (k % 2 === 0 ? w : o).call(`daily/${g.game}/move`, "POST", { uci: c.refuse, ply: k });
    ok(Boolean(r.error), `daily: ${c.name}: ${c.refuse} refused (${r.error})`);
  }
  if (c.end !== undefined) ok(JSON.stringify(res) === JSON.stringify(c.end), `daily: ${c.name}: result ${JSON.stringify(res)}`);
  // end it so the pair limit frees the next case
  const s = await a.call(`daily/${g.game}`);
  if (s.status === "active") await a.call(`daily/${g.game}/resign`, "POST", {});
}
d1(`DELETE FROM online_results WHERE room LIKE 'daily-%'`);
console.log(`Chess rules: all ${passed} checks passed`);
