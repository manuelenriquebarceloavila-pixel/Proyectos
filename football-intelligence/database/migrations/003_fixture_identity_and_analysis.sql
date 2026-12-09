CREATE UNIQUE INDEX IF NOT EXISTS uq_teams_normalized_name ON teams (LOWER(BTRIM(name)));
CREATE UNIQUE INDEX IF NOT EXISTS uq_competitions_normalized_name ON competitions (LOWER(BTRIM(name)));
CREATE UNIQUE INDEX IF NOT EXISTS uq_venues_normalized_name ON venues (LOWER(BTRIM(name))) WHERE name IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uq_fixtures_identity_with_kickoff
  ON fixtures (home_team_id, away_team_id, kickoff_at)
  WHERE kickoff_at IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_provider_entities_internal
  ON provider_entities(entity_type, internal_id);
CREATE INDEX IF NOT EXISTS idx_provider_entities_lookup
  ON provider_entities(provider_id, entity_type, external_id);

CREATE TABLE IF NOT EXISTS team_elo_ratings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id UUID NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  competition_id UUID REFERENCES competitions(id) ON DELETE SET NULL,
  rating NUMERIC(9,3) NOT NULL DEFAULT 1500,
  as_of TIMESTAMPTZ NOT NULL,
  source_fixture_id UUID REFERENCES fixtures(id) ON DELETE SET NULL,
  UNIQUE(team_id, competition_id, as_of)
);
CREATE INDEX IF NOT EXISTS idx_team_elo_latest ON team_elo_ratings(team_id, as_of DESC);

CREATE TABLE IF NOT EXISTS model_evaluations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  fixture_id UUID NOT NULL REFERENCES fixtures(id) ON DELETE CASCADE,
  model_name TEXT NOT NULL,
  model_version TEXT NOT NULL,
  evaluated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  predicted_probabilities JSONB NOT NULL,
  actual_outcome TEXT NOT NULL CHECK (actual_outcome IN ('HOME','DRAW','AWAY')),
  brier_score NUMERIC(10,8) NOT NULL CHECK (brier_score >= 0),
  log_loss NUMERIC(10,8) NOT NULL CHECK (log_loss >= 0),
  UNIQUE(fixture_id, model_name, model_version)
);
CREATE INDEX IF NOT EXISTS idx_model_evaluations_model ON model_evaluations(model_name, evaluated_at DESC);
