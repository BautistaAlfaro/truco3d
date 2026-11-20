import { afterEach, describe, expect, it, vi } from "vitest";
import { createCard, SignalType, Suit } from "@liars-truco/shared";
import { BotPlayer } from "../src/domain/bot-player.js";
import { GameRoom } from "../src/domain/game-room.js";
import { chooseCoordinatedCard, signalForHand, signalRank } from "../src/domain/bot-signals.js";
afterEach(() => vi.useRealTimers());
describe("LT152 truthful bot signals", () => {
  it("uses the existing wheel mapping and never fabricates a signal for weak cards", () => {
    expect(signalForHand([createCard(Suit.ESPADA, 1)])).toBe(SignalType.WINK);
    expect(signalForHand([createCard(Suit.ESPADA, 7)])).toBe(SignalType.MOUTH_RIGHT);
    expect(signalForHand([createCard(Suit.ORO, 7)])).toBe(SignalType.MOUTH_LEFT);
    expect(signalForHand([createCard(Suit.COPA, 3)])).toBe(SignalType.EYEBROWS);
    expect(signalForHand([createCard(Suit.ORO, 2)])).toBe(SignalType.KISS);
    expect(signalForHand([createCard(Suit.COPA, 4)])).toBeNull();
    expect(signalRank(SignalType.WINK)).toBe(12);
  });
  it("lets a signaled stronger teammate win later, but kills when the teammate already played", () => {
    const weak = createCard(Suit.COPA, 4); const strong = createCard(Suit.BASTO, 1);
    const rival = { playerId: "rival", teamId: "b", card: createCard(Suit.COPA, 3), playedAt: 0 };
    expect(chooseCoordinatedCard([weak, strong], [rival], 13, "mate", "a")?.id).toBe(weak.id);
    expect(chooseCoordinatedCard([weak, strong], [rival, { playerId: "mate", teamId: "a", card: createCard(Suit.COPA, 5), playedAt: 0 }], 13, "mate", "a")?.id).toBe(strong.id);
  });
  it("uses an authorized received hint to support Truco without reading the teammate hand", async () => {
    vi.useFakeTimers();
    for (const signaled of [false, true]) {
      const room = new GameRoom("r", "ABCDEF", { mode: "2V2", targetScore: 15 });
      room.addPlayer("human", "Human", "s0", "t0"); room.addPlayer("rival1", "Rival1", "s1", "t1");
      room.addBotPlayer("bot", "Bot"); room.addPlayer("rival2", "Rival2", "s3", "t3");
      room.startGame({ seededHands: { bot: [createCard(Suit.ORO, 1), createCard(Suit.COPA, 4), createCard(Suit.BASTO, 5)] } });
      const bot = new BotPlayer("bot", "Bot", room, undefined, () => 0.2); room.botPlayers[0] = bot;
      room.engine!.playCard("rival1", room.engine!.getState().hands.rival1[0].id);
      if (signaled) room.handleSignal("human", SignalType.WINK);
      bot.receiveTeammateSignal({ senderPlayerId: "rival1", senderDisplayName: "Rival", signal: SignalType.KISS, timestamp: Date.now() });
      expect(bot.getTeammateSignalRank()).toBe(signaled ? 12 : null);
      const events = vi.fn(); bot.notifyStateChange(events); await vi.advanceTimersByTimeAsync(1800);
      expect(events).toHaveBeenCalledOnce();
      expect(room.engine!.getState().truco.level).toBe(signaled ? "TRUCO" : "NONE");
      room.dispose();
    }
  });

});
