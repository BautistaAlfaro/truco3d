import { describe, expect, it } from "vitest";
import { getRematchReadiness } from "./rematch-readiness";
describe("rematch readiness", () => {
  const snapshot = { roomId: "room", matchGeneration: 0, eligiblePlayerIds: ["a", "b"], readyPlayerIds: ["a"] };
  it("shows authoritative count and own readiness", () => expect(getRematchReadiness(snapshot, "a")).toEqual({ eligible: true, ready: true, readyCount: 1, total: 2 }));
  it("allows the remaining player to vote", () => expect(getRematchReadiness(snapshot, "b").ready).toBe(false));
  it("excludes spectators and handles missing snapshots", () => {
    expect(getRematchReadiness(snapshot, "spectator").eligible).toBe(false);
    expect(getRematchReadiness(null, null)).toEqual({ eligible: false, ready: false, readyCount: 0, total: 0 });
  });
});
