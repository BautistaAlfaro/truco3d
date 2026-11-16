import { describe, expect, it } from "vitest";
import { calculateEnvido } from "./envido";

describe("envido calculator", () => {
  it("uses 20 plus two cards of the same suit", () => expect(calculateEnvido([{ rank: 6, suit: "espadas" }, { rank: 7, suit: "espadas" }, { rank: 1, suit: "copas" }])).toBe(33));
  it("counts face cards as zero", () => expect(calculateEnvido([{ rank: 12, suit: "copas" }, { rank: 11, suit: "copas" }, { rank: 5, suit: "oros" }])).toBe(20));
  it("chooses the best two when three share a suit", () => expect(calculateEnvido([{ rank: 1, suit: "bastos" }, { rank: 5, suit: "bastos" }, { rank: 7, suit: "bastos" }])).toBe(32));
  it("uses best single card when all suits differ", () => expect(calculateEnvido([{ rank: 7, suit: "oros" }, { rank: 4, suit: "copas" }, { rank: 12, suit: "espadas" }])).toBe(7));
  it("rejects repeated cards", () => expect(calculateEnvido([{ rank: 1, suit: "oros" }, { rank: 1, suit: "oros" }, { rank: 7, suit: "copas" }])).toBeNull());
});
