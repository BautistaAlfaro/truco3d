import type { Metadata } from "next";
import { PulperiaSeoLayout } from "../../components/seo/PulperiaSeoLayout";

export const metadata: Metadata = {
  title: "Jerarquía y Valor de las Cartas del Truco Argentino",
  description:
    "Tabla completa de mayor a menor con las 14 jerarquías del Truco Argentino: 1 de Espada, 1 de Basto, 7 de Espada, 7 de Oro, los Tres, Dos, Anchos Falsos y Sietes Falsos.",
  alternates: {
    canonical: "/jerarquia-cartas-truco"
  }
};

const TIERS = [
  { rank: "1° (Más fuerte)", cards: "1 de Espada (Ancho de Espada)", group: "Carta Brava" },
  { rank: "2°", cards: "1 de Basto (Ancho de Basto)", group: "Carta Brava" },
  { rank: "3°", cards: "7 de Espada", group: "Carta Brava" },
  { rank: "4°", cards: "7 de Oro", group: "Carta Brava" },
  { rank: "5°", cards: "Todos los 3 (Espada, Basto, Oro, Copa)", group: "Altas" },
  { rank: "6°", cards: "Todos los 2 (Espada, Basto, Oro, Copa)", group: "Altas" },
  { rank: "7°", cards: "1 de Oro y 1 de Copa (Anchos Falsos)", group: "Medias" },
  { rank: "8°", cards: "Todos los 12 (Reyes)", group: "Negras / Figuras" },
  { rank: "9°", cards: "Todos los 11 (Caballos)", group: "Negras / Figuras" },
  { rank: "10°", cards: "Todos los 10 (Sotas)", group: "Negras / Figuras" },
  { rank: "11°", cards: "7 de Basto y 7 de Copa (Sietes Falsos)", group: "Bajas" },
  { rank: "12°", cards: "Todos los 6", group: "Bajas" },
  { rank: "13°", cards: "Todos los 5", group: "Bajas" },
  { rank: "14° (Más débil)", cards: "Todos los 4", group: "Bajas" }
];

export default function JerarquiaCartasPage() {
  return (
    <PulperiaSeoLayout
      title="Jerarquía de Cartas del Truco Argentino"
      subtitle="Orden oficial de mayor a menor para ganar cada baza, desde las cuatro bravas hasta el cuatro."
      activePath="/jerarquia-cartas-truco"
    >
      <div className="overflow-hidden rounded-2xl border border-[#c59b4f]/30 bg-[#1a0f0a]">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="border-b border-[#c59b4f]/25 bg-[#120a07] text-[11px] font-mono uppercase tracking-wider text-[#c59b4f]">
              <th className="py-3 px-4">Posición</th>
              <th className="py-3 px-4">Naipes</th>
              <th className="py-3 px-4">Categoría</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#c59b4f]/15">
            {TIERS.map((tier) => (
              <tr key={tier.rank} className="hover:bg-[#23150e]/60">
                <td className="py-3 px-4 font-mono text-xs text-[#c59b4f] font-bold">{tier.rank}</td>
                <td className="py-3 px-4 font-serif text-[#f3e6cc]">{tier.cards}</td>
                <td className="py-3 px-4 text-xs text-[#bfa984]">{tier.group}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </PulperiaSeoLayout>
  );
}
