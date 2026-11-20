export const LAUNCH_AT = Date.UTC(2026, 11, 1, 3, 0, 0);
export function launchCountdown(now: number): string {
  const seconds = Math.max(0, Math.floor((LAUNCH_AT - now) / 1000));
  return [Math.floor(seconds / 86400), Math.floor(seconds / 3600) % 24, Math.floor(seconds / 60) % 60, seconds % 60]
    .map((value, index) => `${String(value).padStart(2, "0")}${["D", "H", "M", "S"][index]}`).join(" · ");
}
export function launchCalendar(): string {
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Liars Truco//Launch//ES", "CALSCALE:GREGORIAN", "BEGIN:VEVENT", "UID:launch-20261201@liarstruco.local", "DTSTAMP:20261101T000000Z", "DTSTART:20261201T030000Z", "DTEND:20261201T040000Z", "SUMMARY:Liar's Truco - apertura prevista", "DESCRIPTION:01.12.2026 a las 00:00 de Argentina. Sujeto a confirmacion.", "STATUS:TENTATIVE", "END:VEVENT", "END:VCALENDAR", ""].join("\r\n");
}
export const debugTelemetryEnabled = (search: string): boolean => new URLSearchParams(search).get("debug") === "1";
export interface LandingSecretState { buffer: string; at: number; }
export function advanceLandingSecret(state: LandingSecretState, key: string, now: number, blocked: boolean): { state: LandingSecretState; match: "truco" | "envido" | null } {
  if (blocked || !/^[a-z]$/i.test(key)) return { state: { buffer: "", at: now }, match: null };
  const buffer = ((now - state.at <= 1500 ? state.buffer : "") + key.toLowerCase()).slice(-6);
  const match = buffer.endsWith("envido") ? "envido" : buffer.endsWith("truco") ? "truco" : null;
  return { state: { buffer: match ? "" : buffer, at: now }, match };
}
