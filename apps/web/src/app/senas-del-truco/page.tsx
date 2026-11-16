import type { Metadata } from "next";
import { PulperiaSeoLayout } from "../../components/seo/PulperiaSeoLayout";

export const metadata: Metadata = {
  title: "Señas del Truco Argentino: Gestos Oficiales para Jugar en Pareja",
  description:
    "Conocé todas las señas tradicionales del Truco Argentino en 2v2 y cómo enviarlas en secreto a tu compañero en Liar's Truco 3D sin que los rivales las vean.",
  alternates: {
    canonical: "/senas-del-truco"
  }
};

const SIGNALS = [
  { gesture: "Levantar las Cejas", meaning: "1 de Espada (Ancho de Espada)", key: "Tecla Q → Arriba" },
  { gesture: "Guiñar un Ojo", meaning: "1 de Basto (Ancho de Basto)", key: "Tecla Q → Izquierda" },
  { gesture: "Morder el Labio / Tirar Beso", meaning: "7 de Espada o 7 de Oro", key: "Tecla Q → Abajo" },
  { gesture: "Mueca a la Derecha", meaning: "Cartas Altas (3 o 2)", key: "Tecla Q → Derecha" },
  { gesture: "Mueca a la Izquierda", meaning: "Sin juego / Mentira / Vení", key: "Tecla Q → Diagonal" }
];

export default function SenasTrucoPage() {
  return (
    <PulperiaSeoLayout
      title="Señas del Truco Argentino (Modo 2v2)"
      subtitle="Comunicá tus cartas fuertes a tu compañero en tiempo real. En Liar's Truco 3D las señas viajan cifradas al socket de tu pareja."
      activePath="/senas-del-truco"
    >
      <div className="grid sm:grid-cols-2 gap-4">
        {SIGNALS.map((sig) => (
          <div key={sig.gesture} className="rounded-2xl border border-[#c59b4f]/30 bg-[#1a0f0a] p-5 space-y-1.5">
            <div className="text-[11px] font-mono uppercase tracking-wider text-[#c59b4f]">
              {sig.key}
            </div>
            <h2 className="font-serif font-bold text-lg text-[#f3e6cc]">{sig.gesture}</h2>
            <p className="text-sm text-[#bfa984]">{sig.meaning}</p>
          </div>
        ))}
      </div>
    </PulperiaSeoLayout>
  );
}
