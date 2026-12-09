import cors from "cors";
import express from "express";
import helmet from "helmet";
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

app.use("/api/fixtures", fixturesRouter);

app.use((_request, response) => {
  response.status(404).json({ error: "NOT_FOUND" });
});
