"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function ErrorBoundary({ error, reset }: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Errors can contain internal details: don't render them publicly.
    // Infrastructure logging remains the source of diagnostics.
    if (process.env.NODE_ENV !== "production") {
      console.error("[Liar's Truco] Route error:", error);
    }
  }, [error]);

  return (
    <main role="alert" style={{minHeight:"100vh",background:"#100b08",color:"#f1dfc0",display:"flex",alignItems:"center",justifyContent:"center",textAlign:"center",padding:28,fontFamily:"Arial,sans-serif"}}>
      <div style={{maxWidth:640}}>
        <span style={{fontSize:13,color:"#e6a26a",letterSpacing:4}}>LA MANO SE INTERRUMPIÓ</span>
        <h1 style={{fontSize:"clamp(42px,7vw,80px)",lineHeight:1.08,margin:"24px auto",fontWeight:900}}>LA MESA NECESITA UN REPARTO.</h1>
        <p style={{color:"#bca890",lineHeight:1.6}}>No pudimos cargar esta sección. Podés volver a intentarlo o regresar al inicio sin mostrar información técnica de la partida.</p>
        <div style={{display:"flex",gap:12,justifyContent:"center",flexWrap:"wrap",marginTop:30}}>
          <button type="button" onClick={reset} style={{background:"#e6a165",border:0,color:"#21130a",fontSize:14,fontWeight:800,padding:"15px 25px",cursor:"pointer"}}>REINTENTAR</button>
          <Link href="/" style={{border:"1px solid #8b6441",color:"#f1dfc0",textDecoration:"none",fontWeight:700,padding:"15px 25px",fontSize:14}}>VOLVER AL INICIO</Link>
        </div>
      </div>
    </main>
  );
}
