import { Router } from "express";
import { databasePool } from "../infrastructure/database";

export const portfolioRouter = Router();

function db() {
  if (!databasePool) throw new Error("DATABASE_NOT_CONFIGURED");
  return databasePool;
}

portfolioRouter.get("/settings", async (_req, res) => {
  try {
    const result = await db().query(
      "SELECT currency, bankroll, risk_per_bet_pct, max_daily_exposure_pct FROM personal_settings WHERE id = 1"
    );
    res.json(result.rows[0] ?? { currency: "COP", bankroll: "0", risk_per_bet_pct: "1", max_daily_exposure_pct: "5" });
  } catch {
    res.status(503).json({ error: "PORTFOLIO_UNAVAILABLE" });
  }
});

portfolioRouter.put("/settings", async (req, res) => {
  const { currency = "COP", bankroll, riskPerBetPct = 1, maxDailyExposurePct = 5 } = req.body ?? {};
  if (!["COP", "USD", "EUR", "MXN", "ARS", "CLP", "PEN"].includes(currency) ||
      !Number.isFinite(Number(bankroll)) || Number(bankroll) < 0 ||
      !Number.isFinite(Number(riskPerBetPct)) || Number(riskPerBetPct) <= 0 || Number(riskPerBetPct) > 5 ||
      !Number.isFinite(Number(maxDailyExposurePct)) || Number(maxDailyExposurePct) <= 0 || Number(maxDailyExposurePct) > 20) {
    res.status(400).json({ error: "INVALID_SETTINGS" });
    return;
  }
  try {
    const result = await db().query(
      `INSERT INTO personal_settings (id, currency, bankroll, risk_per_bet_pct, max_daily_exposure_pct)
       VALUES (1, $1, $2, $3, $4)
       ON CONFLICT (id) DO UPDATE SET currency=EXCLUDED.currency, bankroll=EXCLUDED.bankroll,
       risk_per_bet_pct=EXCLUDED.risk_per_bet_pct, max_daily_exposure_pct=EXCLUDED.max_daily_exposure_pct,
       updated_at=NOW()
       RETURNING currency, bankroll, risk_per_bet_pct, max_daily_exposure_pct`,
      [currency, bankroll, riskPerBetPct, maxDailyExposurePct]
    );
    res.json(result.rows[0]);
  } catch {
    res.status(503).json({ error: "PORTFOLIO_UNAVAILABLE" });
  }
});

portfolioRouter.get("/bets", async (_req, res) => {
  try {
    const result = await db().query(
      `SELECT id, fixture_label, market, selection, bookmaker, decimal_odds, stake,
       model_probability, status, placed_at, settled_at, notes
       FROM personal_bets ORDER BY placed_at DESC LIMIT 200`
    );
    res.json({ bets: result.rows });
  } catch {
    res.status(503).json({ error: "BET_HISTORY_UNAVAILABLE" });
  }
});

portfolioRouter.post("/bets", async (req, res) => {
  const { fixtureLabel, market, selection, bookmaker = null, decimalOdds, stake, modelProbability = null, notes = null } = req.body ?? {};
  if (![fixtureLabel, market, selection].every((v) => typeof v === "string" && v.trim().length > 0 && v.length <= 160) ||
      !Number.isFinite(Number(decimalOdds)) || Number(decimalOdds) <= 1 ||
      !Number.isFinite(Number(stake)) || Number(stake) <= 0 ||
      (modelProbability !== null && (!Number.isFinite(Number(modelProbability)) || Number(modelProbability) < 0 || Number(modelProbability) > 1))) {
    res.status(400).json({ error: "INVALID_BET" });
    return;
  }
  try {
    const result = await db().query(
      `INSERT INTO personal_bets (fixture_label, market, selection, bookmaker, decimal_odds, stake, model_probability, notes)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
       RETURNING id, fixture_label, market, selection, bookmaker, decimal_odds, stake, model_probability, status, placed_at, notes`,
      [fixtureLabel.trim(), market.trim(), selection.trim(), typeof bookmaker === "string" ? bookmaker.slice(0,100) : null,
       decimalOdds, stake, modelProbability, typeof notes === "string" ? notes.slice(0,1000) : null]
    );
    res.status(201).json(result.rows[0]);
  } catch {
    res.status(503).json({ error: "BET_COULD_NOT_BE_SAVED" });
  }
});

portfolioRouter.patch("/bets/:id/settle", async (req, res) => {
  const { status } = req.body ?? {};
  if (!["won", "lost", "void"].includes(status)) {
    res.status(400).json({ error: "INVALID_SETTLEMENT" });
    return;
  }
  try {
    const result = await db().query(
      `UPDATE personal_bets SET status=$1, settled_at=NOW() WHERE id=$2 AND status='pending'
       RETURNING id, status, settled_at`, [status, req.params.id]
    );
    if (!result.rowCount) {
      res.status(404).json({ error: "PENDING_BET_NOT_FOUND" });
      return;
    }
    res.json(result.rows[0]);
  } catch {
    res.status(503).json({ error: "BET_COULD_NOT_BE_SETTLED" });
  }
});
