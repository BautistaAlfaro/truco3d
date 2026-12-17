"use client";

import { useEffect, useRef, useState } from "react";
import { trackLandingEvent } from "./launch-analytics";
import { trapDialogTab } from "./trailer-focus";

const lines = [
  "¿Ya me estás mirando las cartas, maestro?",
  "Mirá que el Truco no se gana con cara de póker. Bueno… a veces sí.",
  "Faltan sillas, sobran mentirosos.",
  "El único que juega limpio acá soy yo. Y eso que soy zorro.",
  "¿Ves ese siete? No, claro que no. Qué curioso.",
  "No te apures, que la mentira también se cocina a fuego lento."
];

export function DonRenzoEasterEgg() {
  const [line, setLine] = useState("");
  const timeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const index = useRef(0);

  useEffect(() => () => { if (timeout.current) clearTimeout(timeout.current); }, []);

  const reveal = () => {
    if (timeout.current) clearTimeout(timeout.current);
    setLine(lines[index.current % lines.length]);
    index.current += 1;
    trackLandingEvent("easter_egg");
    timeout.current = setTimeout(() => setLine(""), 4700);
  };

  return (
    <>
      <button type="button" className="lg-neon-secret" onClick={reveal}
        aria-label="Tocá el cartel de neón y escuchá una frase de Don Renzo"
        title="Tocá el cartel. A ver qué dice el zorro.">
        <span>✦</span>
      </button>
      {line && <div className="lg-renzo-quip" role="status"><span>DON RENZO</span><p>“{line}”</p></div>}
    </>
  );
}

export function LaunchTrailer({ teaserOnly = false }: { teaserOnly?: boolean } = {}) {
  const [open, setOpen] = useState(false);
  const [media, setMedia] = useState<"trailer" | "teaser" | "none">(teaserOnly ? "teaser" : "trailer");
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  const close = () => setOpen(false);
  const show = () => {
    setMedia(teaserOnly ? "teaser" : "trailer");
    setOpen(true);
    trackLandingEvent("trailer_open");
  };

  useEffect(() => {
    if (!open) return;
    const hero = document.querySelector<HTMLVideoElement>(".fl-video");
    hero?.pause();
    const oldOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();
    const keydown = (event: KeyboardEvent) => {
      if (event.key === "Escape") { event.preventDefault(); setOpen(false); }
      else if (dialogRef.current) trapDialogTab(dialogRef.current, event);
    };
    document.addEventListener("keydown", keydown);
    return () => {
      document.body.style.overflow = oldOverflow;
      document.removeEventListener("keydown", keydown);
      triggerRef.current?.focus();
      if (hero && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        void hero.play().catch(() => undefined);
      }
    };
  }, [open]);

  return <>
    <button type="button" ref={triggerRef} className="lg-trailer-open" onClick={show}>
      <span className="lg-play-icon" aria-hidden="true">▶</span>
      <span>VER ADELANTO CINEMATOGRÁFICO{!teaserOnly && " [00:48]"}</span>
      <span aria-hidden="true">↗</span>
    </button>
    {open && <div className="lg-trailer-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) close(); }}>
      <div ref={dialogRef} tabIndex={-1} className="lg-trailer-dialog" role="dialog" aria-modal="true" aria-label="Adelanto de Liar's Truco">
        <div className="lg-trailer-head"><div><span>LIAR'S TRUCO · LA PULPERÍA</span><p>{media === "trailer" ? "Adelanto cinematográfico · 00:48" : "Adelanto promocional"}</p></div>
          <button type="button" ref={closeButtonRef} className="lg-close-trailer" aria-label="Cerrar video" onClick={close}>✕</button>
        </div>
        <div className="lg-trailer-frame">
          {media === "none" ? <div className="lg-trailer-unavailable"><strong>LAS CÁMARAS TODAVÍA ESTÁN PREPARÁNDOSE.</strong><span>Volvé pronto para conocer el avance.</span></div> :
            <video
              key={media}
              controls
              autoPlay
              playsInline
              muted
              poster="/launch/hero-pulperia.png"
              src={media === "trailer" ? "/launch/trailer.mp4" : "/launch/hero-pulperia.mp4"}
              onError={() => setMedia(media === "trailer" ? "teaser" : "none")}
              onEnded={() => trackLandingEvent("trailer_complete")}
            />
          }
        </div>
        <p>Imágenes promocionales y capturas de partidas de prueba. Activá el sonido para escuchar la música.</p>
      </div>
    </div>}
  </>;
}
