import { describe, it, expect } from "vitest";
import { calculateFlor, Card, Suit, TrucoEngine } from "../src/index.js";

describe("LT-083 — Optional Flor Rule Support (withFlor default false)", () => {
  it("calculates canonical Flor points for 3 cards of the same suit and null otherwise", () => {
    const florHand: Card[] = [
      { id: "7_espada", suit: Suit.ESPADA, value: 7 },
      { id: "6_espada", suit: Suit.ESPADA, value: 6 },
      { id: "5_espada", suit: Suit.ESPADA, value: 5 }
    ];
    expect(calculateFlor(florHand)).toBe(38);

    const mixedHand: Card[] = [
      { id: "7_espada", suit: Suit.ESPADA, value: 7 },
      { id: "6_espada", suit: Suit.ESPADA, value: 6 },
      { id: "5_oro", suit: Suit.ORO, value: 5 }
    ];
    expect(calculateFlor(mixedHand)).toBeNull();
  });

  it("keeps withFlor disabled by default in MatchConfig", () => {
    const engine = TrucoEngine.createMatch(
      "r_flor",
      [
        { id: "p1", displayName: "A", teamId: "team_a", seat: 0, connected: true, ready: true },
        { id: "p2", displayName: "B", teamId: "team_b", seat: 1, connected: true, ready: true }
      ],
      [
        { id: "team_a", name: "Nosotros", playerIds: ["p1"], score: 0 },
        { id: "team_b", name: "Ellos", playerIds: ["p2"], score: 0 }
      ],
      { targetScore: 15, mode: "1V1" }
    );
    expect(engine.getState().config.withFlor ?? false).toBe(false);
  });
});
