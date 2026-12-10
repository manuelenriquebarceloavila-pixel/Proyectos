import type { Metadata } from "next";
import "./globals.css";
import AppShell from "./AppShell";
export const metadata: Metadata = {
  title: "Football Intelligence",
  description: "Plataforma de análisis, estadísticas y rendimiento futbolístico basada en datos."
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="es"><body><AppShell>{children}</AppShell></body></html>;
}