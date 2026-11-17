import type { Metadata, Viewport } from "next";
import { resolveSiteOrigin } from "../lib/site-origin";
import "./globals.css";
import "./launch-growth.css";

export const metadata: Metadata = {
  metadataBase: new URL(resolveSiteOrigin()),
  title: { default: "Liar's Truco — Truco argentino 3D", template: "%s | Liar's Truco" },
  description: "Jugá al Truco argentino online con amigos en una pulpería 3D. La beta pública está prevista para diciembre de 2026.",
  applicationName: "Liar's Truco",
  robots: { index: true, follow: true },
  icons: { icon: "/launch/scene.svg" }
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#100c0a" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="es-AR"><body className="antialiased bg-[#100c0a] text-[#f3e8d0]">{children}</body></html>;
}
