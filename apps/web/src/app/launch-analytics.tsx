"use client";

import { useEffect, useState } from "react";
import Script from "next/script";
import { readAnalyticsPreference, saveAnalyticsPreference } from "../lib/analytics-consent-storage";

const GA_ID = process.env.NEXT_PUBLIC_GA4_ID ?? process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID ?? "";

export type LandingEvent = "landing_view" | "click_calendar" | "click_play" | "share_whatsapp"
  | "waitlist_submit" | "waitlist_confirmed" | "trailer_open" | "trailer_complete"
  | "easter_egg" | "seo_page_view" | "waitlist_cta";

declare global {
  interface Window { gtag?: (...args: unknown[]) => void; dataLayer?: unknown[]; }
}

export function trackLandingEvent(eventName: LandingEvent) {
  // Never transmit emails, room codes, cards or other private data.
  if (typeof window !== "undefined" && readAnalyticsPreference(safeStorage()) === "yes") {
    window.gtag?.("event", eventName);
  }
}

function safeStorage(): Storage | null {
  if (typeof window === "undefined") return null;
  try { return window.localStorage; } catch { return null; }
}

export function AnalyticsConsent({ pageType = "landing" }: { pageType?: "landing" | "seo" }) {
  const [decision, setDecision] = useState<"yes" | "no" | null>(null);
  useEffect(() => {
    setDecision(readAnalyticsPreference(safeStorage()));
  }, []);

  if (!GA_ID) return null;
  const choose = (value: "yes" | "no") => {
    saveAnalyticsPreference(safeStorage(), value);
    (window as unknown as Record<string, boolean>)["ga-disable-" + GA_ID] = value === "no";
    if (value === "no") window.gtag?.("consent", "update", { analytics_storage: "denied" });
    setDecision(value);
  };

  const init = "window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}window.gtag=gtag;gtag('js',new Date());gtag('config','" + GA_ID + "',{anonymize_ip:true});";
  return (
    <>
      {decision === "yes" && (
        <>
          <Script src={"https://www.googletagmanager.com/gtag/js?id=" + GA_ID} strategy="afterInteractive" />
          <Script id="liars-ga4-init" strategy="afterInteractive" onReady={() => trackLandingEvent(pageType === "landing" ? "landing_view" : "seo_page_view")}>{init}</Script>
        </>
      )}
      {decision !== null && <button type="button" className="lg-privacy-trigger" onClick={() => setDecision(null)}>PREFERENCIAS DE PRIVACIDAD</button>}
      {decision === null && (
        <aside className="lg-consent" aria-label="Preferencias de analíticas">
          <p>Usamos analíticas opcionales para mejorar el lanzamiento, sin registrar tus cartas ni datos de partidas. <a href="/privacidad">Privacidad</a>.</p>
          <div>
            <button type="button" onClick={() => choose("no")}>RECHAZAR</button>
            <button type="button" className="lg-consent-yes" onClick={() => choose("yes")}>ACEPTAR</button>
          </div>
        </aside>
      )}
    </>
  );
}
