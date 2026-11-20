import { describe, expect, it } from "vitest";
import { calculateEnvido, createCard, Suit } from "@liars-truco/shared";
import { GameRoom } from "../src/domain/game-room.js";
import { createPerfectDemoHand, createPerfectDemoDeal } from "../src/domain/demo-bot-policy.js";
function demo() {
  const room = new GameRoom("r", "ABCDEF", { mode: "2V2", targetScore: 15 }, "DEMO_GUIDED_MATCH");
  room.addPlayer("human", "Human", "socket", "token");
  for (const id of ["renzo", "chueco", "turca"]) room.addBotPlayer(id, id);
  return room;
}
function resolveEnvido(room: GameRoom) {
  while (room.engine!.getState().currentTurnPlayerId !== "human") {
    const current = room.engine!.getState().currentTurnPlayerId!;
    room.engine!.playCard(current, room.engine!.getState().hands[current][0].id);
  }
  room.engine!.callEnvido("human", "ENVIDO"); room.engine!.acceptCall("renzo");
  return room.engine!.getState().envido;
}
describe("guided perfect demo deal", () => {
  it("reproduces the old failure without changing canonical mano tie-breaking", () => {
    const room = demo();
    room.startGame({ seededHands: { human: createPerfectDemoHand(), renzo: [createCard(Suit.ORO, 7), createCard(Suit.ORO, 6), createCard(Suit.ORO, 4)] } });
    const result = resolveEnvido(room);
    expect(result.declaredValues.human).toBe(33);
    expect(result.declaredValues.renzo).toBe(33);
    expect(result.winnerPlayerId).toBe("renzo");
  });
  it("scripts twelve unique cards so only the learner has33 and wins regardless of unseeded deck shuffle", () => {
    const deal = createPerfectDemoDeal("human", ["renzo", "chueco", "turca"]);
    expect(new Set(Object.values(deal).flat().map(card => card.id)).size).toBe(12);
    expect(calculateEnvido(deal.human)).toBe(33);
    for (const id of ["renzo", "chueco", "turca"]) expect(calculateEnvido(deal[id])).toBeLessThan(33);
    const room = demo(); room.startGame({ seededHands: deal });
    expect(resolveEnvido(room).winnerPlayerId).toBe("human");
  });
});
