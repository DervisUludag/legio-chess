-- Player avatars (CC / Derviş, 28 Dec 2026): the portrait friends see next to the name. Set by the server from the
-- cloud save only when the chosen avatar is unlocked by the saved progress (worker/src/titles.ts); NULL = the
-- default (Tiro, Recruit).
ALTER TABLE profiles ADD COLUMN avatar TEXT;
