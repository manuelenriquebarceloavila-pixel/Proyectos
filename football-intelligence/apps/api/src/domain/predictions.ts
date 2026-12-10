export interface GoalExpectation {
  home: number;
  away: number;
}

export interface MatchProbabilities {
  homeWin: number;
  draw: number;
  awayWin: number;
  over05: number;
  over15: number;
  over25: number;
  over35: number;
  bothTeamsToScore: number;
  mostLikelyScore: { home: number; away: number };
}

export function poissonProbability(goals: number, lambda: number): number {
  if (!Number.isInteger(goals) || goals < 0 || !Number.isFinite(lambda) || lambda < 0) {
    throw new Error("Poisson inputs must be non-negative finite values");
  }
  if (lambda === 0) return goals === 0 ? 1 : 0;
  let factorial = 1;
  for (let i = 2; i <= goals; i++) factorial *= i;
  return Math.exp(-lambda) * Math.pow(lambda, goals) / factorial;
}

export function predictFromPoisson(expectation: GoalExpectation, maxGoals = 10): MatchProbabilities {
  const { home, away } = expectation;
  if (![home, away].every((v) => Number.isFinite(v) && v >= 0)) {
    throw new Error("Goal expectations must be non-negative finite values");
  }
  if (!Number.isInteger(maxGoals) || maxGoals < 5 || maxGoals > 20) {
    throw new Error("maxGoals must be an integer between 5 and 20");
  }

  const homeP = Array.from({ length: maxGoals + 1 }, (_, g) => poissonProbability(g, home));
  const awayP = Array.from({ length: maxGoals + 1 }, (_, g) => poissonProbability(g, away));
  let homeWin = 0, draw = 0, awayWin = 0, over05 = 0, over15 = 0, over25 = 0, over35 = 0, btts = 0;
  let best = { home: 0, away: 0, probability: -1 };

  for (let h = 0; h <= maxGoals; h++) {
    for (let a = 0; a <= maxGoals; a++) {
      const p = homeP[h] * awayP[a];
      if (h > a) homeWin += p;
      else if (h === a) draw += p;
      else awayWin += p;
      const total = h + a;
      if (total > 0) over05 += p;
      if (total > 1) over15 += p;
      if (total > 2) over25 += p;
      if (total > 3) over35 += p;
      if (h > 0 && a > 0) btts += p;
      if (p > best.probability) best = { home: h, away: a, probability: p };
    }
  }
  const total = homeWin + draw + awayWin;
  return {
    homeWin: homeWin / total, draw: draw / total, awayWin: awayWin / total,
    over05: over05 / total, over15: over15 / total, over25: over25 / total, over35: over35 / total,
    bothTeamsToScore: btts / total,
    mostLikelyScore: { home: best.home, away: best.away }
  };
}
