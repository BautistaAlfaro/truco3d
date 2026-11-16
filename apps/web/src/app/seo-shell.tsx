import Link from "next/link";
import "./seo-pages.css";
import { AnalyticsConsent } from "./launch-analytics";

const links = [
  { href: "/jugar", name: "Mesa 3D" },
  { href: "/reglas-del-truco", name: "Reglas" },
  { href: "/valor-de-las-cartas", name: "Cartas" },
  { href: "/calcular-envido", name: "Envido" },
  { href: "/senas-del-truco", name: "Señas" }
];
export function SeoShell({ children }: { children: React.ReactNode }) {
  return <main className="seo-page">
    <header className="seo-header">
      <Link href="/">LIAR'S TRUCO</Link>
      <nav aria-label="Guías del Truco">{links.map(link => <Link href={link.href} key={link.href}>{link.name}</Link>)}</nav>
    </header>
    {children}
    <footer className="seo-footer">
      <Link href="/" className="seo-cta">VOLVER A LA PULPERÍA</Link>
      <p>Reglas del Truco argentino. El juego online 3D estará disponible próximamente.</p>
    </footer>
    <AnalyticsConsent pageType="seo" />
  </main>;
}
