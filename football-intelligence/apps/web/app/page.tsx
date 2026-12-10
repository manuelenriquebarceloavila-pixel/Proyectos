"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";

type Bet = {
  id: string; fixture_label: string; market: string; selection: string; bookmaker: string | null;
  decimal_odds: string; stake: string; model_probability: string | null; status: "pending" | "won" | "lost" | "void";
  placed_at: string; settled_at: string | null;
};
type Settings = { currency: string; bankroll: string; risk_per_bet_pct: string; max_daily_exposure_pct: string };
type Performance = { settled: number; won: number; lost: number; pending: number; voided: number; net_profit: string | number; yieldPct: number };

const API = "";
const money = (value: number, currency = "COP") => new Intl.NumberFormat("es-CO", {
  style: "currency", currency, maximumFractionDigits: currency === "COP" ? 0 : 2
}).format(value);

export default function HomePage() {
  const [accessKey, setAccessKey] = useState("");
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState("");
  const [settings, setSettings] = useState<Settings>({ currency: "COP", bankroll: "0", risk_per_bet_pct: "1", max_daily_exposure_pct: "5" });
  const [bets, setBets] = useState<Bet[]>([]);
  const [performance, setPerformance] = useState<Performance>({ settled: 0, won: 0, lost: 0, pending: 0, voided: 0, net_profit: 0, yieldPct: 0 });
  const [fixture, setFixture] = useState("");
  const [market, setMarket] = useState("1X2");
  const [selection, setSelection] = useState("");
  const [bookmaker, setBookmaker] = useState("");
  const [odds, setOdds] = useState("1.90");
  const [stake, setStake] = useState("");
  const [probability, setProbability] = useState("");
  const [evalProbability,setEvalProbability]=useState("55");
  const [evalOdds,setEvalOdds]=useState("1.90");
  const [marketOdds,setMarketOdds]=useState(["2.10","3.30","3.60"]);
  const [evaluation,setEvaluation]=useState<any>(null);
  const [busy, setBusy] = useState(false);

  const api = useCallback(async (path: string, init: RequestInit = {}) => {
    const response = await fetch(`${API}/api/private${path}`, {
      ...init, headers: { "Content-Type": "application/json", "x-app-access-key": accessKey, ...(init.headers ?? {}) }
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error ?? "No fue posible completar la operación");
    return data;
  }, [accessKey]);

  const load = useCallback(async () => {
    try {
      const [s, b, p] = await Promise.all([api("/settings"), api("/bets"), api("/performance")]);
      setSettings(s);
      setBets(b.bets);
      setPerformance(p);
      setConnected(true);
      setError("");
    } catch (e) {
      setConnected(false);
      setError(e instanceof Error ? e.message : "No se pudo conectar");
    }
  }, [api]);

  useEffect(() => {
    const saved = sessionStorage.getItem("fi-access-key");
    if (saved) setAccessKey(saved);
  }, []);
  useEffect(() => { if (accessKey) void load(); }, [accessKey, load]);

  const stats = useMemo(() => ({
    settled: Number(performance.settled),
    won: Number(performance.won),
    pending: Number(performance.pending),
    voided: Number(performance.voided),
    profit: Number(performance.net_profit),
    yield: Number(performance.yieldPct)
  }), [performance]);

    const saveSettings = async (event: FormEvent) => {
    event.preventDefault(); setBusy(true);
    try {
      const s = await api("/settings", { method: "PUT", body: JSON.stringify({
        currency: settings.currency, bankroll: Number(settings.bankroll),
        riskPerBetPct: Number(settings.risk_per_bet_pct), maxDailyExposurePct: Number(settings.max_daily_exposure_pct)
      }) });
      setSettings(s); setError("");
    } catch (e) { setError(e instanceof Error ? e.message : "Error guardando configuración"); }
    finally { setBusy(false); }
  };

  const addBet = async (event: FormEvent) => {
    event.preventDefault(); setBusy(true);
    try {
      await api("/bets", { method: "POST", body: JSON.stringify({
        fixtureLabel: fixture, market, selection, bookmaker, decimalOdds: Number(odds), stake: Number(stake),
        modelProbability: probability === "" ? null : Number(probability)/100
      }) });
      setFixture(""); setSelection(""); setStake(""); setProbability(""); await load();
    } catch (e) { setError(e instanceof Error ? e.message : "No se pudo guardar la apuesta"); }
    finally { setBusy(false); }
  };

  const evaluate = async (event: FormEvent) => {
    event.preventDefault(); setBusy(true); setEvaluation(null);
    try { const result=await api("/evaluate",{method:"POST",body:JSON.stringify({probability:Number(evalProbability)/100,decimalOdds:Number(evalOdds),marketOdds:marketOdds.map(Number)})}); setEvaluation(result); setError(""); }
    catch(e){setError(e instanceof Error?e.message:"No se pudo evaluar la cuota");}
    finally{setBusy(false);}
  };

  const settle = async (id: string, status: "won" | "lost" | "void") => {
    try { await api(`/bets/${id}/settle`, { method: "PATCH", body: JSON.stringify({ status }) }); await load(); }
    catch (e) { setError(e instanceof Error ? e.message : "No se pudo liquidar"); }
  };

  const riskAmount = Number(settings.bankroll) * Number(settings.risk_per_bet_pct) / 100;
  const suggestedStake = Math.min(riskAmount, Number(settings.bankroll) * 0.01);

  if (!connected) return (
    <main className="min-h-screen grid place-items-center px-5">
      <section className="w-full max-w-md rounded-3xl border border-white/10 bg-slate-900 p-8 shadow-2xl">
        <p className="text-xs font-bold tracking-[.25em] text-emerald-400">PRIVATE SPORTS LAB</p>
        <h1 className="mt-3 text-3xl font-black">Football <span className="text-emerald-400">Intelligence</span></h1>
        <p className="mt-3 text-sm leading-6 text-slate-400">Espacio personal de análisis, bankroll y seguimiento. Ingresa tu clave privada de acceso.</p>
        <form className="mt-7 space-y-4" onSubmit={e => { e.preventDefault(); sessionStorage.setItem("fi-access-key", accessKey); void load(); }}>
          <input type="password" value={accessKey} onChange={e => setAccessKey(e.target.value)} placeholder="Clave privada" className="w-full rounded-xl border border-white/10 bg-slate-950 px-4 py-3 outline-none focus:border-emerald-400" required />
          <button className="w-full rounded-xl bg-emerald-400 px-4 py-3 font-bold text-slate-950">Entrar al workspace</button>
        </form>
        {error && <p className="mt-4 text-sm text-rose-400">{error}</p>}
        <p className="mt-6 text-xs text-slate-500">La API debe tener APP_ACCESS_KEY y PostgreSQL configurados. No compartas esta clave.</p>
      </section>
    </main>
  );

  return (
    <main className="mx-auto min-h-screen max-w-7xl px-5 py-7 md:px-10">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-6">
        <div><p className="text-xs font-bold uppercase tracking-[.25em] text-emerald-400">Personal sports analytics</p><h1 className="mt-2 text-3xl font-black">Football <span className="text-emerald-400">Intelligence</span></h1><p className="mt-1 text-sm text-slate-400">Tu centro privado de análisis y control de apuestas</p></div>
        <div className="flex items-center gap-3"><a href="/suggestions" className="rounded-xl border border-emerald-400/30 px-3 py-2 text-xs text-emerald-300">Apuestas sugeridas</a><a href="/analysis" className="rounded-xl border border-white/10 px-3 py-2 text-xs text-slate-300">Partidos y análisis</a><span className="rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-2 text-xs text-emerald-300">● Sesión privada</span><button onClick={() => { sessionStorage.removeItem("fi-access-key"); setAccessKey(""); setConnected(false); }} className="rounded-xl border border-white/10 px-3 py-2 text-xs text-slate-300">Salir</button></div>
      </header>
      {error && <div className="mt-5 rounded-xl border border-rose-400/30 bg-rose-400/10 p-3 text-sm text-rose-300">{error}</div>}
      <section className="grid gap-4 py-7 sm:grid-cols-2 lg:grid-cols-4">
        <article className="rounded-2xl border border-white/10 bg-slate-900 p-5"><p className="text-xs text-slate-400">Bankroll registrado</p><p className="mt-3 text-2xl font-black">{money(Number(settings.bankroll),settings.currency)}</p><p className="mt-2 text-xs text-slate-500">Saldo inicial/configurado manualmente</p></article>
        <article className="rounded-2xl border border-white/10 bg-slate-900 p-5"><p className="text-xs text-slate-400">Resultado liquidado</p><p className={`mt-3 text-2xl font-black ${stats.profit>=0?"text-emerald-400":"text-rose-400"}`}>{money(stats.profit,settings.currency)}</p><p className="mt-2 text-xs text-slate-500">Ganancias netas registradas</p></article>
        <article className="rounded-2xl border border-white/10 bg-slate-900 p-5"><p className="text-xs text-slate-400">Yield / ROI sobre stake</p><p className="mt-3 text-2xl font-black">{stats.yield.toFixed(2)}%</p><p className="mt-2 text-xs text-slate-500">{stats.settled} apuestas liquidadas</p></article>
        <article className="rounded-2xl border border-white/10 bg-slate-900 p-5"><p className="text-xs text-slate-400">En curso</p><p className="mt-3 text-2xl font-black text-amber-300">{stats.pending}</p><p className="mt-2 text-xs text-slate-500">{stats.won} ganadas · {stats.settled-stats.won} perdidas · {stats.voided} anuladas</p></article>
      </section>
      <div className="grid gap-6 lg:grid-cols-[1.1fr_.9fr]">
        <section className="rounded-2xl border border-white/10 bg-slate-900 p-6">
          <div className="mb-5"><p className="text-xs tracking-widest text-emerald-400">01 / TRACKER</p><h2 className="mt-1 text-xl font-bold">Registrar apuesta</h2></div>
          <form onSubmit={addBet} className="grid gap-3 sm:grid-cols-2">
            <label className="text-xs text-slate-400 sm:col-span-2">Partido<input value={fixture} onChange={e=>setFixture(e.target.value)} placeholder="Ej. Arsenal vs Chelsea" required className="mt-1 w-full rounded-xl border border-white/10 bg-slate-950 px-3 py-3 text-sm text-white"/></label>
            <label className="text-xs text-slate-400">Mercado<select value={market} onChange={e=>setMarket(e.target.value)} className="mt-1 w-full rounded-xl border border-white/10 bg-slate-950 px-3 py-3 text-sm"><option>1X2</option><option>Over/Under</option><option>Ambos anotan</option><option>Doble oportunidad</option><option>Hándicap</option><option>Jugador</option><option>Otro</option></select></label>
            <label className="text-xs text-slate-400">Selección<input value={selection} onChange={e=>setSelection(e.target.value)} placeholder="Ej. Local gana" required className="mt-1 w-full rounded-xl border border-white/10 bg-slate-950 px-3 py-3 text-sm"/></label>
            <label className="text-xs text-slate-400">Cuota decimal<input type="number" min="1.01" step="0.01" value={odds} onChange={e=>setOdds(e.target.value)} required className="mt-1 w-full rounded-xl border border-white/10 bg-slate-950 px-3 py-3 text-sm"/></label>
            <label className="text-xs text-slate-400">Stake ({settings.currency})<input type="number" min="1" step="1" value={stake} onChange={e=>setStake(e.target.value)} required className="mt-1 w-full rounded-xl border border-white/10 bg-slate-950 px-3 py-3 text-sm"/></label>
            <label className="text-xs text-slate-400">Casa (opcional)<input value={bookmaker} onChange={e=>setBookmaker(e.target.value)} placeholder="Casa de apuestas" className="mt-1 w-full rounded-xl border border-white/10 bg-slate-950 px-3 py-3 text-sm"/></label>
            <label className="text-xs text-slate-400">Probabilidad propia % (opcional)<input type="number" min="0" max="100" step="0.1" value={probability} onChange={e=>setProbability(e.target.value)} placeholder="Ej. 56.5" className="mt-1 w-full rounded-xl border border-white/10 bg-slate-950 px-3 py-3 text-sm"/></label>
            <button disabled={busy} className="rounded-xl bg-emerald-400 px-4 py-3 font-bold text-slate-950 disabled:opacity-50 sm:col-span-2">{busy?"Guardando…":"Guardar apuesta"}</button>
          </form>
        </section>
        <section className="rounded-2xl border border-white/10 bg-slate-900 p-6">
          <p className="text-xs tracking-widest text-emerald-400">02 / DISCIPLINA</p><h2 className="mt-1 text-xl font-bold">Bankroll y límites</h2>
          <form onSubmit={saveSettings} className="mt-5 space-y-4">
            <label className="block text-xs text-slate-400">Bankroll actual<input type="number" min="0" step="1000" value={settings.bankroll} onChange={e=>setSettings({...settings,bankroll:e.target.value})} className="mt-1 w-full rounded-xl border border-white/10 bg-slate-950 px-3 py-3 text-sm"/></label>
            <label className="block text-xs text-slate-400">Moneda<select value={settings.currency} onChange={e=>setSettings({...settings,currency:e.target.value})} className="mt-1 w-full rounded-xl border border-white/10 bg-slate-950 px-3 py-3 text-sm"><option value="COP">COP · Peso colombiano</option><option value="USD">USD · Dólar</option><option value="EUR">EUR · Euro</option></select></label>
            <label className="block text-xs text-slate-400">Riesgo máximo por apuesta (%)<input type="number" min="0.1" max="5" step="0.1" value={settings.risk_per_bet_pct} onChange={e=>setSettings({...settings,risk_per_bet_pct:e.target.value})} className="mt-1 w-full rounded-xl border border-white/10 bg-slate-950 px-3 py-3 text-sm"/></label>
            <label className="block text-xs text-slate-400">Exposición diaria máxima (%)<input type="number" min="0.1" max="20" step="0.5" value={settings.max_daily_exposure_pct} onChange={e=>setSettings({...settings,max_daily_exposure_pct:e.target.value})} className="mt-1 w-full rounded-xl border border-white/10 bg-slate-950 px-3 py-3 text-sm"/></label>
            <div className="rounded-xl border border-emerald-400/20 bg-emerald-400/5 p-4"><p className="text-xs text-slate-400">Referencia de stake conservador (1% bankroll)</p><p className="mt-1 text-xl font-bold text-emerald-300">{money(suggestedStake,settings.currency)}</p><p className="mt-1 text-xs text-slate-500">No es una instrucción para apostar. Puedes registrar stakes diferentes.</p></div>
            <button disabled={busy} className="w-full rounded-xl border border-white/15 px-4 py-3 text-sm font-semibold disabled:opacity-50">Guardar configuración</button>
          </form>
        </section>
      </div>
      <section className="mt-6 rounded-2xl border border-white/10 bg-slate-900 p-6">
        <div><p className="text-xs tracking-widest text-emerald-400">03 / ODDS LAB</p><h2 className="mt-1 text-xl font-bold">Evaluador de cuotas y valor esperado</h2><p className="mt-1 text-sm text-slate-400">Introduce tu probabilidad y las cuotas del mismo mercado 1X2 para retirar el margen del operador.</p></div>
        <form onSubmit={evaluate} className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <label className="text-xs text-slate-400">Probabilidad estimada (%)<input type="number" min="0.1" max="99.9" step="0.1" value={evalProbability} onChange={e=>setEvalProbability(e.target.value)} className="mt-1 w-full rounded-xl border border-white/10 bg-slate-950 px-3 py-3 text-sm"/></label>
          <label className="text-xs text-slate-400">Cuota a evaluar<input type="number" min="1.01" step="0.01" value={evalOdds} onChange={e=>setEvalOdds(e.target.value)} className="mt-1 w-full rounded-xl border border-white/10 bg-slate-950 px-3 py-3 text-sm"/></label>
          {marketOdds.map((v,i)=><label key={i} className="text-xs text-slate-400">Cuota {["Local","Empate","Visitante"][i]}<input type="number" min="1.01" step="0.01" value={v} onChange={e=>setMarketOdds(marketOdds.map((x,j)=>i===j?e.target.value:x))} className="mt-1 w-full rounded-xl border border-white/10 bg-slate-950 px-3 py-3 text-sm"/></label>)}
          <button disabled={busy} className="rounded-xl bg-emerald-400 px-4 py-3 font-bold text-slate-950 disabled:opacity-50 sm:col-span-2 lg:col-span-5">Calcular valor esperado</button>
        </form>
        {evaluation&&<div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl bg-slate-950 p-4"><p className="text-xs text-slate-500">EV por unidad</p><p className={`mt-2 text-xl font-black ${evaluation.expectedValuePerUnit>0?"text-emerald-300":"text-rose-300"}`}>{(evaluation.expectedValuePerUnit*100).toFixed(2)}%</p></div>
          <div className="rounded-xl bg-slate-950 p-4"><p className="text-xs text-slate-500">Probabilidad implícita</p><p className="mt-2 text-xl font-black">{(evaluation.rawImpliedProbability*100).toFixed(2)}%</p></div>
          <div className="rounded-xl bg-slate-950 p-4"><p className="text-xs text-slate-500">Margen 1X2</p><p className="mt-2 text-xl font-black">{(evaluation.marketOverround*100).toFixed(2)}%</p></div>
          <div className="rounded-xl bg-slate-950 p-4"><p className="text-xs text-slate-500">Estado del cálculo</p><p className="mt-2 text-sm font-bold text-amber-300">{evaluation.signal==="POSITIVE_MATHEMATICAL_EDGE_UNVALIDATED"?"Ventaja no validada":"Sin ventaja matemática"}</p></div>
        </div>}
        {evaluation&&<p className="mt-4 rounded-xl border border-amber-400/20 bg-amber-400/5 p-3 text-xs leading-5 text-amber-200">{evaluation.warning} El Kelly mostrado por el sistema es solo ilustrativo y no debe utilizarse hasta validar el modelo fuera de muestra.</p>}
      </section>
      <section className="mt-6 rounded-2xl border border-white/10 bg-slate-900 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs tracking-widest text-emerald-400">04 / HISTORIAL</p><h2 className="mt-1 text-xl font-bold">Últimas apuestas</h2></div><button onClick={()=>void load()} className="rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-300">Actualizar</button></div>
        <div className="mt-5 overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm"><thead className="text-xs text-slate-500"><tr><th className="pb-3">Partido / selección</th><th>Mercado</th><th>Cuota</th><th>Stake</th><th>Estado</th><th>Liquidar</th></tr></thead><tbody>{bets.map(b=><tr key={b.id} className="border-t border-white/5"><td className="py-3"><p className="font-semibold">{b.fixture_label}</p><p className="mt-1 text-xs text-slate-500">{b.selection}</p></td><td className="text-slate-400">{b.market}</td><td>{Number(b.decimal_odds).toFixed(2)}</td><td>{money(Number(b.stake),settings.currency)}</td><td><span className={`rounded-full px-2 py-1 text-xs ${b.status==="won"?"bg-emerald-400/10 text-emerald-300":b.status==="lost"?"bg-rose-400/10 text-rose-300":b.status==="void"?"bg-slate-700 text-slate-300":"bg-amber-400/10 text-amber-300"}`}>{b.status==="won"?"Ganada":b.status==="lost"?"Perdida":b.status==="void"?"Anulada":"Pendiente"}</span></td><td>{b.status==="pending"?<div className="flex gap-1"><button onClick={()=>void settle(b.id,"won")} className="rounded bg-emerald-400/10 px-2 py-1 text-xs text-emerald-300">Ganó</button><button onClick={()=>void settle(b.id,"lost")} className="rounded bg-rose-400/10 px-2 py-1 text-xs text-rose-300">Perdió</button><button onClick={()=>void settle(b.id,"void")} className="rounded bg-slate-700 px-2 py-1 text-xs">Anular</button></div>:<span className="text-xs text-slate-600">Cerrada</span>}</td></tr>)}</tbody></table>{bets.length===0&&<p className="py-8 text-center text-sm text-slate-500">Aún no hay apuestas registradas.</p>}</div>
      </section>
      <footer className="mt-8 border-t border-white/10 py-5 text-xs leading-5 text-slate-500">Las probabilidades y valores esperados son estimaciones, no garantías. No persigas pérdidas ni aumentes stakes para recuperar dinero. Usa únicamente dinero que puedas permitirte perder.</footer>
    </main>
  );
}
