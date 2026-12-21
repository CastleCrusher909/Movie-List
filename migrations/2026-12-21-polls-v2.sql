-- Run once on a database made before 2026-12-21 evening (already applied to the live and local databases).
-- Polls: the host sets how many movies everyone ranks. Suggestions: remember the TMDB match.
ALTER TABLE polls ADD COLUMN rank_count INTEGER;
ALTER TABLE suggestions ADD COLUMN tmdb INTEGER;
ALTER TABLE suggestions ADD COLUMN year TEXT;
ALTER TABLE suggestions ADD COLUMN poster TEXT;
