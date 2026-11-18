import type { Metadata } from "next";
import { TorneosClient } from "./TorneosClient";

export const metadata: Metadata = {
  title: "Torneos Online de Truco Argentino 3D | Liar's Truco",
  description:
    "Creá o sumate a llaves eliminatorias online de Truco Argentino 3D en la pulpería. Torneos de 4 y 8 jugadores a 15 o 30 puntos."
};

export default function TorneosPage() {
  return <TorneosClient />;
}
