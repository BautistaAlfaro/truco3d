import type { Metadata } from "next";
import { JugarClient } from "./JugarClient";

interface JugarPageProps {
  searchParams?: { room?: string };
}

export async function generateMetadata({ searchParams }: JugarPageProps): Promise<Metadata> {
  const hasPrivateRoom = Boolean(searchParams?.room?.trim());
  return {
    title: hasPrivateRoom
      ? "Unirse a Sala Privada"
      : "Jugar al Truco Argentino 3D Online Gratis (1v1 y 2v2)",
    description:
      "Entrá directo a la mesa de Liar's Truco en 3D. Elegí 1v1 o 2v2 con señas privadas, practicá contra Don Renzo o creá una sala por enlace.",
    alternates: {
      canonical: "/jugar"
    },
    robots: hasPrivateRoom
      ? { index: false, follow: true }
      : { index: true, follow: true }
  };
}

export default function JugarPage() {
  return <JugarClient />;
}
