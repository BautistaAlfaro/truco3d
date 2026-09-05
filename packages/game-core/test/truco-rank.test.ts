import { describe, expect, it } from "vitest";
import { Card, createCard, Suit } from "../src/card.js";
import { CardComparisonResult, compareCards, getTrucoRank } from "../src/truco-rank.js";

describe("Truco Hierarchy & Card Comparisons", () => {
  const anchoEspada = createCard(Suit.ESPADA, 1);
  const anchoBasto = createCard(Suit.BASTO, 1);
  const sieteEspada = createCard(Suit.ESPADA, 7);
  const sieteOro = createCard(Suit.ORO, 7);
  const tresCopa = createCard(Suit.COPA, 3);
  const tresEspada = createCard(Suit.ESPADA, 3);
  const dosBasto = createCard(Suit.BASTO, 2);
  const anchoOro = createCard(Suit.ORO, 1);
  const anchoCopa = createCard(Suit.COPA, 1);
  const doceEspada = createCard(Suit.ESPADA, 12);
  const onceBasto = createCard(Suit.BASTO, 11);
  const diezOro = createCard(Suit.ORO, 10);
  const sieteBasto = createCard(Suit.BASTO, 7);
  const sieteCopa = createCard(Suit.COPA, 7);
  const seisEspada = createCard(Suit.ESPADA, 6);
  const cincoOro = createCard(Suit.ORO, 5);
  const cuatroBasto = createCard(Suit.BASTO, 4);

  it("should evaluate the traditional Argentine Truco hierarchy ranks correctly", () => {
    expect(getTrucoRank(anchoEspada)).toBe(13);
    expect(getTrucoRank(anchoBasto)).toBe(12);
    expect(getTrucoRank(sieteEspada)).toBe(11);
    expect(getTrucoRank(sieteOro)).toBe(10);
    expect(getTrucoRank(tresCopa)).toBe(9);
    expect(getTrucoRank(dosBasto)).toBe(8);
    expect(getTrucoRank(anchoOro)).toBe(7);
    expect(getTrucoRank(anchoCopa)).toBe(7);
    expect(getTrucoRank(doceEspada)).toBe(6);
    expect(getTrucoRank(onceBasto)).toBe(5);
    expect(getTrucoRank(diezOro)).toBe(4);
    expect(getTrucoRank(sieteBasto)).toBe(3);
    expect(getTrucoRank(sieteCopa)).toBe(3);
    expect(getTrucoRank(seisEspada)).toBe(2);
    expect(getTrucoRank(cincoOro)).toBe(1);
    expect(getTrucoRank(cuatroBasto)).toBe(0);
  });

  it("should verify relative comparisons across the hierarchy chain", () => {
    const chain: Card[] = [
      anchoEspada,
      anchoBasto,
      sieteEspada,
      sieteOro,
      tresCopa,
      dosBasto,
      anchoOro,
      doceEspada,
      onceBasto,
      diezOro,
      sieteBasto,
      seisEspada,
      cincoOro,
      cuatroBasto
    ];

    for (let i = 0; i < chain.length - 1; i++) {
      const higher = chain[i];
      const lower = chain[i + 1];
      expect(compareCards(higher, lower)).toBe(CardComparisonResult.A_WINS);
      expect(compareCards(lower, higher)).toBe(CardComparisonResult.B_WINS);
    }
  });

  it("should correctly identify ties between equivalent rank cards", () => {
    expect(compareCards(tresCopa, tresEspada)).toBe(CardComparisonResult.TIE);
    expect(compareCards(anchoOro, anchoCopa)).toBe(CardComparisonResult.TIE);
    expect(compareCards(sieteBasto, sieteCopa)).toBe(CardComparisonResult.TIE);
  });
});
