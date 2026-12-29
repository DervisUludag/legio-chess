// The global leaderboard (docs/SOCIAL_PLAN.md, phase 3). Only server-verified data: results written by the room
// Durable Object when both seats are signed in. Nothing the app reports about itself is used.
//
// A game COUNTS when it lasted at least BOARD_MIN_PLIES half-moves (default 20, i.e. 10 moves each: no quick
// resignations to farm wins), was between two different accounts, and is among the first 3 counted games of that
// pair this week. A counted game moves both Elo ratings and the weekly board. A player APPEARS only after opting in
// ("Show me on the global board", off by default) and, on "This week", after counted games against at least 2
// different players that week; on "All time", after at least 5 counted games against at least 3 different players.
import { weekOf, type AccountEnv } from "./account";
import { pubTitles } from "./titles";

export type BoardEnv = AccountEnv & {
  BOARD_MIN_PLIES?: string;
  BOARD_MIN_OPPONENTS_WEEK?: string;
  BOARD_MIN_OPPONENTS_ALL?: string;
  BOARD_MIN_GAMES?: string;
};
const num = (v: string | undefined, d: number) => (v !== undefined && v !== "" && Number.isFinite(Number(v)) ? Number(v) : d);
export const rules = (env: BoardEnv) => ({
  minPlies: num(env.BOARD_MIN_PLIES, 20),
  minOppWeek: num(env.BOARD_MIN_OPPONENTS_WEEK, 2),
  minOppAll: num(env.BOARD_MIN_OPPONENTS_ALL, 3),
  minGames: num(env.BOARD_MIN_GAMES, 5),
});

const START = 1200;
/** Elo: K = 40 for a player's first 20 counted games, then 20. */
const kOf = (games: number) => (games < 20 ? 40 : 20);

/** Records one finished game between two signed-in accounts; counts it for the boards when it passes the rules. */
export async function recordGame(env: BoardEnv, g: { room: string; w: string; b: string; winner: "w" | "b" | null; reason: string; plies: number }) {
  const db = env.DB;
  const week = weekOf();
  const now = Date.now();
  const winnerId = g.winner ? (g.winner === "w" ? g.w : g.b) : g.w;
  const loserId = g.winner ? (g.winner === "w" ? g.b : g.w) : g.b;
  const pairSql = "((winner_id = ?1 AND loser_id = ?2) OR (winner_id = ?2 AND loser_id = ?1))";
  const thisWeek = await db.prepare(`SELECT COUNT(*) AS n FROM online_results WHERE counted = 1 AND week = ?3 AND ${pairSql}`).bind(g.w, g.b, week).first<{ n: number }>();
  const counted = g.w !== g.b && g.plies >= rules(env).minPlies && (thisWeek?.n ?? 0) < 3;
  const everBefore = counted ? await db.prepare(`SELECT 1 FROM online_results WHERE counted = 1 AND ${pairSql} LIMIT 1`).bind(g.w, g.b).first() : null;
  await db
    .prepare("INSERT INTO online_results (room, week, winner_id, loser_id, draw, reason, at, plies, counted) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)")
    .bind(g.room, week, winnerId, loserId, g.winner ? 0 : 1, g.reason, now, g.plies, counted ? 1 : 0)
    .run();
  if (!counted) return false;

  const get = async (id: string) => (await db.prepare("SELECT rating, games FROM ratings WHERE user_id = ?").bind(id).first<{ rating: number; games: number }>()) ?? { rating: START, games: 0 };
  const [rw, rb] = [await get(g.w), await get(g.b)];
  const expW = 1 / (1 + 10 ** ((rb.rating - rw.rating) / 400));
  const scoreW = g.winner === "w" ? 1 : g.winner === "b" ? 0 : 0.5;
  const newW = rw.rating + kOf(rw.games) * (scoreW - expW);
  const newB = rb.rating + kOf(rb.games) * (1 - scoreW - (1 - expW));
  const newOpp = everBefore ? 0 : 1;
  const newWeekOpp = (thisWeek?.n ?? 0) === 0 ? 1 : 0;
  const rate = (id: string, r: number) =>
    db
      .prepare(
        "INSERT INTO ratings (user_id, rating, games, opponents, updated_at) VALUES (?1, ?2, 1, ?3, ?4) ON CONFLICT(user_id) DO UPDATE SET rating = ?2, games = games + 1, opponents = opponents + ?3, updated_at = ?4",
      )
      .bind(id, r, newOpp, now);
  const wk = (id: string, won: number) =>
    db
      .prepare(
        "INSERT INTO global_week (user_id, week, wins, games, opponents) VALUES (?1, ?2, ?3, 1, ?4) ON CONFLICT(user_id, week) DO UPDATE SET wins = wins + ?3, games = games + 1, opponents = opponents + ?4",
      )
      .bind(id, week, won, newWeekOpp);
  await db.batch([rate(g.w, newW), rate(g.b, newB), wk(g.w, g.winner === "w" ? 1 : 0), wk(g.b, g.winner === "b" ? 1 : 0)]);
  return true;
}

