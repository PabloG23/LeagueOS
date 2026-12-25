-- Flyway migration V27: Add source match tracking and per-tournament matchday suspension to player_tournament_suspensions
ALTER TABLE player_tournament_suspensions
    ADD COLUMN IF NOT EXISTS source_match_id UUID REFERENCES matches(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS suspended_until_matchday INT;

CREATE INDEX IF NOT EXISTS idx_pts_source_match ON player_tournament_suspensions(source_match_id);
CREATE INDEX IF NOT EXISTS idx_pts_season_banned ON player_tournament_suspensions(season_id, is_tournament_banned);
