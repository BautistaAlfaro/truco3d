import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
const state = vi.hoisted(() => ({ connected: true, playerId: "a", rematchVote: { roomId: "r", matchGeneration: 0, eligiblePlayerIds: ["a", "b"], readyPlayerIds: ["a"] } }));
vi.mock("../../store/game-store", () => ({ useGameStore: (selector: (value: typeof state) => unknown) => selector(state) }));
import { RematchControls } from "./RematchControls";
vi.mock("../../network/socket-client", () => ({ socketClient: { requestRematch: vi.fn() } }));
beforeEach(() => { state.connected = true; state.playerId = "a"; });
describe("rematch controls", () => {
  it("shows authoritative readiness and prevents duplicate own votes", () => {
    const html = renderToStaticMarkup(<RematchControls />);
    expect(html).toContain("1/2 listos");
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain('disabled=""');
    expect(html).toContain("Listo: esperando al resto");
  });
  it("shows connection feedback and hides voting from spectators", () => {
    state.connected = false;
    expect(renderToStaticMarkup(<RematchControls />)).toContain("Reconectando");
    state.playerId = "spectator";
    expect(renderToStaticMarkup(<RematchControls />)).toBe("");
  });
});
