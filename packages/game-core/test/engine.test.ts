import { describe, expect, it } from "vitest";
import { createCard, Suit } from "../src/card.js";
import { TrucoEngine } from "../src/engine.js";
import { GameErrorCode } from "../src/errors.js";
import { GamePhase } from "../src/game-state.js";
import { Player } from "../src/player.js";
import { Team } from "../src/team.js";

describe("TrucoEngine Core Lifecycle", () => {
  const players: Player[] = [
    { id: "p1", displayName: "Gaucho 1", teamId: "team_a", seat: 0, connected: true, ready: true },
    { id: "p2", displayName: "Gaucho 2", teamId: "team_b", seat: 1, connected: true, ready: true }
  ];

  const teams: Team[] = [
    { id: "team_a", name: "Nosotros", playerIds: ["p1"], score: 0 },
    { id: "team_b", name: "Ellos", playerIds: ["p2"], score: 0 }
  ];

  it("should initialize a match in STARTING phase", () => {
    const engine = TrucoEngine.createMatch("room_1", players, teams, { targetScore: 15, mode: "1V1" });
    const state = engine.getState();

    expect(state.phase).toBe(GamePhase.STARTING);
    expect(state.roomId).toBe("room_1");
    expect(state.dealerPlayerId).toBe("p1");
    expect(state.manoPlayerId).toBe("p2");
    expect(state.roundNumber).toBe(0);
  });

  it("should start a round, deal 3 cards per player, and set turn to mano", () => {
    const engine = TrucoEngine.createMatch("room_1", players, teams, { targetScore: 15, mode: "1V1" });
    engine.startNewRound();
    const state = engine.getState();

    expect(state.phase).toBe(GamePhase.PLAYING_HAND);
    expect(state.roundNumber).toBe(1);
    expect(state.currentTurnPlayerId).toBe(state.manoPlayerId);
    expect(state.hands["p1"]).toHaveLength(3);
    expect(state.hands["p2"]).toHaveLength(3);
  });

  it("should prevent playing a card out of turn", () => {
    const engine = TrucoEngine.createMatch("room_1", players, teams, { targetScore: 15, mode: "1V1" });
    engine.startNewRound();
    const state = engine.getState();

    const notTurnPlayer = state.currentTurnPlayerId === "p1" ? "p2" : "p1";
    const cardToPlay = state.hands[notTurnPlayer][0];

    expect(() => {
      engine.playCard(notTurnPlayer, cardToPlay.id);
    }).toThrowError(expect.objectContaining({ code: GameErrorCode.NOT_YOUR_TURN }));
  });

  it("should prevent playing a card not in the player's hand", () => {
    const engine = TrucoEngine.createMatch("room_1", players, teams, { targetScore: 15, mode: "1V1" });
    engine.startNewRound();
    const state = engine.getState();

    const currentTurn = state.currentTurnPlayerId!;
    expect(() => {
      engine.playCard(currentTurn, "non_existent_card_id");
    }).toThrowError(expect.objectContaining({ code: GameErrorCode.CARD_NOT_IN_HAND }));
  });

  it("should sanitize player view to hide opponent cards and remaining deck", () => {
    const engine = TrucoEngine.createMatch("room_1", players, teams, { targetScore: 15, mode: "1V1" });
    engine.startNewRound();

    const viewP1 = engine.getPlayerView("p1");
    expect(viewP1.myHand).toHaveLength(3);
    // Opponents hand is NOT in PlayerGameView
    expect((viewP1 as any).hands).toBeUndefined();
    expect((viewP1 as any).deck).toBeUndefined();

    // Public player list contains cardCount only
    const opponent = viewP1.players.find(p => p.id === "p2")!;
    expect(opponent.cardCount).toBe(3);
    expect((opponent as any).cards).toBeUndefined();

    // Available actions are computed
    expect(typeof viewP1.availableActions.canPlayCard).toBe("boolean");
  });

  it("should handle full round progression and score update on fold", () => {
    const engine = TrucoEngine.createMatch("room_1", players, teams, { targetScore: 15, mode: "1V1" });
    engine.startNewRound();
    const stateBefore = engine.getState();
    const turnPlayer = stateBefore.currentTurnPlayerId!;

    engine.fold(turnPlayer);
    const stateAfter = engine.getState();

    expect(stateAfter.phase).toBe(GamePhase.ROUND_END);
    const expectedWinningTeam = turnPlayer === "p1" ? "team_b" : "team_a";
    const winningTeam = stateAfter.teams.find(t => t.id === expectedWinningTeam)!;
    expect(winningTeam.score).toBe(1);
  });
});
