import { describe, expect, it } from "vitest";
import { createCard, Suit } from "@liars-truco/shared";
import {
  ALL_SPANISH_CARDS,
  compareAcademyCards,
  explainEnvidoCalculation,
  simulateCallPoints
} from "./academy-engine";

describe("LT-067A Academy Engine (reusing @liars-truco/shared)", () => {
  it("contains all 40 unique Spanish cards", () => {
    expect(ALL_SPANISH_CARDS).toHaveLength(40);
    expect(new Set(ALL_SPANISH_CARDS.map((c) => c.id)).size).toBe(40);
  });

  it("explains 33 Envido for 1, 7, 6 de Espadas using game-core", () => {
    const breakdown = explainEnvidoCalculation([
      createCard(Suit.ESPADA, 1),
      createCard(Suit.ESPADA, 7),
      createCard(Suit.ESPADA, 6)
    ]);
    expect(breakdown.points).toBe(33);
    expect(breakdown.ruleApplied).toBe("THREE_SAME_SUIT");
  });

  it("compares cards accurately using canonical Truco hierarchy", () => {
    const anchoEspada = createCard(Suit.ESPADA, 1);
    const anchoBasto = createCard(Suit.BASTO, 1);
    const tresCopa = createCard(Suit.COPA, 3);
    const tresOro = createCard(Suit.ORO, 3);

    expect(compareAcademyCards(anchoEspada, anchoBasto).winner).toBe("A");
    expect(compareAcademyCards(tresCopa, tresOro).winner).toBe("TIE");
  });

  it("computes Falta Envido points using game-core", () => {
    const sim = simulateCallPoints("FALTA_ENVIDO", 10, 12, 15);
    expect(sim.acceptedPoints).toBe(3);
    expect(sim.declinedPoints).toBe(1);
  });
});
