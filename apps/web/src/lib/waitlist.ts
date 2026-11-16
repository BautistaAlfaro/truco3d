import { createHmac, timingSafeEqual } from "node:crypto";

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizeEmail(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const email = value.trim().toLowerCase();
  if (email.length < 6 || email.length > 254 || !EMAIL_PATTERN.test(email)) return null;
  return email;
}

export type TokenPurpose = "confirm" | "unsubscribe";
type Payload = { email: string; purpose: TokenPurpose; exp: number };

function signingSecret(): string {
  const secret = process.env.WAITLIST_SIGNING_SECRET;
  if (!secret || secret.length < 32) throw new Error("WAITLIST_SIGNING_SECRET must be at least 32 characters");
  return secret;
}

export function createWaitlistToken(email: string, purpose: TokenPurpose, durationSeconds = 86400): string {
  const data: Payload = { email, purpose, exp: Math.floor(Date.now() / 1000) + durationSeconds };
  const payload = Buffer.from(JSON.stringify(data)).toString("base64url");
  const signature = createHmac("sha256", signingSecret()).update(payload).digest("base64url");
  return payload + "." + signature;
}

export function verifyWaitlistToken(token: unknown, purpose: TokenPurpose): string | null {
  if (typeof token !== "string" || token.length > 1200) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  try {
    const [payload, signature] = parts;
    const expected = createHmac("sha256", signingSecret()).update(payload).digest();
    const received = Buffer.from(signature, "base64url");
    if (expected.length !== received.length || !timingSafeEqual(expected, received)) return null;
    const parsed: Payload = JSON.parse(Buffer.from(payload, "base64url").toString("utf-8"));
    const email = normalizeEmail(parsed.email);
    if (!email || parsed.purpose !== purpose || !Number.isFinite(parsed.exp) || parsed.exp <= Date.now() / 1000) return null;
    return email;
  } catch {
    return null;
  }
}

export function waitlistReady(): boolean {
  return Boolean(
    (process.env.WAITLIST_SIGNING_SECRET?.length ?? 0) >= 32 &&
    process.env.WAITLIST_SUPABASE_URL &&
    process.env.WAITLIST_SUPABASE_SERVICE_ROLE_KEY &&
    process.env.WAITLIST_RESEND_API_KEY &&
    process.env.WAITLIST_FROM_EMAIL &&
    process.env.NEXT_PUBLIC_CONTACT_EMAIL &&
    process.env.NEXT_PUBLIC_SITE_URL
  );
}

export function getSupabaseConfig() {
  const url = process.env.WAITLIST_SUPABASE_URL;
  const key = process.env.WAITLIST_SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Supabase waitlist is not configured");
  const base = new URL(url);
  if (base.protocol !== "https:") throw new Error("Supabase requires HTTPS");
  return { url: base.toString().replace(/\/$/, ""), key };
}

export function baseSiteUrl(): string {
  const raw = process.env.NEXT_PUBLIC_SITE_URL;
  if (!raw) throw new Error("NEXT_PUBLIC_SITE_URL is required for confirmation links");
  const url = new URL(raw);
  if (url.protocol !== "https:" && process.env.NODE_ENV === "production") throw new Error("Site URL must be HTTPS in production");
  return url.origin;
}
