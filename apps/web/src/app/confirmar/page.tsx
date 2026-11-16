import type { Metadata } from "next";
import { ConfirmationForm } from "./confirmation-form";

export const metadata: Metadata = {
  title: "Confirmar correo — Liar's Truco",
  robots: { index: false, follow: false }
};
export default function ConfirmarPage({ searchParams }: { searchParams: { token?: string } }) {
  return <ConfirmationForm token={typeof searchParams.token === "string" ? searchParams.token : ""} />;
}
