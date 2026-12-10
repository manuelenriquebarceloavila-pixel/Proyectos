-- Efficient lookups for recent player form by team and fixture.
CREATE INDEX IF NOT EXISTS idx_player_match_stats_team_fixture
  ON player_match_statistics(team_id, fixture_id);
CREATE INDEX IF NOT EXISTS idx_player_match_stats_player_fixture
  ON player_match_statistics(player_id, fixture_id);
