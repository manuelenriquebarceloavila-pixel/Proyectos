import cors from "cors";
import express from "express";
import helmet from "helmet";
import { checkDatabase } from "./infrastructure/database";
import { fixturesRouter } from "./routes/fixtures";

export const app = express();

app.disable("x-powered-by");
app.use(helmet());
app.use(cors({ origin: process.env.WEB_ORIGIN ?? "http://localhost:3000" }));
app.use(express.json({ limit: "100kb" }));

app.get("/health", (_request, response) => {
  response.status(200).json({
    status: "ok",
    service: "football-intelligence-api",
    timestamp: new Date().toISOString()
  });
});

app.get("/ready", async (_request, response) => {
  try {
    const databaseReady = await checkDatabase();
    if (!databaseReady) {
      response.status(503).json({ status: "not_ready", dependency: "postgresql" });
      return;
    }
    response.status(200).json({ status: "ready", dependencies: { postgresql: "ok" } });
  } catch {
    response.status(503).json({ status: "not_ready", dependency: "postgresql" });
  }
});

app.use("/api/fixtures", fixturesRouter);

app.use((_request, response) => {
  response.status(404).json({ error: "NOT_FOUND" });
});
