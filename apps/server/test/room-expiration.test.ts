import { afterEach, describe, expect, it, vi } from "vitest";
import { RoomManager } from "../src/domain/room-manager.js";

afterEach(()=>vi.useRealTimers());
const options={targetScore:15,mode:"1V1"} as const;

describe("RoomManager cleanup lifecycle",()=>{
  it("expires abandoned rooms at 15 minutes and clears code mapping",()=>{
    vi.useFakeTimers();
    const manager=new RoomManager();
    const room=manager.createRoom(options);
    expect(manager.findRoom(room.code)).toBe(room);
    vi.advanceTimersByTime(15*60*1000-1);
    expect(manager.findRoom(room.code)).toBe(room);
    vi.advanceTimersByTime(1);
    expect(manager.findRoom(room.code)).toBeNull();
    expect(manager.findRoom(room.roomId)).toBeNull();
    expect(manager.getActiveRoomCount()).toBe(0);
  });
  it("resets TTL on activity and never destroys a room prematurely",()=>{
    vi.useFakeTimers();
    const manager=new RoomManager();
    const room=manager.createRoom(options);
    vi.advanceTimersByTime(10*60*1000);
    manager.resetRoomInactivityTimer(room.roomId);
    vi.advanceTimersByTime(10*60*1000);
    expect(manager.findRoom(room.code)).toBe(room);
    vi.advanceTimersByTime(5*60*1000);
    expect(manager.findRoom(room.code)).toBeNull();
  });
  it("cancels cleanup timer and removes lookup on explicit room deletion",()=>{
    vi.useFakeTimers();
    const manager=new RoomManager();
    const room=manager.createRoom(options);
    expect(manager.destroyRoom(room.roomId)).toBe(true);
    expect(manager.destroyRoom(room.roomId)).toBe(false);
    vi.advanceTimersByTime(16*60*1000);
    expect(manager.getActiveRoomCount()).toBe(0);
    expect(manager.findRoom(room.code)).toBeNull();
  });
});
