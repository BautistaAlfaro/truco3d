"use client";
import React, { useEffect, useRef, useState } from "react";
import { advanceLandingSecret, LAUNCH_AT, launchCalendar, launchCountdown } from "../lib/noir-landing";
import { shouldIgnoreGameShortcut } from "../lib/game-shortcuts";
import { trackLandingEvent } from "./launch-analytics";

export function NoirCountdown() {
  const [now,setNow]=useState<number|null>(null);
  useEffect(()=>{setNow(Date.now());const timer=window.setInterval(()=>setNow(Date.now()),1000);return()=>window.clearInterval(timer);},[]);
  return <div className="noir-countdown"><span>Apertura prevista · 01.12.2026 · 00:00 Argentina</span><p role="timer" aria-live="off" aria-label="Cuenta regresiva hasta la apertura prevista">{now===null ? "—D · —H · —M · —S" : launchCountdown(now)}</p>{now!==null && now>=LAUNCH_AT && <small>La fecha prevista llegó. La apertura está sujeta a confirmación.</small>}</div>;
}

export function NoirCalendar() {
  return <a className="noir-text-link" download="liars-truco-01-12-2026.ics" href={`data:text/calendar;charset=utf-8,${encodeURIComponent(launchCalendar())}`} onClick={()=>trackLandingEvent("click_calendar")}>+ Agendar 01.12.2026 (.ics)</a>;
}

const plates = [
  { id:"pulperia", title:"El lugar", image:"/launch/hero-pulperia.png", alt:"Imagen promocional de la pulpería iluminada de noche", copy:"Madera gastada. Una luz encendida. Una mesa que todavía tiene lugar.", lore:"Dicen que el último en irse deja una carta boca abajo. Nadie pregunta por qué." },
  { id:"renzo", title:"El testigo", image:"/concepts/don_renzo_v3_head_closeup.png", alt:"Retrato de referencia de El Zorro durante el desarrollo", copy:"El Zorro conoce la mesa. Eso no significa que diga la verdad.", lore:"A Renzo nunca le faltó memoria. Lo que le sobra es una versión distinta de cada mano." },
  { id:"espada", title:"La prueba", image:"/concepts/el_zorro_pov1_live.png", alt:"Captura del desarrollo desde la mesa con la mano local visible", copy:"Cuarenta cartas. Dos equipos. Todo lo demás se mira a los ojos.", lore:"La espada gana por jerarquía. La mentira no aparece escrita en ningún naipe." }
];
export function NoirEvidence() {
  const [open,setOpen]=useState<string|null>(null);
  const toggle=(id:string)=>setOpen(current=>current===id?null:id);
  return <div className="noir-plates">{plates.map(plate=><figure key={plate.id} className={`noir-plate noir-plate-${plate.id}`}><img src={plate.image} alt={plate.alt} width={720} height={540} loading="lazy" onDoubleClick={()=>toggle(plate.id)} /><figcaption><h3>{plate.title}</h3><p>{plate.copy}</p><button type="button" className="noir-text-link" aria-expanded={open===plate.id} aria-controls={`lore-${plate.id}`} onClick={()=>toggle(plate.id)}>{open===plate.id ? "Cerrar historia −" : "Leer historia +"}</button><p id={`lore-${plate.id}`} hidden={open!==plate.id} className="noir-lore">{plate.lore}</p></figcaption></figure>)}</div>;
}

export function NoirSecrets() {
  const [flipped,setFlipped]=useState(false);
  const [quip,setQuip]=useState("");
  const timeout=useRef<ReturnType<typeof setTimeout>|null>(null);
  useEffect(()=>{
    let state={buffer:"",at:0};
    const handle=(event:KeyboardEvent)=>{
      const blocked=event.isComposing || event.ctrlKey || event.metaKey || event.altKey || shouldIgnoreGameShortcut(event) || !!(event.target as Element|null)?.closest?.("form");
      const result=advanceLandingSecret(state,event.key,Date.now(),blocked);state=result.state;
      if(!result.match)return;
      setQuip(result.match==="truco"?"Truco. Ahora sostené la mirada.":"Envido. Los tantos no se adivinan.");trackLandingEvent("easter_egg");
      if(timeout.current)clearTimeout(timeout.current);
      timeout.current=setTimeout(()=>setQuip(""),4500);
    };
    window.addEventListener("keydown",handle);
    return()=>{window.removeEventListener("keydown",handle);if(timeout.current)clearTimeout(timeout.current);};
  },[]);
  return <div className="noir-secrets"><button type="button" className={`noir-secret-card${flipped?" is-revealed":""}`} aria-label={flipped?"ESPADA1: uno de Espadas. Volver a ocultar":"Dar vuelta la carta boca abajo"} aria-pressed={flipped} onClick={()=>{setFlipped(!flipped);trackLandingEvent("easter_egg");}}>{flipped?<><span>1</span><img src="/images/espada-real.png" alt="" width={36} height={70}/><small>ESPADA1</small></>:<span aria-hidden="true">✧</span>}</button><p role="status" aria-live="polite">{quip}</p></div>;
}
