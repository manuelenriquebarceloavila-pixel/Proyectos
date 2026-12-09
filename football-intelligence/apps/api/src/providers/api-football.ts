import type { FootballProvider, FixtureQuery, NormalizedFixture } from "../domain/fixture";
import { requestJson, requiredEnv } from "./http";

interface ApiFootballResponse {
  response?: Array<{
    fixture?: { id?: number; date?: string; status?: { short?: string }; venue?: { name?: string | null } };
    league?: { id?: number; name?: string; season?: number };
    teams?: { home?: { id?: number; name?: string }; away?: { id?: number; name?: string } };
    goals?: { home?: number | null; away?: number | null };
  }>;
}

function statusFromApi(value?: string): NormalizedFixture["status"] {
  if (["1H", "HT", "2H", "ET", "P", "LIVE"].includes(value ?? "")) return "LIVE";
  if (["FT", "AET", "PEN"].includes(value ?? "")) return "FINISHED";
  if (value === "PST") return "POSTPONED";
  if (value === "CANC" || value === "ABD") return "CANCELLED";
  if (["NS", "TBD"].includes(value ?? "")) return "SCHEDULED";
  return "UNKNOWN";
}

export class ApiFootballProvider implements FootballProvider {
  readonly name = "api-football" as const;
  private readonly baseUrl = "https://v3.football.api-sports.io";

  async getFixtures(query: FixtureQuery): Promise<NormalizedFixture[]> {
    const url = new URL("/fixtures", this.baseUrl);
    if (query.dateFrom !== query.dateTo) {
      url.searchParams.set("from", query.dateFrom);
      url.searchParams.set("to", query.dateTo);
    } else {
      url.searchParams.set("date", query.dateFrom);
    }
    if (query.competitionId) url.searchParams.set("league", query.competitionId);
    const payload = await requestJson<ApiFootballResponse>(
      this.name, url, { "x-apisports-key": requiredEnv("API_FOOTBALL_KEY", this.name) }
    );
    return (payload.response ?? []).flatMap((item) => {
      const id = item.fixture?.id;
      const home = item.teams?.home?.name;
      const away = item.teams?.away?.name;
      if (id == null || !home || !away) return [];
      return [{
        provider: this.name,
        providerFixtureId: String(id),
        providerHomeTeamId: item.teams?.home?.id == null ? null : String(item.teams.home.id),
        providerAwayTeamId: item.teams?.away?.id == null ? null : String(item.teams.away.id),
        providerCompetitionId: item.league?.id == null ? null : String(item.league.id),
        competitionName: item.league?.name ?? null,
        season: item.league?.season == null ? null : String(item.league.season),
        homeTeam: home,
        awayTeam: away,
        kickoffAt: item.fixture?.date ?? null,
        status: statusFromApi(item.fixture?.status?.short),
        homeScore: item.goals?.home ?? null,
        awayScore: item.goals?.away ?? null,
        venue: item.fixture?.venue?.name ?? null,
        raw: item
      }];
    });
  }
}
