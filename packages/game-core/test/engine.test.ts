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

  it("should let the challenged team answer a first-trick Truco with Envido and resume Truco after acceptance", () => {
    const engine = TrucoEngine.createMatch("room_1", players, teams, { targetScore: 15, mode: "1V1" });
    engine.startNewRound();

    const trucoCallerId = engine.getState().currentTurnPlayerId!;
    const envidoResponderId = trucoCallerId === "p1" ? "p2" : "p1";
    engine.callTruco(trucoCallerId, "TRUCO");

    expect(engine.getPlayerView(envidoResponderId).availableActions.canCallEnvido).toBe(true);
    expect(engine.getPlayerView(trucoCallerId).availableActions.canCallEnvido).toBe(false);
    engine.callEnvido(envidoResponderId, "ENVIDO");

    expect(engine.getPlayerView(trucoCallerId).availableActions.canPlayCard).toBe(false);
    expect(() => engine.playCard(trucoCallerId, engine.getState().hands[trucoCallerId][0]!.id))
      .toThrowError(expect.objectContaining({ code: GameErrorCode.CALL_ALREADY_PENDING }));

    const envidoCaller = engine.getState().players.find(player => player.id === envidoResponderId)!;
    const envidoResponderIdAfterCall = engine.getState().teams
      .find(team => team.id !== envidoCaller.teamId)!.playerIds[0];
    engine.acceptCall(envidoResponderIdAfterCall);

    expect(engine.getState().pendingCall).toEqual({ type: "TRUCO", call: "TRUCO" });
    expect(engine.getState().truco.status).toBe("PENDING_RESPONSE");
    expect(engine.getPlayerView(envidoResponderId).availableActions.canAcceptCall).toBe(true);
    expect(() => engine.playCard(trucoCallerId, engine.getState().hands[trucoCallerId][0]!.id))
      .toThrowError(expect.objectContaining({ code: GameErrorCode.CALL_ALREADY_PENDING }));
  });

  it("should resume the pending Truco after Envido is rejected", () => {
    const engine = TrucoEngine.createMatch("room_1", players, teams, { targetScore: 15, mode: "1V1" });
    engine.startNewRound();

    const trucoCallerId = engine.getState().currentTurnPlayerId!;
    const envidoCallerId = trucoCallerId === "p1" ? "p2" : "p1";
    engine.callTruco(trucoCallerId, "TRUCO");
    engine.callEnvido(envidoCallerId, "REAL_ENVIDO");
    engine.rejectCall(trucoCallerId);

    expect(engine.getState().pendingCall).toEqual({ type: "TRUCO", call: "TRUCO" });
    expect(engine.getState().truco.status).toBe("PENDING_RESPONSE");
    expect(engine.getPlayerView(envidoCallerId).availableActions.canRejectCall).toBe(true);
  });

  it("should not resume Truco if accepted Falta Envido ends the match", () => {
    const engine = TrucoEngine.createMatch("room_1", players, teams, { targetScore: 30, mode: "1V1" });
    engine.startNewRound();

    const trucoCallerId = engine.getState().currentTurnPlayerId!;
    const envidoCallerId = trucoCallerId === "p1" ? "p2" : "p1";
    engine.callTruco(trucoCallerId, "TRUCO");
    engine.callEnvido(envidoCallerId, "FALTA_ENVIDO");
    engine.acceptCall(trucoCallerId);

    expect(engine.getState().phase).toBe(GamePhase.MATCH_END);
    expect(engine.getState().pendingCall).toBeNull();
  });

  it("should let the pie call Envido after the mano plays their first card", () => {
    const engine = TrucoEngine.createMatch("room_1", players, teams, { targetScore: 15, mode: "1V1" });
    engine.startNewRound();

    const manoPlayerId = engine.getState().currentTurnPlayerId!;
    engine.playCard(manoPlayerId, engine.getState().hands[manoPlayerId][0]!.id);
    const piePlayerId = engine.getState().currentTurnPlayerId!;

    expect(engine.getPlayerView(piePlayerId).availableActions.canCallEnvido).toBe(true);
    engine.callEnvido(piePlayerId, "ENVIDO");
    expect(engine.getState().pendingCall).toEqual({ type: "ENVIDO", call: "ENVIDO" });
    engine.rejectCall(manoPlayerId);

    expect(engine.getState().envido.status).toBe("REJECTED");
  });

  it("should score Envido from original hands after another player has played a card", () => {
    const engine = TrucoEngine.createMatch("room_1", players, teams, { targetScore: 15, mode: "1V1" });
    engine.startNewRound({
      seededHands: {
        p1: [createCard(Suit.ORO, 7), createCard(Suit.ORO, 5), createCard(Suit.COPA, 4)],
        p2: [createCard(Suit.ESPADA, 1), createCard(Suit.ESPADA, 7), createCard(Suit.ESPADA, 6)]
      }
    });

    const manoCard = engine.getState().hands.p2.find(card => card.id === "7_espada")!;
    engine.playCard("p2", manoCard.id);
    expect(engine.getState().hands.p2).toHaveLength(2);
    expect(engine.getState().currentTurnPlayerId).toBe("p1");

    engine.callEnvido("p1", "ENVIDO");
    engine.acceptCall("p2");

    expect(engine.getState().envido.declaredValues.p2).toBe(33);
    expect(engine.getState().envido.declaredValues.p1).toBe(32);
    expect(engine.getState().envido.winnerPlayerId).toBe("p2");
    expect(engine.getState().teams.find(team => team.id === "team_b")!.score).toBe(2);
  });

  it("should allow an unplayed challenged teammate to interrupt Truco after another player plays", () => {
    const fourPlayers: Player[] = [
      { id: "p1", displayName: "A1", teamId: "team_a", seat: 0, connected: true, ready: true },
      { id: "p2", displayName: "B1", teamId: "team_b", seat: 1, connected: true, ready: true },
      { id: "p3", displayName: "A2", teamId: "team_a", seat: 2, connected: true, ready: true },
      { id: "p4", displayName: "B2", teamId: "team_b", seat: 3, connected: true, ready: true }
    ];
    const fourTeams: Team[] = [
      { id: "team_a", name: "Nosotros", playerIds: ["p1", "p3"], score: 0 },
      { id: "team_b", name: "Ellos", playerIds: ["p2", "p4"], score: 0 }
    ];
    const engine = TrucoEngine.createMatch("room_2v2", fourPlayers, fourTeams, { targetScore: 15, mode: "2V2" });
    engine.startNewRound();

    engine.playCard("p2", engine.getState().hands.p2[0]!.id);
    expect(engine.getState().currentTurnPlayerId).toBe("p3");
    engine.callTruco("p3", "TRUCO");

    expect(engine.getPlayerView("p4").availableActions.canCallEnvido).toBe(true);
    expect(engine.getPlayerView("p2").availableActions.canCallEnvido).toBe(false);
    expect(engine.getState().envido.status).toBe("IDLE");
    expect(() => engine.callEnvido("p2", "ENVIDO"))
      .toThrowError(expect.objectContaining({ code: GameErrorCode.CANNOT_CALL_ENVIDO }));

    engine.callEnvido("p4", "ENVIDO");
    engine.rejectCall("p3");

    expect(engine.getState().pendingCall).toEqual({ type: "TRUCO", call: "TRUCO" });
    expect(engine.getState().truco.status).toBe("PENDING_RESPONSE");
  });
});
