"use client";

import Link from "next/link";
import { useState } from "react";

export function UnsubscribeForm({ token }: { token: string }) {
  const [status, setStatus] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [message, setMessage] = useState("");

  async function unsubscribe() {
    if (!token || status === "loading" || status === "done") return;
    setStatus("loading"); setMessage("");
    try {
      const response = await fetch("/api/waitlist/unsubscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({ token })
      });
      const data = await response.json() as { ok?: boolean; error?: string };
      if (!response.ok || !data.ok) throw new Error(data.error ?? "No pudimos cancelar el registro.");
      setStatus("done");
      setMessage("Se cancelaron los avisos de lanzamiento asociados a tu correo.");
      // Do not keep a reusable unsubscribe token in the current browser URL.
      window.history.replaceState(window.history.state, "", "/baja");
    } catch (error) {
      setStatus("error");
      setMessage(error instanceof Error ? error.message : "No se pudo cancelar el registro.");
    }
  }

  return (
    <main className="lg-legal" style={{minHeight:"100vh",display:"grid",placeItems:"center",padding:28}}>
      <section style={{maxWidth:650,textAlign:"center",background:"#1a120d",border:"1px solid #735036",padding:"45px 28px"}}>
        <p style={{color:"#f0ad70",letterSpacing:3,fontSize:12}}>LIAR&apos;S TRUCO · AVISOS DE LANZAMIENTO</p>
        <h1 style={{fontSize:"clamp(40px,6vw,60px)"}}>DARME DE BAJA.</h1>
        <p>Podés cancelar el aviso de lanzamiento sin iniciar sesión. No afecta la posibilidad de jugar.</p>
        {status === "done" ? (
          <p role="status" style={{color:"#b7e0bd"}}>{message}</p>
        ) : (
          <button type="button" onClick={unsubscribe} disabled={!token || status === "loading"}
            style={{padding:"15px 22px",background:"#e5a263",color:"#201309",border:0,fontWeight:800,cursor:"pointer",margin:"18px 0"}}>
            {status === "loading" ? "CANCELANDO..." : "CONFIRMAR BAJA"}
          </button>
        )}
        {!token && status !== "done" && <p role="alert">El enlace no contiene un token válido. Solicitá la baja por correo desde la política de privacidad.</p>}
        {status === "error" && <p role="alert" style={{color:"#ffb5a3"}}>{message}</p>}
        <p><Link href="/privacidad">POLÍTICA DE PRIVACIDAD</Link> · <Link href="/">VOLVER AL INICIO</Link></p>
      </section>
    </main>
  );
}
