import { afterEach, describe, expect, it, vi } from "vitest";
import { createCard, Suit, SignalType } from "@liars-truco/shared";
import { GameRoom } from "../src/domain/game-room.js";
const weakRivals = { rival1: [createCard(Suit.BASTO,4),createCard(Suit.BASTO,5),createCard(Suit.BASTO,6)], rival2: [createCard(Suit.ORO,4),createCard(Suit.ORO,6),createCard(Suit.ORO,10)] };
function fixture() {
  const room = new GameRoom("r", "ABCDEF", { mode: "2V2", targetScore: 15 });
  room.addPlayer("human", "Human", "socket", "token"); room.addBotPlayer("rival1", "R1"); room.addBotPlayer("mate", "Mate"); room.addBotPlayer("rival2", "R2");
  const seed = { ...weakRivals, mate: [createCard(Suit.BASTO, 1), createCard(Suit.COPA, 4), createCard(Suit.ORO, 5)] };
  room.startGame({ seededHands: seed }); room.collectBotSignals(vi.fn());
  room.engine!.startNewRound({ seededHands: seed });
  return room;
}
afterEach(() => vi.useRealTimers());
describe("LT152 deferred opening signal lifecycle", () => {
  it("sends the captured opening signal at cooldown expiry without any extra command or broadcast", async () => {
    vi.useFakeTimers(); const room = fixture(); const emit = vi.fn();
    expect(room.collectBotSignals(emit)).toEqual([]);
    expect(vi.getTimerCount()).toBe(1);
    room.engine!.playCard("mate", "1_basto");
    await vi.advanceTimersByTimeAsync(3000);
    expect(emit).toHaveBeenCalledOnce();
    expect(emit.mock.calls[0][0]).toMatchObject({ teammateSocketId: "socket", event: { senderPlayerId: "mate", signal: SignalType.WINK } });
    expect(room.collectBotSignals(emit)).toEqual([]); room.dispose();
  });
  it("cancels retries on last human disconnect and resumes safely for the reconnected partner", async () => {
    vi.useFakeTimers(); const room = fixture(); const emit = vi.fn(); room.collectBotSignals(emit);
    room.disconnectPlayer("socket"); expect(vi.getTimerCount()).toBe(0);
    await vi.advanceTimersByTimeAsync(500);
    room.reconnectPlayer("token", "new-socket"); room.collectBotSignals(emit);
    await vi.advanceTimersByTimeAsync(2500);
    expect(emit).toHaveBeenCalledOnce(); expect(emit.mock.calls[0][0].teammateSocketId).toBe("new-socket"); room.dispose();
  });
  it("never emits a queued stale retry after disposal", async () => {
    vi.useFakeTimers(); const room = fixture(); const emit = vi.fn(); room.collectBotSignals(emit);
    let release!: () => void;
    const blocked = room.enqueueCommand(() => new Promise<void>(resolve => { release = resolve; })); await Promise.resolve();
    await vi.advanceTimersByTimeAsync(3000); room.dispose(); release(); await blocked; await room.enqueueCommand(() => {});
    expect(emit).not.toHaveBeenCalled(); expect(vi.getTimerCount()).toBe(0);
  });
  it("replaces the old round retry and emits only the new round opening signal", async () => {
    vi.useFakeTimers(); const room = fixture(); const emit = vi.fn(); room.collectBotSignals(emit);
    await vi.advanceTimersByTimeAsync(1000);
    room.engine!.startNewRound({ seededHands: { ...weakRivals, mate: [createCard(Suit.ESPADA, 7), createCard(Suit.COPA, 4), createCard(Suit.ORO, 5)] } });
    room.collectBotSignals(emit); expect(vi.getTimerCount()).toBe(1);
    await vi.advanceTimersByTimeAsync(2000);
    expect(emit).toHaveBeenCalledOnce(); expect(emit.mock.calls[0][0].event.signal).toBe(SignalType.MOUTH_RIGHT);
    room.dispose();
  });

});
