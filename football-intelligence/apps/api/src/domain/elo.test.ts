import { describe, expect, it } from "vitest";
import { expectedScore, updateElo } from "./elo";

describe("Elo rating", () => {
  it("gives equal teams equal expected scores", () => {
    expect(expectedScore(1500, 1500)).toBe(0.5);
  });

  it("increases winner rating and preserves rating sum", () => {
    const updated = updateElo({ homeRating: 1500, awayRating: 1500, homeGoals: 2, awayGoals: 0 });
    expect(updated.home).toBeGreaterThan(1500);
    expect(updated.away).toBeLessThan(1500);
    expect(updated.home + updated.away).toBeCloseTo(3000, 10);
  });

  it("rejects invalid values", () => {
    expect(() => expectedScore(Number.NaN, 1500)).toThrow();
    expect(() => updateElo({ homeRating: 1, awayRating: 2, homeGoals: -1, awayGoals: 0 })).toThrow();
  });
});
