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
  it("does not decode an ally signal into offscreen text, status or audio", () => {
    expect(renderToStaticMarkup(<TeammateSignalNotification />)).toBe("");
  });
  it("never renders for spectators or opponents", () => {
    state.playerId = "spectator"; expect(renderToStaticMarkup(<TeammateSignalNotification />)).toBe("");
    state.playerId = "rival"; expect(renderToStaticMarkup(<TeammateSignalNotification />)).toBe("");
  });
});
