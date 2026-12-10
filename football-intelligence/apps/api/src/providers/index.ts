import type { FootballProvider } from "../domain/fixture";
import { ApiFootballProvider } from "./api-football";
import { FootballDataProvider } from "./football-data";
import { TheSportsDbProvider } from "./thesportsdb";
import { OpenLigaDbProvider } from "./openligadb";

export function configuredProviders(): FootballProvider[] {
  const providers: FootballProvider[] = [new OpenLigaDbProvider()];
  if (process.env.API_FOOTBALL_KEY?.trim()) providers.push(new ApiFootballProvider());
  if (process.env.FOOTBALL_DATA_TOKEN?.trim()) providers.push(new FootballDataProvider());
  if (process.env.THESPORTSDB_API_KEY?.trim()) providers.push(new TheSportsDbProvider());
  return providers;
}
