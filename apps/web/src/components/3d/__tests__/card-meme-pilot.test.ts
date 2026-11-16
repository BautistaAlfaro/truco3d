import { describe, expect, it } from "vitest";
import { createCard, createSpanishDeck, getTrucoRank, Suit } from "@liars-truco/shared";
import {
  BARAJA_MEME_CATALOG,
  getMemeCardSpec,
  getPilotMemeCardSpec,
  isMemeCard,
  isPilotMemeCard,
  PILOT_MEME_CARDS
} from "../CardTexture";

describe("Baraja Meme Argentina — Pilot & Full 40-Card Catalog (LT-047 & LT-048)", () => {
  it("registers strictly 2 legal-verified pilot cards matching LT-046 manifest", () => {
    const keys = Object.keys(PILOT_MEME_CARDS);
    expect(keys).toEqual(["ESPADA_1", "ORO_7"]);

    for (const spec of Object.values(PILOT_MEME_CARDS)) {
      expect(spec.legalVerified).toBe(true);
      expect(spec.title.length).toBeGreaterThan(0);
      expect(spec.caption.length).toBeGreaterThan(0);
    }
  });

  it("matches 1 de Espadas and 7 de Oro without altering non-pilot cards", () => {
    const anchoEspada = createCard(Suit.ESPADA, 1);
    const sieteOro = createCard(Suit.ORO, 7);
    const anchoBasto = createCard(Suit.BASTO, 1);
    const sieteEspada = createCard(Suit.ESPADA, 7);
    const cuatroCopa = createCard(Suit.COPA, 4);

    expect(isPilotMemeCard(anchoEspada)).toBe(true);
    expect(isPilotMemeCard(sieteOro)).toBe(true);
    expect(getPilotMemeCardSpec(anchoEspada)).toMatchObject({
      suit: Suit.ESPADA,
      value: 1,
      title: "EL REY DEL ASADO",
      caption: "No perdona ni el vacío",
      motif: "parrilla"
    });
    expect(getPilotMemeCardSpec(sieteOro)).toMatchObject({
      suit: Suit.ORO,
      value: 7,
      title: "YERBA DE PRIMERA",
      caption: "Nunca se lava",
      motif: "mate"
    });

    expect(isPilotMemeCard(anchoBasto)).toBe(false);
    expect(isPilotMemeCard(sieteEspada)).toBe(false);
    expect(isPilotMemeCard(cuatroCopa)).toBe(false);
    expect(getPilotMemeCardSpec(anchoBasto)).toBeNull();
  });

  it("covers all 40 valid Spanish deck cards with unique legal-verified Baraja Meme plates (LT-048)", () => {
    const deck = createSpanishDeck();
    expect(deck).toHaveLength(40);
    expect(Object.keys(BARAJA_MEME_CATALOG)).toHaveLength(40);

    const seenTitles = new Set<string>();
    for (const card of deck) {
      expect(isMemeCard(card)).toBe(true);
      const spec = getMemeCardSpec(card);
      expect(spec).not.toBeNull();
      expect(spec!.legalVerified).toBe(true);
      expect(spec!.suit).toBe(card.suit);
      expect(spec!.value).toBe(card.value);
      expect(spec!.title.length).toBeGreaterThan(2);
      expect(spec!.caption.length).toBeGreaterThan(2);
      expect(seenTitles.has(spec!.title)).toBe(false);
      seenTitles.add(spec!.title);
    }
  });

  it("preserves exact canonical Suit, CardValue and Truco hierarchy contracts across the full deck", () => {
    const anchoEspada = createCard(Suit.ESPADA, 1);
    const anchoBasto = createCard(Suit.BASTO, 1);
    const sieteEspada = createCard(Suit.ESPADA, 7);
    const sieteOro = createCard(Suit.ORO, 7);
    const cuatroCopas = createCard(Suit.COPA, 4);

    expect(getTrucoRank(anchoEspada)).toBe(13);
    expect(getTrucoRank(anchoBasto)).toBe(12);
    expect(getTrucoRank(sieteEspada)).toBe(11);
    expect(getTrucoRank(sieteOro)).toBe(10);
    expect(getTrucoRank(cuatroCopas)).toBe(0);
    expect(getTrucoRank(anchoEspada)).toBeGreaterThan(getTrucoRank(sieteOro));
  });
});
