import { afterEach, describe, expect, it } from "vitest";
import request from "supertest";
import { app } from "../app";

const original = {
  apiFootball: process.env.API_FOOTBALL_KEY,
  footballData: process.env.FOOTBALL_DATA_TOKEN,
  sportsDb: process.env.THESPORTSDB_API_KEY
};

afterEach(() => {
  if (original.apiFootball === undefined) delete process.env.API_FOOTBALL_KEY;
  else process.env.API_FOOTBALL_KEY = original.apiFootball;
  if (original.footballData === undefined) delete process.env.FOOTBALL_DATA_TOKEN;
  else process.env.FOOTBALL_DATA_TOKEN = original.footballData;
  if (original.sportsDb === undefined) delete process.env.THESPORTSDB_API_KEY;
  else process.env.THESPORTSDB_API_KEY = original.sportsDb;
});

describe("GET /api/fixtures", () => {
  it("rejects malformed or reversed date ranges", async () => {
    const malformed = await request(app).get("/api/fixtures?dateFrom=09-12-2026");
    const reversed = await request(app).get("/api/fixtures?dateFrom=2026-12-10&dateTo=2026-12-09");
    expect(malformed.status).toBe(400);
    expect(reversed.status).toBe(400);
  });

  it("reports when no provider credentials are configured", async () => {
    delete process.env.API_FOOTBALL_KEY;
    delete process.env.FOOTBALL_DATA_TOKEN;
    delete process.env.THESPORTSDB_API_KEY;
    const response = await request(app).get("/api/fixtures?dateFrom=2026-12-09");
    expect(response.status).toBe(503);
    expect(response.body.error).toBe("NO_PROVIDERS_CONFIGURED");
  });
});
