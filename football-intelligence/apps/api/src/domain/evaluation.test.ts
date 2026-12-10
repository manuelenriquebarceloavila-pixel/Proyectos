import {describe,expect,it} from "vitest";
import {brierScore,logLoss} from "./evaluation";
describe("probabilistic evaluation",()=>{
 it("scores a well-calibrated correct outcome lower",()=>{
  const good={homeWin:.8,draw:.1,awayWin:.1};
  const poor={homeWin:.34,draw:.33,awayWin:.33};
  expect(brierScore(good,"HOME")).toBeLessThan(brierScore(poor,"HOME"));
  expect(logLoss(good,"HOME")).toBeLessThan(logLoss(poor,"HOME"));
 });
 it("rejects invalid probability vectors",()=>{
  expect(()=>brierScore({homeWin:.5,draw:.5,awayWin:.5},"HOME")).toThrow();
 });
});
