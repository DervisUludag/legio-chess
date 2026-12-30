// Glicko-2 (Mark Glickman, "Example of the Glicko-2 system", 2013), one game = one rating period (design pack 1,
// Derviş 30 Dec 2026). Start: r 1500, RD 350, σ 0.06; τ 0.5. Between games the RD grows back with time away
// (c² per day, so a settled RD 60 returns to about 250 after six months), never above 350. A player is provisional
// for the first 10 rated games or while RD > 110: the app shows "1500?" and the all-time board leaves them out.

export const G = { start: 1500, rd: 350, vol: 0.06, tau: 0.5, maxRd: 350, c2PerDay: 323.6, provisionalGames: 10, provisionalRd: 110 } as const;
const SCALE = 173.7178;
const EPS = 0.000001;
const DAY = 86400_000;

export type Rating = { rating: number; rd: number; vol: number; games: number; updatedAt: number };
export const fresh = (now = Date.now()): Rating => ({ rating: G.start, rd: G.rd, vol: G.vol, games: 0, updatedAt: now });
export const provisional = (r: Pick<Rating, "games" | "rd">) => r.games < G.provisionalGames || r.rd > G.provisionalRd;

/** The RD after time away (only grows, never above 350). */
export function aged(r: Rating, now = Date.now()): number {
  const days = Math.max(0, (now - r.updatedAt) / DAY);
  return Math.min(G.maxRd, Math.sqrt(r.rd * r.rd + G.c2PerDay * days));
}

const g = (phi: number) => 1 / Math.sqrt(1 + (3 * phi * phi) / (Math.PI * Math.PI));
const E = (mu: number, muJ: number, phiJ: number) => 1 / (1 + Math.exp(-g(phiJ) * (mu - muJ)));

/** One player's new rating after one rating period: a list of games (opponent, score 1 / 0.5 / 0). */
export function period(me: Rating, games: { opp: Rating; score: number }[], now = Date.now()): Rating {
  const mu = (me.rating - G.start) / SCALE;
  const phi = aged(me, now) / SCALE;
  if (!games.length) return { ...me, rd: phi * SCALE };
  let vInv = 0;
  let sum = 0;
  for (const x of games) {
    const muJ = (x.opp.rating - G.start) / SCALE;
    const phiJ = aged(x.opp, now) / SCALE;
    const gJ = g(phiJ);
    const e = E(mu, muJ, phiJ);
    vInv += gJ * gJ * e * (1 - e);
    sum += gJ * (x.score - e);
  }
  const v = 1 / vInv;
  const delta = v * sum;
  // the new volatility (step 5, the Illinois algorithm)
  const a = Math.log(me.vol * me.vol);
  const f = (x: number) => {
    const ex = Math.exp(x);
    return (ex * (delta * delta - phi * phi - v - ex)) / (2 * (phi * phi + v + ex) ** 2) - (x - a) / (G.tau * G.tau);
  };
  let A = a;
  let B: number;
  if (delta * delta > phi * phi + v) B = Math.log(delta * delta - phi * phi - v);
  else {
    let k = 1;
    while (f(a - k * G.tau) < 0) k++;
    B = a - k * G.tau;
  }
  let fA = f(A);
  let fB = f(B);
  for (let i = 0; i < 100 && Math.abs(B - A) > EPS; i++) {
    const C = A + ((A - B) * fA) / (fB - fA);
    const fC = f(C);
    if (fC * fB <= 0) {
      A = B;
      fA = fB;
    } else fA = fA / 2;
    B = C;
    fB = fC;
  }
  const vol = Math.exp(A / 2);
  const phiStar = Math.sqrt(phi * phi + vol * vol);
  const phiNew = 1 / Math.sqrt(1 / (phiStar * phiStar) + 1 / v);
  const muNew = mu + phiNew * phiNew * sum;
  return { rating: muNew * SCALE + G.start, rd: Math.min(G.maxRd, phiNew * SCALE), vol, games: me.games + games.length, updatedAt: now };
}
export const update = (me: Rating, opp: Rating, score: number, now = Date.now()) => period(me, [{ opp, score }], now);

/** Both players after one game: white's score 1, 0.5 or 0. */
export function game(w: Rating, b: Rating, scoreW: number, now = Date.now()): [Rating, Rating] {
  return [update(w, b, scoreW, now), update(b, w, 1 - scoreW, now)];
}
