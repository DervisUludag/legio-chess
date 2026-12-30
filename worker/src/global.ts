// The global leaderboard (docs/SOCIAL_PLAN.md, phase 3). Only server-verified data: results written by the room
// Durable Object when both seats are signed in. Nothing the app reports about itself is used.
//
// A game COUNTS when it lasted at least BOARD_MIN_PLIES half-moves (default 20, i.e. 10 moves each: no quick
// resignations to farm wins), was between two different accounts, and is among the first 3 counted games of that
// pair this week. A counted game moves both Elo ratings and the weekly board. A player APPEARS only after opting in
// ("Show me on the global board", off by default) and, on "This week", after counted games against at least 2
// different players that week; on "All time", after at least 5 counted games against at least 3 different players.
//
// Ratings are Glicko-2 since design pack 1 (30 Dec 2026, glicko.ts; Elo K 40/20 before, kept in ratings.elo for one
// release). A casual Daily game (rated = 0) is recorded but never moves a rating or a board. Guests (anonymous
// accounts) are rated but never listed; a name hidden by reports shows as "Legionary_XXXX".
import { weekOf, type AccountEnv } from "./account";
import { fresh, game, provisional, type Rating } from "./glicko";
import { pubTitles } from "./titles";

export type BoardEnv = AccountEnv & {
  BOARD_MIN_PLIES?: string;
  BOARD_MIN_OPPONENTS_WEEK?: string;
  BOARD_MIN_OPPONENTS_ALL?: string;
  BOARD_MIN_GAMES?: string;
  /** All time lists a player once their RD is at most this (provisional players wait; default 110) */
  BOARD_MAX_RD?: string;
};
const num = (v: string | undefined, d: number) => (v !== undefined && v !== "" && Number.isFinite(Number(v)) ? Number(v) : d);
export const rules = (env: BoardEnv) => ({
  minPlies: num(env.BOARD_MIN_PLIES, 20),
  minOppWeek: num(env.BOARD_MIN_OPPONENTS_WEEK, 2),
  minOppAll: num(env.BOARD_MIN_OPPONENTS_ALL, 3),
  minGames: num(env.BOARD_MIN_GAMES, 5),
  maxRd: num(env.BOARD_MAX_RD, 110),
});

const START = 1500;
type RRow = { rating: number; rd: number; vol: number; games: number; updated_at: number };
const asRating = (r: RRow | null, now: number): Rating => (r ? { rating: r.rating, rd: r.rd, vol: r.vol, games: r.games, updatedAt: r.updated_at } : fresh(now));
/** A player's Glicko-2 rating (a fresh 1500 / 350 for someone with no rated game yet). */
export async function ratingOf(db: D1Database, id: string, now = Date.now()): Promise<Rating> {
  return asRating(await db.prepare("SELECT rating, rd, vol, games, updated_at FROM ratings WHERE user_id = ?").bind(id).first<RRow>(), now);
}
/** The name others see: a name hidden by reports becomes "Legionary_" + 4 letters of the friend code. */
export const shownName = (p: { username: string; hidden?: number | null; code?: string | null }) => (p.hidden ? `Legionary_${(p.code ?? "XXXX").slice(-4)}` : p.username);

/** Records one finished game between two signed-in accounts; counts it for the boards when it passes the rules.
 *  rated = false (a casual Daily game): recorded, never counted. */
