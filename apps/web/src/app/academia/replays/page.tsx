import type { Metadata } from "next";
import { ReplaysClient } from "./ReplaysClient";

export const metadata: Metadata = {
  title: "Replays Históricos de Truco | Academia Liar's Truco",
  description:
    "Analizá manos icónicas de Truco Argentino paso a paso con comentarios tácticos de Don Renzo."
};

export default function AcademiaReplaysPage() {
  return <ReplaysClient />;
}
