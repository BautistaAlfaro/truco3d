import type { Metadata } from "next";
import { FigmaLaunchButtons, FigmaLaunchCountdown } from "./figma-launch-client";

export const metadata: Metadata = {
  title: "Liar's Truco — No es suerte. Es saber mentir.",
  description: "Truco argentino 3D, amigos, cartas y mentiras. La primera mano de Liar's Truco está prevista para el 1 de diciembre de 2026. Jugá gratis 1v1 y 2v2.",
  alternates: { canonical: "/" },
  openGraph: {
    title: "Liar's Truco — No es suerte. Es saber mentir.",
    description: "Una nueva mesa. El mismo arte de mentir. Truco argentino online 3D.",
    type: "website", locale: "es_AR"
  },
  twitter: { card: "summary_large_image", title: "Liar's Truco — La pulpería está por abrir" }
};

export default function LandingPage() {
  return (
    <main className="fl-page" id="inicio">
      <div className="fl-film-grain" aria-hidden="true" />
      <header className="fl-header">
        <a className="fl-brand" href="#inicio" aria-label="Liar's Truco — Inicio">LIAR'S TRUCO</a>
        <span className="fl-brand-tagline">EL ARTE DE MENTIR.</span>
        <a className="fl-header-date" href="#lanzamiento">ABRIMOS EL 01.12.2026</a>
      </header>

      <section className="fl-launch" aria-labelledby="fl-headline">
        <div className="fl-stage">
          <div className="fl-artwork" role="img" aria-label="Cuatro animales antropomórficos reunidos jugando Truco argentino en una pulpería iluminada por lámparas cálidas, con un cartel de neón Liar's Truco">
            <div className="fl-art-fallback" aria-hidden="true" />
          </div>
          <div className="fl-top-shadow" aria-hidden="true" />
          <div className="fl-bottom-fade" aria-hidden="true" />
          <div className="fl-side-vignette" aria-hidden="true" />
          <div className="fl-title-area">
            <p className="fl-overline">TRUCO ARGENTINO. MISMO SANTO.</p>
            <h1 id="fl-headline"><span>NO ES SUERTE.</span><span>ES SABER MENTIR.</span></h1>
            <div className="fl-title-ornament" aria-hidden="true"><span />✦<span /></div>
          </div>
          <p className="fl-photo-caption">ALGO BUENO SE ESTÁ POR REPARTIR.</p>
        </div>

        <div className="fl-info" id="lanzamiento">
          <div className="fl-copy-and-actions">
            <p className="fl-lead">Una nueva mesa. El mismo arte de mentir.</p>
            <p className="fl-free-tag">JUGÁ GRATIS · 1V1 Y 2V2</p>
            <FigmaLaunchButtons />
          </div>
          <FigmaLaunchCountdown />
        </div>
        <p className="fl-table-legend">ACÁ EL ÚNICO QUE NO MIENTE ES EL DE ENFRENTE. <em>Y NI ESO.</em></p>
      </section>

      <footer className="fl-footer">
        <span className="fl-footer-brand">LIAR'S TRUCO</span>
        <span>LAS CARTAS SOBRE LA MESA. LAS INTENCIONES, NO.</span>
        <span>01 / 12 / 2026</span>
      </footer>

      <section className="fl-about" id="el-juego" aria-labelledby="fl-about-title">
        <p className="fl-overline">MUY PRONTO · BETA GRATUITA</p>
        <h2 id="fl-about-title">EL TRUCO DE SIEMPRE.<br/><em>EN OTRA MESA.</em></h2>
        <p>Envido, retruco, vale cuatro y esa confianza que solo tenés cuando no te queda nada. Liar's Truco lleva el Truco argentino a una pulpería 3D para jugar con tus amigos, de a dos o de a cuatro.</p>
        <a href="#lanzamiento" className="fl-backlink">VOLVER AL CONTADOR ↑</a>
      </section>
    </main>
  );
}
