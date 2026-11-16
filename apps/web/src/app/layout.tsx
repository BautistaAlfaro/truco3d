import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./launch-growth.css";
import { isSearchPreview } from "../lib/deployment-stage";

const base = process.env.NEXT_PUBLIC_SITE_URL?.trim() || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(base),
  title: { default: "Liar's Truco — Truco argentino 3D", template: "%s | Liar's Truco" },
  description: "Jugá al Truco argentino online con amigos en una pulpería 3D. La beta pública está prevista para diciembre de 2026.",
  applicationName: "Liar's Truco",
  robots: isSearchPreview(process.env) ? { index: false, follow: false } : { index: true, follow: true },
  icons: { icon: "/launch/scene.svg" }
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#100c0a" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="es-AR"><body className="antialiased bg-[#100c0a] text-[#f3e8d0]"><a className="lt-skip-link" href="#contenido-principal">Saltar al contenido principal</a>{children}</body></html>;
}
