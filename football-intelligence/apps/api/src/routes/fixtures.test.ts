import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import request from "supertest";
import { app } from "../app";

const accessKey="football-intelligence-private-test-key-0001";
const original={apiFootball:process.env.API_FOOTBALL_KEY,footballData:process.env.FOOTBALL_DATA_TOKEN,sportsDb:process.env.THESPORTSDB_API_KEY,appKey:process.env.APP_ACCESS_KEY};

beforeEach(()=>{process.env.APP_ACCESS_KEY=accessKey;});
afterEach(()=>{
 vi.unstubAllGlobals();
 if(original.apiFootball===undefined)delete process.env.API_FOOTBALL_KEY;else process.env.API_FOOTBALL_KEY=original.apiFootball;
 if(original.footballData===undefined)delete process.env.FOOTBALL_DATA_TOKEN;else process.env.FOOTBALL_DATA_TOKEN=original.footballData;
 if(original.sportsDb===undefined)delete process.env.THESPORTSDB_API_KEY;else process.env.THESPORTSDB_API_KEY=original.sportsDb;
 if(original.appKey===undefined)delete process.env.APP_ACCESS_KEY;else process.env.APP_ACCESS_KEY=original.appKey;
});

describe("GET /api/fixtures",()=>{
 it("rejects malformed or reversed date ranges",async()=>{
  const malformed=await request(app).get("/api/fixtures?dateFrom=09-12-2026").set("x-app-access-key",accessKey);
  const reversed=await request(app).get("/api/fixtures?dateFrom=2026-12-10&dateTo=2026-12-09").set("x-app-access-key",accessKey);
  expect(malformed.status).toBe(400);
  expect(reversed.status).toBe(400);
 });
 it("uses the free OpenLigaDB provider without requiring a private provider token",async()=>{
  delete process.env.API_FOOTBALL_KEY;delete process.env.FOOTBALL_DATA_TOKEN;delete process.env.THESPORTSDB_API_KEY;
  vi.stubGlobal("fetch",vi.fn().mockResolvedValue(new Response("[]",{status:200,headers:{"Content-Type":"application/json"}})));
  const response=await request(app).get("/api/fixtures?dateFrom=2026-12-09").set("x-app-access-key",accessKey);
  expect(response.status).toBe(200);
  expect(response.body.providersQueried).toBe(1);
  expect(response.body.fixtures).toEqual([]);
 });
 it("rejects missing private access credentials",async()=>{
  const response=await request(app).get("/api/fixtures?dateFrom=2026-12-09");
  expect(response.status).toBe(401);
 });
});
