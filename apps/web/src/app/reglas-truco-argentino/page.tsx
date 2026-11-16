import type { Metadata } from "next";
import { PulperiaSeoLayout } from "../../components/seo/PulperiaSeoLayout";

export const metadata: Metadata = {
  title: "Reglas del Truco Argentino: Cómo Jugar, Envido, Truco y Puntos",
  description:
    "Aprendé las reglas oficiales del Truco Argentino en 1v1 y 2v2: cómo se reparten las cartas, cómo se canta el Envido, Real Envido, Falta Envido, Truco, Retruco, Vale Cuatro y pardas.",
  alternates: {
    canonical: "/reglas-truco-argentino"
  }
};

export default function ReglasTrucoPage() {
  return (
    <PulperiaSeoLayout
      title="Reglas del Truco Argentino"
      subtitle="Todo lo que necesitás para dominar una partida a 15 o 30 puntos en 1v1 o 2v2, respetando el reglamento clásico de mesa."
      activePath="/reglas-truco-argentino"
    >
      <section className="rounded-2xl border border-[#c59b4f]/25 bg-[#1a0f0a] p-6 space-y-3">
        <h2 className="text-xl font-serif font-bold text-[#c59b4f]">1. Objetivo y Baraja</h2>
        <p className="text-sm text-[#e3d4b7] leading-relaxed">
          Se juega con la baraja española de <strong>40 cartas</strong> (sin ochos, nueves ni comodines). El objetivo es sumar primero <strong>15 puntos</strong> (o <strong>30 puntos</strong> divididos en 15 malas y 15 buenas). Cada mano reparte 3 cartas por jugador y consta de hasta 3 bazas.
        </p>
      </section>

      <section className="rounded-2xl border border-[#c59b4f]/25 bg-[#1a0f0a] p-6 space-y-4">
        <h2 className="text-xl font-serif font-bold text-[#c59b4f]">2. El Envido (Solo en la Primera Baza)</h2>
        <p className="text-sm text-[#e3d4b7] leading-relaxed">
          Antes de jugar la segunda carta de la mano, un jugador puede cantar <strong>Envido</strong> apostando al mayor puntaje combinado de cartas del mismo palo (20 + la suma de dos cartas del mismo palo; las figuras 10, 11 y 12 valen 0).
        </p>
        <div className="grid sm:grid-cols-3 gap-3 text-xs">
          <div className="rounded-xl bg-[#120a07] border border-[#c59b4f]/20 p-4">
            <div className="font-bold text-[#f3e6cc]">Envido</div>
            <div className="text-[#c59b4f] font-mono mt-1">2 pts (1 si No Quiero)</div>
          </div>
          <div className="rounded-xl bg-[#120a07] border border-[#c59b4f]/20 p-4">
            <div className="font-bold text-[#f3e6cc]">Real Envido</div>
            <div className="text-[#c59b4f] font-mono mt-1">3 pts (1 si No Quiero)</div>
          </div>
          <div className="rounded-xl bg-[#120a07] border border-[#c59b4f]/20 p-4">
            <div className="font-bold text-[#f3e6cc]">Falta Envido</div>
            <div className="text-[#c59b4f] font-mono mt-1">Puntos restantes del puntero</div>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-[#c59b4f]/25 bg-[#1a0f0a] p-6 space-y-4">
        <h2 className="text-xl font-serif font-bold text-[#c59b4f]">3. Truco, Retruco, Vale Cuatro y Pardas</h2>
        <p className="text-sm text-[#e3d4b7] leading-relaxed">
          Quien gana 2 de las 3 bazas se lleva los puntos de la mano. Una mano sin cantos vale <strong>1 punto</strong>; al cantar <strong>Truco</strong> sube a 2, con <strong>Retruco</strong> a 3 y con <strong>Vale Cuatro</strong> a 4. Rechazar un canto otorga al equipo contrario los puntos vigentes anteriores e inicia la siguiente mano.
        </p>
        <ul className="list-disc pl-5 text-sm text-[#bfa984] space-y-1.5">
          <li><strong>Empate en 1ª baza (Parda):</strong> gana quien triunfe en la 2ª baza.</li>
          <li><strong>Empate en 2ª o 3ª baza:</strong> gana quien haya vencido en la 1ª baza.</li>
          <li><strong>Tres bazas empatadas:</strong> gana el jugador que es mano.</li>
        </ul>
      </section>
    </PulperiaSeoLayout>
  );
}
