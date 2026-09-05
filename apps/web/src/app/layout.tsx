import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Liar's Truco — Truco Argentino 3D Multijugador",
  description: "Truco Argentino multijugador online en tiempo real, atmósfera de terror psicológico y apuestas oscuras."
};

export default function RootLayout({
  children
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es">
      <body className="antialiased bg-[#080605] text-[#e7e5e4] w-screen h-screen overflow-hidden">
        {children}
      </body>
    </html>
  );
}
