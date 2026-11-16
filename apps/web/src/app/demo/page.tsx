import type { Metadata } from "next";
import { DemoClient } from "./DemoClient";

export const metadata: Metadata = {
  title: "Demo Jugable: La Mano Perfecta (33 de Envido) — Liar's Truco",
  description:
    "Jugá gratis una mano guiada de Truco Argentino 2v2 en 3D con 1 de Espadas, 7 de Espadas y 6 de Espadas (33 de Envido) contra Don Renzo y aprendé Envido y Truco paso a paso.",
  alternates: {
    canonical: "/demo"
  }
};

export default function DemoPage() {
  return <DemoClient />;
}
