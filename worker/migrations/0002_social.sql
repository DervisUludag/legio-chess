-- Friends, invites, the weekly board and the terms step (docs/SOCIAL_PLAN.md).
-- terms_*: when the player ticked "I am 13 or older and I agree to the Terms of Use and Privacy Policy", and which
-- version. NULL = an account made before this step (asked once; cloud save keeps working meanwhile).
ALTER TABLE users ADD COLUMN terms_at INTEGER;
ALTER TABLE users ADD COLUMN terms_version TEXT;

CREATE TABLE profiles (
  user_id      TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  username     TEXT NOT NULL,
  username_lc  TEXT NOT NULL UNIQUE,
  friend_code  TEXT NOT NULL UNIQUE,   -- LEGIO-7KQ2: how friends find each other; the user id never leaves the server
  name_at      INTEGER NOT NULL        -- last username change (30-day cooldown)
);

CREATE TABLE friend_requests (
  from_id  TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  to_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  at       INTEGER NOT NULL,
  PRIMARY KEY (from_id, to_id)
);
CREATE INDEX friend_requests_to ON friend_requests (to_id);

CREATE TABLE friendships (
  a   TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,   -- a < b
  b   TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  at  INTEGER NOT NULL,
  PRIMARY KEY (a, b)
);
CREATE INDEX friendships_b ON friendships (b);

CREATE TABLE blocks (
  blocker  TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  blocked  TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  at       INTEGER NOT NULL,
  PRIMARY KEY (blocker, blocked)
);
CREATE INDEX blocks_blocked ON blocks (blocked);

-- Read by the Command Center (wrangler d1 execute); no automatic action.
CREATE TABLE reports (
  id        INTEGER PRIMARY KEY AUTOINCREMENT,
  reporter  TEXT NOT NULL,
  reported  TEXT NOT NULL,
  reason    TEXT NOT NULL,
  note      TEXT,
  at        INTEGER NOT NULL
);

CREATE TABLE invites (
  id       TEXT PRIMARY KEY,
  from_id  TEXT NOT NULL,
  to_id    TEXT NOT NULL,
  room     TEXT NOT NULL,
  at       INTEGER NOT NULL,
  status   TEXT NOT NULL            -- pending, accepted, declined
);
CREATE INDEX invites_from ON invites (from_id, at);

-- Self-reported by the app: the increase in saved XP / solved puzzles between two cloud saves.
CREATE TABLE weekly (
  user_id  TEXT NOT NULL,
  week     TEXT NOT NULL,           -- Monday of the week, UTC, YYYY-MM-DD
  xp       INTEGER NOT NULL DEFAULT 0,
  puzzles  INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, week)
);

-- Written by the room when a game between two signed-in players ends.
CREATE TABLE online_results (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  room       TEXT NOT NULL,
  week       TEXT NOT NULL,
  winner_id  TEXT,                  -- NULL for a draw or when the account was deleted
  loser_id   TEXT,
  draw       INTEGER NOT NULL,
  reason     TEXT NOT NULL,
  at         INTEGER NOT NULL
);
CREATE INDEX online_results_week ON online_results (week, winner_id);
