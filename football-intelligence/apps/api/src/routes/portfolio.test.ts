import { describe, expect, it } from "vitest";
import request from "supertest";
import express from "express";
import { portfolioRouter } from "./portfolio";
import { requirePrivateAccess } from "../middleware/private-access";

describe("private portfolio access", () => {
  it("rejects requests without the private access key", async () => {
    process.env.APP_ACCESS_KEY = "test-private-key-long-enough-for-a-secure-test";
    const app = express();
    app.use(express.json());
    app.use("/api/private", requirePrivateAccess, portfolioRouter);
    const response = await request(app).get("/api/private/bets");
    expect(response.status).toBe(401);
    expect(response.body.error).toBe("UNAUTHORIZED");
  });
});
