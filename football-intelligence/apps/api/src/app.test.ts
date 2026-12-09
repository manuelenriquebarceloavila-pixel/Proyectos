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

  it("returns a structured 404 for unknown routes", async () => {
    const response = await request(app).get("/route-that-does-not-exist");

    expect(response.status).toBe(404);
    expect(response.body.error).toBe("NOT_FOUND");
  });
});
