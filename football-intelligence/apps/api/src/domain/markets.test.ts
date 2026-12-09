import { describe, expect, it } from "vitest";
import { fractionalKellyStake, removeOverround } from "./markets";

describe("market mathematics", () => {
  it("removes the proportional overround from a 1X2 market", () => {
    const result = removeOverround([2, 3.5, 4]);
    expect(result.overround).toBeGreaterThan(0);
    expect(result.fairProbabilities.reduce((a,b)=>a+b,0)).toBeCloseTo(1, 12);
    expect(result.fairProbabilities[0]).toBeGreaterThan(0.4);
  });

  it("caps fractional Kelly exposure at the configured bankroll limit", () => {
    const result = fractionalKellyStake(1_000_000, 0.7, 2, 0.25, 1);
    expect(result.suggestedStake).toBe(10_000);
    expect(result.bankrollExposurePct).toBe(1);
  });

  it("returns zero stake when the edge is negative", () => {
    expect(fractionalKellyStake(100_000, 0.3, 2).suggestedStake).toBe(0);
  });

  it("rejects invalid odds and risk limits", () => {
    expect(() => removeOverround([2])).toThrow();
    expect(() => fractionalKellyStake(1000, 0.5, 1)).toThrow();
  });
});
