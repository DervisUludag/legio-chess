-- Daily rematch (CC / Derviş, 28 Dec 2026): an invite made from an ended Daily game keeps the link to it and the
-- colours swapped (the inviter's colour in the new game).
ALTER TABLE daily_invites ADD COLUMN rematch_of TEXT;
ALTER TABLE daily_invites ADD COLUMN from_colour TEXT;
