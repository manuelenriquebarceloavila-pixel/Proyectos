export interface OutcomeProbabilities { homeWin: number; draw: number; awayWin: number }
export type MatchOutcome = "HOME" | "DRAW" | "AWAY";

export function brierScore(probabilities: OutcomeProbabilities, actual: MatchOutcome): number {
  const values=[probabilities.homeWin,probabilities.draw,probabilities.awayWin];
  if(values.some(v=>!Number.isFinite(v)||v<0||v>1)||Math.abs(values.reduce((a,b)=>a+b,0)-1)>1e-6) throw new Error("Probabilities must be valid and sum to 1");
  const target=[actual==="HOME"?1:0,actual==="DRAW"?1:0,actual==="AWAY"?1:0];
  return values.reduce((sum,p,i)=>sum+(p-target[i])**2,0)/3;
}

export function logLoss(probabilities: OutcomeProbabilities, actual: MatchOutcome, epsilon=1e-15): number {
  const values=[probabilities.homeWin,probabilities.draw,probabilities.awayWin];
  if(values.some(v=>!Number.isFinite(v)||v<0||v>1)||Math.abs(values.reduce((a,b)=>a+b,0)-1)>1e-6) throw new Error("Probabilities must be valid and sum to 1");
  const selected=actual==="HOME"?values[0]:actual==="DRAW"?values[1]:values[2];
  return -Math.log(Math.max(epsilon,selected));
}
