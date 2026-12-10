import cors from "cors";
import express from "express";
import helmet from "helmet";
import { checkDatabase } from "./infrastructure/database";
import { fixturesRouter } from "./routes/fixtures";
import { analysisRouter } from "./routes/analysis";
import { playersRouter } from "./routes/players";
import { backtestRouter } from "./routes/backtest";
import { portfolioRouter } from "./routes/portfolio";
import { requirePrivateAccess } from "./middleware/private-access";
import { createRateLimiter } from "./middleware/rate-limit";

export const app = express();
app.disable("x-powered-by");
app.use(helmet());
app.use(cors({ origin: process.env.WEB_ORIGIN ?? "http://localhost:3000" }));
app.use(express.json({ limit: "100kb" }));

app.get("/health", (_request,response)=>response.status(200).json({status:"ok",service:"football-intelligence-api",timestamp:new Date().toISOString()}));
app.get("/ready",async(_request,response)=>{
  try{const databaseReady=await checkDatabase();if(!databaseReady){response.status(503).json({status:"not_ready",dependency:"postgresql"});return;}
  response.status(200).json({status:"ready",dependencies:{postgresql:"ok"}});}
  catch{response.status(503).json({status:"not_ready",dependency:"postgresql"});}
});
app.use("/api",createRateLimiter(120,60_000));
app.use("/api/private/sync",createRateLimiter(5,60_000));
app.use("/api/fixtures",requirePrivateAccess,createRateLimiter(10,60_000),fixturesRouter);
app.use("/api/analysis",requirePrivateAccess,analysisRouter);
app.use("/api/analysis/players",requirePrivateAccess,createRateLimiter(5,60_000),playersRouter);
app.use("/api/backtest",requirePrivateAccess,backtestRouter);
app.use("/api/private",requirePrivateAccess,portfolioRouter);
app.use((_request,response)=>response.status(404).json({error:"NOT_FOUND"}));
