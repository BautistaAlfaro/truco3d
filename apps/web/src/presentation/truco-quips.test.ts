import { describe, expect, it } from "vitest";
import { getAllQuipCategories, pickTrucoQuip } from "./truco-quips";

describe("LT-051 Original Argentine Truco Quips", () => {
  it("provides non-empty Rioplatense quips for every call and outcome category", () => {
    const categories = getAllQuipCategories();
    expect(categories.length).toBeGreaterThanOrEqual(8);
    for (const cat of categories) {
      const q0 = pickTrucoQuip(cat, 0);
      const q1 = pickTrucoQuip(cat, 1);
      expect(q0.length).toBeGreaterThan(5);
      expect(q1.length).toBeGreaterThan(5);
    }
  });
});
