import { describe, expect, it } from "vitest";
import request from "supertest";
import { app } from "./app";

describe("GET /health", () => {
  it("returns the API health status", async () => {
    const response = await request(app).get("/health");

    expect(response.status).toBe(200);
    expect(response.body.status).toBe("ok");
    expect(response.body.service).toBe("football-intelligence-api");
    expect(typeof response.body.timestamp).toBe("string");
  });

  it("protects private analysis and backtest endpoints", async () => {
    const previousKey = process.env.APP_ACCESS_KEY;
    process.env.APP_ACCESS_KEY = "football-intelligence-test-private-key-0001";
    try {
      const analysis = await request(app).get("/api/analysis/fixtures?date=2026-12-09");
      const backtest = await request(app).get("/api/backtest");
      expect(analysis.status).toBe(401);
      expect(backtest.status).toBe(401);
    } finally {
      if (previousKey === undefined) delete process.env.APP_ACCESS_KEY;
      else process.env.APP_ACCESS_KEY = previousKey;
    }
  });

  it("returns a structured 404 for unknown routes", async () => {
    const response = await request(app).get("/route-that-does-not-exist");

    expect(response.status).toBe(404);
    expect(response.body.error).toBe("NOT_FOUND");
  });
});