type Row = { username: string; ref: string; value: number; games: number; opponents: number; aquilifer: boolean; rank: string | null; avatar: string | null };
const CACHE_S = 60;
const cacheKey = (board: string, week: string) => `https://legio-board.internal/global/${board}/${week}`;

/** The top 50 of a board (cached for 60 s: one D1 query a minute at most, whatever the traffic). */
async function top(env: BoardEnv, board: "week" | "all", week: string): Promise<Row[]> {
  const cache = (globalThis as { caches?: { default?: Cache } }).caches?.default;
  const key = new Request(cacheKey(board, week));
  const hit = cache ? await cache.match(key).catch(() => undefined) : undefined;
  if (hit) return (await hit.json()) as Row[];
  const r = rules(env);
  const sql =
    board === "week"
      ? `SELECT p.username, p.board_ref AS ref, p.aquilifer, p.rank_name, p.avatar, g.wins AS value, g.games, g.opponents FROM global_week g JOIN profiles p ON p.user_id = g.user_id
         WHERE g.week = ?1 AND p.global = 1 AND g.wins > 0 AND g.opponents >= ?2 ORDER BY g.wins DESC, g.games ASC, p.username_lc LIMIT 50`
      : `SELECT p.username, p.board_ref AS ref, p.aquilifer, p.rank_name, p.avatar, ROUND(r.rating) AS value, r.games, r.opponents FROM ratings r JOIN profiles p ON p.user_id = r.user_id
         WHERE p.global = 1 AND r.games >= ?3 AND r.opponents >= ?2 ORDER BY r.rating DESC, p.username_lc LIMIT 50`;
  const stmt = board === "week" ? env.DB.prepare(sql).bind(week, r.minOppWeek) : env.DB.prepare(sql).bind(week, r.minOppAll, r.minGames);
  // the titles are public here only because every listed player opted in (p.global = 1)
  const rows = (await stmt.all<Omit<Row, "aquilifer" | "rank" | "avatar"> & { aquilifer: number; rank_name: string | null; avatar: string | null }>()).results.map(({ aquilifer, rank_name, avatar, ...r }) => ({
    ...r,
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
      : await db.prepare("SELECT ROUND(rating) AS value, games, opponents, rating FROM ratings WHERE user_id = ?").bind(id).first<{ value: number; games: number; opponents: number; rating: number }>();
  const value = mine?.value ?? (board === "week" ? 0 : START);
  const games = mine?.games ?? 0;
  const opponents = mine?.opponents ?? 0;
  const eligible = board === "week" ? value > 0 && opponents >= r.minOppWeek : games >= r.minGames && opponents >= r.minOppAll;
  let rank: number | null = null;
  if (prof?.global && eligible) {
    const better =
      board === "week"
        ? await db
            .prepare("SELECT COUNT(*) AS n FROM global_week g JOIN profiles p ON p.user_id = g.user_id WHERE g.week = ?1 AND p.global = 1 AND g.opponents >= ?2 AND g.wins > ?3")
            .bind(week, r.minOppWeek, value)
            .first<{ n: number }>()
        : await db
            .prepare("SELECT COUNT(*) AS n FROM ratings x JOIN profiles p ON p.user_id = x.user_id WHERE p.global = 1 AND x.games >= ?1 AND x.opponents >= ?2 AND x.rating > ?3")
            .bind(r.minGames, r.minOppAll, (mine as { rating?: number } | null)?.rating ?? START)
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
    me: { shown: Boolean(prof?.global), ref: prof?.board_ref ?? null, value, games, opponents, eligible, rank },
  };
}
