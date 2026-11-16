import { describe, expect, it } from "vitest";
import { GameRoom } from "../src/domain/game-room.js";

describe("internal bot seat protection", () => {
  it("does not let clients impersonate an AI teammate using its deterministic token", () => {
    const room = new GameRoom("room_test","ABC123",{ targetScore:15,mode:"2V2" });
    room.addPlayer("p_human","Humano","human-socket","human-token");
    const bot = room.addBotPlayer("bot_gaucho","Gaucho");
    expect(bot.sessionToken).toBe("session_bot_gaucho");
    expect(() => room.reconnectPlayer(bot.sessionToken,"attacker-socket")).toThrow(/not found/i);
    expect(bot.socketId).toBe("socket_bot_gaucho");
  });
  it("still permits human reconnection", () => {
    const room = new GameRoom("room_test","ABC123",{ targetScore:15,mode:"1V1" });
    const human = room.addPlayer("p_human","Humano","original","human-token");
    room.reconnectPlayer("human-token","replacement");
    expect(human.socketId).toBe("replacement");
  });
});