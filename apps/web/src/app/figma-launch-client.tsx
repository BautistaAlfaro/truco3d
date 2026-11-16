"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { trackLandingEvent } from "./launch-analytics";

const LAUNCH_AT = Date.UTC(2026, 11, 1, 3, 0, 0); // 01/12/2026 00:00 ART (UTC-3).
const GAME_LIVE = process.env.NEXT_PUBLIC_LIARS_TRUCO_LIVE === "true";
const WAITLIST_LIVE = process.env.NEXT_PUBLIC_WAITLIST_ENABLED === "true";

const label = (n: number) => String(n).padStart(2, "0");

function countdown(now: number) {
  const remaining = Math.max(0, Math.floor((LAUNCH_AT - now) / 1000));
  return [
    { unit: "DÍAS", value: label(Math.floor(remaining / 86400)) },
    { unit: "HORAS", value: label(Math.floor(remaining / 3600) % 24) },
    { unit: "MINUTOS", value: label(Math.floor(remaining / 60) % 60) },
    { unit: "SEGUNDOS", value: label(remaining % 60) }
  ];
}

/** Client-only ticking with a deterministic SSR fallback to avoid hydration mismatch. */
export function FigmaLaunchCountdown() {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const update = () => setNow(Date.now());
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const units = countdown(now ?? LAUNCH_AT);
  return (
    <div className="fl-countdown" aria-label="Cuenta regresiva hasta el 1 de diciembre de 2026 a la medianoche en Argentina">
      <span className="fl-countdown-title">LA PRIMERA MANO EMPIEZA EN</span>
      <div className="fl-clock" role="timer" aria-live="off">
        {units.map((unit) => (
          <div className="fl-clock-unit" key={unit.unit}>
            <span className="fl-clock-number">{unit.value}</span>
            <span className="fl-clock-label">{unit.unit}</span>
          </div>
        ))}
      </div>
      {now !== null && now >= LAUNCH_AT && !GAME_LIVE && (
        <span className="fl-release-note">La fecha llegó; la apertura todavía espera confirmación.</span>
      )}
    </div>
  );
}

export function FigmaLaunchButtons() {
  const [shared, setShared] = useState(false);
  const calendar = new URL("https://calendar.google.com/calendar/render");
  calendar.searchParams.set("action", "TEMPLATE");
  calendar.searchParams.set("text", "Liar's Truco — lanzamiento");
  calendar.searchParams.set("dates", "20261201T030000Z/20261201T040000Z");
  calendar.searchParams.set("details", "La pulpería abre pronto. Lanzamiento de Liar's Truco sujeto a confirmación.");

  const invite = () => {
    const url = window.location.origin;
    const text = "No es suerte. Es saber mentir. Liar's Truco abre el 1 de diciembre. ¿Nos sentamos a jugar? " + url;
    window.open("https://wa.me/?text=" + encodeURIComponent(text), "_blank", "noopener,noreferrer");
    setShared(true);
    trackLandingEvent("share_whatsapp");
  };

  return (
    <div className="fl-actions">
      <a className="fl-cta fl-cta-primary" href={GAME_LIVE ? "/jugar" : WAITLIST_LIVE ? "#lista-de-espera" : calendar.toString()} target={GAME_LIVE || WAITLIST_LIVE ? undefined : "_blank"} rel={GAME_LIVE || WAITLIST_LIVE ? undefined : "noopener noreferrer"} onClick={() => trackLandingEvent(GAME_LIVE ? "click_play" : WAITLIST_LIVE ? "waitlist_cta" : "click_calendar")}>
        {GAME_LIVE ? "ENTRAR A LA PULPERÍA" : "RESERVÁ TU LUGAR EN LA MESA"}
      </a>
      <a className="fl-cta fl-cta-outline" href="#el-juego">CONOCÉ EL JUEGO</a>
      <div className="fl-share-row">
        <button className="fl-share" type="button" onClick={invite}>
          COMPARTIR POR WHATSAPP <span aria-hidden="true">↗</span>
        </button>
        <Link className="fl-play-link" href="/jugar" onClick={() => trackLandingEvent("click_play")}>
          ENTRAR A LA MESA 3D <span aria-hidden="true">→</span>
        </Link>
      </div>
      {shared && <span role="status" className="fl-share-status">Abrimos WhatsApp para compartir el lanzamiento.</span>}
    </div>
  );
}
