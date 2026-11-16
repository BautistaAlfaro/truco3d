import type { Metadata } from "next";
import Script from "next/script";
import "./globals.css";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://liarstruco.com";
const GA_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Liar's Truco — Truco Argentino 3D Multijugador Online Gratis",
    template: "%s | Liar's Truco"
  },
  description:
    "Jugá al Truco Argentino 3D multijugador online gratis en una pulpería nocturna. Partidas 1v1 y 2v2 con señas privadas, reglas oficiales, Envido y salas por link.",
  alternates: {
    canonical: "/"
  },
  openGraph: {
    type: "website",
    locale: "es_AR",
    url: SITE_URL,
    siteName: "Liar's Truco",
    title: "Liar's Truco — Truco Argentino 3D Multijugador Online",
    description:
      "Naipes criollos, señas al compañero y partidas 1v1 o 2v2 en una pulpería noir en 3D. Gratis desde tu navegador.",
    images: [
      {
        url: "/concepts/pulperia_color_script.jpg",
        width: 1200,
        height: 675,
        alt: "Mesa de Truco Argentino 3D en Pulpería Noir - Liar's Truco"
      }
    ]
  },
  twitter: {
    card: "summary_large_image",
    title: "Liar's Truco — Truco Argentino 3D Online",
    description:
      "Jugá al Truco Argentino 3D gratis en salas 1v1 y 2v2 con señas reales en tiempo real.",
    images: ["/concepts/pulperia_color_script.jpg"]
  }
};

export default function RootLayout({
  children
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es">
      <body className="antialiased bg-[#080605] text-[#f3e6cc] min-h-screen">
        {GA_ID ? (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`}
              strategy="afterInteractive"
            />
            <Script id="ga4-init" strategy="afterInteractive">
              {`
                window.dataLayer = window.dataLayer || [];
                function gtag(){dataLayer.push(arguments);}
                window.gtag = gtag;
                gtag('js', new Date());
                gtag('config', '${GA_ID}', { anonymize_ip: true });
              `}
            </Script>
          </>
        ) : null}
        {children}
      </body>
    </html>
  );
}
