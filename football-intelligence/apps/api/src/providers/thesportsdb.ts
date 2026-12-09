import type { FootballProvider, FixtureQuery, NormalizedFixture } from "../domain/fixture";
import { requestJson, requiredEnv } from "./http";

interface SportsDbResponse {
  events?: Array<{
    idEvent?: string;
    strEvent?: string;
    strLeague?: string;
    idLeague?: string;
    idHomeTeam?: string;
    idAwayTeam?: string;
    dateEvent?: string;
    strTime?: string;
    strStatus?: string;
    intHomeScore?: string | null;
    intAwayScore?: string | null;
    strHomeTeam?: string;
    strAwayTeam?: string;
    strVenue?: string | null;
  }> | null;
}

function score(value?: string | null): number | null {
  if (value == null || value === "") return null;
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed >= 0 ? parsed : null;
}

export class TheSportsDbProvider implements FootballProvider {
  readonly name = "thesportsdb" as const;

  async getFixtures(query: FixtureQuery): Promise<NormalizedFixture[]> {
    // The day endpoint is used per day; callers should keep ranges short to respect provider limits.
    const days = enumerateDays(query.dateFrom, query.dateTo);
    const key = requiredEnv("THESPORTSDB_API_KEY", this.name);
    const results = await Promise.all(days.map(async (day) => {
      const url = new URL(`https://www.thesportsdb.com/api/v1/json/${encodeURIComponent(key)}/eventsday.php`);
      url.searchParams.set("d", day);
      url.searchParams.set("s", "Soccer");
      return requestJson<SportsDbResponse>(this.name, url, {});
    }));
    return results.flatMap((payload) => (payload.events ?? []).flatMap((item) => {
      if (!item.idEvent || !item.strHomeTeam || !item.strAwayTeam) return [];
      const kickoff = item.dateEvent && item.strTime
        ? new Date(`${item.dateEvent}T${item.strTime}Z`).toISOString()
        : item.dateEvent ?? null;
      const statusText = (item.strStatus ?? "").toLowerCase();
      const status: NormalizedFixture["status"] = statusText.includes("finished") ? "FINISHED"
        : statusText.includes("live") ? "LIVE"
        : statusText.includes("postponed") ? "POSTPONED"
        : kickoff ? "SCHEDULED" : "UNKNOWN";
      return [{
        provider: this.name,
        providerFixtureId: item.idEvent,
        providerHomeTeamId: item.idHomeTeam ?? null,
        providerAwayTeamId: item.idAwayTeam ?? null,
        providerCompetitionId: item.idLeague ?? null,
        competitionName: item.strLeague ?? null,
        season: null,
        homeTeam: item.strHomeTeam,
        awayTeam: item.strAwayTeam,
        kickoffAt: kickoff,
        status,
        homeScore: score(item.intHomeScore),
        awayScore: score(item.intAwayScore),
        venue: item.strVenue ?? null,
        raw: item
      }];
    }));
  }
}

function enumerateDays(from: string, to: string): string[] {
  const start = new Date(`${from}T00:00:00.000Z`);
  const end = new Date(`${to}T00:00:00.000Z`);
  if (!Number.isFinite(start.getTime()) || !Number.isFinite(end.getTime()) || start > end) {
    throw new Error("Invalid fixture date range");
  }
  const days: string[] = [];
  for (const current = new Date(start); current <= end; current.setUTCDate(current.getUTCDate() + 1)) {
    days.push(current.toISOString().slice(0, 10));
    if (days.length > 7) throw new Error("TheSportsDB date range is limited to 7 days per request");
  }
  return days;
}
