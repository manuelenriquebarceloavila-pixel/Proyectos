import { describe, expect, it } from "vitest";
import { poissonProbability, predictFromPoisson } from "./predictions";

describe("Poisson goal model", () => {
  it("returns the expected probability for zero goals at lambda zero", () => {
    expect(poissonProbability(0, 0)).toBe(1);
    expect(poissonProbability(1, 0)).toBe(0);
  });

  it("rejects invalid inputs", () => {
    expect(() => poissonProbability(-1, 1)).toThrow();
    expect(() => poissonProbability(1, Number.NaN)).toThrow();
    expect(() => predictFromPoisson({ home: -0.1, away: 1 })).toThrow();
  });

  it("returns coherent match and goal probabilities", () => {
    const result = predictFromPoisson({ home: 1.6, away: 1.1 });
    expect(result.homeWin + result.draw + result.awayWin).toBeCloseTo(1, 10);
    expect(result.over05).toBeGreaterThan(result.over15);
    expect(result.over15).toBeGreaterThan(result.over25);
    expect(result.over25).toBeGreaterThan(result.over35);
    expect(result.bothTeamsToScore).toBeGreaterThan(0);
    expect(result.mostLikelyScore.home).toBeGreaterThanOrEqual(0);
  });
});
