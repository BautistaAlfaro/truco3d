import type { Metadata } from "next";
import { SeoShell } from "../seo-shell";
import { SenasTrainerWidget } from "../../components/academy/SenasTrainerWidget";

export const metadata: Metadata = {
  title: "Señas del Truco argentino: guía de gestos tradicionales",
  description: "Aprendé las señas tradicionales del Truco argentino y cómo reconocer los gestos que comparten los compañeros de equipo.",
  alternates: { canonical: "/senas-del-truco" }
};

const signals = [
  ["Ancho de Espadas", "Levantar las cejas."],
  ["Ancho de Bastos", "Guiñar un ojo."],
  ["7 de Espadas", "Mover la boca hacia un costado."],
  ["7 de Oros", "Mover la boca hacia el otro costado."],
  ["3", "Morder el labio inferior."],
  ["2", "Dar un beso al aire."],
  ["1 falso", "Abrir un poco la boca."],
  ["Sin cartas altas", "Cerrar los ojos o usar una seña acordada."]
];

export default function SenasPage() {
  return (
    <SeoShell current="/senas-del-truco">
      <article>
        <header className="seo-hero">
          <p className="seo-eyebrow">EL IDIOMA SECRETO DE LA MESA</p>
          <h1>SEÑAS DEL TRUCO ARGENTINO.</h1>
          <p>
            En el juego por parejas, las señas son gestos discretos para transmitir información a tu compañero.
            Las convenciones pueden variar según la mesa o la región.
          </p>
        </header>
        <SenasTrainerWidget />
        <table>
          <thead>
            <tr>
              <th>Carta o situación</th>
              <th>Gesto habitual</th>
            </tr>
          </thead>
          <tbody>
            {signals.map((s) => (
              <tr key={s[0]}>
                <td>{s[0]}</td>
                <td>{s[1]}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <h2>¿Por qué son importantes?</h2>
        <p>
          Las señas son parte de la estrategia, pero también del humor del Truco: miradas fugaces, nervios y
          el intento de que el rival no descubra nada. En una partida online, el diseño de estas interacciones
          debe respetar las reglas de privacidad de la mano.
        </p>
        <p>
          Para jugar en pareja sin revelar las cartas a los rivales, Liar&apos;s Truco utiliza la lógica del
          servidor para proteger la información privada de cada equipo.
        </p>
      </article>
    </SeoShell>
  );
}
