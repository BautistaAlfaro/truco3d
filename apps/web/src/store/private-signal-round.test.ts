import { afterEach, describe, expect, it } from "vitest";
import { TrucoEngine, SignalType } from "@liars-truco/shared";
import { useGameStore } from "./game-store";
afterEach(() => useGameStore.getState().resetGame());
describe("private signal round ownership", () => {
  it("clears the previous hand's signal when a new authoritative round arrives", () => {
    const players = [0, 1, 2, 3].map(seat => ({ id: `p${seat}`, displayName: `P${seat}`, seat, teamId: seat % 2 ? "b" : "a", connected: true, ready: true }));
    const engine = TrucoEngine.createMatch("r", players, [{ id: "a", name: "A", playerIds: ["p0", "p2"], score: 0 }, { id: "b", name: "B", playerIds: ["p1", "p3"], score: 0 }], { mode: "2V2", targetScore: 15 }, () => 0.5);
    engine.startNewRound(); useGameStore.getState().setGameState(engine.getPlayerView("p0"));
    useGameStore.getState().setTeammateSignal({ senderPlayerId: "p2", senderDisplayName: "P2", signal: SignalType.WINK, timestamp: 1 });
    expect(useGameStore.getState().activeTeammateSignal).not.toBeNull();
    engine.startNewRound(); useGameStore.getState().setGameState(engine.getPlayerView("p0"));
    expect(useGameStore.getState().activeTeammateSignal).toBeNull();
  });
});
