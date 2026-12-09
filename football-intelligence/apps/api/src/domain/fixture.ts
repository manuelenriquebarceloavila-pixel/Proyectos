export type FixtureStatus = "SCHEDULED" | "LIVE" | "FINISHED" | "POSTPONED" | "CANCELLED" | "UNKNOWN";

export interface NormalizedGoalEvent {
  providerGoalId: string | null;
  providerPlayerId: string | null;
  playerName: string | null;
  minute: number | null;
  isPenalty: boolean;
  isOwnGoal: boolean;
  raw: unknown;
}

export interface NormalizedFixture {
  provider: "api-football" | "football-data" | "thesportsdb" | "openligadb";
  providerFixtureId: string;
  providerHomeTeamId?: string | null;
  providerAwayTeamId?: string | null;
  providerCompetitionId?: string | null;
  competitionName: string | null;
  season: string | null;
  homeTeam: string;
  awayTeam: string;
  kickoffAt: string | null;
  status: FixtureStatus;
  homeScore: number | null;
  awayScore: number | null;
  venue: string | null;
  goals?: NormalizedGoalEvent[];
  raw: unknown;
}

export interface FixtureQuery {
  dateFrom: string;
  dateTo: string;
  competitionId?: string;
}

export interface FootballProvider {
  readonly name: NormalizedFixture["provider"];
  getFixtures(query: FixtureQuery): Promise<NormalizedFixture[]>;
}
