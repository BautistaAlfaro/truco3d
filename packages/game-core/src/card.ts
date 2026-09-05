export enum Suit {
  ESPADA = "ESPADA",
  BASTO = "BASTO",
  ORO = "ORO",
  COPA = "COPA"
}

export type CardValue = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 10 | 11 | 12;

export interface Card {
  readonly id: string;
  readonly suit: Suit;
  readonly value: CardValue;
}

export function createCard(suit: Suit, value: CardValue): Card {
  return {
    id: `${value}_${suit.toLowerCase()}`,
    suit,
    value
  };
}
