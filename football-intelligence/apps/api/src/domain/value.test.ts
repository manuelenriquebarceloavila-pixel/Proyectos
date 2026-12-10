import { describe, expect, it } from "vitest";
import { assessValue } from "./value";

describe("expected value", () => {
  it("detects positive expected value from supplied probability and odds", () => {
    const result = assessValue(0.6, 2.0);
    expect(result.expectedValue).toBeCloseTo(0.2);
    expect(result.impliedProbability).toBeCloseTo(0.5);
    expect(result.isPositiveEv).toBe(true);
  });

  it("rejects invalid probability and odds", () => {
    expect(() => assessValue(1.1, 2)).toThrow();
    expect(() => assessValue(0.5, 1)).toThrow();
  });
});
