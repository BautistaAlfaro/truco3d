"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { trackLandingEvent } from "./launch-analytics";

const ENABLED = process.env.NEXT_PUBLIC_WAITLIST_ENABLED === "true";
const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "";

type TurnstileClient = {
  render: (element: HTMLElement, options: {
    sitekey: string; theme: "dark"; callback: (value: string) => void;
    "expired-callback": () => void; "error-callback": () => void;
  }) => string;
  reset: (id: string) => void;
  remove: (id: string) => void;
};
declare global { interface Window { turnstile?: TurnstileClient; } }

export function WaitlistSignup() {
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [captcha, setCaptcha] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "sent" | "error">("idle");
  const [message, setMessage] = useState("");
  const captchaRef = useRef<HTMLDivElement>(null);
  const honeypotRef = useRef<HTMLInputElement>(null);
  const widgetRef = useRef<string | null>(null);

  useEffect(() => {
    if (!ENABLED || !TURNSTILE_SITE_KEY) return;
    let disposed = false;
    let widgetId: string | null = null;
    const initialize = () => {
      if (disposed || !captchaRef.current || !window.turnstile || widgetId) return;
      widgetId = window.turnstile.render(captchaRef.current, {
        sitekey: TURNSTILE_SITE_KEY,
        theme: "dark",
        callback: setCaptcha,
        "expired-callback": () => setCaptcha(""),
        "error-callback": () => setCaptcha("")
      });
      widgetRef.current = widgetId;
    };
    const id = "liars-turnstile-script";
    let script = document.getElementById(id) as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement("script");
      script.id = id;
      script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      script.async = true;
      document.head.appendChild(script);
    }
    script.addEventListener("load", initialize);
    initialize();
    return () => {
      disposed = true;
      script?.removeEventListener("load", initialize);
      if (widgetId && window.turnstile) window.turnstile.remove(widgetId);
    };
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === "loading" || !ENABLED) return;
    setStatus("loading"); setMessage("");
    try {
      const result = await fetch("/api/waitlist/subscribe", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, consent, turnstileToken: captcha, website: honeypotRef.current?.value ?? "" })
      });
      const data = await result.json() as { ok?: boolean; error?: string; message?: string };
      if (!result.ok || !data.ok) throw new Error(data.error || "No pudimos enviar el correo.");
      setStatus("sent"); setEmail(""); setConsent(false);
      setMessage("Te enviamos un correo. Confirmalo para quedar en la lista.");
      trackLandingEvent("waitlist_submit");
    } catch (error) {
      setStatus("error");
      setMessage(error instanceof Error ? error.message : "No se pudo procesar el registro.");
    } finally {
      setCaptcha("");
      if (widgetRef.current && window.turnstile) window.turnstile.reset(widgetRef.current);
    }
  }

  return (
    <section className="lg-waitlist" id="lista-de-espera" aria-labelledby="lg-waitlist-title">
      <div className="lg-waitlist-icon" aria-hidden="true">✦</div>
      <p className="fl-overline">NO TE PIERDAS LA PRIMERA MANO</p>
      <h2 id="lg-waitlist-title">RESERVÁ TU <em>ASIENTO.</em></h2>
      <p>Dejanos tu correo y te avisamos cuando se abra la pulpería. Sin spam, sin cartas marcadas.</p>
      {!ENABLED ? (
        <p className="lg-waitlist-unavailable" role="status">Estamos preparando el correo de invitaciones. Por ahora podés guardar la fecha en el calendario.</p>
      ) : status === "sent" ? (
        <div className="lg-waitlist-success" role="status">{message}</div>
      ) : (
        <form className="lg-waitlist-form" onSubmit={submit}>
          <label htmlFor="waitlist-email">TU CORREO ELECTRÓNICO</label>
          <div className="lg-waitlist-input-row">
            <input id="waitlist-email" name="email" type="email" autoComplete="email" required maxLength={254}
              value={email} onChange={(event) => setEmail(event.target.value)} placeholder="tu-correo@ejemplo.com"/>
            <button type="submit" disabled={status === "loading" || !consent || Boolean(TURNSTILE_SITE_KEY && !captcha)}>
              {status === "loading" ? "ENVIANDO..." : "AVISAME"}
            </button>
          </div>
          <div className="lg-honeypot" aria-hidden="true"><label htmlFor="waitlist-website">Dejar en blanco</label><input ref={honeypotRef} name="website" id="waitlist-website" tabIndex={-1} autoComplete="off"/></div>
          <label className="lg-waitlist-consent"><input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} required/>
            <span>Acepto recibir el correo de confirmación y un aviso de lanzamiento. <a href="/privacidad">Política de privacidad</a>.</span>
          </label>
          {TURNSTILE_SITE_KEY && <div className="lg-turnstile" ref={captchaRef}/>}
          {status === "error" && <p className="lg-form-error" role="alert">{message}</p>}
        </form>
      )}
      <small>Tu correo solo se incorpora a la lista después de confirmar el enlace recibido.</small>
    </section>
  );
}
