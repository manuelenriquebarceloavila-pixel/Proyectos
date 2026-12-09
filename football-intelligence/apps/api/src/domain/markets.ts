export interface OddsMarketAssessment {
  rawImpliedProbabilities: number[];
  fairProbabilities: number[];
  overround: number;
}

export function removeOverround(decimalOdds: number[]): OddsMarketAssessment {
  if (decimalOdds.length < 2 || decimalOdds.some((odd) => !Number.isFinite(odd) || odd <= 1)) {
    throw new Error("At least two valid decimal odds greater than 1 are required");
  }
  const raw = decimalOdds.map((odd) => 1 / odd);
  const total = raw.reduce((sum, probability) => sum + probability, 0);
  return {
    rawImpliedProbabilities: raw,
    fairProbabilities: raw.map((probability) => probability / total),
    overround: total - 1
  };
}

export interface StakeSizing {
  fullKellyFraction: number;
  appliedFraction: number;
  suggestedStake: number;
  bankrollExposurePct: number;
}

export function fractionalKellyStake(
  bankroll: number,
  probability: number,
  decimalOdds: number,
  fraction = 0.25,
  maxBankrollPct = 1
): StakeSizing {
  if (!Number.isFinite(bankroll) || bankroll < 0 ||
      !Number.isFinite(probability) || probability <= 0 || probability >= 1 ||
      !Number.isFinite(decimalOdds) || decimalOdds <= 1 ||
      !Number.isFinite(fraction) || fraction <= 0 || fraction > 1 ||
      !Number.isFinite(maxBankrollPct) || maxBankrollPct <= 0 || maxBankrollPct > 5) {
    throw new Error("Invalid bankroll, probability, odds or risk parameters");
  }
  const b = decimalOdds - 1;
  const fullKelly = (b * probability - (1 - probability)) / b;
  const appliedFraction = Math.max(0, Math.min(fullKelly * fraction, maxBankrollPct / 100));
  const suggestedStake = bankroll * appliedFraction;
  return {
    fullKellyFraction: fullKelly,
    appliedFraction,
    suggestedStake,
    bankrollExposurePct: appliedFraction * 100
  };
}
