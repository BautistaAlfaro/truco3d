import type { Metadata } from "next";
import Link from "next/link";
import { FigmaLaunchButtons, FigmaLaunchCountdown } from "./figma-launch-client";
import "./figma-launch.css";
import { WaitlistSignup } from "./waitlist-signup";
import { LaunchTrailer } from "./launch-interactions";
import { AnalyticsConsent } from "./launch-analytics";
import { LandingSceneBackground } from "./LandingSceneBackground";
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

const LANDING_SEO_MARQUEE: readonly { label: string; href: string }[] = [
  { label: "REGLAS DEL TRUCO", href: "/reglas-del-truco" },
  { label: "VALOR DE LAS CARTAS", href: "/valor-de-las-cartas" },
  { label: "SEÑAS OFICIALES", href: "/senas-del-truco" },
  { label: "CALCULADORA DE ENVIDO", href: "/calculadora-envido" },
  { label: "JERARQUÍA DE NAIPES", href: "/jerarquia-cartas-truco" },
  { label: "TRUCO ARGENTINO", href: "/reglas-truco-argentino" },
  { label: "ANCHO DE ESPADA", href: "/valor-de-las-cartas#ancho-espada" },
  { label: "ANCHO DE BASTO", href: "/valor-de-las-cartas#ancho-basto" },
  { label: "SIETE DE ESPADA", href: "/valor-de-las-cartas#siete-espada" },
  { label: "SIETE DE ORO", href: "/valor-de-las-cartas#siete-oro" },
  { label: "ENVIDO Y REAL ENVIDO", href: "/calcular-envido" },
  { label: "FALTA ENVIDO", href: "/calculadora-envido#falta-envido" },
  { label: "TORNEOS EN VIVO", href: "/torneos" },
  { label: "RANKING DE PULPERÍA", href: "/ranking" },
  { label: "ACADEMIA Y REPLAYS", href: "/academia/replays" },
  { label: "MANO PERFECTA 33", href: "/demo" }
];

