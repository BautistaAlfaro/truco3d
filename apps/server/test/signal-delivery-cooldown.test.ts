import { describe, expect, it } from "vitest";
import { GameRoom } from "../src/domain/game-room.js";
import { SignalType } from "@liars-truco/shared";

describe("teammate signal cooldown", () => {
  it("does not consume the cooldown when teammate is disconnected", () => {
    const room = new GameRoom("r1","ABC123",{targetScore:15, mode:"2V2"});
    for (let i=0;i<4;i++) room.addPlayer("p"+i,"Jugador "+i,"socket"+i,"token"+i);
    room.startGame();
    const teammate = room.players[2];
    room.disconnectPlayer(teammate.socketId);
    expect(() => room.handleSignal("p0", SignalType.WINK)).toThrow(/No active teammate/i);
    room.reconnectPlayer(teammate.sessionToken,"new_socket2");
    const delivered = room.handleSignal("p0",SignalType.WINK);
    expect(delivered.teammateSocketId).toBe("new_socket2");
    expect(() => room.handleSignal("p0",SignalType.WINK)).toThrow(/cooldown/i);
  });
});
