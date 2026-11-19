import { describe, expect, it } from "vitest";
import { RoomManager } from "../src/domain/room-manager.js";

const config = { targetScore:15, mode:"1V1" } as const;

describe("RoomManager public-beta allocation safeguards", () => {
  it("uses 6-character human-readable room codes and UUID-based room IDs", () => {
    const manager = new RoomManager(4);
    const room = manager.createRoom(config);
    try {
      expect(room.code).toMatch(/^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$/);
      expect(room.roomId).toMatch(/^room_[0-9a-f]{24}$/);
      expect(room.roomId.length).toBeLessThanOrEqual(32);
      expect(manager.findRoom(room.code.toLowerCase())).toBe(room);
      expect(manager.findRoom(room.roomId)).toBe(room);
    } finally { manager.destroyRoom(room.roomId); }
  });

  it("rejects new rooms at capacity and allows reuse after cleanup", () => {
    const manager = new RoomManager(1);
    const first = manager.createRoom(config);
    try {
      expect(manager.getActiveRoomCount()).toBe(1);
      expect(() => manager.createRoom(config)).toThrow(/capacity/i);
      expect(manager.getActiveRoomCount()).toBe(1);
    } finally { manager.destroyRoom(first.roomId); }
    expect(manager.getActiveRoomCount()).toBe(0);
    const second = manager.createRoom(config);
    expect(second.roomId).not.toBe(first.roomId);
    manager.destroyRoom(second.roomId);
  });

  it("cannot hang when all generated room codes collide", () => {
    const manager = new RoomManager(2);
    manager.generateRoomCode = () => "ABC234";
    const room = manager.createRoom(config);
    try {
      expect(() => manager.createRoom(config)).toThrow(/unique room code/i);
      expect(manager.getActiveRoomCount()).toBe(1);
    } finally { manager.destroyRoom(room.roomId); }
  });

  it("validates limits instead of treating zero, NaN and negative values as valid", () => {
    for (const bad of [-1,0,1.5,Number.NaN,Number.POSITIVE_INFINITY,100001]) {
      expect(() => new RoomManager(bad)).toThrow(/MAX_ACTIVE_ROOMS/);
    }
  });
});
