-- The sender sees a decline (CC / Derviş, 28 Dec 2026): a declined friend request or Daily invite stays for the sender
-- as "Declined" for 7 days (then the cron deletes it); a Daily decline can be dismissed. Only the name and what was
-- declined are shown.
ALTER TABLE friend_requests ADD COLUMN status TEXT NOT NULL DEFAULT 'pending';
ALTER TABLE friend_requests ADD COLUMN declined_at INTEGER;
ALTER TABLE daily_invites ADD COLUMN declined_at INTEGER;
ALTER TABLE daily_invites ADD COLUMN dismissed INTEGER NOT NULL DEFAULT 0;
