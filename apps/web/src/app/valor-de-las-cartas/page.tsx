import type { Metadata } from "next";
import { SeoShell } from "../seo-shell";
import { CardComparatorWidget } from "../../components/academy/CardComparatorWidget";

export const metadata: Metadata = {
  title: "Valor de las cartas del Truco argentino: tabla de jerarquía",
  description: "Orden de las cartas del Truco argentino de mayor a menor: Ancho de Espadas, Ancho de Bastos, siete de Espadas y más.",
  alternates: { canonical: "/valor-de-las-cartas" }
};
const ranks = [
  ["1", "1 de Espadas", "Ancho de Espadas: la más fuerte"],
  ["2", "1 de Bastos", "Ancho de Bastos"],
  ["3", "7 de Espadas", "Siete bravo"],
  ["4", "7 de Oros", "Siete bravo"],
  ["5", "Todos los 3", "3 de cualquier palo"],
  ["6", "Todos los 2", "2 de cualquier palo"],
  ["7", "1 de Oros y 1 de Copas", "Anchos falsos"],
  ["8", "Todos los 12", "Reyes"],
  ["9", "Todos los 11", "Caballos"],
  ["10", "Todos los 10", "Sotas"],
  ["11", "7 de Copas y 7 de Bastos", "Sietes falsos"],
  ["12", "Todos los 6", "6 de cualquier palo"],
  ["13", "Todos los 5", "5 de cualquier palo"],
  ["14", "Todos los 4", "Las más bajas"]
];
export default function ValorPage() {
  return <SeoShell current="/valor-de-las-cartas"><article>
    <header className="seo-hero"><p className="seo-eyebrow">ORDEN DE MAYOR A MENOR</p><h1>VALOR DE LAS CARTAS.</h1><p>En el Truco argentino, el valor de una carta no se deduce de su número. Estas son las 14 jerarquías de las 40 cartas españolas.</p></header>
    <CardComparatorWidget />
    <table><thead><tr><th>Posición</th><th>Carta</th><th>Detalle</th></tr></thead><tbody>{ranks.map(row => <tr key={row[0]}>{row.map((value,i) => <td key={i}>{value}</td>)}</tr>)}</tbody></table>
    <h2>¿Qué pasa si tienen la misma jerarquía?</h2><p>La baza es parda: hay empate. El equipo que gana las otras bazas o el orden en que aparecen los empates define quién se lleva la mano.</p>
    <h2>¿La jerarquía sirve para el Envido?</h2><p>No. El Envido utiliza otro cálculo: las figuras valen cero y las cartas del mismo palo pueden sumarse con 20. Usá nuestra calculadora para obtener el valor de tu mano.</p>
  </article></SeoShell>;
}
