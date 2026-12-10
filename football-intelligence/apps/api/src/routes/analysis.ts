import { Router } from "express";
import { predictFromPoisson } from "../domain/predictions";
import { calculateEloHistory } from "../domain/elo-history";
import { databasePool } from "../infrastructure/database";
import { findRecentTeamMatches } from "../infrastructure/fixture-repository";

export const analysisRouter = Router();

function summarize(matches: Array<{team_goals:number;opponent_goals:number;outcome:string;was_home:boolean}>) {
  const count=matches.length;
  if (!count) return {sample:0,wins:0,draws:0,losses:0,goalsFor:0,goalsAgainst:0,pointsPerGame:null,form:"",homeMatches:0,awayMatches:0};
  const wins=matches.filter(m=>m.outcome==="W").length;
  const draws=matches.filter(m=>m.outcome==="D").length;
  const losses=count-wins-draws;
  const goalsFor=matches.reduce((s,m)=>s+Number(m.team_goals),0);
  const goalsAgainst=matches.reduce((s,m)=>s+Number(m.opponent_goals),0);
  return {sample:count,wins,draws,losses,goalsFor,goalsAgainst,goalsForPerGame:goalsFor/count,goalsAgainstPerGame:goalsAgainst/count,pointsPerGame:(wins*3+draws)/count,form:matches.map(m=>m.outcome).join(""),homeMatches:matches.filter(m=>m.was_home).length,awayMatches:matches.filter(m=>!m.was_home).length};
}

analysisRouter.get("/fixtures",async(req,res)=>{
 if(!databasePool){res.status(503).json({error:"DATABASE_NOT_CONFIGURED"});return;}
 const date=typeof req.query.date==="string"?req.query.date:"";
 if(!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(date)||Number.isNaN(Date.parse(date))){res.status(400).json({error:"INVALID_DATE"});return;}
 try{
  const result=await databasePool.query(
   `SELECT f.id,f.kickoff_at,f.status,f.home_score,f.away_score,ht.name AS home_team,at.name AS away_team,c.name AS competition
    FROM fixtures f JOIN teams ht ON ht.id=f.home_team_id JOIN teams at ON at.id=f.away_team_id
    LEFT JOIN competitions c ON c.id=f.competition_id
    WHERE (f.kickoff_at AT TIME ZONE $2)::date=$1::date
    ORDER BY f.kickoff_at ASC`,
   [date,process.env.APP_TIMEZONE??"America/Bogota"]
  );
  res.json({date,fixtures:result.rows});
 }catch{res.status(503).json({error:"FIXTURE_LIST_UNAVAILABLE"});}
});

analysisRouter.get("/teams", async (req,res)=>{
  if(!databasePool){res.status(503).json({error:"DATABASE_NOT_CONFIGURED"});return;}
  const query=typeof req.query.q==="string"?req.query.q.trim():"";
  if(query.length<2){res.status(400).json({error:"QUERY_TOO_SHORT"});return;}
  try{const result=await databasePool.query("SELECT id,name FROM teams WHERE name ILIKE $1 ORDER BY name LIMIT 20",[`%${query}%`]);res.json({teams:result.rows});}
  catch{res.status(503).json({error:"TEAM_SEARCH_UNAVAILABLE"});}
});

analysisRouter.get("/teams/:id/form", async (req,res)=>{
  const windowSize=Number(req.query.window??10);
  if(![5,10,20].includes(windowSize)){res.status(400).json({error:"WINDOW_MUST_BE_5_10_OR_20"});return;}
  try{const matches=await findRecentTeamMatches(req.params.id,windowSize);if(!matches.length){res.status(404).json({error:"NO_FINISHED_MATCHES"});return;}
  res.json({teamId:req.params.id,window:windowSize,summary:summarize(matches),matches});}
  catch{res.status(503).json({error:"TEAM_FORM_UNAVAILABLE"});}
});

