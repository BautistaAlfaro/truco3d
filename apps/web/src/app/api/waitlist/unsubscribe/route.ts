import { NextRequest, NextResponse } from "next/server";
import { getSupabaseConfig, verifyWaitlistToken, waitlistReady } from "../../../../lib/waitlist";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  if (!waitlistReady()) return NextResponse.json({ error: "Servicio no disponible." }, { status: 503 });
  let body: { token?: unknown };
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 }); }
  const email = verifyWaitlistToken(body.token, "unsubscribe");
  if (!email) return NextResponse.json({ error: "Enlace inválido." }, { status: 422 });
  try {
    const { url, key } = getSupabaseConfig();
    const result = await fetch(url + "/rest/v1/waitlist_subscribers?email=eq." + encodeURIComponent(email), {
      method: "DELETE",
      headers: { apikey: key, Authorization: "Bearer " + key, Prefer: "return=minimal" },
      signal: AbortSignal.timeout(9000),
      cache: "no-store"
    });
    if (!result.ok) throw new Error("Could not remove subscriber");
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "No pudimos cancelar el registro." }, { status: 502 });
  }
}
