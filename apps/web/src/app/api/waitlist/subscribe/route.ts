import { NextRequest, NextResponse } from "next/server";
import { baseSiteUrl, createWaitlistToken, normalizeEmail, waitlistReady } from "../../../../lib/waitlist";
import { readLimitedJsonBody, RequestBodyTooLargeError } from "../../../../lib/limited-json-body";

export const runtime = "nodejs";

const noStore = { "Cache-Control": "no-store" };
const json = (data: unknown, status: number) => NextResponse.json(data, { status, headers: noStore });

async function verifyTurnstile(token: string, req: NextRequest): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) return process.env.NODE_ENV !== "production";
  if (!token) return false;
  const body = new URLSearchParams({ secret, response: token });
  const ip = req.headers.get("cf-connecting-ip");
  if (ip) body.set("remoteip", ip);
  try {
    const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST", body, cache: "no-store", signal: AbortSignal.timeout(8000)
    });
    if (!response.ok) return false;
    const data = await response.json() as { success?: boolean };
    return data.success === true;
  } catch {
    return false;
  }
}

export async function POST(req: NextRequest) {
  if (!waitlistReady() || process.env.NEXT_PUBLIC_WAITLIST_ENABLED !== "true") {
    return json({ error: "La lista de espera todavía no está habilitada." }, 503);
  }
  if (!process.env.TURNSTILE_SECRET_KEY && process.env.NODE_ENV === "production") {
    return json({ error: "La verificación anti-spam aún no está configurada." }, 503);
  }
  const type = req.headers.get("content-type") ?? "";
  if (!type.includes("application/json")) {
    return json({ error: "Solicitud inválida." }, 415);
  }
  const announcedLength = Number(req.headers.get("content-length") || 0);
  if (announcedLength > 8192) return json({ error: "Solicitud demasiado grande." }, 413);
  let body: { email?: unknown; consent?: unknown; website?: unknown; turnstileToken?: unknown };
  try {
    const value = await readLimitedJsonBody(req,8192);
    if (!value || typeof value !== "object" || Array.isArray(value)) throw new SyntaxError("Invalid JSON root");
    body = value as typeof body;
  } catch (error) {
    return error instanceof RequestBodyTooLargeError
      ? json({ error: "Solicitud demasiado grande." }, 413)
      : json({ error: "Solicitud inválida." }, 400);
  }
  if (body.website) return json({ ok: true }, 202); // Honeypot: never reveal detection
  const email = normalizeEmail(body.email);
  if (!email || body.consent !== true) return json({ error: "Ingresá un correo válido y aceptá recibir el aviso." }, 422);
  if (!(await verifyTurnstile(String(body.turnstileToken ?? ""), req))) return json({ error: "Completá la verificación anti-spam." }, 400);

  try {
    const token = createWaitlistToken(email, "confirm");
    const confirmation = new URL("/confirmar", baseSiteUrl());
    confirmation.searchParams.set("token", token);
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + process.env.WAITLIST_RESEND_API_KEY,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        from: process.env.WAITLIST_FROM_EMAIL,
        to: [email],
        subject: "Confirmá tu lugar en la mesa — Liar's Truco",
        text: "Pediste recibir un aviso cuando abra Liar's Truco. Confirmá tu correo entrando acá: " + confirmation.toString() + "\n\nEste enlace vence en 24 horas. Si no hiciste el pedido, ignorá este correo.",
        html: '<div style="font-family:Arial;background:#090a09;color:#f5e6ca;padding:36px"><h1 style="color:#ff9b54">LIAR\'S TRUCO</h1><h2>Falta una sola mano.</h2><p>Confirmá tu correo para recibir el aviso de lanzamiento.</p><p><a href="' + confirmation.toString() + '" style="background:#ff9b54;color:#130d08;padding:14px 22px;display:inline-block">CONFIRMAR MI CORREO</a></p><small>El enlace vence en 24 horas. Si no lo pediste, ignorá este mensaje.</small></div>'
      }),
      signal: AbortSignal.timeout(10000),
      cache: "no-store"
    });
    if (!response.ok) return json({ error: "No pudimos enviar el correo. Probá nuevamente más tarde." }, 502);
    return json({ ok: true, message: "Revisá tu correo y confirmá el registro." }, 202);
  } catch {
    return json({ error: "No pudimos procesar el registro." }, 502);
  }
}
