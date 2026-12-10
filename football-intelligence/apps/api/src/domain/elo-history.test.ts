import {describe,expect,it} from "vitest";
import {calculateEloHistory} from "./elo-history";
describe("historical Elo",()=>{
 it("starts teams at 1500 and updates ratings from past results",()=>{
  const matches=[{homeTeamId:"a",awayTeamId:"b",homeScore:2,awayScore:0}];
  const result=calculateEloHistory(matches,"a","b");
  expect(result.ratings.get("a")).toBeGreaterThan(1500);
  expect(result.ratings.get("b")).toBeLessThan(1500);
  expect(result.homeExpectedScore).toBeGreaterThan(.5);
 });
 it("does not include any matches when history is empty",()=>{
  const result=calculateEloHistory([],"a","b");
  expect(result.ratings.get("a")).toBeUndefined();
  expect(result.homeExpectedScore).toBeGreaterThan(.5);
 });
});