export async function recordGame(env: BoardEnv, g: { room: string; w: string; b: string; winner: "w" | "b" | null; reason: string; plies: number; rated?: boolean }) {
  const db = env.DB;
  const week = weekOf();
  const now = Date.now();
  const winnerId = g.winner ? (g.winner === "w" ? g.w : g.b) : g.w;
  const loserId = g.winner ? (g.winner === "w" ? g.b : g.w) : g.b;
  const pairSql = "((winner_id = ?1 AND loser_id = ?2) OR (winner_id = ?2 AND loser_id = ?1))";
  const thisWeek = await db.prepare(`SELECT COUNT(*) AS n FROM online_results WHERE counted = 1 AND week = ?3 AND ${pairSql}`).bind(g.w, g.b, week).first<{ n: number }>();
  const counted = g.rated !== false && g.w !== g.b && g.plies >= rules(env).minPlies && (thisWeek?.n ?? 0) < 3;
  const everBefore = counted ? await db.prepare(`SELECT 1 FROM online_results WHERE counted = 1 AND ${pairSql} LIMIT 1`).bind(g.w, g.b).first() : null;
  await db
    .prepare("INSERT INTO online_results (room, week, winner_id, loser_id, draw, reason, at, plies, counted) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)")
    .bind(g.room, week, winnerId, loserId, g.winner ? 0 : 1, g.reason, now, g.plies, counted ? 1 : 0)
    .run();
  if (!counted) return false;

  await seedGlicko(env); // one cheap read once seeded: no game is rated on an old Elo number
  const [rw, rb] = [await ratingOf(db, g.w, now), await ratingOf(db, g.b, now)];
  const scoreW = g.winner === "w" ? 1 : g.winner === "b" ? 0 : 0.5;
  const [nw, nb] = game(rw, rb, scoreW, now);
  const newOpp = everBefore ? 0 : 1;
  const newWeekOpp = (thisWeek?.n ?? 0) === 0 ? 1 : 0;
  const rate = (id: string, r: Rating) =>
    db
      .prepare(
        `INSERT INTO ratings (user_id, rating, rd, vol, games, opponents, updated_at) VALUES (?1, ?2, ?3, ?4, 1, ?5, ?6)
         ON CONFLICT(user_id) DO UPDATE SET rating = ?2, rd = ?3, vol = ?4, games = games + 1, opponents = opponents + ?5, updated_at = ?6`,
      )
      .bind(id, r.rating, r.rd, r.vol, newOpp, now);
  const wk = (id: string, won: number, delta: number) =>
    db
      .prepare(
        `INSERT INTO global_week (user_id, week, wins, games, opponents, delta) VALUES (?1, ?2, ?3, 1, ?4, ?5)
         ON CONFLICT(user_id, week) DO UPDATE SET wins = wins + ?3, games = games + 1, opponents = opponents + ?4, delta = delta + ?5`,
      )
      .bind(id, week, won, newWeekOpp, delta);
  await db.batch([rate(g.w, nw), rate(g.b, nb), wk(g.w, g.winner === "w" ? 1 : 0, nw.rating - rw.rating), wk(g.b, g.winner === "b" ? 1 : 0, nb.rating - rb.rating)]);
  return true;
}

/**
 * Once after the Glicko-2 release: every counted game in online_results replayed in order, so ratings start from
 * the real history instead of 1500 (the cron calls it; meta 'glicko_seeded' marks it done). Games whose player was
 * deleted are skipped. opponents and the weekly rows are kept as they are (they don't depend on the formula).
 */
export async function seedGlicko(env: BoardEnv): Promise<number> {
  const db = env.DB;
  if (await db.prepare("SELECT 1 FROM meta WHERE key = 'glicko_seeded'").first()) return -1;
  const games = (
    await db.prepare("SELECT winner_id, loser_id, draw, at FROM online_results WHERE counted = 1 AND winner_id IS NOT NULL AND loser_id IS NOT NULL ORDER BY id").all<{ winner_id: string; loser_id: string; draw: number; at: number }>()
  ).results;
  const r = new Map<string, Rating>();
  for (const x of games) {
    const a = r.get(x.winner_id) ?? fresh(x.at);
    const b = r.get(x.loser_id) ?? fresh(x.at);
    const [na, nb] = game(a, b, x.draw ? 0.5 : 1, x.at);
    r.set(x.winner_id, na);
    r.set(x.loser_id, nb);
  }
  const stmts = [...r].map(([id, v]) =>
    db.prepare("UPDATE ratings SET rating = ?, rd = ?, vol = ?, games = ?, updated_at = ? WHERE user_id = ?").bind(v.rating, v.rd, v.vol, v.games, v.updatedAt, id),
  );
  // anyone with an Elo row but no replayable game (all opponents deleted) starts again at 1500 / 350
  stmts.push(db.prepare(`UPDATE ratings SET rating = ${START}, rd = 350, vol = 0.06 WHERE elo IS NOT NULL AND rd = 350 AND rating = elo`));
  stmts.push(db.prepare("INSERT INTO meta (key, value) VALUES ('glicko_seeded', ?)").bind(String(Date.now())));
  for (let i = 0; i < stmts.length; i += 50) await db.batch(stmts.slice(i, i + 50));
  return r.size;
}

