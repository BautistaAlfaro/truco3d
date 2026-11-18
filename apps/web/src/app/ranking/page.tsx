import type { Metadata } from "next";
import { RankingClient } from "./RankingClient";

export const metadata: Metadata = {
  title: "Ranking y Estadísticas | Liar's Truco",
  description:
    "Consultá tus rachas de victorias, 33 de Envido y el ranking de la pulpería en Liar's Truco 3D."
};

export default function RankingPage() {
  return <RankingClient />;
}
