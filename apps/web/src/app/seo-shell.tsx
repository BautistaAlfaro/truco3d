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

export function SeoShell({ children, current }: { children: React.ReactNode; current?: string }) {
  const currentPage = links.find(link => link.href === current);
  const publicOrigin = process.env.NEXT_PUBLIC_SITE_URL;
  const structuredData = currentPage && publicOrigin?.startsWith("https://") ? {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Liar's Truco", item: publicOrigin.replace(/\/$/, "") + "/" },
      { "@type": "ListItem", position: 2, name: currentPage.name, item: publicOrigin.replace(/\/$/, "") + currentPage.href }
    ]
  } : null;

  return <main id="contenido-principal" className="seo-page">
    {structuredData && <script type="application/ld+json" dangerouslySetInnerHTML={{
      __html: JSON.stringify(structuredData).replace(/</g, "\\u003c")
    }} />}
    <header className="seo-header">
      <Link href="/">LIAR'S TRUCO</Link>
      <nav aria-label="Guías del Truco">{links.map(link => <Link href={link.href} key={link.href}>{link.name}</Link>)}</nav>
    </header>
    {currentPage && <nav aria-label="Ruta de navegación" style={{
      display: "flex", gap: 9, alignItems: "center", paddingTop: 18, fontSize: 12, color: "#bea88d"
    }}>
      <Link href="/">Inicio</Link>
      <span aria-hidden="true">/</span>
      <span aria-current="page">{currentPage.name}</span>
    </nav>}
    {children}
    <footer className="seo-footer">
      <Link href="/" className="seo-cta">VOLVER A LA PULPERÍA</Link>
      <p>Reglas del Truco argentino. El juego online 3D estará disponible próximamente.</p>
    </footer>
    <AnalyticsConsent pageType="seo" />
  </main>;
}
