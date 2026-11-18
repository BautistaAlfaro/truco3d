import type { Metadata } from "next";
import Link from "next/link";
import { SeoShell } from "../seo-shell";
import { TrucoCallSimulator } from "../../components/academy/TrucoCallSimulator";
import { TacticalPuzzlesWidget } from "../../components/academy/TacticalPuzzlesWidget";

export const metadata: Metadata = {
  title: "Reglas del Truco argentino: guía para empezar a jugar",
  description: "Aprendé cómo jugar al Truco argentino: manos, bazas, jerarquía, Envido, Truco, Retruco y Vale Cuatro. Guía gratuita paso a paso.",
  alternates: { canonical: "/reglas-del-truco" }
};

export default function ReglasPage() {
  return <SeoShell current="/reglas-del-truco">
    <article>
      <header className="seo-hero"><p className="seo-eyebrow">APRENDÉ A JUGAR · GUÍA GRATUITA</p><h1>REGLAS DEL TRUCO ARGENTINO.</h1><p>El Truco es un juego de cartas españolas en el que la estrategia, los cantos y el engaño importan tanto como las cartas que te tocaron. Esta guía explica una variante muy habitual en Argentina.</p></header>
      <nav className="seo-card" aria-label="Contenido de la guía"><strong>En esta guía</strong><ul><li><a href="#preparacion">Preparación</a></li><li><a href="#bazas">Cómo se gana una mano</a></li><li><a href="#cantos">Truco, Retruco y Vale Cuatro</a></li><li><a href="#envido">Envido</a></li><li><a href="#puntos">Puntuación</a></li></ul></nav>
      <h2 id="preparacion">Preparación</h2>
      <p>Se juega con la baraja española de 40 cartas: 1 a 7, 10, 11 y 12 en cada palo. Pueden enfrentarse dos personas (1v1) o cuatro divididas en parejas (2v2). Cada participante recibe tres cartas por mano.</p>
      <h2 id="bazas">¿Cómo se gana una mano?</h2>
      <p>Los jugadores disputan hasta tres bazas, una carta por persona en cada una. Gana la baza la carta de mayor jerarquía. Quien gana dos bazas gana la mano; las igualdades o <em>pardas</em> siguen reglas especiales según el orden de las bazas.</p>
      <p>La primera baza tiene mucha importancia cuando hay empates. Para aprender qué carta le gana a cuál, consultá nuestra <Link href="/valor-de-las-cartas">tabla de jerarquías</Link>.</p>
      <h2 id="cantos">Truco, Retruco y Vale Cuatro</h2>
      <p>Si nadie canta Truco, la mano vale 1 punto. Al cantar <strong>Truco</strong> y ser aceptado, pasa a valer 2; con <strong>Retruco</strong>, 3; con <strong>Vale Cuatro</strong>, 4. El rival puede aceptar o rechazar. Si rechaza, se anotan los puntos correspondientes al último nivel aceptado o a la base del desafío, según el canto.</p>
      <TrucoCallSimulator />
      <TacticalPuzzlesWidget />
      <h2 id="envido">¿Cómo se calcula el Envido?</h2>
      <p>Es un desafío independiente de las bazas, normalmente planteado en la primera. Si tenés dos cartas del mismo palo, sumás sus valores de Envido y 20 puntos. Las figuras (10, 11 y 12) valen 0. Si no tenés dos del mismo palo, tu Envido es el valor más alto de una sola carta.</p>
      <p>Probá los valores con nuestra <Link href="/calcular-envido">calculadora de Envido</Link>.</p>
      <h2 id="puntos">¿A cuántos puntos se juega?</h2>
      <p>Son habituales las partidas a 15 o 30 puntos. En el Truco a 30 puntos se distinguen malas (los primeros 15) y buenas (los 15 restantes). Algunas reglas y cantos, como Flor, pueden variar de mesa a mesa.</p>
      <p>En Liar's Truco estamos llevando esa experiencia al 3D, con salas para amigos y partidas gratuitas.</p>
      <Link href="/" className="seo-cta">CONOCÉ LIAR'S TRUCO</Link>
    </article>
  </SeoShell>;
}
