import { Card, Suit } from "./card.js";

export enum CardComparisonResult {
  A_WINS = 1,
  B_WINS = -1,
  TIE = 0
}

export function getTrucoRank(card: Card): number {
  const { suit, value } = card;

  if (value === 1 && suit === Suit.ESPADA) return 13;
  if (value === 1 && suit === Suit.BASTO) return 12;
  if (value === 7 && suit === Suit.ESPADA) return 11;
  if (value === 7 && suit === Suit.ORO) return 10;
  if (value === 3) return 9;
  if (value === 2) return 8;
  if (value === 1 && (suit === Suit.ORO || suit === Suit.COPA)) return 7;
  if (value === 12) return 6;
  if (value === 11) return 5;
  if (value === 10) return 4;
  if (value === 7 && (suit === Suit.BASTO || suit === Suit.COPA)) return 3;
  if (value === 6) return 2;
  if (value === 5) return 1;
  if (value === 4) return 0;

  throw new Error(`Invalid card value or suit: ${value} of ${suit}`);
}

export function compareCards(a: Card, b: Card): CardComparisonResult {
  const rankA = getTrucoRank(a);
  const rankB = getTrucoRank(b);

  if (rankA > rankB) return CardComparisonResult.A_WINS;
  if (rankA < rankB) return CardComparisonResult.B_WINS;
  return CardComparisonResult.TIE;
}
