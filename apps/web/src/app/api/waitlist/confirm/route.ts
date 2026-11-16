import { NextRequest, NextResponse } from "next/server";
import { getSupabaseConfig, verifyWaitlistToken, waitlistReady } from "../../../../lib/waitlist";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  if (!waitlistReady() || process.env.NEXT_PUBLIC_WAITLIST_ENABLED !== "true") {
    return NextResponse.json({ error: "La lista todavía no está disponible." }, { status: 503 });
  }
  let body: { token?: unknown };
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 }); }
  const email = verifyWaitlistToken(body.token, "confirm");
  if (!email) return NextResponse.json({ error: "El enlace expiró o es inválido. Solicitá uno nuevo." }, { status: 422 });
  try {
    const { url, key } = getSupabaseConfig();
    const result = await fetch(url + "/rest/v1/waitlist_subscribers?on_conflict=email", {
      method: "POST",
      headers: { apikey: key, Authorization: "Bearer " + key, "Content-Type": "application/json", Prefer: "resolution=merge-duplicates,return=minimal" },
      body: JSON.stringify({ email, confirmed_at: new Date().toISOString(), source: "launch-landing" }),
      cache: "no-store",
      signal: AbortSignal.timeout(9000)
    });
    if (!result.ok) throw new Error("Cannot persist waitlist confirmation");
    return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "No pudimos confirmar tu correo. Intentá nuevamente." }, { status: 502 });
  }
}
