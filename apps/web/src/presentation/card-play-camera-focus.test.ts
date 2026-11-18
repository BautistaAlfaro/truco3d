import { describe, expect, it } from "vitest";
import { CARD_PLAY_FOCUS_DURATION_MS, cardPlayFocusStrength, nextCardPlayFocus, resolveCardPlayFocus } from "./card-play-camera-focus";

const players = [
  { id: "local", seat: 0, teamId: "a" },
  { id: "west", seat: 1, teamId: "b" },
  { id: "partner", seat: 2, teamId: "a" },
  { id: "east", seat: 3, teamId: "b" }
];

describe("card-play camera focus", () => {
  it("aims a restrained glance at the visible opponent seat", () => {
    expect(resolveCardPlayFocus(players, "local", "west", 1, false)?.x).toBeLessThan(0);
    expect(resolveCardPlayFocus(players, "local", "east", 2, false)?.x).toBeGreaterThan(0);
    expect(resolveCardPlayFocus(players, "local", "partner", 1, false)).toEqual({ x: 0, y: 0.13, z: -0.67 });
    expect(resolveCardPlayFocus(players.slice(0, 2), "local", "west", 1, false)?.x).toBe(0);
  });

  it("never interrupts the own hand, tactical POV or reduced-effects setting", () => {
    expect(resolveCardPlayFocus(players, "local", "local", 1, false)).toBeNull();
    expect(resolveCardPlayFocus(players, "local", "west", 3, false)).toBeNull();
    expect(resolveCardPlayFocus(players, "local", "west", 1, true)).toBeNull();
    expect(resolveCardPlayFocus(players, "local", "missing", 1, false)).toBeNull();
  });

  it("eases in and out over one bounded gesture", () => {
    expect(cardPlayFocusStrength(0)).toBe(0);
    expect(cardPlayFocusStrength(100)).toBeGreaterThan(0);
    expect(cardPlayFocusStrength(CARD_PLAY_FOCUS_DURATION_MS / 2)).toBeCloseTo(0.55);
    expect(cardPlayFocusStrength(CARD_PLAY_FOCUS_DURATION_MS)).toBe(0);
    expect(cardPlayFocusStrength(CARD_PLAY_FOCUS_DURATION_MS + 100)).toBe(0);
  });

  it("cancels an active opponent glance immediately when the local player plays", () => {
    let focus = nextCardPlayFocus(players, "local", "west", false, 1, false, 100);
    expect(focus?.target.x).toBeLessThan(0);
    focus = nextCardPlayFocus(players, "local", "local", true, 1, false, 200);
    expect(focus).toBeNull();
  });
});
