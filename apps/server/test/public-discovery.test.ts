import { describe, expect, it } from "vitest";
import { RoomManager } from "../src/domain/room-manager.js";

describe("LT-095 public discovery", () => {
  it("lists safe waiting/active summaries without changing quick-match eligibility", () => {
    const manager = new RoomManager();
    const waiting = manager.createRoom({ mode: "1V1", targetScore: 15 });
    waiting.addPlayer("host", "Host", "socket", "secret");
    const active = manager.createRoom({ mode: "2V2", targetScore: 30 });
    active.status = "PLAYING";
    const hidden = manager.createRoom({ mode: "1V1", targetScore: 15 }, "DEMO_GUIDED_MATCH");
    const finished = manager.createRoom({ mode: "1V1", targetScore: 15 });
    finished.status = "FINISHED";
    const rooms = manager.listPublicRooms();
    expect(rooms.find(room => room.roomId === waiting.roomId)?.status).toBe("WAITING");
    expect(rooms.find(room => room.roomId === active.roomId)?.status).toBe("IN_GAME");
    expect(rooms.some(room => room.roomId === hidden.roomId || room.roomId === finished.roomId)).toBe(false);
    expect(Object.keys(rooms[0]).sort()).toEqual(["roomId", "code", "mode", "targetScore", "playerCount", "maxPlayers", "hostDisplayName", "createdAt", "status"].sort());
    expect(JSON.stringify(rooms)).not.toContain("secret");
    expect(manager.findQuickMatchRoom("2V2", 30)).toBeNull();
  });
});
