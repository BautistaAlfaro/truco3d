import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Laboratorio interno — Liar's Truco",
  robots: { index: false, follow: false, nocache: true }
};

export default function ExperimentsLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
