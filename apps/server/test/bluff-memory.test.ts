import { describe, expect, it } from "vitest";
import { BOT_SKILL_PROFILES, createCard, Suit, PlayerGameView } from "@liars-truco/shared";
import { BluffMemory, memoryAdjustments } from "../src/domain/bluff-memory.js";
import { GameRoom } from "../src/domain/game-room.js";
function view(round: number): PlayerGameView {
  const room = new GameRoom("r", "ABCDEF", { mode: "1V1", targetScore: 15 });
  room.addPlayer("human", "Human", "s", "t"); room.addBotPlayer("bot", "Bot"); room.startGame();
  return { ...room.getSpectatorView()!, roundNumber: round };
}
const humans = [{ id: "human", teamId: "team_a" }];
function envido(memory: BluffMemory, round: number, score?: number) {
  const state = view(round);
  memory.observe(state, [{ type: "ENVIDO_CALLED", callerPlayerId: "human", call: "ENVIDO", pointsAtStake: 2 }], humans);
  memory.observe({ ...state, envido: { ...state.envido, status: score === undefined ? "REJECTED" : "ACCEPTED", declaredValues: score === undefined ? {} : { human: score } } }, score === undefined ? [{ type: "ENVIDO_REJECTED", responderPlayerId: "bot", pointsAwarded: 1, winnerTeamId: "team_a" }] : [{ type: "ENVIDO_RESOLVED", winnerPlayerId: "bot", winnerTeamId: "team_b", points: 2 }], humans);
}
describe("LT151 bounded public bluff evidence", () => {
  it("adapts high tiers to repeated revealed weak calls, truthful calls and unknowns without assuming lies", () => {
    const bluff = new BluffMemory(); envido(bluff, 1, 21); envido(bluff, 2, 22);
    const truth = new BluffMemory(); envido(truth, 1, 30); envido(truth, 2, 31);
    const unknown = new BluffMemory(); envido(unknown, 1); envido(unknown, 2);
    expect(bluff.read("human", "ENVIDO")).toMatchObject({ bluffs: 2, truthful: 0 });
    expect(unknown.read("human", "ENVIDO").bluffs).toBe(0);
    expect(memoryAdjustments("TAIMADO", bluff.read("human", "ENVIDO")).envidoThreshold).toBeLessThan(0);
    expect(memoryAdjustments("LEYENDA", truth.read("human", "ENVIDO")).acceptChance).toBeLessThan(0);
    expect(memoryAdjustments("NOVATO", bluff.read("human", "ENVIDO")).acceptChance).toBe(0);
  });
  it("bounds history, deduplicates resolution and clears on disposal", () => {
    const memory = new BluffMemory();
    for (let round = 1; round <= 30; round++) envido(memory, round, 20);
    expect(memory.read("human", "ENVIDO").bluffs).toBe(12);
    envido(memory, 30, 20); expect(memory.read("human", "ENVIDO").bluffs).toBe(12);
    memory.clear(); expect(memory.read("human", "ENVIDO").bluffs).toBe(0);
  });
  it("does not infer Truco strength until all three caller cards are publicly revealed", () => {
    const memory = new BluffMemory(); const state = view(1);
    memory.observe(state, [{ type: "TRUCO_CALLED", callerPlayerId: "human", call: "TRUCO", pointsAtStake: 2 }], humans);
    memory.observe({ ...state, currentRound: { ...state.currentRound, tricks: [], currentTrickCards: [{ playerId: "human", teamId: "team_a", card: createCard(Suit.COPA, 4), playedAt: 0 }] } }, [{ type: "ROUND_COMPLETED", roundNumber: 1, winnerTeamId: "team_b", pointsAwarded: 2 }], humans);
    expect(memory.read("human", "TRUCO").bluffs).toBe(0);
  });
  it("ignores teammates/bots and only classifies fully public Truco hands", () => {
    const memory = new BluffMemory(); const state = view(1);
    memory.observe(state, [{ type: "TRUCO_CALLED", callerPlayerId: "human", call: "TRUCO", pointsAtStake: 2 }, { type: "ENVIDO_CALLED", callerPlayerId: "bot", call: "ENVIDO", pointsAtStake: 2 }], humans);
    const cards = [createCard(Suit.COPA, 4), createCard(Suit.BASTO, 5), createCard(Suit.ORO, 6)];
    memory.observe({ ...state, currentRound: { ...state.currentRound, tricks: cards.map((card, index) => ({ trickNumber: index + 1, cards: [{ playerId: "human", teamId: "team_a", card, playedAt: 0 }], winnerPlayerId: "human", winnerTeamId: "team_a" })) } }, [{ type: "ROUND_COMPLETED", roundNumber: 1, winnerTeamId: "team_b", pointsAwarded: 2 }], humans);
    expect(memory.read("human", "TRUCO").bluffs).toBe(1);
    expect(memory.readRivals("team_a", "TRUCO").bluffs).toBe(0);
    expect(memory.readRivals("team_b", "TRUCO").bluffs).toBe(1);
    expect(memory.read("bot", "ENVIDO").bluffs).toBe(0);
  });
  it("feeds room decisions only after public resolution, retains across hands, and clears on disposal", () => {
    const room = new GameRoom("r", "ABCDEF", { mode: "1V1", targetScore: 15 });
    room.addPlayer("human", "Human", "s", "t"); room.addBotPlayer("bot", "Bot", BOT_SKILL_PROFILES[2]);
    const seededHands = { human: [createCard(Suit.ORO, 1), createCard(Suit.ORO, 10), createCard(Suit.COPA, 4)] };
    room.startGame({ seededHands });
    for (let round = 1; round <= 2; round++) {
      if (round > 1) room.engine!.startNewRound({ seededHands });
      while (room.engine!.getState().currentTurnPlayerId !== "human") {
        const id = room.engine!.getState().currentTurnPlayerId!;
        room.executeGameCommand({ type: "PLAY_CARD", playerId: id, cardId: room.engine!.getState().hands[id][0].id, actionId: `card-${round}` });
      }
      room.executeGameCommand({ type: "CALL_ENVIDO", playerId: "human", actionId: `call-${round}` });
      if (round === 1) expect(room.getBotMemoryAdjustment("bot", "ENVIDO", "human").envidoThreshold).toBe(0);
      room.executeGameCommand({ type: "ACCEPT_CALL", playerId: "bot", actionId: `accept-${round}` });
      room.executeGameCommand({ type: "FOLD", playerId: "human", actionId: `fold-${round}` });
    }
    expect(room.getBotMemoryAdjustment("bot", "ENVIDO", "human").envidoThreshold).toBe(-3);
    expect(room.getPlayerView("human")).not.toHaveProperty("bluffMemory");
    room.dispose();
    expect(room.getBotMemoryAdjustment("bot", "ENVIDO", "human").envidoThreshold).toBe(0);
  });

});
