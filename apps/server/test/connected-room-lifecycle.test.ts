import { afterEach, describe, expect, it, vi } from "vitest";
import { RoomManager } from "../src/domain/room-manager.js";

afterEach(()=>vi.useRealTimers());

describe("active multiplayer room TTL",()=>{
  it("keeps a quiet active game alive if a human is still connected",()=>{
    vi.useFakeTimers();
    const manager=new RoomManager();
    const room=manager.createRoom({mode:"1V1",targetScore:15});
    room.addPlayer("p0","A","socket0","token0");
    room.addPlayer("p1","B","socket1","token1");
    room.startGame();
    vi.advanceTimersByTime(16*60*1000);
    expect(manager.findRoom(room.roomId)).toBe(room);
    room.disconnectPlayer("socket0");
    room.disconnectPlayer("socket1");
    vi.advanceTimersByTime(15*60*1000);
    expect(manager.findRoom(room.roomId)).toBeNull();
  });
  it("continues to expire inactive lobbies",()=>{
    vi.useFakeTimers();
    const manager=new RoomManager();
    const room=manager.createRoom({mode:"1V1",targetScore:15});
    room.addPlayer("p0","A","socket0","token0");
    vi.advanceTimersByTime(15*60*1000);
    expect(manager.findRoom(room.roomId)).toBeNull();
  });
  it("caps even connected active matches at two hours to avoid resource retention",()=>{
    vi.useFakeTimers();
    const manager=new RoomManager();
    const room=manager.createRoom({mode:"1V1",targetScore:15});
    room.addPlayer("p0","A","socket0","token0");
    room.addPlayer("p1","B","socket1","token1");
    room.startGame();
    vi.advanceTimersByTime(2*60*60*1000+1000);
    expect(manager.findRoom(room.roomId)).toBeNull();
  });
});
