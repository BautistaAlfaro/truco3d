import { describe, expect, it } from "vitest";
import { TACTICAL_PUZZLES } from "./academy-puzzles";

describe("LT-067B Academy Tactical Puzzles", () => {
  it("each puzzle has 3 cards, valid options and exactly one best answer", () => {
    expect(TACTICAL_PUZZLES.length).toBeGreaterThanOrEqual(4);
    for (const puzzle of TACTICAL_PUZZLES) {
      expect(puzzle.hand).toHaveLength(3);
      expect(puzzle.options.length).toBeGreaterThanOrEqual(2);
      const bestCount = puzzle.options.filter((o) => o.isBest).length;
      expect(bestCount).toBe(1);
    }
  });
});
