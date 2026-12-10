export interface EloMatch {
  homeRating: number;
  awayRating: number;
  homeGoals: number;
  awayGoals: number;
  kFactor?: number;
}

export function expectedScore(rating: number, opponentRating: number): number {
  if (![rating, opponentRating].every(Number.isFinite)) throw new Error("Elo ratings must be finite");
  return 1 / (1 + Math.pow(10, (opponentRating - rating) / 400));
}

export function updateElo(match: EloMatch): { home: number; away: number } {
  const { homeRating, awayRating, homeGoals, awayGoals, kFactor = 20 } = match;
  if (![homeRating, awayRating, homeGoals, awayGoals, kFactor].every(Number.isFinite) ||
      homeGoals < 0 || awayGoals < 0 || kFactor <= 0) {
    throw new Error("Invalid Elo match values");
  }
  const actualHome = homeGoals > awayGoals ? 1 : homeGoals === awayGoals ? 0.5 : 0;
  const expectedHome = expectedScore(homeRating, awayRating);
  const marginMultiplier = homeGoals === awayGoals ? 1 : Math.log(Math.abs(homeGoals - awayGoals) + 1);
  const delta = kFactor * marginMultiplier * (actualHome - expectedHome);
  return { home: homeRating + delta, away: awayRating - delta };
}
