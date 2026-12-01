import { describe, expect, it } from "vitest";
import { resolveManoSector } from "./ManoMedallion";

describe("resolveManoSector (LT-157)", () => {
  it("defaults to sector 0 when manoPlayerId is missing or players list is empty", () => {
    expect(resolveManoSector(null, "p0", [], "1V1")).toBe(0);
    expect(resolveManoSector("missing", "p0", [{ id: "p0", seat: 0 }], "1V1")).toBe(0);
  });

  it("maps 1V1 seats directly opposite each other (0 south, 2 north)", () => {
    const players = [
      { id: "p0", seat: 0 },
      { id: "p1", seat: 1 }
    ];
    expect(resolveManoSector("p0", "p0", players, "1V1")).toBe(0);
    expect(resolveManoSector("p1", "p0", players, "1V1")).toBe(2);
    expect(resolveManoSector("p1", "p1", players, "1V1")).toBe(0);
    expect(resolveManoSector("p0", "p1", players, "1V1")).toBe(2);
  });

  it("maps 2V2 relative seat indices cleanly with modular wrap-around", () => {
    const players = [
      { id: "s0", seat: 0 },
      { id: "s1", seat: 1 },
      { id: "s2", seat: 2 },
      { id: "s3", seat: 3 }
    ];
    // From perspective of seat 2
    expect(resolveManoSector("s2", "s2", players, "2V2")).toBe(0);
    expect(resolveManoSector("s3", "s2", players, "2V2")).toBe(1);
    expect(resolveManoSector("s0", "s2", players, "2V2")).toBe(2);
    expect(resolveManoSector("s1", "s2", players, "2V2")).toBe(3);
  });
});
