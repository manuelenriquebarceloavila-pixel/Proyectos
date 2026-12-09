import { Router } from "express";
import { predictFromPoisson } from "../domain/predictions";
import { brierScore, logLoss, type MatchOutcome } from "../domain/evaluation";
import { databasePool } from "../infrastructure/database";

export const backtestRouter=Router();

type HistoricalMatch={id:string;kickoff_at:string;home_team_id:string;away_team_id:string;home_score:number;away_score:number};
type TeamRecord={scored:number;conceded:number;wasHome:boolean;date:string};

function expectation(records:TeamRecord[],homeVenue:boolean,window:number){
 const recent=records.slice(-window);
 const venue=recent.filter(r=>r.wasHome===homeVenue);
 const attack=venue.length?venue.reduce((s,r)=>s+r.scored,0)/venue.length:recent.reduce((s,r)=>s+r.scored,0)/recent.length;
 const defence=recent.reduce((s,r)=>s+r.conceded,0)/recent.length;
 return {attack,defence,sample:recent.length,venueSample:venue.length};
}

backtestRouter.get("/",async(req,res)=>{
 if(!databasePool){res.status(503).json({error:"DATABASE_NOT_CONFIGURED"});return;}
 const from=typeof req.query.from==="string"?req.query.from:"";
 const to=typeof req.query.to==="string"?req.query.to:"";
 const window=Number(req.query.window??10);
 const limit=Math.min(1000,Math.max(20,Number(req.query.limit??500)));
 const valid=(v:string)=>/^\\d{4}-\\d{2}-\\d{2}$/.test(v)&&!Number.isNaN(Date.parse(v));
 if(!valid(from)||!valid(to)||from>to||![5,10,20].includes(window)){res.status(400).json({error:"INVALID_BACKTEST_PARAMETERS"});return;}
 try{
  const rows=await databasePool.query<HistoricalMatch>(
   `SELECT id,kickoff_at,home_team_id,away_team_id,home_score,away_score FROM fixtures
    WHERE status='FINISHED' AND home_score IS NOT NULL AND away_score IS NOT NULL
    AND kickoff_at < ($2::date + INTERVAL '1 day')
    ORDER BY kickoff_at ASC LIMIT $3`,
   [from,to,limit*10]
  );
  const history=new Map<string,TeamRecord[]>();
  const scored:any[]=[];
  let skipped=0;
  for(const match of rows.rows){
   const date=match.kickoff_at;
   if(date>=from&&date.slice(0,10)<=to){
    const home=history.get(match.home_team_id)??[];
    const away=history.get(match.away_team_id)??[];
    if(home.length>=5&&away.length>=5&&scored.length<limit){
     const h=expectation(home,true,window);
     const a=expectation(away,false,window);
     const lambdaHome=Math.max(.15,Math.min(4,(h.attack+a.defence)/2));
     const lambdaAway=Math.max(.15,Math.min(4,(a.attack+h.defence)/2));
     const p=predictFromPoisson({home:lambdaHome,away:lambdaAway});
     const actual:MatchOutcome=match.home_score>match.away_score?"HOME":match.home_score===match.away_score?"DRAW":"AWAY";
     const probs={homeWin:p.homeWin,draw:p.draw,awayWin:p.awayWin};
     scored.push({fixtureId:match.id,kickoffAt:date,actual,probabilities:probs,brier:brierScore(probs,actual),logLoss:logLoss(probs,actual)});
    }else if(date.slice(0,10)>=from&&date.slice(0,10)<=to)skipped++;
   }
   const home=history.get(match.home_team_id)??[];
   home.push({scored:Number(match.home_score),conceded:Number(match.away_score),wasHome:true,date});
   history.set(match.home_team_id,home.slice(-20));
   const away=history.get(match.away_team_id)??[];
   away.push({scored:Number(match.away_score),conceded:Number(match.home_score),wasHome:false,date});
   history.set(match.away_team_id,away.slice(-20));
  }
  if(scored.length){
   const n=scored.length;
   const avgBrier=scored.reduce((s,m)=>s+m.brier,0)/n;
   const avgLogLoss=scored.reduce((s,m)=>s+m.logLoss,0)/n;
   res.json({model:"poisson-form-baseline-v1",window,period:{from,to},matchesEvaluated:n,matchesSkippedForHistory:skipped,brierScore:avgBrier,logLoss:avgLogLoss,calibrated:false,records:scored,warning:"Backtest histórico experimental. El resultado depende de cobertura, selección de ligas y sesgos de datos; no predice beneficios ni garantiza resultados."});
  }else res.json({model:"poisson-form-baseline-v1",window,period:{from,to},matchesEvaluated:0,matchesSkippedForHistory:skipped,reason:"INSUFFICIENT_HISTORICAL_SAMPLE",calibrated:false});
 }catch{res.status(503).json({error:"BACKTEST_UNAVAILABLE"});}
});