analysisRouter.get("/fixtures/:id/prediction",async(req,res)=>{
 if(!databasePool){res.status(503).json({error:"DATABASE_NOT_CONFIGURED"});return;}
 const windowSize=Number(req.query.window??10);
 if(![5,10,20].includes(windowSize)){res.status(400).json({error:"WINDOW_MUST_BE_5_10_OR_20"});return;}
 try{
  const fixtureResult=await databasePool.query(
   `SELECT f.id,f.kickoff_at,f.status,f.home_team_id,f.away_team_id,ht.name AS home_team,at.name AS away_team,c.name AS competition
    FROM fixtures f JOIN teams ht ON ht.id=f.home_team_id JOIN teams at ON at.id=f.away_team_id
    LEFT JOIN competitions c ON c.id=f.competition_id WHERE f.id=$1`,[req.params.id]);
  if(!fixtureResult.rowCount){res.status(404).json({error:"FIXTURE_NOT_FOUND"});return;}
  const fixture=fixtureResult.rows[0];
  const [homeMatches,awayMatches]=await Promise.all([findRecentTeamMatches(fixture.home_team_id,windowSize,fixture.kickoff_at??new Date().toISOString()),findRecentTeamMatches(fixture.away_team_id,windowSize,fixture.kickoff_at??new Date().toISOString())]);
  if(homeMatches.length<5||awayMatches.length<5){res.status(200).json({fixture,ready:false,reason:"INSUFFICIENT_HISTORY",minimumMatches:5,homeSample:homeMatches.length,awaySample:awayMatches.length});return;}
  const homeHome=homeMatches.filter((m:any)=>m.was_home),awayAway=awayMatches.filter((m:any)=>!m.was_home);
  const homeScored=homeMatches.reduce((s:number,m:any)=>s+Number(m.team_goals),0)/homeMatches.length;
  const homeConceded=homeMatches.reduce((s:number,m:any)=>s+Number(m.opponent_goals),0)/homeMatches.length;
  const awayScored=awayMatches.reduce((s:number,m:any)=>s+Number(m.team_goals),0)/awayMatches.length;
  const awayConceded=awayMatches.reduce((s:number,m:any)=>s+Number(m.opponent_goals),0)/awayMatches.length;
  const homeVenueAttack=homeHome.length?homeHome.reduce((s:number,m:any)=>s+Number(m.team_goals),0)/homeHome.length:homeScored;
  const awayVenueAttack=awayAway.length?awayAway.reduce((s:number,m:any)=>s+Number(m.team_goals),0)/awayAway.length:awayScored;
  const expectedHome=Math.max(.15,Math.min(4,(homeVenueAttack+awayConceded)/2));
  const expectedAway=Math.max(.15,Math.min(4,(awayVenueAttack+homeConceded)/2));
  const prediction=predictFromPoisson({home:expectedHome,away:expectedAway});
  const cutoff=fixture.kickoff_at?new Date(fixture.kickoff_at).toISOString():new Date().toISOString();
  const eloMatches=await databasePool.query<{homeTeamId:string;awayTeamId:string;homeScore:number;awayScore:number}>(
   `SELECT home_team_id AS "homeTeamId",away_team_id AS "awayTeamId",home_score AS "homeScore",away_score AS "awayScore" FROM fixtures
    WHERE status='FINISHED' AND home_score IS NOT NULL AND away_score IS NOT NULL AND kickoff_at<$1
    ORDER BY kickoff_at ASC LIMIT 10000`,[cutoff]);
  const elo=calculateEloHistory(eloMatches.rows,fixture.home_team_id,fixture.away_team_id);
  res.json({fixture,ready:true,model:"poisson-form-baseline-v1",window:windowSize,expectedGoals:{home:Number(expectedHome.toFixed(3)),away:Number(expectedAway.toFixed(3))},probabilities:{homeWin:prediction.homeWin,draw:prediction.draw,awayWin:prediction.awayWin,over25:prediction.over25,btts:prediction.bothTeamsToScore,mostLikelyScore:prediction.mostLikelyScore},samples:{home:homeMatches.length,away:awayMatches.length,homeAtHome:homeHome.length,awayAway:awayAway.length},elo:{homeRating:Number((elo.ratings.get(fixture.home_team_id)??1500).toFixed(1)),awayRating:Number((elo.ratings.get(fixture.away_team_id)??1500).toFixed(1)),homeExpectedScore:elo.homeExpectedScore,matchesProcessed:elo.matchesProcessed,homeAdvantage:60},form:{home:summarize(homeMatches),away:summarize(awayMatches)},methodology:{description:"Estimación Poisson simple basada en promedios de goles recientes; no es xG y no ajusta por fuerza de rivales, competición, alineaciones ni lesiones.",calibrated:false},warning:"Probabilidades experimentales sin calibración histórica. No constituyen garantía ni recomendación automática de apuesta."});
 }catch{res.status(503).json({error:"PREDICTION_UNAVAILABLE"});}
});

