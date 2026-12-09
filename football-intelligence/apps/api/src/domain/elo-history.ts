import { expectedScore } from "./elo";
export interface EloHistoryMatch { homeTeamId:string; awayTeamId:string; homeScore:number; awayScore:number }
export interface EloHistoryResult { ratings:Map<string,number>; matchesProcessed:number; homeExpectedScore:number|null }
export function calculateEloHistory(matches:EloHistoryMatch[],homeTeamId?:string,awayTeamId?:string,homeAdvantage=60,kFactor=20):EloHistoryResult{
 if(!Number.isFinite(homeAdvantage)||homeAdvantage<0||!Number.isFinite(kFactor)||kFactor<=0)throw new Error("Invalid Elo configuration");
 const ratings=new Map<string,number>();
 for(const match of matches){
  if(![match.homeScore,match.awayScore].every(Number.isFinite)||match.homeScore<0||match.awayScore<0)continue;
  const home=ratings.get(match.homeTeamId)??1500;
  const away=ratings.get(match.awayTeamId)??1500;
  const expected=expectedScore(home+homeAdvantage,away);
  const actual=match.homeScore>match.awayScore?1:match.homeScore === match.awayScore ? 0.5 : 0;
  const margin=match.homeScore===match.awayScore?1:Math.log(Math.abs(match.homeScore-match.awayScore)+1);
  const delta=kFactor*margin*(actual-expected);
  ratings.set(match.homeTeamId,home+delta);
  ratings.set(match.awayTeamId,away-delta);
 }
 const homeRating=homeTeamId?ratings.get(homeTeamId)??1500:1500;
 const awayRating=awayTeamId?ratings.get(awayTeamId)??1500:1500;
 return {ratings,matchesProcessed:matches.length,homeExpectedScore:homeTeamId&&awayTeamId?expectedScore(homeRating+homeAdvantage,awayRating):null};
}