type Row = { username: string; ref: string; value: number; games: number; opponents: number; rating: number; provisional: boolean; delta?: number; aquilifer: boolean; rank: string | null; avatar: string | null };
const CACHE_S = 60;
const cacheKey = (board: string, week: string) => `https://legio-board.internal/global/${board}/${week}`;

/** The top 50 of a board (cached for 60 s: one D1 query a minute at most, whatever the traffic). */
async function top(env: BoardEnv, board: "week" | "all", week: string): Promise<Row[]> {
  const cache = (globalThis as { caches?: { default?: Cache } }).caches?.default;
  const key = new Request(cacheKey(board, week));
  const hit = cache ? await cache.match(key).catch(() => undefined) : undefined;
  if (hit) return (await hit.json()) as Row[];
  const r = rules(env);
  // real players only: opted in, not a guest; a name hidden by reports shows as Legionary_XXXX
  const sql =
    board === "week"
      ? `SELECT p.username, p.hidden, p.friend_code AS code, p.board_ref AS ref, p.aquilifer, p.rank_name, p.avatar, g.wins AS value, g.games, g.opponents, ROUND(g.delta) AS delta,
           COALESCE(r.rating, 1500) AS rating, COALESCE(r.rd, 350) AS rd, COALESCE(r.games, 0) AS rgames
         FROM global_week g JOIN profiles p ON p.user_id = g.user_id JOIN users u ON u.id = g.user_id LEFT JOIN ratings r ON r.user_id = g.user_id
         WHERE g.week = ?1 AND p.global = 1 AND u.guest = 0 AND g.wins > 0 AND g.opponents >= ?2 ORDER BY g.wins DESC, g.games ASC, p.username_lc LIMIT 50`
      : `SELECT p.username, p.hidden, p.friend_code AS code, p.board_ref AS ref, p.aquilifer, p.rank_name, p.avatar, ROUND(r.rating) AS value, r.games, r.opponents,
           r.rating, r.rd, r.games AS rgames
         FROM ratings r JOIN profiles p ON p.user_id = r.user_id JOIN users u ON u.id = r.user_id
         WHERE p.global = 1 AND u.guest = 0 AND r.games >= ?3 AND r.opponents >= ?2 AND r.rd <= ?4 ORDER BY r.rating DESC, p.username_lc LIMIT 50`;
  const stmt = board === "week" ? env.DB.prepare(sql).bind(week, r.minOppWeek) : env.DB.prepare(sql).bind(week, r.minOppAll, r.minGames, r.maxRd);
  type Raw = { username: string; hidden: number; code: string; ref: string; aquilifer: number; rank_name: string | null; avatar: string | null; value: number; games: number; opponents: number; delta?: number; rating: number; rd: number; rgames: number };
  // the titles are public here only because every listed player opted in (p.global = 1)
  const rows = (await stmt.all<Raw>()).results.map(({ aquilifer, rank_name, avatar, hidden, code, username, rd, rgames, rating, delta, ...x }) => ({
    ...x,
    username: shownName({ username, hidden, code }),
    rating: Math.round(rating),
    provisional: provisional({ games: rgames, rd }),
    ...(board === "week" ? { delta: delta ?? 0 } : {}),
    ...pubTitles({ aquilifer, rank_name, avatar }),
  }));
  if (cache) await cache.put(key, new Response(JSON.stringify(rows), { headers: { "content-type": "application/json", "cache-control": `max-age=${CACHE_S}` } })).catch(() => undefined);
  return rows;
}

