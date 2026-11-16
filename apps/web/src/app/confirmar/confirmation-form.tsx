"use client";

import { useState } from "react";
import Link from "next/link";
import { trackLandingEvent } from "../launch-analytics";

export function ConfirmationForm({ token }: { token: string }) {
  const [status, setStatus] = useState<"idle" | "busy" | "success" | "error">("idle");
  const [message, setMessage] = useState("");

  async function confirm() {
    if (status !== "idle" && status !== "error") return;
    setStatus("busy");
    try {
      const result = await fetch("/api/waitlist/confirm", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token })
      });
      const data = await result.json() as { ok?: boolean; error?: string };
      if (!result.ok || !data.ok) throw new Error(data.error || "No se pudo confirmar.");
      setStatus("success");
      setMessage("¡Ya tenés tu lugar! Te avisamos cuando se abra la pulpería.");
      trackLandingEvent("waitlist_confirmed");
    } catch (error) {
      setStatus("error"); setMessage(error instanceof Error ? error.message : "No pudimos confirmar el registro.");
    }
  }

  return (
    <main id="contenido-principal" className="lg-confirm-page">
      <div className="lg-confirm-card">
        <p>LIAR'S TRUCO · LA PRIMERA MESA</p>
        <h1>CONFIRMÁ TU <em>ASIENTO.</em></h1>
        <p>Para evitar registros de terceros, necesitamos confirmar que el correo es tuyo.</p>
        {status === "success" ? <p role="status" className="lg-waitlist-success">{message}</p> : (
          <button type="button" onClick={confirm} disabled={!token || status === "busy"}>
            {status === "busy" ? "CONFIRMANDO..." : "CONFIRMAR MI CORREO"}
          </button>
        )}
        {status === "error" && <p role="alert" className="lg-form-error">{message}</p>}
        {!token && <p role="alert">Falta el enlace de confirmación. Volvé a la página principal y solicitá uno nuevo.</p>}
        <Link href="/">VOLVER A LA PULPERÍA</Link>
      </div>
    </main>
  );
}
