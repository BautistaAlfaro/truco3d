import { describe, expect, it } from "vitest";
import type { HallTableSnapshot } from "@liars-truco/shared";
import {
  computeAvatarLodTier,
  findNearestInteractable,
  HALL_BAR_STOOLS,
  HALL_BOUNDS,
  HALL_STATIONS,
  HALL_TABLE_SLOTS,
  resolveFreeRoamCollision
} from "./hall-layout";

describe("hall-layout (LT-139 / LT-173 / LT-174 / LT-175)", () => {
  it("defines 16 non-overlapping table slots with Slot 0 reserved at origin", () => {
    expect(HALL_TABLE_SLOTS).toHaveLength(16);
    expect(HALL_TABLE_SLOTS[0]).toMatchObject({ slotIndex: 0, x: 0, z: 0, zone: "HERO" });

    for (let i = 0; i < HALL_TABLE_SLOTS.length; i++) {
      for (let j = i + 1; j < HALL_TABLE_SLOTS.length; j++) {
        const a = HALL_TABLE_SLOTS[i];
        const b = HALL_TABLE_SLOTS[j];
        const dist = Math.hypot(a.x - b.x, a.z - b.z);
        expect(dist).toBeGreaterThanOrEqual(3.2);
      }
    }
  });

  it("defines 10 barstools and 5 interactive hall stations", () => {
    expect(HALL_BAR_STOOLS).toHaveLength(10);
    expect(HALL_STATIONS.map((s) => s.id)).toEqual([
      "MOSTRADOR",
      "PIZARRA_TORNEOS",
      "MESA_MAESTRO",
      "CUADRO_HONOR",
      "EL_RESERVADO"
    ]);
  });

  it("clamps player within nave bounds and pushes outside table colliders", () => {
    const wallPush = resolveFreeRoamCollision(-99, -99);
    expect(wallPush.x).toBeGreaterThanOrEqual(HALL_BOUNDS.minX);
    expect(wallPush.z).toBeGreaterThanOrEqual(HALL_BOUNDS.minZ);

    // Center of hero table (0, 0) must push out to >= radius + playerRadius
    const tablePush = resolveFreeRoamCollision(0.1, 0.2);
    expect(Math.hypot(tablePush.x, tablePush.z)).toBeGreaterThanOrEqual(1.15);
  });

  it("computes deterministic 3-tier LOD boundaries", () => {
    expect(computeAvatarLodTier(16)).toBe(0);
    expect(computeAvatarLodTier(144)).toBe(1);
    expect(computeAvatarLodTier(400)).toBe(2);
  });

  it("resolves nearest station, barstool, or active table within interaction range", () => {
    const pizarra = findNearestInteractable(-14.1, -2.2, []);
    expect(pizarra?.kind).toBe("STATION");
    if (pizarra?.kind === "STATION") {
      expect(pizarra.station.id).toBe("PIZARRA_TORNEOS");
    }

    const stool = findNearestInteractable(HALL_BAR_STOOLS[2].x, -2.9, []);
    expect(stool?.kind).toBe("BAR_STOOL");
    if (stool?.kind === "BAR_STOOL") {
      expect(stool.seatIndex).toBe(2);
    }

    const mockTable: HallTableSnapshot = {
      roomId: "room-abc",
      code: "ABCD",
      status: "IN_GAME",
      mode: "2V2",
      targetScore: 30,
      playerCount: 4,
      maxPlayers: 4,
      spectatorCount: 1,
      scores: { team_a: 6, team_b: 4 },
      phase: "PLAYING_HAND",
      roundNumber: 2,
      seats: [],
      createdAt: Date.now()
    };
    const slot1 = HALL_TABLE_SLOTS[1];
    const tableHit = findNearestInteractable(slot1.x + 1.1, slot1.z, [mockTable]);
    expect(tableHit?.kind).toBe("TABLE");
    if (tableHit?.kind === "TABLE") {
      expect(tableHit.table.roomId).toBe("room-abc");
    }
  });
});
