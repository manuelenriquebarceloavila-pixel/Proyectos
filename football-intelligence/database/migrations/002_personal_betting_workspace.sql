CREATE TABLE IF NOT EXISTS personal_settings (
  id SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  currency CHAR(3) NOT NULL DEFAULT 'COP',
  bankroll NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (bankroll >= 0),
  risk_per_bet_pct NUMERIC(5,2) NOT NULL DEFAULT 1 CHECK (risk_per_bet_pct > 0 AND risk_per_bet_pct <= 5),
  max_daily_exposure_pct NUMERIC(5,2) NOT NULL DEFAULT 5 CHECK (max_daily_exposure_pct > 0 AND max_daily_exposure_pct <= 20),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
INSERT INTO personal_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS personal_bets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  fixture_label TEXT NOT NULL,
  market TEXT NOT NULL,
  selection TEXT NOT NULL,
  bookmaker TEXT,
  decimal_odds NUMERIC(10,4) NOT NULL CHECK (decimal_odds > 1),
  stake NUMERIC(14,2) NOT NULL CHECK (stake > 0),
  model_probability NUMERIC(7,6) CHECK (model_probability IS NULL OR model_probability BETWEEN 0 AND 1),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','won','lost','void')),
  placed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  settled_at TIMESTAMPTZ,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_personal_bets_placed_at ON personal_bets(placed_at DESC);
CREATE INDEX IF NOT EXISTS idx_personal_bets_status ON personal_bets(status);
