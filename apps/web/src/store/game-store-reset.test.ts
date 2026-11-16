import { describe, expect, it } from "vitest";
import { useGameStore } from "./game-store";

describe("resetGame clears player-scoped state",()=>{
  it("does not carry session tokens or previous room credentials to a new table",()=>{
    const store=useGameStore.getState();
    store.setSession({
      sessionToken:"token-sensitive",playerId:"p1",displayName:"Gaucho",
      roomId:"r1",roomCode:"ABC123",teamId:"team_a",seat:0
    });
    store.setPlayerLook("p2",{row:0,col:2});
    store.setSignalCooldownUntil(55000);
    useGameStore.getState().resetGame();
    const next=useGameStore.getState();
    expect(next.sessionToken).toBeNull();
    expect(next.playerId).toBeNull();
    expect(next.roomCode).toBeNull();
    expect(next.teamId).toBeNull();
    expect(next.seat).toBeNull();
    expect(next.playerLooks).toEqual({});
    expect(next.signalCooldownUntil).toBe(0);
  });
});
