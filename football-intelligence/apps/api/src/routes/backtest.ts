import { Router } from "express";
import { predictFromPoisson } from "../domain/predictions";
import { brierScore, logLoss, type MatchOutcome } from "../domain/evaluation";
import { databasePool } from "../infrastructure/database";

export const backtestRouter=Router();
type HistoricalMatch={id:string;kickoff_at:string;home_team_id:string;away_team_id:string;home_score:number;away_score:number};
type TeamRecord={scored:number;conceded:number;wasHome:boolean};
function expectation(records:TeamRecord[],homeVenue:boolean,window:number){
 const recent=records.slice(-window);
 const venue=recent.filter(r=>r.wasHome===homeVenue);
 const attack=venue.length?venue.reduce((s,r)=>s+r.scored,0)/venue.length:recent.reduce((s,r)=>s+r.scored,0)/recent.length;
 const defence=recent.reduce((s,r)=>s+r.conceded,0)/recent.length;
 return {attack,defence};
}
backtestRouter.get("/",async(req,res)=>{
 if(!databasePool){res.status(503).json({error:"DATABASE_NOT_CONFIGURED"});return;}
 const from=typeof req.query.from==="string"?req.query.from:"";
 const to=typeof req.query.to==="string"?req.query.to:"";
 const window=Number(req.query.window??10);
 const limit=Math.min(1000,Math.max(20,Number(req.query.limit??500)));
 const valid=(v:string)=>/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(v)&&!Number.isNaN(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
 if(!valid(from)||!valid(to)||from>to||![5,10,20].includes(window)){res.status(400).json({error:"INVALID_BACKTEST_PARAMETERS"});return;}
 try{
  const rows=await databasePool.query<HistoricalMatch>(
   `SELECT id,kickoff_at,home_team_id,away_team_id,home_score,away_score FROM fixtures
    WHERE status='FINISHED' AND home_score IS NOT NULL AND away_score IS NOT NULL
    AND kickoff_at >= ($1::date - INTERVAL '2 years') AND kickoff_at < ($2::date + INTERVAL '1 day')
    ORDER BY kickoff_at ASC LIMIT 20000`,[from,to]);
  const history=new Map<string,TeamRecord[]>();
  const scored:Array<{fixtureId:string;kickoffAt:string;actual:MatchOutcome;probabilities:{homeWin:number;draw:number;awayWin:number};brier:number;logLoss:number}>=[];
  let skipped=0;
  for(let cursor=0;cursor<rows.rows.length;){
   const groupTime=new Date(rows.rows[cursor].kickoff_at).getTime();
   let groupEnd=cursor+1;
   while(groupEnd<rows.rows.length&&new Date(rows.rows[groupEnd].kickoff_at).getTime()===groupTime)groupEnd++;
   const group=rows.rows.slice(cursor,groupEnd);
   // Score every fixture at the same kickoff using history strictly before that kickoff.
   for(const match of group){
    const date=new Date(match.kickoff_at).toISOString();
    if(date.slice(0,10)>=from&&date.slice(0,10)<=to){
     const home=history.get(match.home_team_id)??[];
     const away=history.get(match.away_team_id)??[];
     if(home.length>=5&&away.length>=5&&scored.length<limit){
      const h=expectation(home,true,window),a=expectation(away,false,window);
      const lambdaHome=Math.max(.15,Math.min(4,(h.attack+a.defence)/2));
      const lambdaAway=Math.max(.15,Math.min(4,(a.attack+h.defence)/2));
      const p=predictFromPoisson({home:lambdaHome,away:lambdaAway});
      const actual:MatchOutcome=match.home_score>match.away_score?"HOME":match.home_score===match.away_score?"DRAW":"AWAY";
      const probabilities={homeWin:p.homeWin,draw:p.draw,awayWin:p.awayWin};
      scored.push({fixtureId:match.id,kickoffAt:date,actual,probabilities,brier:brierScore(probabilities,actual),logLoss:logLoss(probabilities,actual)});
     }else skipped++;
    }
   }
   // Only after all simultaneous kickoffs are scored do their results enter history.
   for(const match of group){
    const home=history.get(match.home_team_id)??[];
    home.push({scored:Number(match.home_score),conceded:Number(match.away_score),wasHome:true});history.set(match.home_team_id,home.slice(-20));
    const away=history.get(match.away_team_id)??[];
    away.push({scored:Number(match.away_score),conceded:Number(match.home_score),wasHome:false});history.set(match.away_team_id,away.slice(-20));
   }
   cursor=groupEnd;
  }
  if(!scored.length){res.json({model:"poisson-form-baseline-v1",window,period:{from,to},matchesEvaluated:0,matchesSkippedForHistory:skipped,reason:"INSUFFICIENT_HISTORICAL_SAMPLE",calibrated:false});return;}
  const n=scored.length;
  const accuracy=scored.filter(m=>(m.probabilities.homeWin>=m.probabilities.draw&&m.probabilities.homeWin>=m.probabilities.awayWin? "HOME":m.probabilities.draw>=m.probabilities.awayWin?"DRAW":"AWAY")===m.actual).length/n;
  const calibration=["homeWin","draw","awayWin"].map(key=>{
   const bins=Array.from({length:10},(_,i)=>({lower:i/10,upper:(i+1)/10,count:0,predicted:0,observed:0}));
   for(const m of scored){const p=m.probabilities[key as keyof typeof m.probabilities];const index=Math.min(9,Math.floor(p*10));bins[index].count++;bins[index].predicted+=p;bins[index].observed+=((key==="homeWin"&&m.actual==="HOME")||(key==="draw"&&m.actual==="DRAW")||(key==="awayWin"&&m.actual==="AWAY"))?1:0;}
   return {outcome:key,bins:bins.filter(b=>b.count>0).map(b=>({range:[b.lower,b.upper],count:b.count,meanPredicted:b.predicted/b.count,observedFrequency:b.observed/b.count}))};
  });
  res.json({model:"poisson-form-baseline-v1",window,period:{from,to},matchesEvaluated:n,matchesSkippedForHistory:skipped,brierScore:scored.reduce((s,m)=>s+m.brier,0)/n,logLoss:scored.reduce((s,m)=>s+m.logLoss,0)/n,accuracy,calibration,calibrated:false,records:scored,warning:"Backtest histórico experimental. No predice beneficios ni garantiza resultados."});
 }catch{res.status(503).json({error:"BACKTEST_UNAVAILABLE"});}
});
