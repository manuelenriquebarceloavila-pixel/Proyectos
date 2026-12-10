ALTER TABLE fixture_events
  ADD COLUMN IF NOT EXISTS source_provider_id UUID REFERENCES providers(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS external_event_id TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS uq_fixture_events_provider_external
  ON fixture_events(source_provider_id,external_event_id)
  WHERE source_provider_id IS NOT NULL AND external_event_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_fixture_events_type_minute ON fixture_events(event_type,elapsed_minute);
