-- Random Daily opponent, guests, Glicko-2 and name reports (design pack 1, Derviş 30 Dec 2026).

-- Guests: a Firebase anonymous sign-in that ticked 13+ and the terms. last_seen drives the 30-day clean-up.
ALTER TABLE users ADD COLUMN guest INTEGER NOT NULL DEFAULT 0;
ALTER TABLE users ADD COLUMN last_seen INTEGER;          -- guests only
-- Random Daily is opt-in: when the player accepted its notice (random opponents see the name, rating, games and
-- the month joined). Guests accept it with the terms when the guest is made.
ALTER TABLE users ADD COLUMN random_at INTEGER;

-- A Daily game is rated (Glicko-2, coach off) or casual; random = matched by the server, not a friend invite.
ALTER TABLE daily_games ADD COLUMN rated INTEGER NOT NULL DEFAULT 1;
ALTER TABLE daily_games ADD COLUMN random INTEGER NOT NULL DEFAULT 0;

-- One open search per player. Nobody ever sees the queue: no count, no "online" number.
CREATE TABLE daily_seeks (
  user_id   TEXT PRIMARY KEY,
  rating    REAL NOT NULL,              -- the player's rating when the search started
  days      INTEGER NOT NULL,           -- time per move: 1, 2 or 3 days
  rated     INTEGER NOT NULL,
  at        INTEGER NOT NULL,
  nudged    INTEGER NOT NULL DEFAULT 0, -- the "still looking" note (24 h) was sent
  ended     INTEGER NOT NULL DEFAULT 0  -- nobody in 3 days: kept so the app can say so once, then removed
);
CREATE INDEX daily_seeks_at ON daily_seeks (at);

-- Glicko-2 (glicko.ts): rating stays the column the boards sort by; rd and vol are new; elo keeps the old Elo
-- value for one release, for comparison. Seeded once from online_results by the cron (meta 'glicko_seeded').
ALTER TABLE ratings ADD COLUMN rd REAL NOT NULL DEFAULT 350;
ALTER TABLE ratings ADD COLUMN vol REAL NOT NULL DEFAULT 0.06;
ALTER TABLE ratings ADD COLUMN elo REAL;
UPDATE ratings SET elo = rating;
ALTER TABLE global_week ADD COLUMN delta REAL NOT NULL DEFAULT 0;   -- rating change this week

CREATE TABLE meta (
  key    TEXT PRIMARY KEY,
  value  TEXT NOT NULL
);

-- Name reports: three different reporters hide a name ("Legionary_XXXX") until it is reviewed.
ALTER TABLE profiles ADD COLUMN hidden INTEGER NOT NULL DEFAULT 0;
ALTER TABLE reports ADD COLUMN reviewed INTEGER NOT NULL DEFAULT 0;
CREATE INDEX reports_reported ON reports (reported, reason);
