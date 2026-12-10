import { Router } from "express";
import { databasePool } from "../infrastructure/database";
import { requestJson, requiredEnv } from "../providers/http";

export const playersRouter = Router();

type ApiPlayerRow = {
  team?: { id?: number; name?: string };
  players?: Array<{
    player?: { id?: number; name?: string; photo?: string | null };
    statistics?: Array<{
      games?: { minutes?: number | null; position?: string | null; rating?: string | null };
      shots?: { total?: number | null; on?: number | null };
      goals?: { total?: number | null; assists?: number | null };
    }>;
  }>;
};

function validDate(value: unknown): value is string {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)
    && !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
}

async function fetchFixturePlayers(fixtureExternalId: string): Promise<ApiPlayerRow[]> {
  const url = new URL("https://v3.football.api-sports.io/fixtures/players");
  url.searchParams.set("fixture", fixtureExternalId);
  const payload = await requestJson<{ response?: ApiPlayerRow[] }>(
    "api-football", url, { "x-apisports-key": requiredEnv("API_FOOTBALL_KEY", "api-football") }
  );
  return payload.response ?? [];
}

// Pull verified player match statistics for completed API-Football fixtures.
// A seven-day cap keeps provider usage predictable; the UI can sync successive periods.
playersRouter.post("/sync", async (req, res) => {
  const { dateFrom, dateTo = dateFrom } = req.body ?? {};
  if (!validDate(dateFrom) || !validDate(dateTo) || dateFrom > dateTo) {
    res.status(400).json({ error: "INVALID_DATE_RANGE" }); return;
  }
  const days = (Date.parse(dateTo) - Date.parse(dateFrom)) / 86400000 + 1;
  if (days > 7) { res.status(400).json({ error: "MAXIMUM_PLAYER_SYNC_RANGE_7_DAYS" }); return; }
  if (!databasePool) { res.status(503).json({ error: "DATABASE_NOT_CONFIGURED" }); return; }
  if (!process.env.API_FOOTBALL_KEY?.trim()) {
    res.status(503).json({ error: "API_FOOTBALL_NOT_CONFIGURED", message: "Configura API_FOOTBALL_KEY para importar estadísticas individuales verificadas." }); return;
  }

  try {
    const fixtures = await databasePool.query<{ id: string; external_id: string }>(
      `SELECT f.id, pe.external_id
       FROM fixtures f
       JOIN provider_entities pe ON pe.internal_id=f.id AND pe.entity_type='fixture'
       JOIN providers pr ON pr.id=pe.provider_id AND pr.code='api-football' AND pr.enabled=TRUE
       WHERE f.status='FINISHED' AND f.kickoff_at >= $1::date
         AND f.kickoff_at < ($2::date + INTERVAL '1 day')
       ORDER BY f.kickoff_at DESC LIMIT 35`,
      [dateFrom, dateTo]
    );
    let fixturesProcessed = 0, playerRows = 0, statsSaved = 0, fixturesWithoutStats = 0;
    for (const fixture of fixtures.rows) {
      const groups = await fetchFixturePlayers(fixture.external_id);
      if (!groups.length) { fixturesWithoutStats++; continue; }
      fixturesProcessed++;
      for (const group of groups) {
        for (const entry of group.players ?? []) {
          const player = entry.player;
          const stat = entry.statistics?.[0];
          if (!player?.id || !player.name || !stat) continue;
          const mapped = await databasePool.query<{ internal_id: string }>(
            "SELECT internal_id FROM provider_entities pe JOIN providers pr ON pr.id=pe.provider_id WHERE pr.code='api-football' AND pe.entity_type='player' AND pe.external_id=$1",
            [String(player.id)]
          );
          let playerId = mapped.rows[0]?.internal_id;
          if (!playerId) {
            const inserted = await databasePool.query<{ id: string }>(
              `INSERT INTO players(name,position,photo_url) VALUES($1,$2,$3) RETURNING id`,
              [player.name, stat.games?.position ?? null, player.photo ?? null]
            );
            playerId = inserted.rows[0].id;
            await databasePool.query(
              `INSERT INTO provider_entities(provider_id,entity_type,external_id,internal_id,synced_at)
               SELECT id,'player',$1,$2,NOW() FROM providers WHERE code='api-football'
               ON CONFLICT(provider_id,entity_type,external_id) DO UPDATE SET internal_id=EXCLUDED.internal_id,synced_at=NOW()`,
              [String(player.id), playerId]
            );
          } else {
            await databasePool.query(
              "UPDATE players SET position=COALESCE($2,position),photo_url=COALESCE($3,photo_url),updated_at=NOW() WHERE id=$1",
              [playerId, stat.games?.position ?? null, player.photo ?? null]
            );
          }
          const teamMap = group.team?.id == null ? null : await databasePool.query<{ internal_id: string }>(
            `SELECT pe.internal_id FROM provider_entities pe JOIN providers pr ON pr.id=pe.provider_id
             WHERE pr.code='api-football' AND pe.entity_type='team' AND pe.external_id=$1 LIMIT 1`,
            [String(group.team.id)]
          );
          const teamId = teamMap?.rows[0]?.internal_id ?? null;
          const minutes = Number(stat.games?.minutes ?? 0);
          const goals = Number(stat.goals?.total ?? 0);
          const assists = Number(stat.goals?.assists ?? 0);
          const shots = stat.shots?.total == null ? null : Number(stat.shots.total);
          const shotsOn = stat.shots?.on == null ? null : Number(stat.shots.on);
          await databasePool.query(
            `INSERT INTO player_match_statistics(fixture_id,player_id,team_id,minutes_played,goals,assists,shots,shots_on_target)
             VALUES($1,$2,$3,$4,$5,$6,$7,$8)
             ON CONFLICT(fixture_id,player_id) DO UPDATE SET team_id=COALESCE(EXCLUDED.team_id,player_match_statistics.team_id),
               minutes_played=EXCLUDED.minutes_played,goals=EXCLUDED.goals,assists=EXCLUDED.assists,
               shots=EXCLUDED.shots,shots_on_target=EXCLUDED.shots_on_target`,
            [fixture.id, playerId, teamId, minutes > 0 ? Math.min(150, minutes) : null, goals, assists, shots, shotsOn]
          );
          playerRows++; statsSaved++;
        }
      }
    }
    res.json({ period: { dateFrom, dateTo }, fixturesFound: fixtures.rowCount ?? fixtures.rows.length,
      fixturesProcessed, fixturesWithoutStats, playerRows, statsSaved,
      source: "API-Football", note: "Solo se guardan estadísticas devueltas por el proveedor; los datos ausentes permanecen vacíos." });
  } catch (error) {
    res.status(502).json({ error: "PLAYER_STATS_SYNC_FAILED", message: error instanceof Error ? error.message.slice(0, 240) : "Provider unavailable" });
  }
});

