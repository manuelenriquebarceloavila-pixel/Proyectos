import {afterEach,describe,expect,it,vi} from "vitest";
import {OpenLigaDbProvider} from "./openligadb";
describe("OpenLigaDB provider",()=>{
 afterEach(()=>{vi.unstubAllGlobals();delete process.env.OPENLIGADB_LEAGUES;});
 it("normalizes finished Bundesliga matches without API credentials",async()=>{
  process.env.OPENLIGADB_LEAGUES="bl1";
  const match={matchID:123,matchDateTimeUTC:"2026-08-15T18:30:00Z",leagueName:"1. Bundesliga",leagueSeason:2026,leagueShortcut:"bl1",matchIsFinished:true,team1:{teamId:10,teamName:"Home FC"},team2:{teamId:20,teamName:"Away FC"},matchResults:[{resultName:"Endergebnis",pointsTeam1:2,pointsTeam2:1,resultOrderID:2}],goals:[{goalID:88,goalGetterID:901,goalGetterName:"Player One",matchMinute:34,scoreTeam1:1,scoreTeam2:0,isPenalty:false,isOwnGoal:false}]};
  vi.stubGlobal("fetch",vi.fn().mockResolvedValue(new Response(JSON.stringify([match]),{status:200,headers:{"Content-Type":"application/json"}})));
  const result=await new OpenLigaDbProvider().getFixtures({dateFrom:"2026-08-15",dateTo:"2026-08-15"});
  expect(result).toHaveLength(1);
  expect(result[0]).toMatchObject({provider:"openligadb",providerFixtureId:"123",homeTeam:"Home FC",awayTeam:"Away FC",status:"FINISHED",homeScore:2,awayScore:1,providerHomeTeamId:"10"});
  expect(result[0].goals?.[0]).toMatchObject({providerGoalId:"88",providerPlayerId:"901",playerName:"Player One",minute:34,isPenalty:false,isOwnGoal:false});
 });
 it("filters fixtures outside the requested day",async()=>{
  process.env.OPENLIGADB_LEAGUES="bl1";
  const match={matchID:124,matchDateTimeUTC:"2026-08-16T18:30:00Z",leagueName:"Bundesliga",leagueSeason:2026,team1:{teamName:"A"},team2:{teamName:"B"}};
  vi.stubGlobal("fetch",vi.fn().mockResolvedValue(new Response(JSON.stringify([match]),{status:200})));
  const result=await new OpenLigaDbProvider().getFixtures({dateFrom:"2026-08-15",dateTo:"2026-08-15"});
  expect(result).toHaveLength(0);
 });
});
