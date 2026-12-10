import { Router } from "express";
import { configuredProviders } from "../providers";
import { databasePool } from "../infrastructure/database";
import { persistFixtures } from "../infrastructure/fixture-repository";
import type { FootballProvider, NormalizedFixture } from "../domain/fixture";

export const fixturesRouter = Router();
function isIsoDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}
function addDays(date:string,days:number):string{
 const value=new Date(`${date}T00:00:00.000Z`);value.setUTCDate(value.getUTCDate()+days);return value.toISOString().slice(0,10);
}
async function queryProvider(provider:FootballProvider,dateFrom:string,dateTo:string):Promise<NormalizedFixture[]>{
 if(provider.name!=="thesportsdb")return provider.getFixtures({dateFrom,dateTo});
 const results:NormalizedFixture[]=[];
 for(let start=dateFrom;start<=dateTo;){
  const end=addDays(start,Math.min(6,Math.round((Date.parse(dateTo)-Date.parse(start))/86400000)));
  results.push(...await provider.getFixtures({dateFrom:start,dateTo:end}));
  start=addDays(end,1);
 }
 return results;
}

fixturesRouter.get("/", async (request, response) => {
 const dateFrom=request.query.dateFrom;
 const dateTo=request.query.dateTo??dateFrom;
 if(!isIsoDate(dateFrom)||!isIsoDate(dateTo)||dateFrom>dateTo){
  response.status(400).json({error:"INVALID_DATE_RANGE",message:"Use dateFrom/dateTo in YYYY-MM-DD format."});return;
 }
 const days=(Date.parse(`${dateTo}T00:00:00Z`)-Date.parse(`${dateFrom}T00:00:00Z`))/86400000+1;
 if(days>31){response.status(400).json({error:"DATE_RANGE_TOO_LARGE",message:"Maximum range is 31 days."});return;}
 const providers=configuredProviders();
 if(!providers.length){response.status(503).json({error:"NO_PROVIDERS_CONFIGURED",message:"Configure at least one football data provider in the API environment."});return;}
 const settled=await Promise.allSettled(providers.map(p=>queryProvider(p,dateFrom,dateTo as string)));
 const fixtures=settled.flatMap(r=>r.status==="fulfilled"?r.value:[]);
 const providerErrors=settled.flatMap((r,i)=>r.status==="rejected"?[{provider:providers[i].name,message:"Provider unavailable; see server logs."}]:[]);
 const publicFixtures=fixtures.map(({raw:_raw,...fixture})=>fixture);
 let persistence:{inserted:number;updated:number;skipped:number}|null=null;
 let persistenceWarning:string|null=null;
 if(databasePool&&fixtures.length){try{persistence=await persistFixtures(fixtures);}catch{persistenceWarning="Fixtures retrieved but could not be persisted; check migrations and API logs.";}}
 response.status(providerErrors.length===providers.length?502:200).json({fixtures:publicFixtures,providersQueried:providers.length,providersFailed:providerErrors,partial:providerErrors.length>0,persistence,persistenceWarning});
});
