import type { FootballProvider, FixtureQuery, NormalizedFixture } from "../domain/fixture";
import { requestJson } from "./http";

interface OpenLigaMatch {
 matchID?:number;
 matchDateTimeUTC?:string|null;
 matchDateTime?:string|null;
 leagueName?:string|null;
 leagueSeason?:number;
 leagueShortcut?:string|null;
 matchIsFinished?:boolean;
 team1?:{teamId?:number;teamName?:string};
 team2?:{teamId?:number;teamName?:string};
 matchResults?:Array<{resultName?:string;pointsTeam1?:number;pointsTeam2?:number;resultOrderID?:number;resultTypeID?:number}>;
 location?:{locationCity?:string|null};
 goals?:Array<{goalID?:number;goalGetterID?:number;goalGetterName?:string|null;matchMinute?:number;scoreTeam1?:number;scoreTeam2?:number;isPenalty?:boolean;isOwnGoal?:boolean;isOvertime?:boolean}>;
}
function seasonFor(date:string):number{
 const d=new Date(`${date}T00:00:00.000Z`);
 return d.getUTCMonth()>=6?d.getUTCFullYear():d.getUTCFullYear()-1;
}
function finalScore(match:OpenLigaMatch):{home:number|null;away:number|null}{
 const results=match.matchResults??[];
 const final=results.find(r=>(r.resultName??"").toLowerCase().includes("endergebnis"))
  ??[...results].sort((a,b)=>(b.resultOrderID??0)-(a.resultOrderID??0))[0];
 return {
  home:Number.isInteger(final?.pointsTeam1)&&Number(final?.pointsTeam1)>=0?Number(final?.pointsTeam1):null,
  away:Number.isInteger(final?.pointsTeam2)&&Number(final?.pointsTeam2)>=0?Number(final?.pointsTeam2):null
 };
}
export class OpenLigaDbProvider implements FootballProvider{
 readonly name="openligadb" as const;
 async getFixtures(query:FixtureQuery):Promise<NormalizedFixture[]>{
  const configured=(process.env.OPENLIGADB_LEAGUES??"bl1,bl2,bl3,dfb").split(",").map(s=>s.trim().toLowerCase()).filter(Boolean);
  const seasons=new Set<number>();
  for(let date=query.dateFrom;date<=query.dateTo;){
   seasons.add(seasonFor(date));
   const next=new Date(`${date}T00:00:00.000Z`);next.setUTCDate(next.getUTCDate()+7);
   date=next.toISOString().slice(0,10);
   if(date>query.dateTo)seasons.add(seasonFor(query.dateTo));
  }
  const requests=configured.flatMap(league=>[...seasons].map(async season=>{
   const url=new URL(`https://api.openligadb.de/getmatchdata/${encodeURIComponent(league)}/${season}`);
   return requestJson<OpenLigaMatch[]>(this.name,url,{});
  }));
  const responses=await Promise.allSettled(requests);
  if(responses.length&&responses.every(r=>r.status==="rejected"))throw new Error("All OpenLigaDB league requests failed");
  const matches=responses.flatMap(r=>r.status==="fulfilled"?r.value:[]);
  const from=Date.parse(`${query.dateFrom}T00:00:00.000Z`);
  const to=Date.parse(`${query.dateTo}T23:59:59.999Z`);
  const deduped=new Map<number,OpenLigaMatch>();
  for(const match of matches){if(match.matchID)deduped.set(match.matchID,match);}
  return [...deduped.values()].flatMap(match=>{
   const home=match.team1?.teamName,away=match.team2?.teamName;
   const kickoff=match.matchDateTimeUTC??match.matchDateTime??null;
   if(!match.matchID||!home||!away||!kickoff||!Number.isFinite(Date.parse(kickoff))||Date.parse(kickoff)<from||Date.parse(kickoff)>to)return [];
   const scores=finalScore(match);
   return [{
    provider:this.name,providerFixtureId:String(match.matchID),
    providerHomeTeamId:match.team1?.teamId==null?null:String(match.team1.teamId),
    providerAwayTeamId:match.team2?.teamId==null?null:String(match.team2.teamId),
    competitionName:match.leagueName??match.leagueShortcut??"OpenLigaDB",
    providerCompetitionId:match.leagueShortcut??null,
    season:match.leagueSeason==null?null:String(match.leagueSeason),
    homeTeam:home,awayTeam:away,kickoffAt:new Date(kickoff).toISOString(),
    status:match.matchIsFinished?"FINISHED":"SCHEDULED",
    homeScore:match.matchIsFinished?scores.home:null,awayScore:match.matchIsFinished?scores.away:null,
    goals:(match.goals??[]).map(goal=>({providerGoalId:goal.goalID==null?null:String(goal.goalID),providerPlayerId:goal.goalGetterID==null?null:String(goal.goalGetterID),playerName:goal.goalGetterName??null,minute:Number.isInteger(goal.matchMinute)&&Number(goal.matchMinute)>=0&&Number(goal.matchMinute)<=150?Number(goal.matchMinute):null,isPenalty:Boolean(goal.isPenalty),isOwnGoal:Boolean(goal.isOwnGoal),raw:goal})),
    venue:null,raw:match
   }];
  });
 }
}
