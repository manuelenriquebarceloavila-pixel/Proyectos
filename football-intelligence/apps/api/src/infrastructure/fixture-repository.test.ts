import { describe, expect, it } from "vitest";
import { persistFixtures } from "./fixture-repository";

describe("fixture persistence preconditions",()=>{
  it("fails explicitly when database is not configured",async()=>{
    const previous=process.env.DATABASE_URL;
    delete process.env.DATABASE_URL;
    await expect(persistFixtures([])).rejects.toThrow("DATABASE_NOT_CONFIGURED");
    if(previous!==undefined) process.env.DATABASE_URL=previous;
  });
});
