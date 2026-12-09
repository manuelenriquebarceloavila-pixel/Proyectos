import type { PoolClient } from "pg";
import type { NormalizedFixture } from "../domain/fixture";
import { databasePool } from "./database";

export interface PersistResult { inserted: number; updated: number; skipped: number }

async function getOrCreateEntity(client: PoolClient, table: "teams" | "competitions" | "venues", name: string): Promise<string> {
  const clean = name.trim();
  const result = await client.query<{ id: string }>(
    `INSERT INTO ${table} (name) VALUES ($1)
     ON CONFLICT (LOWER(BTRIM(name))) DO UPDATE SET name=EXCLUDED.name
     RETURNING id`,
    [clean]
  );
  return result.rows[0].id;
}

async function mapProviderEntity(client:PoolClient,provider:string,type:"team"|"competition",externalId:string|null|undefined,internalId:string|null):Promise<void>{
 if(!externalId||!internalId)return;
 await client.query(`INSERT INTO provider_entities(provider_id,entity_type,external_id,internal_id,synced_at)
  VALUES($1,$2,$3,$4,NOW()) ON CONFLICT(provider_id,entity_type,external_id)
  DO UPDATE SET internal_id=EXCLUDED.internal_id,synced_at=NOW()`,[provider,type,externalId,internalId]);
}

async function providerId(client: PoolClient, code: string): Promise<string> {
  const result = await client.query<{ id: string }>("SELECT id FROM providers WHERE code=$1 AND enabled=TRUE", [code]);
  if (!result.rowCount) throw new Error(`Provider not registered: ${code}`);
  return result.rows[0].id;
}

