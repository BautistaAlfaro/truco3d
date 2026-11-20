import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import "./noir-landing.css";
import { WaitlistSignup } from "./waitlist-signup";
import { LaunchTrailer } from "./launch-interactions";
import { AnalyticsConsent } from "./launch-analytics";
import { LandingSceneBackground } from "./LandingSceneBackground";
import { NoirCalendar, NoirCountdown, NoirEvidence, NoirSecrets } from "./noir-interactions";
import { videoGameStructuredData } from "../lib/game-structured-data";

export const metadata: Metadata = {
  title: "Liar's Truco — No es suerte. Es saber mentir.",
  description:
    "Truco argentino 3D, amigos, cartas y mentiras. La primera mano de Liar's Truco está prevista para el 1 de diciembre de 2026. Jugá gratis 1v1 y 2v2.",
  alternates: { canonical: "/" },
  openGraph: {
    title: "Liar's Truco — No es suerte. Es saber mentir.",
    description: "Una nueva mesa. El mismo arte de mentir. Truco argentino online 3D.",
    type: "website",
    locale: "es_AR"
  },
  twitter: { card: "summary_large_image", title: "Liar's Truco — La pulpería está por abrir" }
};

export default function LandingPage() {
  return <main className="noir-page" id="contenido-principal">
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(videoGameStructuredData(process.env.NEXT_PUBLIC_SITE_URL)).replace(/</g,"\\u003c")}} />
    <LandingSceneBackground />
    <section className="noir-hero" data-noir-block="hero" aria-labelledby="noir-title">
      <header className="noir-wordmark"><a href="#contenido-principal" aria-label="Liar's Truco — inicio">LIAR’S TRUCO</a><span>Truco argentino · Pulpería nocturna</span></header>
      <div className="noir-hero-copy"><NoirCountdown /><h1 id="noir-title">Las cartas, sobre la mesa.<br /><em>Las intenciones, no.</em></h1><p>Una mesa en la penumbra. El Truco de siempre.<br />El resto lo dice tu mirada.</p><Link href="/jugar" className="noir-seat">Pedir asiento <span aria-hidden="true">→</span></Link></div>
      <a className="noir-scroll" href="#la-evidencia">La evidencia <span aria-hidden="true">↓</span></a>
    </section>
    <section className="noir-evidence" data-noir-block="evidence" id="la-evidencia" aria-labelledby="evidence-title">
      <div className="noir-section-heading"><span>Archivo de la pulpería</span><h2 id="evidence-title">La evidencia.</h2><p>Imágenes promocionales y capturas del desarrollo. Cada placa guarda una historia: doble clic en la imagen o abrí su relato.</p></div>
      <NoirEvidence /><LaunchTrailer teaserOnly />
      <p className="noir-media-note">Adelanto promocional disponible. Las imágenes de archivo no representan necesariamente la versión final.</p>
    </section>
    <section className="noir-closing" data-noir-block="closing" aria-labelledby="closing-title">
      <p className="noir-eyebrow">La primera mano está por empezar.</p><h2 id="closing-title">Reservá tu asiento.</h2><p>01 de diciembre de 2026 · 00:00 Argentina (UTC−3)<br />Fecha prevista, sujeta a confirmación.</p><NoirCalendar /><WaitlistSignup />
    </section>
    <footer className="noir-footer" data-noir-block="footer">
      <div><Link href="/" className="noir-footer-brand">LIAR’S TRUCO</Link><p>El silencio también juega.</p><NoirSecrets /></div>
      <nav aria-label="La mesa"><Link href="/jugar">Pedir asiento</Link><Link href="/demo">La mano perfecta · Demo</Link><Link href="/reglas-del-truco">Reglas del Truco</Link></nav>
      <nav aria-label="El archivo"><Link href="/senas-del-truco">Señas</Link><Link href="/calculadora-envido">Contar el Envido</Link><Link href="/ranking">Ranking local</Link></nav>
    </footer>
    <AnalyticsConsent />
  </main>;
}
