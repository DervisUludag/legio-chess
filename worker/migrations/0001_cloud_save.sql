-- Cloud save for signed-in users (docs/AUTH_PLAN.md). Sign-in is optional.
CREATE TABLE users (
  id          TEXT PRIMARY KEY,
  created_at  INTEGER NOT NULL
);
CREATE TABLE logins (
  provider    TEXT NOT NULL,          -- 'firebase'
  subject     TEXT NOT NULL,          -- Firebase uid
  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  PRIMARY KEY (provider, subject)
);
CREATE TABLE progress (
  user_id     TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  data        TEXT NOT NULL,          -- progress JSON (xp, xpLog, lamps, stitches, puzzles), at most 32 KB
  version     INTEGER NOT NULL,
  updated_at  INTEGER NOT NULL
);
