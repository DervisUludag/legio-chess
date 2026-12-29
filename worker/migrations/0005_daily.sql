-- Daily (correspondence) games between friends (CC / Derviş, 28 Dec 2026). The server holds the game: every move
-- is checked with chess.js; the side to move loses when move_deadline passes (checked on read and by the cron).
-- Ended games are deleted 30 days after they end; invites expire after 7 days (privacy.html).
CREATE TABLE daily_games (
  id            TEXT PRIMARY KEY,
  white_id      TEXT NOT NULL,
  black_id      TEXT NOT NULL,
  start_fen     TEXT NOT NULL,
  moves         TEXT NOT NULL DEFAULT '',   -- UCI moves, space-separated
  plies         INTEGER NOT NULL DEFAULT 0,
  fen           TEXT NOT NULL,              -- the position now
  turn          TEXT NOT NULL,              -- 'w' | 'b'
  days          INTEGER NOT NULL,           -- time for each move: 1, 3 or 7 days
  move_deadline INTEGER NOT NULL,           -- ms; the side to move loses after it
  status        TEXT NOT NULL,              -- 'active' | 'over'
  winner        TEXT,                       -- 'w' | 'b' | NULL (draw or still going)
  reason        TEXT,                       -- checkmate, timeout, resignation, agreement, stalemate, …
  draw_offer    TEXT,                       -- the side offering a draw, or NULL
  warned        INTEGER NOT NULL DEFAULT 0, -- the "time nearly up" note was sent for this move
  created_at    INTEGER NOT NULL,
  updated_at    INTEGER NOT NULL,
  ended_at      INTEGER
);
CREATE INDEX daily_games_white ON daily_games (white_id, status);
CREATE INDEX daily_games_black ON daily_games (black_id, status);
CREATE INDEX daily_games_deadline ON daily_games (status, move_deadline);

CREATE TABLE daily_invites (
  id       TEXT PRIMARY KEY,
  from_id  TEXT NOT NULL,
  to_id    TEXT NOT NULL,
  days     INTEGER NOT NULL,
  at       INTEGER NOT NULL,
  status   TEXT NOT NULL,                   -- pending, accepted, declined, cancelled
  game_id  TEXT
);
CREATE INDEX daily_invites_from ON daily_invites (from_id, status);
CREATE INDEX daily_invites_to ON daily_invites (to_id, status);

-- Web Push subscriptions (only after the player tapped "Turn on notifications"; at most 5 devices a player).
CREATE TABLE push_subs (
  endpoint  TEXT PRIMARY KEY,
  user_id   TEXT NOT NULL,
  p256dh    TEXT NOT NULL,
  auth      TEXT NOT NULL,
  at        INTEGER NOT NULL
);
CREATE INDEX push_subs_user ON push_subs (user_id);

-- Per-player rate limits (moves, invites): one row per key and window.
CREATE TABLE rate_limits (
  key    TEXT PRIMARY KEY,
  n      INTEGER NOT NULL,
  reset  INTEGER NOT NULL
);
