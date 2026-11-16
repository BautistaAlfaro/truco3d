import type { Metadata } from "next";
import { UnsubscribeForm } from "./unsubscribe-form";

export const metadata: Metadata = {
  title: "Cancelar avisos — Liar's Truco",
  description: "Darte de baja de la lista de avisos del lanzamiento.",
  robots: { index: false, follow: false }
};

export default function UnsubscribePage({ searchParams }: { searchParams: { token?: string } }) {
  const token = typeof searchParams.token === "string" ? searchParams.token : "";
  return <UnsubscribeForm token={token} />;
}
