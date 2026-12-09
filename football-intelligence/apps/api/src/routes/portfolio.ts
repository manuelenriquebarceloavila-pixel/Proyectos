import { Router } from "express";
import { databasePool } from "../infrastructure/database";
import { fractionalKellyStake, removeOverround } from "../domain/markets";
import { configuredProviders } from "../providers";
import { persistFixtures } from "../infrastructure/fixture-repository";
import type { NormalizedFixture } from "../domain/fixture";

export const portfolioRouter=Router();
function db(){if(!databasePool)throw new Error("DATABASE_NOT_CONFIGURED");return databasePool;}


portfolioRouter.post("/sync",async(req,res)=>{
 const {dateFrom,dateTo=dateFrom}=req.body??{};
 const valid=(v:unknown):v is string=>typeof v==="string"&&/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(v)&&!Number.isNaN(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
 if(!valid(dateFrom)||!valid(dateTo)||dateFrom>dateTo){res.status(400).json({error:"INVALID_DATE_RANGE"});return;}
 const days=(Date.parse(dateTo)-Date.parse(dateFrom))/86400000+1;
 if(days>31){res.status(400).json({error:"MAXIMUM_SYNC_RANGE_31_DAYS"});return;}
 if(!databasePool){res.status(503).json({error:"DATABASE_NOT_CONFIGURED"});return;}
 const providers=configuredProviders();
 if(!providers.length){res.status(503).json({error:"NO_PROVIDERS_CONFIGURED"});return;}
 const results=await Promise.allSettled(providers.map(async provider=>{
  const providerRow=await db().query("SELECT id FROM providers WHERE code=$1 AND enabled=TRUE",[provider.name]);
  const run=await db().query("INSERT INTO provider_sync_runs(provider_id,status) VALUES($1,'running') RETURNING id",[providerRow.rows[0]?.id??null]);
  try{
   const all:NormalizedFixture[]=[];
   if(provider.name==="thesportsdb"){
    for(let offset=0;offset<days;offset+=7){
     const start=new Date(Date.parse(dateFrom)+offset*86400000).toISOString().slice(0,10);
     const end=new Date(Math.min(Date.parse(dateTo),Date.parse(start)+6*86400000)).toISOString().slice(0,10);
     all.push(...await provider.getFixtures({dateFrom:start,dateTo:end}));
    }
   }else all.push(...await provider.getFixtures({dateFrom,dateTo}));
   await db().query("UPDATE provider_sync_runs SET finished_at=NOW(),status='success',records_read=$2 WHERE id=$1",[run.rows[0].id,all.length]);
   return {provider:provider.name,fixtures:all,runId:run.rows[0].id};
  }catch(error){
   await db().query("UPDATE provider_sync_runs SET finished_at=NOW(),status='failed',error_message=$2 WHERE id=$1",[run.rows[0].id,"Provider request failed"]);
   throw error;
  }
 }));
 const successes=results.flatMap(r=>r.status==="fulfilled"?[r.value]:[]);
 const fixtures=successes.flatMap(r=>r.fixtures);
 const failures=results.flatMap((r,i)=>r.status==="rejected"?[providers[i].name]:[]);
 try{
  const persisted=fixtures.length?await persistFixtures(fixtures):{inserted:0,updated:0,skipped:0};
  for(const result of successes){
   const count=result.fixtures.length;
   await db().query("UPDATE provider_sync_runs SET records_written=$2 WHERE id=$1",[result.runId,count]);
  }
  res.json({period:{dateFrom,dateTo},providersQueried:providers.length,providersFailed:failures,fixturesReceived:fixtures.length,persisted,partial:failures.length>0});
 }catch{res.status(503).json({error:"SYNC_PERSISTENCE_FAILED",providersFailed:failures});}
});

portfolioRouter.get("/settings",async(_req,res)=>{
 try{const result=await db().query("SELECT currency,bankroll,risk_per_bet_pct,max_daily_exposure_pct FROM personal_settings WHERE id=1");res.json(result.rows[0]??{currency:"COP",bankroll:"0",risk_per_bet_pct:"1",max_daily_exposure_pct:"5"});}
 catch{res.status(503).json({error:"PORTFOLIO_UNAVAILABLE"});}
});
portfolioRouter.put("/settings",async(req,res)=>{
 const {currency="COP",bankroll,riskPerBetPct=1,maxDailyExposurePct=5}=req.body??{};
 if(!["COP","USD","EUR","MXN","ARS","CLP","PEN"].includes(currency)||!Number.isFinite(Number(bankroll))||Number(bankroll)<0||!Number.isFinite(Number(riskPerBetPct))||Number(riskPerBetPct)<=0||Number(riskPerBetPct)>5||!Number.isFinite(Number(maxDailyExposurePct))||Number(maxDailyExposurePct)<=0||Number(maxDailyExposurePct)>20){res.status(400).json({error:"INVALID_SETTINGS"});return;}
 try{const result=await db().query(`INSERT INTO personal_settings(id,currency,bankroll,risk_per_bet_pct,max_daily_exposure_pct) VALUES(1,$1,$2,$3,$4)
 ON CONFLICT(id) DO UPDATE SET currency=EXCLUDED.currency,bankroll=EXCLUDED.bankroll,risk_per_bet_pct=EXCLUDED.risk_per_bet_pct,max_daily_exposure_pct=EXCLUDED.max_daily_exposure_pct,updated_at=NOW()
 RETURNING currency,bankroll,risk_per_bet_pct,max_daily_exposure_pct`,[currency,bankroll,riskPerBetPct,maxDailyExposurePct]);res.json(result.rows[0]);}
 catch{res.status(503).json({error:"PORTFOLIO_UNAVAILABLE"});}
});
portfolioRouter.get("/bets",async(_req,res)=>{
 try{const result=await db().query(`SELECT id,fixture_label,market,selection,bookmaker,decimal_odds,stake,model_probability,status,placed_at,settled_at,notes FROM personal_bets ORDER BY placed_at DESC LIMIT 200`);res.json({bets:result.rows});}
 catch{res.status(503).json({error:"BET_HISTORY_UNAVAILABLE"});}
});
portfolioRouter.get("/performance",async(_req,res)=>{
 try{const result=await db().query(`SELECT COUNT(*) FILTER(WHERE status IN ('won','lost'))::int AS settled,
 COUNT(*) FILTER(WHERE status='won')::int AS won,COUNT(*) FILTER(WHERE status='lost')::int AS lost,
 COUNT(*) FILTER(WHERE status='void')::int AS voided,COUNT(*) FILTER(WHERE status='pending')::int AS pending,
 COALESCE(SUM(stake) FILTER(WHERE status IN ('won','lost')),0) AS settled_stake,
 COALESCE(SUM(CASE WHEN status='won' THEN stake*(decimal_odds-1) WHEN status='lost' THEN -stake ELSE 0 END),0) AS net_profit
 FROM personal_bets`);
 const row=result.rows[0];const stake=Number(row.settled_stake);const profit=Number(row.net_profit);
 res.json({...row,yieldPct:stake?profit/stake*100:0});
 }catch{res.status(503).json({error:"PERFORMANCE_UNAVAILABLE"});}
});
portfolioRouter.post("/evaluate",async(req,res)=>{
 const {probability,decimalOdds,marketOdds=[]}=req.body??{};
 if(!Number.isFinite(Number(probability))||Number(probability)<=0||Number(probability)>=1||!Number.isFinite(Number(decimalOdds))||Number(decimalOdds)<=1||!Array.isArray(marketOdds)||marketOdds.length>20){res.status(400).json({error:"INVALID_EVALUATION_INPUT"});return;}
 try{
  const p=Number(probability),odds=Number(decimalOdds),ev=p*odds-1;
  const market=marketOdds.length>=2?removeOverround(marketOdds.map(Number)):null;
  const settings=await db().query("SELECT bankroll FROM personal_settings WHERE id=1");
  const bankroll=Number(settings.rows[0]?.bankroll??0);
  const kelly=bankroll>0?fractionalKellyStake(bankroll,p,odds,.25,1):null;
  res.json({modelProbability:p,decimalOdds:odds,rawImpliedProbability:1/odds,expectedValuePerUnit:ev,edgeVsRawMarket:p-1/odds,marketFairProbabilities:market?.fairProbabilities??null,marketOverround:market?.overround??null,illustrativeFractionalKelly:kelly,signal:ev>0?"POSITIVE_MATHEMATICAL_EDGE_UNVALIDATED":"NO_POSITIVE_EDGE",modelCalibrated:false,warning:"Este cálculo no demuestra una ventaja real: la probabilidad debe validarse fuera de muestra y las cuotas deben corresponder al mismo mercado y momento. No es una recomendación automática."});
 }catch{res.status(400).json({error:"INVALID_MARKET_ODDS"});}
});
portfolioRouter.post("/bets",async(req,res)=>{
 if(!databasePool){res.status(503).json({error:"DATABASE_NOT_CONFIGURED"});return;}
 const {fixtureLabel,market,selection,bookmaker=null,decimalOdds,stake,modelProbability=null,notes=null}=req.body??{};
 if(![fixtureLabel,market,selection].every(v=>typeof v==="string"&&v.trim().length>0&&v.length<=160)||!Number.isFinite(Number(decimalOdds))||Number(decimalOdds)<=1||!Number.isFinite(Number(stake))||Number(stake)<=0||(modelProbability!==null&&(!Number.isFinite(Number(modelProbability))||Number(modelProbability)<0||Number(modelProbability)>1))){res.status(400).json({error:"INVALID_BET"});return;}
 const client=await db().connect();
 try{
  await client.query("BEGIN");
  const settings=await client.query("SELECT bankroll,risk_per_bet_pct,max_daily_exposure_pct FROM personal_settings WHERE id=1 FOR UPDATE");
  if(!settings.rowCount||Number(settings.rows[0].bankroll)<=0){await client.query("ROLLBACK");res.status(422).json({error:"BANKROLL_NOT_CONFIGURED"});return;}
  if(settings.rowCount){
   const bankroll=Number(settings.rows[0].bankroll),perBet=Number(settings.rows[0].risk_per_bet_pct),daily=Number(settings.rows[0].max_daily_exposure_pct);
   const todays=await client.query("SELECT COALESCE(SUM(stake) FILTER (WHERE placed_at >= (date_trunc('day',NOW() AT TIME ZONE $1) AT TIME ZONE $1)),0) AS daily_exposure, COALESCE(SUM(stake) FILTER (WHERE status='pending'),0) AS open_exposure FROM personal_bets",[process.env.APP_TIMEZONE??'America/Bogota']);
   if(bankroll>0&&Number(stake)>bankroll*perBet/100){await client.query("ROLLBACK");res.status(422).json({error:"STAKE_EXCEEDS_PER_BET_LIMIT",maxStake:bankroll*perBet/100});return;}
   if(bankroll>0&&Number(todays.rows[0].daily_exposure)+Number(stake)>bankroll*daily/100){await client.query("ROLLBACK");res.status(422).json({error:"DAILY_EXPOSURE_LIMIT_REACHED",dailyLimit:bankroll*daily/100});return;}
   if(bankroll>0&&Number(todays.rows[0].open_exposure)+Number(stake)>bankroll*daily/100){await client.query("ROLLBACK");res.status(422).json({error:"OPEN_EXPOSURE_LIMIT_REACHED",openExposureLimit:bankroll*daily/100});return;}
  }
  const result=await client.query(`INSERT INTO personal_bets(fixture_label,market,selection,bookmaker,decimal_odds,stake,model_probability,notes)
  VALUES($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id,fixture_label,market,selection,bookmaker,decimal_odds,stake,model_probability,status,placed_at,notes`,
  [fixtureLabel.trim(),market.trim(),selection.trim(),typeof bookmaker==="string"?bookmaker.slice(0,100):null,decimalOdds,stake,modelProbability,typeof notes==="string"?notes.slice(0,1000):null]);
  await client.query("COMMIT");res.status(201).json(result.rows[0]);
 }catch{await client.query("ROLLBACK");res.status(503).json({error:"BET_COULD_NOT_BE_SAVED"});}
 finally{client.release();}
});
portfolioRouter.patch("/bets/:id/settle",async(req,res)=>{
 const {status}=req.body??{};
 if(!["won","lost","void"].includes(status)||! /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(req.params.id)){res.status(400).json({error:"INVALID_SETTLEMENT"});return;}
 if(!databasePool){res.status(503).json({error:"DATABASE_NOT_CONFIGURED"});return;}
 const client=await databasePool.connect();
 try{
  await client.query("BEGIN");
  const bet=await client.query("SELECT id,stake,decimal_odds,status FROM personal_bets WHERE id=$1 FOR UPDATE",[req.params.id]);
  if(!bet.rowCount||bet.rows[0].status!=="pending"){await client.query("ROLLBACK");res.status(404).json({error:"PENDING_BET_NOT_FOUND"});return;}
  const stake=Number(bet.rows[0].stake),odds=Number(bet.rows[0].decimal_odds);
  const net=status==="won"?stake*(odds-1):status==="lost"?-stake:0;
  const settled=await client.query("UPDATE personal_bets SET status=$1,settled_at=NOW() WHERE id=$2 RETURNING id,status,settled_at",[status,req.params.id]);
  if(net!==0)await client.query("UPDATE personal_settings SET bankroll=GREATEST(0,bankroll+$1),updated_at=NOW() WHERE id=1",[net]);
  await client.query("COMMIT");
  res.json({...settled.rows[0],netProfit:net});
 }catch{await client.query("ROLLBACK");res.status(503).json({error:"BET_COULD_NOT_BE_SETTLED"});}
 finally{client.release();}
});