analysisRouter.get("/players/top-scorers",async(req,res)=>{
 if(!databasePool){res.status(503).json({error:"DATABASE_NOT_CONFIGURED"});return;}
 const from=typeof req.query.from==="string"?req.query.from:"";
 const to=typeof req.query.to==="string"?req.query.to:"";
 const limit=Math.min(50,Math.max(1,Number(req.query.limit??20)));
 const valid=(v:string)=>/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(v)&&!Number.isNaN(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
 if(!valid(from)||!valid(to)||from>to){res.status(400).json({error:"INVALID_DATE_RANGE"});return;}
 try{
  const result=await databasePool.query(
   `SELECT p.id,p.name,t.name AS team,COUNT(*)::int AS goals,
     COUNT(*) FILTER(WHERE fe.detail='Penalty')::int AS penalties
    FROM fixture_events fe JOIN players p ON p.id=fe.player_id
    LEFT JOIN teams t ON t.id=fe.team_id JOIN fixtures f ON f.id=fe.fixture_id
    WHERE fe.event_type='GOAL' AND f.kickoff_at >= $1::date AND f.kickoff_at < ($2::date + INTERVAL '1 day')
    GROUP BY p.id,p.name,t.name ORDER BY goals DESC,p.name LIMIT $3`,
   [from,to,limit]
  );
  res.json({period:{from,to},scorers:result.rows,sourceCoverage:"Only providers supplying goal events are included; OpenLigaDB coverage is competition-dependent."});
 }catch{res.status(503).json({error:"TOP_SCORERS_UNAVAILABLE"});}
});


// Ranked model candidates for upcoming fixtures. These are probability signals,
// not value bets: an odds feed is required before claiming positive expected value.
analysisRouter.get("/suggestions",async(req,res)=>{
 if(!databasePool){res.status(503).json({error:"DATABASE_NOT_CONFIGURED"});return;}
 const days=Math.min(14,Math.max(1,Number(req.query.days??7)));
 const windowSize=Number(req.query.window??10);
 if(![5,10,20].includes(windowSize)){res.status(400).json({error:"WINDOW_MUST_BE_5_10_OR_20"});return;}
 try{
  const fixtures=await databasePool.query(
   `SELECT f.id,f.kickoff_at,ht.name AS home_team,at.name AS away_team,
      f.home_team_id,f.away_team_id,c.name AS competition
    FROM fixtures f
    JOIN teams ht ON ht.id=f.home_team_id
    JOIN teams at ON at.id=f.away_team_id
    LEFT JOIN competitions c ON c.id=f.competition_id
    WHERE f.status IN ('SCHEDULED','TIMED','UNKNOWN')
      AND f.kickoff_at > NOW()
      AND f.kickoff_at <= NOW()+($1::text || ' days')::interval
    ORDER BY f.kickoff_at ASC LIMIT 150`,[days]);
  const suggestions:any[]=[];
  let insufficientHistory=0;
  for(const fixture of fixtures.rows){
   const [homeMatches,awayMatches]=await Promise.all([
    findRecentTeamMatches(fixture.home_team_id,windowSize,fixture.kickoff_at),
    findRecentTeamMatches(fixture.away_team_id,windowSize,fixture.kickoff_at)
   ]);
   if(homeMatches.length<5||awayMatches.length<5){insufficientHistory++;continue;}
   const homeHome=homeMatches.filter((m:any)=>m.was_home);
   const awayAway=awayMatches.filter((m:any)=>!m.was_home);
   const avg=(rows:any[],field:string)=>rows.reduce((s:number,m:any)=>s+Number(m[field]),0)/rows.length;
   const homeScored=avg(homeMatches,"team_goals"),homeConceded=avg(homeMatches,"opponent_goals");
   const awayScored=avg(awayMatches,"team_goals"),awayConceded=avg(awayMatches,"opponent_goals");
   const expectedHome=Math.max(.15,Math.min(4,((homeHome.length?avg(homeHome,"team_goals"):homeScored)+awayConceded)/2));
   const expectedAway=Math.max(.15,Math.min(4,((awayAway.length?avg(awayAway,"team_goals"):awayScored)+homeConceded)/2));
   const model=predictFromPoisson({home:expectedHome,away:expectedAway});
   const markets=[
    {market:"1X2",selection:"Victoria local",probability:model.homeWin},
    {market:"1X2",selection:"Empate",probability:model.draw},
    {market:"1X2",selection:"Victoria visitante",probability:model.awayWin},
    {market:"Goles",selection:"Más de 2.5",probability:model.over25},
    {market:"Ambos anotan",selection:"Sí",probability:model.bothTeamsToScore}
   ];
   const best=markets.sort((a,b)=>b.probability-a.probability)[0];
   suggestions.push({
    fixtureId:fixture.id,kickoffAt:fixture.kickoff_at,competition:fixture.competition,
    homeTeam:fixture.home_team,awayTeam:fixture.away_team,
    recommendation:best,expectedGoals:{home:Number(expectedHome.toFixed(2)),away:Number(expectedAway.toFixed(2))},
    probabilities:{homeWin:model.homeWin,draw:model.draw,awayWin:model.awayWin,over25:model.over25,btts:model.bothTeamsToScore},
    sample:{home:homeMatches.length,away:awayMatches.length},
    status:best.probability>=.58?"MODEL_SIGNAL":"LOW_CONFIDENCE",
    oddsAvailable:false,
    explanation:"Selección con mayor probabilidad estimada entre los mercados base. Sin cuota verificada no se puede calcular valor esperado ni afirmar que sea una apuesta rentable."
   });
  }
  suggestions.sort((a,b)=>b.recommendation.probability-a.recommendation.probability);
  res.json({
   generatedAt:new Date().toISOString(),periodDays:days,window:windowSize,
   fixturesScanned:fixtures.rowCount??fixtures.rows.length,
   suggestions:suggestions.slice(0,30),insufficientHistory,
   oddsFeedConnected:false,modelCalibrated:false,
   notice:"Estas son señales probabilísticas del modelo, no apuestas de valor verificadas. Para recomendar una apuesta como oportunidad de valor se requiere comparar contra cuotas actuales y validar el modelo fuera de muestra."
  });
 }catch{res.status(503).json({error:"SUGGESTIONS_UNAVAILABLE"});}
});
