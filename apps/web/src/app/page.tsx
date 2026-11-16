import type { Metadata } from "next";
import { LaunchActions, LaunchCountdown } from "./launch-client";

export const metadata: Metadata = {
  title: "Liar's Truco | El Truco argentino online como nunca lo jugaste",
  description: "Las cartas son sagradas. Tus amigos, no tanto. Liar's Truco: un videojuego de Truco argentino 3D multijugador. La pulpería abre el 1 de diciembre de 2026.",
  alternates: { canonical: "/" },
  openGraph: { title: "Liar's Truco — La pulpería está por abrir", description: "El Truco argentino en 3D, con amigos y mucha cara de póker.", type: "website", locale: "es_AR" },
  twitter: { card: "summary_large_image", title: "Liar's Truco — La pulpería está por abrir" }
};

const features = [
  { number: "01", eyebrow: "LA MESA", title: "El Truco de siempre.", text: "Envido, retruco, vale cuatro y esa mano que jurabas que ganabas. Reglas argentinas, ahora dentro de una pulpería en 3D." },
  { number: "02", eyebrow: "LA COMPAÑÍA", title: "Tus amigos de siempre.", text: "Partidas mano a mano o cuatro alrededor de la mesa. Creá una sala, invitá a los tuyos y defendé tu reputación." },
  { number: "03", eyebrow: "LA ACTITUD", title: "La confianza de nunca.", text: "Un zorro compadrito, miradas cómplices y silencios sospechosos. Acá una buena mentira también se juega con la cara." }
];

export default function LandingPage() {
  return (
    <main className="launch-page" id="inicio">
      <div className="launch-noise" aria-hidden="true" />
      <header className="launch-header">
        <a href="#inicio" className="launch-brand" aria-label="Liar's Truco, inicio"><span className="launch-brand-mark">LT<span>.</span></span><span className="launch-brand-name">LIAR'S <strong>TRUCO</strong></span></a>
        <nav aria-label="Navegación principal" className="launch-navigation">
          <a href="#el-juego">EL JUEGO</a>
          <a href="#don-renzo">DON RENZO</a>
          <a href="#la-mesa">LA MESA</a>
        </nav>
        <a className="launch-nav-cta" href="#contador">PRÓXIMAMENTE <span aria-hidden="true">↗</span></a>
      </header>

      <section className="launch-hero" aria-labelledby="hero-title">
        <div className="launch-hero-light" aria-hidden="true" />
        <div className="launch-hero-art" role="img" aria-label="Ilustración original de una mesa de Truco en una pulpería nocturna: un zorro de traje espera entre cartas españolas y luz de faroles" />
        <div className="launch-hero-content">
          <p className="launch-eyebrow"><span className="launch-line" /> UNA NUEVA FORMA DE JUGAR AL TRUCO</p>
          <p className="launch-chapter">ARGENTINA · 2026</p>
          <h1 id="hero-title">LA NOCHE<br/>TIENE <em>TRUCO.</em></h1>
          <p className="launch-hero-subtitle">Las cartas son sagradas.<br/><strong>Tus amigos, no tanto.</strong></p>
          <p className="launch-hero-description">Un bar perdido en la noche. Una mesa para cuatro. Y demasiadas cosas para mentir. El Truco argentino llega al 3D.</p>
          <a href="#contador" className="launch-text-link">DESCUBRÍ CUÁNDO ABRIMOS <span aria-hidden="true">↓</span></a>
        </div>
        <div className="launch-hero-bottom"><span>01 / UNA NOCHE DISTINTA</span><span>DESLIZÁ PARA ENTRAR <span aria-hidden="true">↓</span></span></div>
      </section>

      <section className="launch-timer-section" id="contador">
        <div className="launch-section-kicker">LA CITA ESTÁ HECHA</div>
        <h2>Una mesa. <em>Cuatro sillas.</em><br/>Ninguna excusa.</h2>
        <p className="launch-section-intro">Todavía estamos acomodando las cartas. Pero ya podés reservar la fecha y avisarle al grupo.</p>
        <LaunchCountdown />
        <LaunchActions />
      </section>

      <section className="launch-features" id="el-juego" aria-labelledby="features-title">
        <div className="launch-section-heading"><span className="launch-section-kicker">NO ES SOLO UN JUEGO DE CARTAS</span><h2 id="features-title">El mismo Truco.<br/><em>Otra historia.</em></h2></div>
        <div className="launch-feature-grid">{features.map(feature=><article className="launch-feature" key={feature.number}><span className="launch-feature-number">{feature.number}</span><p className="launch-feature-kicker">{feature.eyebrow}</p><h3>{feature.title}</h3><p>{feature.text}</p></article>)}</div>
      </section>

      <section className="launch-character" id="don-renzo">
        <div className="launch-character-visual"><div className="launch-character-emblem" aria-hidden="true">R</div><span className="launch-character-corner">EXPEDIENTE Nº 001</span><span className="launch-character-art-label">EL ZORRO DE LA MESA</span></div>
        <div className="launch-character-copy"><span className="launch-section-kicker">CONOCÉ AL ANFITRIÓN</span><h2>Don Renzo.<br/><em>Un señor.</em><br/>Más o menos.</h2><p>Sombrero bien puesto. Chaleco impecable. Una sonrisa que no inspira ninguna confianza. Don Renzo te espera del otro lado de la mesa.</p><blockquote>“¿Qué mirás, maestro? Todavía no abrimos.”</blockquote><span className="launch-character-signature">— DON RENZO, PROBABLEMENTE</span></div>
      </section>

      <section className="launch-final" id="la-mesa"><span className="launch-section-kicker">LA PRIMERA RONDA SE ACERCA</span><div className="launch-suit" aria-hidden="true">♠</div><h2>La mesa está servida.<br/><em>¿Y tu grupo?</em></h2><p>Jugar va a ser gratis. La excusa para no venir, esa te la cobramos.</p><LaunchActions /></section>

      <footer className="launch-footer"><a href="#inicio" className="launch-footer-logo">LIAR'S TRUCO</a><span>HECHO EN ARGENTINA · CON ALGO DE PICARDÍA</span><span>© 2026 LIAR'S TRUCO · BETA EN PREPARACIÓN</span></footer>
    </main>
  );
}
