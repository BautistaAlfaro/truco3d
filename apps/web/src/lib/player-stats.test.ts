import { describe, it, expect } from "vitest";
import { applyMatchOutcome, DEFAULT_PLAYER_STATS } from "./player-stats";

describe("LT-087 — Local Player Stats & Streaks", () => {
  it("tracks wins, streaks, bestStreak and 33 Envido counts accurately", () => {
    let s = applyMatchOutcome(DEFAULT_PLAYER_STATS, true, true);
    expect(s.matchesPlayed).toBe(1);
    expect(s.matchesWon).toBe(1);
    expect(s.currentStreak).toBe(1);
    expect(s.bestStreak).toBe(1);
    expect(s.envidos33Count).toBe(1);

    s = applyMatchOutcome(s, true, false);
    expect(s.currentStreak).toBe(2);
    expect(s.bestStreak).toBe(2);

    s = applyMatchOutcome(s, false, false);
    expect(s.matchesPlayed).toBe(3);
    expect(s.matchesWon).toBe(2);
    expect(s.currentStreak).toBe(0);
    expect(s.bestStreak).toBe(2);
  });
});