/** Forget the cached tops (after someone opts out, so they leave the board at once). */
export async function dropBoardCache() {
  const cache = (globalThis as { caches?: { default?: Cache } }).caches?.default;
  if (!cache) return;
  const week = weekOf();
  await Promise.all(["week", "all"].map((b) => cache.delete(new Request(cacheKey(b, week))).catch(() => false)));
}

/** GET /api/social/global?board=week|all: the top 50 plus the caller's own line. */
export async function globalBoard(env: BoardEnv, id: string, board: "week" | "all") {
  const db = env.DB;
  const week = weekOf();
  const r = rules(env);
  const rows = await top(env, board, week);
  const prof = await db.prepare("SELECT global, board_ref FROM profiles WHERE user_id = ?").bind(id).first<{ global: number; board_ref: string | null }>();
  const mine =
    board === "week"
      ? await db.prepare("SELECT wins AS value, games, opponents FROM global_week WHERE user_id = ? AND week = ?").bind(id, week).first<{ value: number; games: number; opponents: number }>()
      : await db.prepare("SELECT ROUND(rating) AS value, games, opponents, rating, rd FROM ratings WHERE user_id = ?").bind(id).first<{ value: number; games: number; opponents: number; rating: number; rd: number }>();
  const mineR = await ratingOf(db, id);
  const guest = Boolean((await db.prepare("SELECT guest FROM users WHERE id = ?").bind(id).first<{ guest: number }>())?.guest);
  const value = mine?.value ?? (board === "week" ? 0 : START);
  const games = mine?.games ?? 0;
  const opponents = mine?.opponents ?? 0;
  const eligible = !guest && (board === "week" ? value > 0 && opponents >= r.minOppWeek : games >= r.minGames && opponents >= r.minOppAll && mineR.rd <= r.maxRd);
  let rank: number | null = null;
  if (prof?.global && eligible) {
    const better =
      board === "week"
        ? await db
            .prepare("SELECT COUNT(*) AS n FROM global_week g JOIN profiles p ON p.user_id = g.user_id JOIN users u ON u.id = g.user_id WHERE g.week = ?1 AND p.global = 1 AND u.guest = 0 AND g.opponents >= ?2 AND g.wins > ?3")
            .bind(week, r.minOppWeek, value)
            .first<{ n: number }>()
        : await db
            .prepare("SELECT COUNT(*) AS n FROM ratings x JOIN profiles p ON p.user_id = x.user_id JOIN users u ON u.id = x.user_id WHERE p.global = 1 AND u.guest = 0 AND x.games >= ?1 AND x.opponents >= ?2 AND x.rd <= ?4 AND x.rating > ?3")
            .bind(r.minGames, r.minOppAll, (mine as { rating?: number } | null)?.rating ?? START, r.maxRd)
            .first<{ n: number }>();
    rank = (better?.n ?? 0) + 1;
  }
  const ends = new Date(Date.parse(week + "T00:00:00Z") + 7 * 86400_000).toISOString();
  return {
    board,
    week,
    ends,
    rules: board === "week" ? { minOpponents: r.minOppWeek, minPlies: r.minPlies } : { minOpponents: r.minOppAll, minGames: r.minGames, minPlies: r.minPlies },
    rows,
    me: { shown: Boolean(prof?.global), ref: prof?.board_ref ?? null, value, games, opponents, eligible, rank, guest, rating: Math.round(mineR.rating), provisional: provisional(mineR) },
  };
}
