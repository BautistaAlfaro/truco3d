export type AnalyticsEventName =
  | "landing_view"
  | "click_play"
  | "room_created"
  | "room_joined"
  | "room_shared"
  | "match_started"
  | "match_completed"
  | "match_abandoned"
  | "connection_error"
  | "demo_started"
  | "demo_step_completed"
  | "demo_completed"
  | "demo_cta_jugar_clicked";

const BLOCKED_KEYS = new Set([
  "myhand",
  "cards",
  "cardid",
  "sessiontoken",
  "password",
  "email",
  "token",
  "hand"
]);

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

export function sanitizeAnalyticsParams(
  params?: Record<string, unknown>
): Record<string, string | number | boolean> {
  if (!params) return {};
  const safe: Record<string, string | number | boolean> = {};
  for (const [key, value] of Object.entries(params)) {
    if (BLOCKED_KEYS.has(key.toLowerCase())) continue;
    if (
      typeof value === "string" ||
      typeof value === "number" ||
      typeof value === "boolean"
    ) {
      safe[key] = value;
    }
  }
  return safe;
}

export function trackEvent(
  eventName: AnalyticsEventName,
  params?: Record<string, unknown>
): void {
  const safeParams = sanitizeAnalyticsParams(params);
  if (typeof window === "undefined") return;

  window.dataLayer = window.dataLayer || [];
  if (typeof window.gtag === "function") {
    window.gtag("event", eventName, safeParams);
  } else {
    window.dataLayer.push({ event: eventName, ...safeParams });
  }
}