export async function persistFixtures(fixtures: NormalizedFixture[]): Promise<PersistResult> {
  if (!databasePool) throw new Error("DATABASE_NOT_CONFIGURED");
  const client = await databasePool.connect();
  const summary: PersistResult = { inserted: 0, updated: 0, skipped: 0 };
  try {
    await client.query("BEGIN");
    for (const fixture of fixtures) {
      if (!fixture.homeTeam?.trim() || !fixture.awayTeam?.trim() || fixture.homeTeam.trim().toLowerCase() === fixture.awayTeam.trim().toLowerCase()) {
        summary.skipped++;
        continue;
      }
      const provider = await providerId(client, fixture.provider);
      const mapped = await client.query<{ internal_id: string }>(
        "SELECT internal_id FROM provider_entities WHERE provider_id=$1 AND entity_type='fixture' AND external_id=$2",
        [provider, fixture.providerFixtureId]
      );
      const homeId = await getOrCreateEntity(client, "teams", fixture.homeTeam);
      const awayId = await getOrCreateEntity(client, "teams", fixture.awayTeam);
      const competitionId = fixture.competitionName ? await getOrCreateEntity(client, "competitions", fixture.competitionName) : null;
      const venueId = fixture.venue ? await getOrCreateEntity(client, "venues", fixture.venue) : null;
      await mapProviderEntity(client,provider,"team",fixture.providerHomeTeamId,homeId);
      await mapProviderEntity(client,provider,"team",fixture.providerAwayTeamId,awayId);
      await mapProviderEntity(client,provider,"competition",fixture.providerCompetitionId,competitionId);
      const kickoff = fixture.kickoffAt && Number.isFinite(Date.parse(fixture.kickoffAt)) ? new Date(fixture.kickoffAt).toISOString() : null;
      let fixtureId = mapped.rows[0]?.internal_id;
      let existed = Boolean(fixtureId);
      if (!fixtureId && kickoff) {
        const existing = await client.query<{ id: string }>(
          `SELECT id FROM fixtures WHERE home_team_id=$1 AND away_team_id=$2 AND kickoff_at=$3
           ORDER BY created_at LIMIT 1`,
          [homeId, awayId, kickoff]
        );
        fixtureId = existing.rows[0]?.id;
        existed = Boolean(fixtureId);
      }
      if (fixtureId) {
        await client.query(
          `UPDATE fixtures SET competition_id=COALESCE($2,competition_id), home_team_id=$3, away_team_id=$4,
           venue_id=COALESCE($5,venue_id), kickoff_at=COALESCE($6,kickoff_at),
           status=CASE
             WHEN fixtures.status='FINISHED' AND $7<>'FINISHED' THEN fixtures.status
             WHEN fixtures.status='CANCELLED' AND $7 NOT IN ('CANCELLED','FINISHED') THEN fixtures.status
             ELSE $7 END,
           home_score=CASE WHEN $7='FINISHED' THEN COALESCE($8,fixtures.home_score) ELSE fixtures.home_score END,
           away_score=CASE WHEN $7='FINISHED' THEN COALESCE($9,fixtures.away_score) ELSE fixtures.away_score END,
           updated_at=NOW()
           WHERE id=$1`,
          [fixtureId, competitionId, homeId, awayId, venueId, kickoff, fixture.status, fixture.homeScore, fixture.awayScore]
        );
      } else {
        const inserted = await client.query<{ id: string }>(
          `INSERT INTO fixtures (competition_id,home_team_id,away_team_id,venue_id,kickoff_at,status,home_score,away_score)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id`,
          [competitionId, homeId, awayId, venueId, kickoff, fixture.status, fixture.homeScore, fixture.awayScore]
        );
        fixtureId = inserted.rows[0].id;
      }
      await client.query(
        `INSERT INTO provider_entities (provider_id,entity_type,external_id,internal_id,raw_payload,synced_at)
         VALUES ($1,'fixture',$2,$3,$4::jsonb,NOW())
         ON CONFLICT (provider_id,entity_type,external_id)
         DO UPDATE SET internal_id=EXCLUDED.internal_id,raw_payload=EXCLUDED.raw_payload,synced_at=NOW()`,
        [provider, fixture.providerFixtureId, fixtureId, JSON.stringify(fixture.raw ?? {})]
      );
      if (fixture.goals?.length) {
        let previousHome = 0;
        let previousAway = 0;
        for (let index = 0; index < fixture.goals.length; index++) {
          const goal = fixture.goals[index];
          const rawGoal = goal.raw as {scoreTeam1?:number;scoreTeam2?:number};
          const nextHome = Number.isInteger(rawGoal?.scoreTeam1) ? Number(rawGoal.scoreTeam1) : previousHome;
          const nextAway = Number.isInteger(rawGoal?.scoreTeam2) ? Number(rawGoal.scoreTeam2) : previousAway;
          const scoringTeamId = nextHome > previousHome ? homeId : nextAway > previousAway ? awayId : null;
          previousHome = nextHome;
          previousAway = nextAway;
          let playerId: string | null = null;
          if (goal.playerName?.trim()) {
            const mappedPlayer = goal.providerPlayerId
              ? await client.query<{internal_id:string}>("SELECT internal_id FROM provider_entities WHERE provider_id=$1 AND entity_type='player' AND external_id=$2",[provider,goal.providerPlayerId])
              : { rows: [] as Array<{internal_id:string}> };
            playerId = mappedPlayer.rows[0]?.internal_id ?? null;
            if (!playerId) {
              const created = await client.query<{id:string}>("INSERT INTO players(name) VALUES($1) RETURNING id",[goal.playerName.trim()]);
              playerId = created.rows[0].id;
              if (goal.providerPlayerId) {
                await client.query(
                  "INSERT INTO provider_entities(provider_id,entity_type,external_id,internal_id,synced_at) VALUES($1,'player',$2,$3,NOW()) ON CONFLICT(provider_id,entity_type,external_id) DO UPDATE SET internal_id=EXCLUDED.internal_id,synced_at=NOW()",
                  [provider,goal.providerPlayerId,playerId]
                );
              }
            }
          }
          const externalEventId = goal.providerGoalId ?? `${fixture.providerFixtureId}:goal:${index}`;
          await client.query(
            `INSERT INTO fixture_events(fixture_id,team_id,player_id,event_type,detail,elapsed_minute,provider_payload,source_provider_id,external_event_id)
             VALUES($1,$2,$3,$4,$5,$6,$7::jsonb,$8,$9)
             ON CONFLICT(source_provider_id,external_event_id) DO NOTHING`,
            [fixtureId,scoringTeamId,playerId,goal.isOwnGoal?"OWN_GOAL":"GOAL",goal.isPenalty?"Penalty":goal.isOwnGoal?"Own goal":null,goal.minute!=null&&goal.minute>=0&&goal.minute<=150?goal.minute:null,JSON.stringify(goal.raw??{}),provider,externalEventId]
          );
        }
      }
      if (existed) summary.updated++; else summary.inserted++;
    }
    await client.query("COMMIT");
    return summary;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function findRecentTeamMatches(teamId: string, limit: number, before: string | null = null) {
  if (!databasePool) throw new Error("DATABASE_NOT_CONFIGURED");
  const result = await databasePool.query(
    `SELECT f.id, f.kickoff_at, f.status, f.home_score, f.away_score,
      ht.id AS home_team_id, ht.name AS home_team, at.id AS away_team_id, at.name AS away_team,
      c.name AS competition,
      CASE WHEN f.home_team_id=$1 THEN f.home_score ELSE f.away_score END AS team_goals,
      CASE WHEN f.home_team_id=$1 THEN f.away_score ELSE f.home_score END AS opponent_goals,
      CASE WHEN (f.home_team_id=$1 AND f.home_score>f.away_score) OR (f.away_team_id=$1 AND f.away_score>f.home_score) THEN 'W'
           WHEN f.home_score=f.away_score THEN 'D' ELSE 'L' END AS outcome,
      CASE WHEN f.home_team_id=$1 THEN TRUE ELSE FALSE END AS was_home
     FROM fixtures f JOIN teams ht ON ht.id=f.home_team_id JOIN teams at ON at.id=f.away_team_id
     LEFT JOIN competitions c ON c.id=f.competition_id
     WHERE (f.home_team_id=$1 OR f.away_team_id=$1) AND f.status='FINISHED'
       AND f.home_score IS NOT NULL AND f.away_score IS NOT NULL
       AND ($3::timestamptz IS NULL OR f.kickoff_at < $3::timestamptz)
     ORDER BY f.kickoff_at DESC NULLS LAST LIMIT $2`,
    [teamId, limit, before]
  );
  return result.rows;
}
