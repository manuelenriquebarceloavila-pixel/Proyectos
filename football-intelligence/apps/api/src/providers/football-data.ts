import type { FootballProvider, FixtureQuery, NormalizedFixture } from "../domain/fixture";
import { requestJson, requiredEnv } from "./http";

interface FootballDataResponse {
  matches?: Array<{
    id: number;
    utcDate?: string;
    status?: string;
    competition?: { id?: number; name?: string; code?: string };
    season?: { startDate?: string };
    homeTeam?: { id?: number; name?: string };
    awayTeam?: { id?: number; name?: string };
    score?: { fullTime?: { home?: number | null; away?: number | null } };
    venue?: string | null;
  }>;
}

function mapStatus(value?: string): NormalizedFixture["status"] {
  if (["IN_PLAY", "PAUSED", "LIVE"].includes(value ?? "")) return "LIVE";
  if (["FINISHED", "AWARDED"].includes(value ?? "")) return "FINISHED";
  if (value === "POSTPONED") return "POSTPONED";
  if (value === "CANCELLED") return "CANCELLED";
  if (["SCHEDULED", "TIMED"].includes(value ?? "")) return "SCHEDULED";
  return "UNKNOWN";
}

export class FootballDataProvider implements FootballProvider {
  readonly name = "football-data" as const;

  async getFixtures(query: FixtureQuery): Promise<NormalizedFixture[]> {
    const url = new URL("https://api.football-data.org/v4/matches");
    url.searchParams.set("dateFrom", query.dateFrom);
    url.searchParams.set("dateTo", query.dateTo);
    if (query.competitionId) url.searchParams.set("competitions", query.competitionId);
    const payload = await requestJson<FootballDataResponse>(
      this.name, url, { "X-Auth-Token": requiredEnv("FOOTBALL_DATA_TOKEN", this.name) }
    );
    return (payload.matches ?? []).flatMap((item) => {
      const home = item.homeTeam?.name;
      const away = item.awayTeam?.name;
      if (item.id == null || !home || !away) return [];
      return [{
        provider: this.name,
        providerFixtureId: String(item.id),
        providerHomeTeamId: item.homeTeam?.id == null ? null : String(item.homeTeam.id),
        providerAwayTeamId: item.awayTeam?.id == null ? null : String(item.awayTeam.id),
        providerCompetitionId: item.competition?.id == null ? null : String(item.competition.id),
        competitionName: item.competition?.name ?? null,
        season: item.season?.startDate?.slice(0, 4) ?? null,
        homeTeam: home,
        awayTeam: away,
        kickoffAt: item.utcDate ?? null,
        status: mapStatus(item.status),
        homeScore: item.score?.fullTime?.home ?? null,
        awayScore: item.score?.fullTime?.away ?? null,
        venue: item.venue ?? null,
        raw: item
      }];
    });
  }
}
