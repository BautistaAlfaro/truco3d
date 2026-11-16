import React from "react";
import Link from "next/link";
import { Play } from "lucide-react";

interface PulperiaSeoLayoutProps {
  title: string;
  subtitle: string;
  activePath: string;
  children: React.ReactNode;
}

const NAV_LINKS = [
  { href: "/jugar", label: "Jugar 3D" },
  { href: "/reglas-truco-argentino", label: "Reglas del Truco" },
  { href: "/jerarquia-cartas-truco", label: "Valor de Cartas" },
  { href: "/senas-del-truco", label: "Señas Oficiales" },
  { href: "/calculadora-envido", label: "Calculadora de Envido" }
];

export const PulperiaSeoLayout: React.FC<PulperiaSeoLayoutProps> = ({
  title,
  subtitle,
  activePath,
  children
}) => {
  return (
    <div className="min-h-screen bg-[#120a07] text-[#f3e6cc] flex flex-col">
      <header className="border-b border-[#c59b4f]/25 bg-[#1a0f0a]/95 sticky top-0 z-30 backdrop-blur-md">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <Link
            href="/"
            className="flex items-center gap-2.5 text-[#f3e6cc] hover:text-[#e3be74] transition"
          >
            <span className="px-2 py-0.5 rounded-full border border-[#c59b4f]/50 text-[10px] font-mono uppercase tracking-[0.22em] text-[#c59b4f]">
              Pulpería Noir
            </span>
            <span className="font-serif font-black tracking-[0.08em] text-lg">
              LIAR&apos;S TRUCO
            </span>
          </Link>

          <nav aria-label="Navegación principal" className="flex flex-wrap items-center gap-3 text-xs font-serif">
            {NAV_LINKS.map((item) => {
              const active = activePath === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`px-2.5 py-1.5 rounded-lg transition ${
                    active
                      ? "bg-[#0f3b28] border border-[#c59b4f]/70 text-[#f3e6cc]"
                      : "text-[#bfa984] hover:text-[#f3e6cc] hover:bg-[#26160e]"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
            <Link
              href="/jugar"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#0f3b28] border border-[#c59b4f] text-[#f3e6cc] font-bold hover:brightness-110 transition"
            >
              <Play className="w-3.5 h-3.5 text-[#c59b4f]" />
              <span>Entrar al Bar</span>
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-10 space-y-8">
        <div className="border-b border-[#c59b4f]/25 pb-6">
          <p className="text-[11px] font-mono uppercase tracking-[0.24em] text-[#c59b4f]">
            Guía Oficial · Truco Argentino Canónico
          </p>
          <h1 className="mt-2 text-3xl sm:text-4xl font-serif font-black tracking-tight text-[#f3e6cc]">
            {title}
          </h1>
          <p className="mt-3 text-base font-serif text-[#bfa984] leading-relaxed">
            {subtitle}
          </p>
        </div>

        {children}

        <section className="rounded-2xl border border-[#c59b4f]/40 bg-gradient-to-br from-[#0f3b28]/60 to-[#1a0f0a] p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-serif font-bold text-xl text-[#f3e6cc]">
              ¿Querés ponerlo en práctica en la mesa 3D?
            </h2>
            <p className="text-sm text-[#bfa984] mt-1">
              Jugá gratis 1v1 contra bots o armá un 2v2 con señas reales invitando amigos por WhatsApp.
            </p>
          </div>
          <Link
            href="/jugar"
            className="shrink-0 inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#0f3b28] border border-[#c59b4f] text-[#f3e6cc] font-serif font-black uppercase tracking-[0.14em] text-xs hover:brightness-110 transition"
          >
            <Play className="w-4 h-4 text-[#c59b4f]" />
            <span>Jugar Gratis Ahora</span>
          </Link>
        </section>
      </main>

      <footer className="border-t border-[#c59b4f]/20 bg-[#0d0705] py-6 px-4 sm:px-6 text-xs text-[#bfa984]">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <span>© 2026 Liar&apos;s Truco · Truco Argentino 3D Gratuito (Sin apuestas con dinero real)</span>
          <div className="flex flex-wrap gap-4">
            <Link href="/" className="hover:text-[#f3e6cc]">Inicio</Link>
            <Link href="/reglas-truco-argentino" className="hover:text-[#f3e6cc]">Reglas</Link>
            <Link href="/jerarquia-cartas-truco" className="hover:text-[#f3e6cc]">Cartas</Link>
            <Link href="/senas-del-truco" className="hover:text-[#f3e6cc]">Señas</Link>
            <Link href="/calculadora-envido" className="hover:text-[#f3e6cc]">Envido</Link>
          </div>
        </div>
      </footer>
    </div>
  );
};
