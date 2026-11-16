import type { Metadata } from "next";
import { PulperiaSeoLayout } from "../../components/seo/PulperiaSeoLayout";
import { EnvidoCalculatorClient } from "../../components/seo/EnvidoCalculatorClient";

export const metadata: Metadata = {
  title: "Calculadora de Envido de Truco Argentino Online",
  description:
    "Calculá al instante tus puntos de Envido en el Truco Argentino eligiendo tus 3 cartas españolas. Incluye explicación de 20+2 del mismo palo y figuras.",
  alternates: {
    canonical: "/calculadora-envido"
  }
};

export default function CalculadoraEnvidoPage() {
  return (
    <PulperiaSeoLayout
      title="Calculadora Interactiva de Envido"
      subtitle="Elegí hasta 3 cartas españolas para verificar exactamente cuánto cantás de Envido según las reglas argentinas."
      activePath="/calculadora-envido"
    >
      <EnvidoCalculatorClient />
    </PulperiaSeoLayout>
  );
}
