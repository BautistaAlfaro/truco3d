import type { Metadata } from "next";
import Link from "next/link";
import { SeoShell } from "../seo-shell";
import { VisualEnvidoLab } from "../../components/academy/VisualEnvidoLab";

export const metadata: Metadata = {
  title: "Calculadora de Envido del Truco argentino gratis",
  description: "Calculá los puntos de Envido de tus tres cartas españolas. Herramienta gratuita y explicación del Envido argentino.",
  alternates: { canonical: "/calcular-envido" }
};

export default function EnvidoPage() {
  return <SeoShell current="/calcular-envido"><article>
    <header className="seo-hero"><p className="seo-eyebrow">HERRAMIENTA GRATIS</p><h1>CALCULADORA DE ENVIDO.</h1><p>¿Cuánto tenés de Envido? Seleccioná tres cartas y obtené tu puntaje al instante, sin registrarte.</p></header>
    <VisualEnvidoLab />
    <h2>¿Cómo se calcula?</h2><p>Si tenés dos cartas del mismo palo, sumás sus valores y agregás 20. Las figuras (10, 11 y 12) valen cero. Si las tres son del mismo palo, elegís los dos valores más altos. Si tenés tres palos distintos, usás la carta de mayor valor de Envido.</p>
    <h2>¿Qué cartas valen más para el Truco?</h2><p>El cálculo de Envido no utiliza la jerarquía de las bazas. Para comparar cartas durante una mano, consultá la <Link href="/valor-de-las-cartas">tabla completa de valor de cartas</Link>.</p>
  </article></SeoShell>;
}
