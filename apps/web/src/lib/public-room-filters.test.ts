import { describe, expect, it } from "vitest";
import type { PublicRoomSummary } from "@liars-truco/shared";
import { filterPublicRooms } from "./public-room-filters";

const rooms: PublicRoomSummary[] = [
  { roomId: "a", code: "AAAAAA", mode: "1V1", targetScore: 15, status: "WAITING", hostDisplayName: "Ana", playerCount: 1, maxPlayers: 2, createdAt: 1 },
  { roomId: "b", code: "BBBBBB", mode: "2V2", targetScore: 30, status: "IN_GAME", hostDisplayName: "Renzo", playerCount: 4, maxPlayers: 4, createdAt: 2 }
];
describe("LT-095 public room filters", () => {
  it("keeps all rooms with default filters", () => expect(filterPublicRooms(rooms, {})).toEqual(rooms));
  it.each([
    [{ mode: "2V2" }, "b"], [{ targetScore: 15 }, "a"], [{ status: "IN_GAME" }, "b"], [{ host: "  aNA " }, "a"],
    [{ mode: "2V2", targetScore: 30, status: "IN_GAME", host: "ren" }, "b"]
  ] as const)("filters %o", (filters, id) => expect(filterPublicRooms(rooms, filters).map(room => room.roomId)).toEqual([id]));
  it("returns no matches without mutating input", () => {
    expect(filterPublicRooms(rooms, { mode: "1V1", status: "IN_GAME" })).toEqual([]);
    expect(rooms).toHaveLength(2);
  });
});
