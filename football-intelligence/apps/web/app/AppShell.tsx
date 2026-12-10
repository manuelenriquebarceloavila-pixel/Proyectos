import Link from "next/link";
const items = [
  { href: "/", label: "Panel principal", icon: "▦" },
  { href: "/analysis", label: "Partidos y análisis", icon: "◷" },
  { href: "/analysis/shooters", label: "Pateadores", icon: "⚽" },
  { href: "/analysis/backtest", label: "Backtesting", icon: "▤" },
  { href: "/suggestions", label: "Centro de análisis", icon: "✦" }
];
export default function AppShell({ children }: { children: React.ReactNode }) {
  return <div className="fi-app">
    <aside className="fi-sidebar">
      <Link href="/" className="fi-brand"><span className="fi-brand-mark">F</span><span>FOOTBALL <b>INTELLIGENCE</b><small>SPORTS DATA PLATFORM</small></span></Link>
      <div className="fi-side-label">WORKSPACE</div>
      <nav className="fi-nav">{items.map(item => <Link key={item.href} href={item.href} className="fi-nav-link"><span className="fi-nav-icon">{item.icon}</span>{item.label}</Link>)}</nav>
      <div className="fi-sidebar-bottom"><span className="fi-live-dot"/> SISTEMA DE ANÁLISIS <small>Datos y métricas deportivas</small></div>
    </aside>
    <div className="fi-main">
      <div className="fi-topbar"><div><span className="fi-top-kicker">CENTRO DE INTELIGENCIA</span><strong>Football Intelligence</strong></div><div className="fi-top-status"><span className="fi-live-dot"/> ENTORNO PRIVADO</div></div>
      <div className="fi-content">{children}</div>
    </div>
  </div>;
}