import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { TeammateSignalNotification } from "./TeammateSignalNotification";
const state = vi.hoisted(() => ({
  activeTeammateSignal: { senderPlayerId: "mate", senderDisplayName: "Compañero", signal: "WINK", timestamp: 1 },
  gameState: { phase: "PLAYING_HAND", config: { mode: "2V2" }, players: [{ id: "me", teamId: "a" }, { id: "mate", teamId: "a" }, { id: "rival", teamId: "b" }] },
  playerId: "me", accessibilitySettings: { highContrastCards: true, reduceEffects: true }
}));
vi.mock("../../store/game-store", () => ({ useGameStore: (selector: (value: typeof state) => unknown) => selector(state) }));
vi.mock("../../presentation/AudioManager", () => ({ audioManager: { playSignalReceived: vi.fn() } }));
beforeEach(() => { state.playerId = "me"; });
describe("accessible private teammate signal", () => {
  it("shows a readable text-only high-contrast cue without motion when effects are reduced", () => {
    const html = renderToStaticMarkup(<TeammateSignalNotification />);
    expect(html).toContain('role="status"');
    expect(html).toContain("bg-black"); expect(html).toContain("text-white");
    expect(html).toContain("1 de Espada / Basto");
    expect(html).not.toContain("transition-opacity");
  });
  it("never renders for spectators or opponents", () => {
    state.playerId = "spectator"; expect(renderToStaticMarkup(<TeammateSignalNotification />)).toBe("");
    state.playerId = "rival"; expect(renderToStaticMarkup(<TeammateSignalNotification />)).toBe("");
  });
});