// Rank the strongest verified attacking options for each side of a selected fixture.
playersRouter.get("/fixtures/:id/shooters", async (req, res) => {
  if (!databasePool) { res.status(503).json({ error: "DATABASE_NOT_CONFIGURED" }); return; }
  const limit = Math.min(3, Math.max(1, Number(req.query.limit ?? 3)));
  try {
    const fixtureResult = await databasePool.query(
      `SELECT f.id,f.kickoff_at,ht.id AS home_id,ht.name AS home_team,at.id AS away_id,at.name AS away_team
       FROM fixtures f JOIN teams ht ON ht.id=f.home_team_id JOIN teams at ON at.id=f.away_team_id WHERE f.id=$1`,
      [req.params.id]
    );
    if (!fixtureResult.rowCount) { res.status(404).json({ error: "FIXTURE_NOT_FOUND" }); return; }
    const fixture = fixtureResult.rows[0];
    const getCandidates = async (teamId: string) => {
      const result = await databasePool!.query(
        `WITH recent AS (
           SELECT f.id FROM fixtures f
           WHERE (f.home_team_id=$1 OR f.away_team_id=$1) AND f.status='FINISHED'
             AND f.kickoff_at < COALESCE($2::timestamptz,NOW())
           ORDER BY f.kickoff_at DESC LIMIT 10
         )
         SELECT p.id,p.name,p.position,p.photo_url,
           COUNT(DISTINCT pms.fixture_id)::int AS appearances,
           COALESCE(SUM(pms.minutes_played),0)::int AS minutes,
           COALESCE(SUM(pms.goals),0)::int AS goals,
           COALESCE(SUM(pms.assists),0)::int AS assists,
           COALESCE(SUM(pms.shots),0)::int AS shots,
           COALESCE(SUM(pms.shots_on_target),0)::int AS shots_on_target
         FROM player_match_statistics pms
         JOIN recent r ON r.id=pms.fixture_id
         JOIN players p ON p.id=pms.player_id
         WHERE pms.team_id=$1
         GROUP BY p.id,p.name,p.position,p.photo_url
         HAVING SUM(COALESCE(pms.minutes_played,0)) >= 45
         ORDER BY SUM(pms.shots_on_target) DESC NULLS LAST, SUM(pms.goals) DESC LIMIT 30`,
        [teamId, fixture.kickoff_at]
      );
      const ranked = result.rows.map((p: any) => {
        const minutes = Math.max(1, Number(p.minutes));
        const appearances = Number(p.appearances);
        const shots90 = Number(p.shots) * 90 / minutes;
        const onTarget90 = Number(p.shots_on_target) * 90 / minutes;
        const goals90 = Number(p.goals) * 90 / minutes;
        const position = String(p.position ?? "").toLowerCase();
        const forward = /forward|attacker|striker|wing|offensive|delanter|extremo|atacante/.test(position);
        const attackingIndex = Math.min(100, Math.round(
          Math.min(35, onTarget90 * 18) + Math.min(20, shots90 * 7)
          + Math.min(25, goals90 * 45) + Math.min(10, appearances * 1.5)
          + (forward ? 10 : 0)
        ));
        return { ...p, appearances, minutes, goals: Number(p.goals), assists: Number(p.assists),
          shots: Number(p.shots), shotsOnTarget: Number(p.shots_on_target),
          shotsPer90: Number(shots90.toFixed(2)), shotsOnTargetPer90: Number(onTarget90.toFixed(2)),
          goalsPer90: Number(goals90.toFixed(2)), forward, attackingIndex };
      }).sort((a: any,b: any) => b.attackingIndex-a.attackingIndex || b.shotsOnTarget-a.shotsOnTarget);
      return ranked.slice(0, limit);
    };
    const [home, away] = await Promise.all([getCandidates(fixture.home_id), getCandidates(fixture.away_id)]);
    res.json({ fixture: { id: fixture.id, kickoffAt: fixture.kickoff_at, homeTeam: fixture.home_team, awayTeam: fixture.away_team },
      window: 10, home, away, ready: home.length > 0 || away.length > 0,
      missing: { home: home.length === 0, away: away.length === 0 },
      methodology: "Índice de priorización (no es una probabilidad): combina remates a puerta, remates, goles por 90 minutos, apariciones y prioridad moderada a delanteros/extremos. Muestra de hasta 10 partidos finalizados previos al encuentro.",
      source: "Estadísticas individuales API-Football almacenadas en la base de datos." });
  } catch {
    res.status(503).json({ error: "SHOOTER_ANALYSIS_UNAVAILABLE" });
  }
});
