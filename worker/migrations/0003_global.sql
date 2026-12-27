-- The global leaderboard (docs/SOCIAL_PLAN.md, phase 3): only server-verified online results, opt-in only.
-- plies: game length; counted: the game passed the anti-farming rules (long enough, different accounts, at most
-- 3 counted games between the same two players a week) and moved the rating and the weekly global board.
ALTER TABLE online_results ADD COLUMN plies INTEGER;
ALTER TABLE online_results ADD COLUMN counted INTEGER NOT NULL DEFAULT 0;
CREATE INDEX online_results_pair ON online_results (winner_id, loser_id);

-- "Show me on the global board" (off by default) and an opaque id for reports from a board row
-- (the global board never shows friend codes).
ALTER TABLE profiles ADD COLUMN global INTEGER NOT NULL DEFAULT 0;
ALTER TABLE profiles ADD COLUMN board_ref TEXT;
CREATE UNIQUE INDEX profiles_board_ref ON profiles (board_ref);

-- All time: an Elo rating updated by the server after each counted game. Kept while the account exists.
CREATE TABLE ratings (
  user_id     TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  rating      REAL NOT NULL DEFAULT 1200,
  games       INTEGER NOT NULL DEFAULT 0,
  opponents   INTEGER NOT NULL DEFAULT 0,   -- distinct opponents in counted games
  updated_at  INTEGER NOT NULL
);
CREATE INDEX ratings_rank ON ratings (rating DESC);

-- This week: counted online wins per player, kept up to date as games end (no scan of all results per request).
CREATE TABLE global_week (
  user_id    TEXT NOT NULL,
  week       TEXT NOT NULL,                 -- Monday, UTC, YYYY-MM-DD
  wins       INTEGER NOT NULL DEFAULT 0,
  games      INTEGER NOT NULL DEFAULT 0,
  opponents  INTEGER NOT NULL DEFAULT 0,    -- distinct opponents this week
  PRIMARY KEY (user_id, week)
);
CREATE INDEX global_week_rank ON global_week (week, wins DESC);
