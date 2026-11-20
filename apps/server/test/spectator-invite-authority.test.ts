import { describe, expect, it } from "vitest";
import { GameRoom } from "../src/domain/game-room.js";
describe("inviter authority",()=>{
 it("permits only the actual connected seated human in the active matching generation",()=>{
  const room=new GameRoom("r","ABCDEF",{mode:"1V1",targetScore:15});room.addPlayer("a","A","sa","ta");room.addPlayer("b","B","sb","tb");
  expect(()=>room.createSpectatorInvitation("a","sa","x",0)).toThrow();room.startGame();
  expect(()=>room.createSpectatorInvitation("outsider","sa","x",0)).toThrow();expect(()=>room.createSpectatorInvitation("a","sb","x",0)).toThrow();expect(()=>room.createSpectatorInvitation("a","sa","x",1)).toThrow();
  expect(room.createSpectatorInvitation("a","sa","x",0).seat.hostPlayerId).toBe("a");room.dispose();expect(()=>room.createSpectatorInvitation("a","sa","y",0)).toThrow();
 });
});
