"use client";
import {useEffect,useState} from "react";
type Bin={range:[number,number];count:number;meanPredicted:number;observedFrequency:number};
type Calibration={outcome:string;bins:Bin[]};
type Result={model:string;window:number;period:{from:string;to:string};matchesEvaluated:number;matchesSkippedForHistory:number;brierScore?:number;logLoss?:number;accuracy?:number;calibration?:Calibration[];calibrated:boolean;reason?:string;warning?:string};
const API=process.env.NEXT_PUBLIC_API_URL??"http://localhost:4000";
const localDate=(d:Date)=>new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,10);
export default function BacktestPage(){
 const today=localDate(new Date());
 const [from,setFrom]=useState(localDate(new Date(Date.now()-90*86400000)));
 const [to,setTo]=useState(today);
 const [window,setWindow]=useState("10");
 const [key,setKey]=useState("");
 const [result,setResult]=useState<Result|null>(null);
 const [error,setError]=useState("");
 const [busy,setBusy]=useState(false);
 useEffect(()=>setKey(sessionStorage.getItem("fi-access-key")??""),[]);
 async function run(){
  if(!key){setError("Inicia sesión primero desde el panel privado.");return;}
  setBusy(true);setError("");setResult(null);
  try{
   const url=new URL(`${API}/api/backtest`);
   url.searchParams.set("from",from);url.searchParams.set("to",to);url.searchParams.set("window",window);
   const response=await fetch(url.toString(),{headers:{"x-app-access-key":key}});
   const data=await response.json();if(!response.ok)throw new Error(data.error??"No se pudo ejecutar el backtest");
   setResult(data);
  }catch(e){setError(e instanceof Error?e.message:"Error ejecutando backtest");}
  finally{setBusy(false);}
 }
 return <main className="mx-auto min-h-screen max-w-6xl px-5 py-8 md:px-10">
  <header className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-6"><div><p className="text-xs font-bold tracking-[.25em] text-emerald-400">MODEL VALIDATION LAB</p><h1 className="mt-2 text-3xl font-black">Backtesting y <span className="text-emerald-400">calibración</span></h1><p className="mt-2 text-sm text-slate-400">Pruebas temporales sobre resultados históricos disponibles, sin utilizar partidos futuros.</p></div><a href="/analysis" className="rounded-xl border border-white/10 px-4 py-2 text-sm">Volver a partidos</a></header>
  <section className="mt-6 rounded-2xl border border-white/10 bg-slate-900 p-5"><div className="grid gap-3 sm:grid-cols-4"><label className="text-xs text-slate-400">Desde<input type="date" value={from} onChange={e=>setFrom(e.target.value)} className="mt-1 block w-full rounded-xl border border-white/10 bg-slate-950 px-3 py-3 text-sm"/></label><label className="text-xs text-slate-400">Hasta<input type="date" value={to} onChange={e=>setTo(e.target.value)} className="mt-1 block w-full rounded-xl border border-white/10 bg-slate-950 px-3 py-3 text-sm"/></label><label className="text-xs text-slate-400">Ventana de forma<select value={window} onChange={e=>setWindow(e.target.value)} className="mt-1 block w-full rounded-xl border border-white/10 bg-slate-950 px-3 py-3 text-sm"><option value="5">5 partidos</option><option value="10">10 partidos</option><option value="20">20 partidos</option></select></label><button onClick={()=>void run()} disabled={busy} className="self-end rounded-xl bg-emerald-400 px-4 py-3 text-sm font-bold text-slate-950 disabled:opacity-50">{busy?"Calculando…":"Ejecutar backtest"}</button></div><p className="mt-3 text-xs text-slate-500">Se evalúan hasta 1.000 partidos de la ventana solicitada, con hasta dos años previos para construir historial. Requiere datos históricos previamente sincronizados.</p></section>
  {error&&<p className="mt-4 rounded-xl border border-rose-400/30 bg-rose-400/10 p-3 text-sm text-rose-300">{error}</p>}
  {result&&<><section className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4"><div className="rounded-2xl border border-white/10 bg-slate-900 p-5"><p className="text-xs text-slate-500">Partidos evaluados</p><p className="mt-2 text-2xl font-black">{result.matchesEvaluated}</p></div><div className="rounded-2xl border border-white/10 bg-slate-900 p-5"><p className="text-xs text-slate-500">Brier score (menor mejor)</p><p className="mt-2 text-2xl font-black">{result.brierScore?.toFixed(4)??"—"}</p></div><div className="rounded-2xl border border-white/10 bg-slate-900 p-5"><p className="text-xs text-slate-500">Log loss (menor mejor)</p><p className="mt-2 text-2xl font-black">{result.logLoss?.toFixed(4)??"—"}</p></div><div className="rounded-2xl border border-white/10 bg-slate-900 p-5"><p className="text-xs text-slate-500">Acierto 1X2</p><p className="mt-2 text-2xl font-black">{result.accuracy===undefined?"—":(result.accuracy*100).toFixed(1)+"%"}</p></div></section>
  <section className="mt-6 rounded-2xl border border-white/10 bg-slate-900 p-5"><div className="flex flex-wrap justify-between gap-2"><div><h2 className="text-lg font-bold">Calibración por mercado 1X2</h2><p className="mt-1 text-xs text-slate-500">Compara probabilidad media predicha frente a frecuencia observada.</p></div><span className="rounded-full bg-amber-400/10 px-3 py-1 text-xs text-amber-300">{result.calibrated?"Calibrado":"No calibrado"}</span></div>{result.calibration?.map(c=><div key={c.outcome} className="mt-5"><h3 className="mb-2 text-sm font-semibold">{c.outcome==="homeWin"?"Victoria local":c.outcome==="draw"?"Empate":"Victoria visitante"}</h3><div className="space-y-2">{c.bins.map(b=><div key={b.range[0]} className="grid grid-cols-[76px_1fr_1fr_52px] items-center gap-2 text-xs"><span className="text-slate-500">{Math.round(b.range[0]*100)}–{Math.round(b.range[1]*100)}%</span><div className="h-2 overflow-hidden rounded-full bg-slate-800"><div className="h-full rounded-full bg-emerald-400" style={{width:`${b.meanPredicted*100}%`}}/></div><div className="h-2 overflow-hidden rounded-full bg-slate-800"><div className="h-full rounded-full bg-sky-400" style={{width:`${b.observedFrequency*100}%`}}/></div><span className="text-right text-slate-500">n={b.count}</span></div>)}</div></div>)}<div className="mt-4 flex flex-wrap gap-4 text-xs text-slate-400"><span><span className="mr-1 inline-block h-2 w-2 rounded-full bg-emerald-400"/>Predicho</span><span><span className="mr-1 inline-block h-2 w-2 rounded-full bg-sky-400"/>Observado</span></div></section>
  <p className="mt-4 rounded-xl border border-amber-400/20 bg-amber-400/5 p-4 text-xs leading-5 text-amber-200">{result.warning??"No hay suficientes datos para calcular métricas."} Se necesita una muestra amplia y estable por competición antes de considerar calibrado el modelo.</p></>}
 </main>;
}
