import { describe, expect, it } from "vitest";
import { createCard, Suit } from "../src/card.js";
import { calculateEnvido, calculateFaltaEnvidoPoints } from "../src/envido.js";

describe("Envido Calculations", () => {
  it("should calculate 33 as the classic maximum with 7 and 6 of the same suit", () => {
    const hand = [
      createCard(Suit.ORO, 7),
      createCard(Suit.ORO, 6),
      createCard(Suit.ESPADA, 1)
    ];
    expect(calculateEnvido(hand)).toBe(33);
  });

  it("should count figures (10, 11, 12) as 0 points for envido", () => {
    const hand1 = [
      createCard(Suit.ORO, 7),
      createCard(Suit.ORO, 12),
      createCard(Suit.ESPADA, 1)
    ];
    expect(calculateEnvido(hand1)).toBe(27); // 20 + 7 + 0

    const hand2 = [
      createCard(Suit.ORO, 12),
      createCard(Suit.ORO, 11),
      createCard(Suit.ESPADA, 1)
    ];
    expect(calculateEnvido(hand2)).toBe(20); // 20 + 0 + 0
  });

  it("should pick the two highest cards when three cards are of the same suit", () => {
    const hand = [
      createCard(Suit.BASTO, 7),
      createCard(Suit.BASTO, 5),
      createCard(Suit.BASTO, 6)
    ];
    expect(calculateEnvido(hand)).toBe(33); // 20 + 7 + 6 = 33
  });

  it("should return the highest single card value when no two cards share a suit", () => {
    const hand = [
      createCard(Suit.ORO, 7),
      createCard(Suit.COPA, 6),
      createCard(Suit.ESPADA, 5)
    ];
    expect(calculateEnvido(hand)).toBe(7);

    const figuresOnly = [
      createCard(Suit.ORO, 10),
      createCard(Suit.COPA, 11),
      createCard(Suit.ESPADA, 12)
    ];
    expect(calculateEnvido(figuresOnly)).toBe(0);
  });

  it("should calculate Falta Envido points based on target score", () => {
    // Target 30, score 10 vs 15 -> leader has 15 -> points needed = 30 - 15 = 15
    expect(calculateFaltaEnvidoPoints(30, 10, 15)).toBe(15);
    // Target 15, score 12 vs 8 -> leader has 12 -> points needed = 15 - 12 = 3
    expect(calculateFaltaEnvidoPoints(15, 12, 8)).toBe(3);
  });
});
