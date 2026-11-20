import { describe, expect, it } from "vitest";
import { GameRoom } from "../src/domain/game-room.js";
function active() {
  const room = new GameRoom("r", "ABCDEF", { mode: "1V1", targetScore: 15 });
  room.addPlayer("a", "A", "sa", "ta"); room.addPlayer("b", "B", "sb", "tb"); room.startGame();
  return room;
}
describe("LT112 authoritative abandonment", () => {
  it("registers explicit seated active-hand leave once per player/match", () => {
    const room = active();
    expect(room.registerAbandonment("a", "sa", 0)).toBe(true);
    expect(room.registerAbandonment("a", "sa", 0)).toBe(false);
    expect(room.getAbandonments()).toHaveLength(1);
    expect(room.getAbandonments()[0]).toMatchObject({ playerId: "a", matchGeneration: 0, roundNumber: 1 });
    expect(() => room.registerAbandonment("outsider", "sa", 0)).toThrow();
    expect(() => room.registerAbandonment("a", "wrong-socket", 0)).toThrow();
    expect(() => room.registerAbandonment("a", "sa", 99)).toThrow();
  });
  it("does not count transport loss or nonactive phases", () => {
    const room = active(); room.disconnectPlayer("sa");
    expect(room.getAbandonments()).toEqual([]);
    room.reconnectPlayer("ta", "new"); room.status = "FINISHED";
    expect(room.registerAbandonment("a", "new", 0)).toBe(false);
    expect(room.getAbandonments()).toEqual([]);
  });
});
