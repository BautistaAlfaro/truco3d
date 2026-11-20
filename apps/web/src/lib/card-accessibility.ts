import { Suit } from "@liars-truco/shared";

const STORAGE_KEY = "liars_truco_high_contrast_cards_v1";
export const accessibleSuitStyle: Record<Suit, { label: string; shape: "ring" | "cup" | "blade" | "club"; foreground: string; background: string }> = {
  [Suit.ORO]: { label: "ORO", shape: "ring", foreground: "#111111", background: "#ffffff" },
  [Suit.COPA]: { label: "COPA", shape: "cup", foreground: "#111111", background: "#ffffff" },
  [Suit.ESPADA]: { label: "ESPADA", shape: "blade", foreground: "#111111", background: "#ffffff" },
  [Suit.BASTO]: { label: "BASTO", shape: "club", foreground: "#111111", background: "#ffffff" }
};
export function getHighContrastCards(): boolean {
  if (typeof window === "undefined") return false;
  try { return window.localStorage.getItem(STORAGE_KEY) === "true"; } catch { return false; }
}
export function setHighContrastCards(enabled: boolean): void {
  if (typeof window === "undefined") return;
  try { window.localStorage.setItem(STORAGE_KEY, String(enabled)); } catch { /* Settings remain usable without persistent storage. */ }
}
export function canShowPrivateSignal(
  view: { phase: string; config: { mode: string }; players: readonly { id: string; teamId: string }[] } | null,
  playerId: string | null,
  signal: { senderPlayerId: string } | null
): boolean {
  if (!view || view.phase !== "PLAYING_HAND" || view.config.mode !== "2V2" || !signal || !playerId || signal.senderPlayerId === playerId) return false;
  const local = view.players.find(player => player.id === playerId);
  const sender = view.players.find(player => player.id === signal.senderPlayerId);
  return !!local && !!sender && local.teamId === sender.teamId;
}
