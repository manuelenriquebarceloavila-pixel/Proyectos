const modules = [
  ["En vivo", "Marcadores y eventos en directo", "LIVE"],
  ["Partidos", "Calendario y próximos encuentros", "FIX"],
  ["Estadísticas", "xG, posesión, tiros y tendencias", "DATA"],
  ["Predicciones", "Probabilidades y modelos explicables", "AI"],
  ["Parley inteligente", "Cuotas, valor esperado y riesgo", "EV"]
];

export default function HomePage() {
  return (
    <main className="mx-auto min-h-screen max-w-7xl px-5 py-8 md:px-10">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-6">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.28em] text-emerald-400">Sports data lab</p>
          <h1 className="mt-2 text-3xl font-black tracking-tight md:text-4xl">Football <span className="text-emerald-400">Intelligence</span></h1>
          <p className="mt-2 text-sm text-slate-400">Centro de análisis y rendimiento futbolístico</p>
        </div>
        <span className="rounded-full border border-emerald-400/30 bg-emerald-400/10 px-4 py-2 text-xs font-semibold text-emerald-300">PLATAFORMA EN CONSTRUCCIÓN</span>
      </header>

      <section className="py-10">
        <div className="rounded-3xl border border-white/10 bg-slate-900/70 p-7 shadow-2xl md:p-10">
          <p className="text-sm font-semibold text-emerald-400">DATA · MODELOS · CONTEXTO</p>
          <h2 className="mt-3 max-w-3xl text-3xl font-bold leading-tight md:text-5xl">El fútbol explicado a través de los datos.</h2>
          <p className="mt-4 max-w-2xl text-sm leading-6 text-slate-400 md:text-base">Una plataforma para explorar partidos, comparar equipos, estudiar tendencias y consultar estimaciones estadísticas transparentes.</p>
          <div className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-4">
            {[["01", "Datos verificables"], ["02", "Modelos medibles"], ["03", "Análisis histórico"], ["04", "Riesgo explícito"]].map(([number, label]) => (
              <div key={number} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                <p className="text-2xl font-black text-emerald-400">{number}</p>
                <p className="mt-2 text-xs text-slate-300">{label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section>
        <div className="mb-5 flex items-end justify-between">
          <div><p className="text-xs uppercase tracking-widest text-slate-500">Workspace</p><h3 className="mt-1 text-xl font-bold">Módulos de análisis</h3></div>
          <span className="text-xs text-slate-500">Versión 0.1.0</span>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {modules.map(([title, description, code]) => (
            <article key={code} className="rounded-2xl border border-white/10 bg-slate-900/60 p-5 transition hover:border-emerald-400/40">
              <div className="flex items-center justify-between"><span className="text-xs font-bold tracking-widest text-emerald-400">{code}</span><span className="text-slate-600">↗</span></div>
              <h4 className="mt-5 text-lg font-bold">{title}</h4>
              <p className="mt-2 text-sm leading-6 text-slate-400">{description}</p>
              <p className="mt-5 text-xs font-semibold text-slate-500">EN DESARROLLO</p>
            </article>
          ))}
        </div>
      </section>

      <footer className="mt-12 border-t border-white/10 py-6 text-xs leading-5 text-slate-500">
        Las predicciones son estimaciones estadísticas basadas en datos disponibles. No garantizan resultados deportivos. Las cuotas y estadísticas externas se mostrarán con su fuente y hora de actualización.
      </footer>
    </main>
  );
}
