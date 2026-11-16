"use client";

import { useEffect, useState } from "react";

const LAUNCH = Date.UTC(2026, 11, 1, 3, 0, 0);
const PUBLIC_LIVE = process.env.NEXT_PUBLIC_LIARS_TRUCO_LIVE === "true";
const pad = (value: number) => String(value).padStart(2, "0");

function timeLeft(now: number) {
  const remaining = Math.max(0, LAUNCH - now);
  const seconds = Math.floor(remaining / 1000);
  return {
    days: Math.floor(seconds / 86400),
    hours: Math.floor((seconds % 86400) / 3600),
    minutes: Math.floor((seconds % 3600) / 60),
    seconds: seconds % 60,
    finished: remaining === 0
  };
}

export function LaunchCountdown() {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const interval = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(interval);
  }, []);

  const left = timeLeft(now ?? LAUNCH);
  const cells = [
    { label: "DÍAS", value: left.days.toString().padStart(2, "0") },
    { label: "HORAS", value: pad(left.hours) },
    { label: "MINUTOS", value: pad(left.minutes) },
    { label: "SEGUNDOS", value: pad(left.seconds) }
  ];

  return (
    <div className="launch-countdown" aria-label={left.finished ? "Llegó la fecha prevista de lanzamiento" : "Cuenta regresiva para el lanzamiento"}>
      <p className="launch-overline">{left.finished ? "HA LLEGADO EL DÍA" : "LA PULPERÍA ABRE EN"}</p>
      <div className="launch-clock" role="timer" aria-live="off">
        {cells.map((cell, index) => (
          <div className="launch-clock-cell" key={cell.label}>
            <span className="launch-clock-value">{cell.value}</span>
            <span className="launch-clock-label">{cell.label}</span>
            {index < cells.length - 1 && <span className="launch-clock-colon" aria-hidden="true">:</span>}
          </div>
        ))}
      </div>
      <p className="launch-date">01 DIC 2026 <span aria-hidden="true">✦</span> 00:00 HS ARGENTINA</p>
      {left.finished && !PUBLIC_LIVE && <p className="launch-live-note">La fecha llegó. La apertura de las mesas se anunciará por nuestros canales oficiales.</p>}
    </div>
  );
}

export function LaunchActions() {
  const [shared, setShared] = useState(false);
  const live = PUBLIC_LIVE;
  const message = "Las cartas son sagradas. Tus amigos, no tanto. Conocé Liar's Truco, el Truco argentino en 3D.";
  function share() {
    const url = typeof window === "undefined" ? "" : window.location.origin;
    window.open(`https://wa.me/?text=${encodeURIComponent(message + " " + url)}`, "_blank", "noopener,noreferrer");
    setShared(true);
  }
  const calendar = new URL("https://calendar.google.com/calendar/render");
  calendar.searchParams.set("action", "TEMPLATE");
  calendar.searchParams.set("text", "Liar's Truco — apertura de la pulpería");
  calendar.searchParams.set("dates", "20261201T030000Z/20261201T040000Z");
  calendar.searchParams.set("details", "Conocé el lanzamiento de Liar's Truco. La fecha de apertura está sujeta a confirmación.");
  return (
    <div className="launch-actions">
      {live ? <a className="launch-button launch-button-primary" href="/jugar">ENTRAR A LA PULPERÍA <span aria-hidden="true">↗</span></a>
        : <a className="launch-button launch-button-primary" href={calendar.toString()} target="_blank" rel="noopener noreferrer">RECORDAR LA APERTURA <span aria-hidden="true">↗</span></a>}
      <button type="button" className="launch-button launch-button-secondary" onClick={share}>INVITÁ A TUS AMIGOS <span aria-hidden="true">↗</span></button>
      {shared && <span className="launch-action-note" role="status">Se abrió WhatsApp para compartir el juego.</span>}
    </div>
  );
}
