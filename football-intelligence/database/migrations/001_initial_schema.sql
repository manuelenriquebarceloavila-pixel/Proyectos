CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS providers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE CHECK (code IN ('api-football', 'football-data', 'thesportsdb')),
  name TEXT NOT NULL,
  enabled BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS competitions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  country TEXT,
  competition_type TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS teams (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  short_name TEXT,
  country TEXT,
  crest_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS players (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  date_of_birth DATE,
  nationality TEXT,
  position TEXT,
  photo_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS venues (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  city TEXT,
  country TEXT,
  capacity INTEGER CHECK (capacity IS NULL OR capacity >= 0)
);

CREATE TABLE IF NOT EXISTS provider_entities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_id UUID NOT NULL REFERENCES providers(id) ON DELETE CASCADE,
  entity_type TEXT NOT NULL CHECK (entity_type IN ('competition', 'team', 'player', 'fixture', 'venue')),
  external_id TEXT NOT NULL,
  internal_id UUID NOT NULL,
  raw_payload JSONB,
  synced_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (provider_id, entity_type, external_id)
);

CREATE TABLE IF NOT EXISTS seasons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  competition_id UUID NOT NULL REFERENCES competitions(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  start_date DATE,
  end_date DATE,
  UNIQUE (competition_id, name)
);

CREATE TABLE IF NOT EXISTS fixtures (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  competition_id UUID REFERENCES competitions(id),
  season_id UUID REFERENCES seasons(id),
  home_team_id UUID NOT NULL REFERENCES teams(id),
  away_team_id UUID NOT NULL REFERENCES teams(id),
  venue_id UUID REFERENCES venues(id),
  kickoff_at TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'UNKNOWN',
  home_score SMALLINT CHECK (home_score IS NULL OR home_score >= 0),
  away_score SMALLINT CHECK (away_score IS NULL OR away_score >= 0),
  referee TEXT,
  round TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (home_team_id <> away_team_id)
);

CREATE INDEX IF NOT EXISTS idx_fixtures_kickoff ON fixtures(kickoff_at);
CREATE INDEX IF NOT EXISTS idx_fixtures_status_kickoff ON fixtures(status, kickoff_at);
CREATE INDEX IF NOT EXISTS idx_fixtures_competition_kickoff ON fixtures(competition_id, kickoff_at);

CREATE TABLE IF NOT EXISTS fixture_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  fixture_id UUID NOT NULL REFERENCES fixtures(id) ON DELETE CASCADE,
  team_id UUID REFERENCES teams(id),
  player_id UUID REFERENCES players(id),
  related_player_id UUID REFERENCES players(id),
  event_type TEXT NOT NULL,
  detail TEXT,
  elapsed_minute SMALLINT CHECK (elapsed_minute IS NULL OR elapsed_minute BETWEEN 0 AND 150),
  extra_minute SMALLINT CHECK (extra_minute IS NULL OR extra_minute >= 0),
  occurred_at TIMESTAMPTZ,
  provider_payload JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_fixture_events_fixture ON fixture_events(fixture_id, elapsed_minute);

CREATE TABLE IF NOT EXISTS team_match_statistics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  fixture_id UUID NOT NULL REFERENCES fixtures(id) ON DELETE CASCADE,
  team_id UUID NOT NULL REFERENCES teams(id),
  possession NUMERIC(5,2) CHECK (possession IS NULL OR possession BETWEEN 0 AND 100),
  shots INTEGER CHECK (shots IS NULL OR shots >= 0),
  shots_on_target INTEGER CHECK (shots_on_target IS NULL OR shots_on_target >= 0),
  corners INTEGER CHECK (corners IS NULL OR corners >= 0),
  fouls INTEGER CHECK (fouls IS NULL OR fouls >= 0),
  yellow_cards INTEGER CHECK (yellow_cards IS NULL OR yellow_cards >= 0),
  red_cards INTEGER CHECK (red_cards IS NULL OR red_cards >= 0),
  xg NUMERIC(6,3) CHECK (xg IS NULL OR xg >= 0),
  xga NUMERIC(6,3) CHECK (xga IS NULL OR xga >= 0),
  raw_statistics JSONB,
  UNIQUE (fixture_id, team_id)
);

CREATE TABLE IF NOT EXISTS player_match_statistics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  fixture_id UUID NOT NULL REFERENCES fixtures(id) ON DELETE CASCADE,
  player_id UUID NOT NULL REFERENCES players(id),
  team_id UUID REFERENCES teams(id),
  minutes_played SMALLINT CHECK (minutes_played IS NULL OR minutes_played BETWEEN 0 AND 150),
  goals SMALLINT NOT NULL DEFAULT 0 CHECK (goals >= 0),
  assists SMALLINT NOT NULL DEFAULT 0 CHECK (assists >= 0),
  shots SMALLINT CHECK (shots IS NULL OR shots >= 0),
  shots_on_target SMALLINT CHECK (shots_on_target IS NULL OR shots_on_target >= 0),
  yellow_cards SMALLINT NOT NULL DEFAULT 0 CHECK (yellow_cards >= 0),
  red_cards SMALLINT NOT NULL DEFAULT 0 CHECK (red_cards >= 0),
  UNIQUE (fixture_id, player_id)
);

CREATE TABLE IF NOT EXISTS odds_snapshots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  fixture_id UUID NOT NULL REFERENCES fixtures(id) ON DELETE CASCADE,
  bookmaker TEXT NOT NULL,
  market TEXT NOT NULL,
  selection TEXT NOT NULL,
  decimal_odds NUMERIC(10,4) NOT NULL CHECK (decimal_odds > 1),
  captured_at TIMESTAMPTZ NOT NULL,
  source_payload JSONB
);
CREATE INDEX IF NOT EXISTS idx_odds_fixture_captured ON odds_snapshots(fixture_id, captured_at DESC);

CREATE TABLE IF NOT EXISTS model_predictions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  fixture_id UUID NOT NULL REFERENCES fixtures(id) ON DELETE CASCADE,
  model_name TEXT NOT NULL,
  model_version TEXT NOT NULL,
  generated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  probabilities JSONB NOT NULL,
  expected_goals JSONB,
  explanation JSONB,
  evaluation JSONB
);
CREATE INDEX IF NOT EXISTS idx_predictions_fixture_generated ON model_predictions(fixture_id, generated_at DESC);

CREATE TABLE IF NOT EXISTS provider_sync_runs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_id UUID REFERENCES providers(id),
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  finished_at TIMESTAMPTZ,
  status TEXT NOT NULL CHECK (status IN ('running', 'success', 'partial', 'failed')),
  records_read INTEGER NOT NULL DEFAULT 0 CHECK (records_read >= 0),
  records_written INTEGER NOT NULL DEFAULT 0 CHECK (records_written >= 0),
  error_message TEXT
);

INSERT INTO providers (code, name) VALUES
  ('api-football', 'API-Football'),
  ('football-data', 'Football-Data.org'),
  ('thesportsdb', 'TheSportsDB')
ON CONFLICT (code) DO NOTHING;