export default function LandingPage() {
  return (
    <main
      className="fl-page relative min-h-screen bg-[#050505] text-[#f5e6ca] overflow-x-hidden"
      id="contenido-principal"
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(videoGameStructuredData(process.env.NEXT_PUBLIC_SITE_URL)).replace(
            /</g,
            "\\u003c"
          )
        }}
      />

      {/* Live 3D Pulpería Background (same WebGL scene as /jugar) */}
      <LandingSceneBackground />

      {/* Rebuilt Dark Glassmorphism Navbar */}
      <header className="sticky top-0 z-40 w-full bg-black/75 backdrop-blur-xl border-b border-[#C8A96A]/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <a
              href="#contenido-principal"
              aria-label="Liar's Truco — Inicio"
              className="font-display text-2xl sm:text-3xl tracking-wider text-[#f5e6ca] uppercase"
            >
              LIAR&apos;S TRUCO
            </a>
            <span className="hidden md:inline-block text-[11px] font-mono tracking-[0.2em] text-[#C8A96A] uppercase">
              01.12.2026
            </span>
          </div>

          <nav
            aria-label="Navegación principal"
            className="hidden sm:flex items-center gap-6 font-display text-sm tracking-wider uppercase text-stone-300"
          >
            <a href="#el-juego" className="hover:text-[#C8A96A] transition">
              El Juego
            </a>
            <Link href="/reglas-del-truco" className="hover:text-[#C8A96A] transition">
              Reglas
            </Link>
            <Link href="/torneos" className="hover:text-[#C8A96A] transition">
              Torneos
            </Link>
            <Link href="/ranking" className="hover:text-[#C8A96A] transition">
              Ranking
            </Link>
          </nav>

          <Link
            href="/jugar"
            className="relative overflow-hidden px-4 py-2 rounded-lg bg-gradient-to-r from-[#195439] via-[#113b28] to-[#113b28]/70 hover:brightness-110 border border-emerald-400/40 font-display text-sm tracking-wider uppercase text-[#f3e6cc] transition shadow-[0_0_20px_rgba(25,84,57,0.4)]"
          >
            <span
              aria-hidden="true"
              className="animate-pulperia-cta-sweep pointer-events-none absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-emerald-300/25 to-transparent"
            />
            <span className="relative z-10">Entrar a la Mesa</span>
          </Link>
        </div>
      </header>

      {/* Hero Section over Live 3D Pulpería */}
      <section
        aria-labelledby="fl-headline"
        className="relative z-10 max-w-7xl mx-auto px-4 sm:px-8 pt-12 pb-16 lg:pt-20 lg:pb-24"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          {/* Left Hero Column */}
          <div className="lg:col-span-7 space-y-6">
            <p className="text-xs font-mono uppercase tracking-[0.26em] text-[#C8A96A]">
              TRUCO ARGENTINO 3D · 1V1 Y 2V2
            </p>

            <div className="relative inline-block">
              <div
                aria-hidden="true"
                className="pointer-events-none select-none absolute inset-0 flex items-center justify-center z-0 opacity-35"
              >
                <img
                  src="/images/espada-real.png"
                  alt=""
                  width={140}
                  height={140}
                  className="w-28 h-28 sm:w-36 sm:h-36 object-contain -rotate-45 -mr-12 drop-shadow-[0_0_18px_rgba(200,169,106,0.45)]"
                />
                <img
                  src="/images/basto-real.png"
                  alt=""
                  width={140}
                  height={140}
                  className="w-28 h-28 sm:w-36 sm:h-36 object-contain rotate-45 -ml-12 drop-shadow-[0_0_18px_rgba(52,211,153,0.35)]"
                />
              </div>

              <h1
                id="fl-headline"
                className="relative z-10 font-display uppercase text-5xl sm:text-7xl lg:text-[84px] leading-[0.95] tracking-[0.02em] text-[#f5e6ca] drop-shadow-[0_6px_22px_rgba(0,0,0,0.95)]"
              >
                <span className="block">NO ES SUERTE.</span>
                <span className="block text-[#C8A96A]">ES SABER MENTIR.</span>
              </h1>

              <div className="relative z-10 w-full h-3 mt-3 flex items-center" aria-hidden="true">
                <div className="w-full h-[1.5px] bg-[#C8A96A]/20 rounded-full" />
                <div className="animate-pulperia-sweep absolute top-1/2 -translate-y-1/2 h-[2.5px] w-16 rounded-full bg-gradient-to-r from-transparent via-[#f5e6ca] to-[#C8A96A] shadow-[0_0_10px_rgba(200,169,106,0.85)]" />
              </div>
            </div>

            <p className="max-w-xl text-base sm:text-lg text-stone-300 leading-relaxed">
              Una nueva mesa. El mismo arte de mentir. Entrá a nuestra pulpería 3D, cantá Envido y
              Truco con señas reales y jugá gratis mano a mano o en parejas.
            </p>

            <div className="pt-2">
              <FigmaLaunchButtons />
            </div>
          </div>

          {/* Right Countdown Glass Card */}
          <div className="lg:col-span-5 flex lg:justify-end" id="lanzamiento">
            <div className="pulperia-panel rounded-2xl p-6 sm:p-7 w-full max-w-md space-y-4">
              <FigmaLaunchCountdown />
              <p className="text-center text-[11px] font-mono tracking-[0.16em] text-stone-400 uppercase pt-2 border-t border-[#C8A96A]/15">
                Acá el único que no miente es el de enfrente.{" "}
                <span className="text-[#C8A96A]">Y ni eso.</span>
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Pillars Section */}
      <section
        id="el-juego"
        aria-labelledby="fl-about-title"
        className="relative z-10 max-w-7xl mx-auto px-4 sm:px-8 py-14 space-y-10"
      >
        <div className="max-w-2xl space-y-3">
          <p className="text-xs font-mono uppercase tracking-[0.24em] text-[#C8A96A]">
            BETA GRATUITA · PULPERÍA NOIR
          </p>
          <h2
            id="fl-about-title"
            className="font-display text-4xl sm:text-5xl uppercase tracking-wide text-[#f5e6ca]"
          >
            EL TRUCO DE SIEMPRE. <span className="text-[#C8A96A]">EN OTRA MESA.</span>
          </h2>
          <p className="text-stone-300 text-sm sm:text-base leading-relaxed">
            Envido, retruco, vale cuatro y esa confianza que solo tenés cuando no te queda nada.
            Liar&apos;s Truco lleva el Truco argentino a un bar 3D con física de cartas y tensión
            psicológica.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="pulperia-panel rounded-2xl p-6 space-y-2">
            <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#C8A96A]">
              01 · ESCENARIO 3D
            </span>
            <h3 className="font-display text-2xl uppercase tracking-wider text-[#f5e6ca]">
              PULPERÍA EN TIEMPO REAL
            </h3>
            <p className="text-sm text-stone-300 leading-relaxed">
              Mesa de madera y paño verde, baraja española de 40 naipes, múltiples cámaras POV y
              personajes animados alrededor del tapete.
            </p>
          </div>

          <div className="pulperia-panel rounded-2xl p-6 space-y-2">
            <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#C8A96A]">
              02 · REGLAS OFICIALES
            </span>
            <h3 className="font-display text-2xl uppercase tracking-wider text-[#f5e6ca]">
              1V1 Y 2V2 CON SEÑAS
            </h3>
            <p className="text-sm text-stone-300 leading-relaxed">
              Jerarquía argentina completa, pardas canónicas, Envido, Flor y señas privadas que
              solo llegan a tu compañero de mesa.
            </p>
          </div>

          <div className="pulperia-panel rounded-2xl p-6 space-y-2">
            <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#C8A96A]">
              03 · COMPETENCIA
            </span>
            <h3 className="font-display text-2xl uppercase tracking-wider text-[#f5e6ca]">
              TORNEOS Y ACADEMIA
            </h3>
            <p className="text-sm text-stone-300 leading-relaxed">
              Armá llaves eliminatorias online, practicá la mano perfecta de 33 de Envido o medite
              contra bots de pulpería.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <LaunchTrailer />
          <Link
            href="/demo"
            className="px-5 py-3 rounded-xl bg-gradient-to-r from-black/80 via-black/55 to-transparent border border-[#C8A96A]/30 hover:border-[#C8A96A] font-display text-sm tracking-wider uppercase text-[#f5e6ca] transition"
          >
            Probar Demo: La Mano Perfecta
          </Link>
        </div>
      </section>

      {/* Waitlist */}
      <div className="relative z-10" id="lista-espera">
        <WaitlistSignup />
      </div>

      {/* Full-Width Bottom SEO Infinite Uppercase Marquee + Brand Strip */}
      <footer className="relative z-20 mt-10 border-t border-[#C8A96A]/20 bg-black/85 backdrop-blur-xl">
        <nav
          aria-label="Guías e índice del Truco Argentino"
          className="pulperia-marquee-wrap w-full overflow-hidden py-3 border-b border-[#C8A96A]/10"
        >
          <div className="animate-pulperia-marquee items-center gap-7 text-xs font-display tracking-wider uppercase text-stone-400 whitespace-nowrap">
            {LANDING_SEO_MARQUEE.map((item) => (
              <Link
                key={`landing-a-${item.label}`}
                href={item.href}
                className="hover:text-[#C8A96A] transition shrink-0"
              >
                {item.label}
              </Link>
            ))}
            {LANDING_SEO_MARQUEE.map((item) => (
              <Link
                key={`landing-b-${item.label}`}
                href={item.href}
                aria-hidden="true"
                tabIndex={-1}
                className="hover:text-[#C8A96A] transition shrink-0"
              >
                {item.label}
              </Link>
            ))}
          </div>
        </nav>

        <div className="max-w-7xl mx-auto px-4 sm:px-8 py-5 flex flex-wrap items-center justify-between gap-4 text-xs text-stone-400">
          <span className="font-display text-lg tracking-wider text-[#f5e6ca]">
            LIAR&apos;S TRUCO
          </span>
          <span className="font-mono tracking-[0.14em] uppercase">
            Las cartas sobre la mesa. Las intenciones, no.
          </span>
          <span className="font-mono text-[#C8A96A]">01 / 12 / 2026</span>
        </div>
      </footer>

      <AnalyticsConsent />
    </main>
  );
}
