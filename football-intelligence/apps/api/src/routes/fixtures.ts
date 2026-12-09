import { Router } from "express";
import { configuredProviders } from "../providers";
import { databasePool } from "../infrastructure/database";
import { persistFixtures } from "../infrastructure/fixture-repository";

export const fixturesRouter = Router();

function isIsoDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\\d{4}-\\d{2}-\\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

fixturesRouter.get("/", async (request, response) => {
  const dateFrom = request.query.dateFrom;
  const dateTo = request.query.dateTo ?? dateFrom;
  if (!isIsoDate(dateFrom) || !isIsoDate(dateTo) || dateFrom > dateTo) {
    response.status(400).json({ error: "INVALID_DATE_RANGE", message: "Use dateFrom/dateTo in YYYY-MM-DD format." });
    return;
  }
  const days=(new Date(`${dateTo}T00:00:00Z`).getTime()-new Date(`${dateFrom}T00:00:00Z`).getTime())/86400000+1;
  if(days>31){response.status(400).json({error:"DATE_RANGE_TOO_LARGE",message:"Maximum range is 31 days."});return;}
  const providers = configuredProviders();
  if (providers.length === 0) {
    response.status(503).json({error:"NO_PROVIDERS_CONFIGURED",message:"Configure at least one football data provider in the API environment."});
    return;
  }
  const settled = await Promise.allSettled(providers.map(provider=>provider.getFixtures({dateFrom,dateTo:dateTo as string})));
  const fixtures = settled.flatMap(result=>result.status==="fulfilled"?result.value:[]);
  const providerErrors = settled.flatMap((result,index)=>result.status==="rejected"?[{provider:providers[index].name,message:"Provider unavailable; see server logs."}]:[]);
  const publicFixtures=fixtures.map(({raw:_raw,...fixture})=>fixture);
  let persistence: {inserted:number;updated:number;skipped:number}|null=null;
  let persistenceWarning:string|null=null;
  if(databasePool && fixtures.length){
    try{persistence=await persistFixtures(fixtures);}
    catch{persistenceWarning="Fixtures retrieved but could not be persisted; check database migrations and API logs.";}
  }
  response.status(providerErrors.length===providers.length?502:200).json({
    fixtures:publicFixtures,providersQueried:providers.length,providersFailed:providerErrors,
    partial:providerErrors.length>0,persistence,persistenceWarning
  });
});
