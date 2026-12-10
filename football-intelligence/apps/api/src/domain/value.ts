export interface ValueAssessment {
  probability: number;
  decimalOdds: number;
  expectedValue: number;
  impliedProbability: number;
  edge: number;
  isPositiveEv: boolean;
}

export function assessValue(probability: number, decimalOdds: number): ValueAssessment {
  if (!Number.isFinite(probability) || probability < 0 || probability > 1) {
    throw new Error("Probability must be between 0 and 1");
  }
  if (!Number.isFinite(decimalOdds) || decimalOdds <= 1) {
    throw new Error("Decimal odds must be greater than 1");
  }
  const impliedProbability = 1 / decimalOdds;
  const expectedValue = probability * decimalOdds - 1;
  return {
    probability,
    decimalOdds,
    expectedValue,
    impliedProbability,
    edge: probability - impliedProbability,
    isPositiveEv: expectedValue > 0
  };
}
