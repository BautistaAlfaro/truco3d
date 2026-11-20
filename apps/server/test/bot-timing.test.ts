import { afterEach, describe, expect, it, vi } from "vitest";
import { BOT_SKILL_PROFILES, Suit, createCard } from "@liars-truco/shared";
import { getBotThinkDelay } from "../src/domain/bot-timing.js";
import { BotPlayer } from "../src/domain/bot-player.js";
import { RoomManager } from "../src/domain/room-manager.js";
import { GameRoom } from "../src/domain/game-room.js";

afterEach(() => vi.useRealTimers());
describe("LT153 humanized bot timing", () => {
  it("keeps low-tier timing ranges unchanged", () => {
    for (const profile of BOT_SKILL_PROFILES.slice(0, 2)) {
      expect(getBotThinkDelay(profile.tier, "RESPONSE", false, false, () => 0)).toBe(1000);
      expect(getBotThinkDelay(profile.tier, "RESPONSE", false, false, () => 1)).toBe(1600);
      expect(getBotThinkDelay(profile.tier, "PLAY", false, false, () => 0)).toBe(1100);
      expect(getBotThinkDelay(profile.tier, "PLAY", false, false, () => 1)).toBe(1800);
    }
  });
  it("uses bounded obvious/tense curves with reproducible seeded samples", () => {
    const seed = () => { let value = 17; return () => ((value = (value * 16807) % 2147483647) - 1) / 2147483646; };
    for (const tier of ["TAIMADO", "LEYENDA"] as const) {
      const a = seed(); const b = seed();
      const samples = Array.from({ length: 20 }, () => getBotThinkDelay(tier, "RESPONSE", true, false, a));
      expect(samples).toEqual(Array.from({ length: 20 }, () => getBotThinkDelay(tier, "RESPONSE", true, false, b)));
      expect(samples.every(ms => ms >= 1500 && ms <= 2600)).toBe(true);
      expect(getBotThinkDelay(tier, "PLAY", false, true, () => 0.5)).toBeLessThan(1000);
    }
  });
  it("clears scheduled decisions when the room finishes or its human leaves", async () => {
    vi.useFakeTimers();
    const room = new GameRoom("r", "ABCDEF", { mode: "1V1", targetScore: 15 });
    room.addPlayer("human", "Human", "socket", "token");
    room.addBotPlayer("bot", "Bot", BOT_SKILL_PROFILES[2]); room.startGame();
    const bot = new BotPlayer("bot", "Bot", room, BOT_SKILL_PROFILES[2], () => 0.99);
    const events = vi.fn(); bot.notifyStateChange(events);
    expect(vi.getTimerCount()).toBeGreaterThan(0);
    room.status = "FINISHED"; bot.notifyStateChange(events);
    expect(vi.getTimerCount()).toBe(0);
    room.status = "PLAYING"; room.botPlayers[0].notifyStateChange(events);
    room.disconnectPlayer("socket");
    expect(vi.getTimerCount()).toBe(0);
    await vi.runAllTimersAsync(); expect(events).not.toHaveBeenCalled();
  });
  it.each(["FALTA_ENVIDO", "RETRUCO"] as const)("delays the actual planned weak-hand %s bluff, using only its own cards", async call => {
    vi.useFakeTimers();
    const room = new GameRoom("r", "ABCDEF", { mode: "1V1", targetScore: 15 });
    room.addPlayer("human", "Human", "socket", "token");
    room.addBotPlayer("bot", "Bot", BOT_SKILL_PROFILES[3]);
    room.startGame({ seededHands: {
      bot: [createCard(Suit.ESPADA, 4), createCard(Suit.COPA, 5), createCard(Suit.BASTO, 6)]
    } });
    if (call === "RETRUCO") room.engine!.callTruco("human", "TRUCO");
    const bot = new BotPlayer("bot", "Bot", room, BOT_SKILL_PROFILES[3], () => 0);
    const events = vi.fn(); bot.notifyStateChange(events);
    expect(await room.enqueueCommand(() => "queue-free")).toBe("queue-free");
    await vi.advanceTimersByTimeAsync(1499);
    expect(events).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(events).toHaveBeenCalledOnce();
    expect(room.engine!.getState().pendingCall?.call).toBe(call);
    room.clearTimers();
  });
  it("resumes scheduling after the human reconnects and cancels on room destruction", () => {
    vi.useFakeTimers();
    const manager = new RoomManager();
    const room = manager.createRoom({ mode: "1V1", targetScore: 15 });
    const inactivityTimers = vi.getTimerCount();
    room.addPlayer("human", "Human", "socket", "token");
    room.addBotPlayer("bot", "Bot", BOT_SKILL_PROFILES[2]); room.startGame();
    room.botPlayers[0].notifyStateChange(vi.fn());
    expect(vi.getTimerCount()).toBe(inactivityTimers + 1);
    room.disconnectPlayer("socket"); expect(vi.getTimerCount()).toBe(inactivityTimers);
    room.reconnectPlayer("token", "new");
    room.botPlayers[0].notifyStateChange(vi.fn()); expect(vi.getTimerCount()).toBe(inactivityTimers + 1);
    manager.destroyRoom(room.roomId); expect(vi.getTimerCount()).toBe(0);
  });

  it("cancels an already-enqueued timer decision when the room is destroyed", async () => {
    vi.useFakeTimers();
    const manager = new RoomManager();
    const room = manager.createRoom({ mode: "1V1", targetScore: 15 });
    room.addPlayer("human", "Human", "socket", "token");
    room.addBotPlayer("bot", "Bot", BOT_SKILL_PROFILES[2]); room.startGame();
    let release!: () => void;
    const blocked = room.enqueueCommand(() => new Promise<void>(resolve => { release = resolve; }));
    await Promise.resolve();
    const events = vi.fn(); room.botPlayers[0].notifyStateChange(events);
    const version = room.engine!.getState().version;
    await vi.advanceTimersByTimeAsync(2600);
    manager.destroyRoom(room.roomId);
    release(); await blocked; await room.enqueueCommand(() => {});
    expect(room.engine!.getState().version).toBe(version);
    expect(events).not.toHaveBeenCalled();
  });

});
