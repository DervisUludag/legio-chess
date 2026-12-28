-- Titles next to names (Derviş, 28 Dec 2026): the Aquilifer mark (all 50 stops of Signifer's March: the Eagles boss
-- stitch) and the Roman rank from the saved XP. Shown to friends, and on the global board only to players who opted
-- in. The server sets both from the saved progress (src/titles.ts); a flag the save doesn't back is refused.
ALTER TABLE profiles ADD COLUMN aquilifer INTEGER NOT NULL DEFAULT 0;
ALTER TABLE profiles ADD COLUMN rank_name TEXT;

-- backfill from the progress already saved (the same rules as titles.ts)
UPDATE profiles SET
  aquilifer = COALESCE((SELECT CASE WHEN json_valid(data) AND json_type(data, '$.stitches.eagles') = 'array'
                                     AND json_array_length(data, '$.stitches.eagles') > 0 THEN 1 ELSE 0 END
                        FROM progress WHERE progress.user_id = profiles.user_id), 0),
  rank_name = (SELECT CASE WHEN NOT json_valid(data) THEN 'Tiro'
                           WHEN CAST(json_extract(data, '$.xp') AS INTEGER) >= 13000 THEN 'Legatus'
                           WHEN CAST(json_extract(data, '$.xp') AS INTEGER) >= 8500 THEN 'Tribunus'
                           WHEN CAST(json_extract(data, '$.xp') AS INTEGER) >= 5500 THEN 'Primus Pilus'
                           WHEN CAST(json_extract(data, '$.xp') AS INTEGER) >= 3500 THEN 'Centurio'
                           WHEN CAST(json_extract(data, '$.xp') AS INTEGER) >= 2200 THEN 'Signifer'
                           WHEN CAST(json_extract(data, '$.xp') AS INTEGER) >= 1300 THEN 'Optio'
                           WHEN CAST(json_extract(data, '$.xp') AS INTEGER) >= 700 THEN 'Tesserarius'
                           WHEN CAST(json_extract(data, '$.xp') AS INTEGER) >= 300 THEN 'Immunis'
                           WHEN CAST(json_extract(data, '$.xp') AS INTEGER) >= 100 THEN 'Miles'
                           ELSE 'Tiro' END
               FROM progress WHERE progress.user_id = profiles.user_id);
