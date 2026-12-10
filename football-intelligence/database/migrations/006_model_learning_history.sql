-- Durable model-learning history. Training artifacts are versioned and never overwrite prior versions.
CREATE TABLE IF NOT EXISTS model_training_runs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  model_name TEXT NOT NULL,
  model_version TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('running','success','rejected','failed')),
  scope TEXT NOT NULL DEFAULT 'global',
  competition_id UUID REFERENCES competitions(id) ON DELETE SET NULL,
  training_from TIMESTAMPTZ,
  training_to TIMESTAMPTZ NOT NULL,
  sample_size INTEGER NOT NULL DEFAULT 0 CHECK (sample_size >= 0),
  validation_size INTEGER NOT NULL DEFAULT 0 CHECK (validation_size >= 0),
  metrics JSONB NOT NULL DEFAULT '{}'::jsonb,
  parameters JSONB NOT NULL DEFAULT '{}'::jsonb,
  notes TEXT,
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  finished_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_model_training_runs_latest
  ON model_training_runs(model_name, scope, started_at DESC);

CREATE TABLE IF NOT EXISTS model_calibration_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  model_name TEXT NOT NULL,
  model_version TEXT NOT NULL,
  scope TEXT NOT NULL DEFAULT 'global',
  competition_id UUID REFERENCES competitions(id) ON DELETE CASCADE,
  parameters JSONB NOT NULL,
  metrics JSONB NOT NULL DEFAULT '{}'::jsonb,
  sample_size INTEGER NOT NULL CHECK (sample_size >= 0),
  training_run_id UUID NOT NULL REFERENCES model_training_runs(id) ON DELETE RESTRICT,
  active BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_model_calibration_active
  ON model_calibration_profiles(model_name, scope, competition_id, created_at DESC)
  WHERE active = TRUE;

-- Preserve the exact pre-match forecast and attach a result only after the fixture is final.
ALTER TABLE model_predictions
  ADD COLUMN IF NOT EXISTS evaluated_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS actual_outcome TEXT
    CHECK (actual_outcome IS NULL OR actual_outcome IN ('HOME','DRAW','AWAY')),
  ADD COLUMN IF NOT EXISTS brier_score NUMERIC(10,8)
    CHECK (brier_score IS NULL OR brier_score >= 0),
  ADD COLUMN IF NOT EXISTS log_loss NUMERIC(10,8)
    CHECK (log_loss IS NULL OR log_loss >= 0);
CREATE INDEX IF NOT EXISTS idx_model_predictions_training
  ON model_predictions(model_name, model_version, generated_at)
  WHERE actual_outcome IS NOT NULL;
