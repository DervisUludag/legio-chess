// Glicko-2 (worker/src/glicko.ts) against Glickman's worked example (2013): r 1500 RD 200 σ 0.06 plays
// 1400/30 (win), 1550/100 (loss), 1700/300 (loss) in one period → r 1464.06, RD 151.52, σ 0.05999. Plus: the RD
// grows back with time away, provisional rules, and a single game moves both players the right way.
//   node --import ./scripts/ts-register.mjs scripts/glicko-test.mjs
import { aged, game, period, provisional, G } from "../worker/src/glicko.ts";
let n = 0;
const ok = (c, m) => {
  if (!c) throw new Error(`FAIL ${m}`);
  n++;
  console.log("ok ", m);
};
const T = Date.UTC(2026, 11, 30);
const P = (rating, rd, vol = 0.06) => ({ rating, rd, vol, games: 20, updatedAt: T });
const r = period(P(1500, 200), [{ opp: P(1400, 30), score: 1 }, { opp: P(1550, 100), score: 0 }, { opp: P(1700, 300), score: 0 }], T);
ok(Math.abs(r.rating - 1464.06) < 0.05 && Math.abs(r.rd - 151.52) < 0.05 && Math.abs(r.vol - 0.05999) < 0.00001, `Glickman's example: ${r.rating.toFixed(2)} / ${r.rd.toFixed(2)} / ${r.vol.toFixed(5)}`);
const away = aged({ ...P(1500, 60), updatedAt: T - 182 * 86400_000 }, T);
ok(away > 245 && away < 255, `RD 60 after six months away → ${away.toFixed(0)} (about 250)`);
ok(aged({ ...P(1500, 340), updatedAt: T - 400 * 86400_000 }, T) === G.maxRd, "never above 350");
const [w, b] = game({ ...P(1500, 350), games: 0 }, { ...P(1500, 350), games: 0 }, 1, T);
ok(w.rating > 1600 && b.rating < 1400 && w.rd < 350 && w.games === 1, `two new players, White wins: ${w.rating.toFixed(0)} / ${b.rating.toFixed(0)}, RD ${w.rd.toFixed(0)}`);
const [dw] = game(P(1500, 80), P(1500, 80), 0.5, T);
ok(Math.abs(dw.rating - 1500) < 0.01, "equal players, a draw: no change");
ok(provisional({ games: 9, rd: 60 }) && provisional({ games: 30, rd: 120 }) && !provisional({ games: 10, rd: 110 }), "provisional: < 10 games or RD > 110");
console.log(`Glicko-2: all ${n} checks passed`);
