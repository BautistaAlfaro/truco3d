import { Card, CardValue, Suit, createCard } from "./card.js";

export type RngFunction = () => number;

export function createSpanishDeck(): Card[] {
  const suits: Suit[] = [Suit.ESPADA, Suit.BASTO, Suit.ORO, Suit.COPA];
  const values: CardValue[] = [1, 2, 3, 4, 5, 6, 7, 10, 11, 12];
  const deck: Card[] = [];

  for (const suit of suits) {
    for (const value of values) {
      deck.push(createCard(suit, value));
    }
  }

  return deck;
}

export function shuffleDeck(deck: readonly Card[], rng: RngFunction = Math.random): Card[] {
  const result = [...deck];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const temp = result[i];
    result[i] = result[j];
    result[j] = temp;
  }
  return result;
}
