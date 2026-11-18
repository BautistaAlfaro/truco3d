import { Card, Suit } from "./card.js";

function getEnvidoCardValue(value: number): number {
  if (value >= 10 && value <= 12) {
    return 0;
  }
  return value;
}

export function calculateEnvido(cards: readonly Card[]): number {
  if (cards.length === 0) {
    return 0;
  }

  const suitCards: Record<Suit, Card[]> = {
    [Suit.ESPADA]: [],
    [Suit.BASTO]: [],
    [Suit.ORO]: [],
    [Suit.COPA]: []
  };

  for (const card of cards) {
    suitCards[card.suit].push(card);
  }

  let maxEnvido = 0;
  let hasSameSuitPair = false;

  for (const suit of Object.values(Suit)) {
    const list = suitCards[suit];
    if (list.length >= 2) {
      hasSameSuitPair = true;
      const sortedValues = list
        .map(c => getEnvidoCardValue(c.value))
        .sort((a, b) => b - a);

      const suitScore = 20 + sortedValues[0] + sortedValues[1];
      if (suitScore > maxEnvido) {
        maxEnvido = suitScore;
      }
    }
  }

  if (!hasSameSuitPair) {
    for (const card of cards) {
      const val = getEnvidoCardValue(card.value);
      if (val > maxEnvido) {
        maxEnvido = val;
      }
    }
  }

  return maxEnvido;
}

export function calculateFlor(cards: readonly Card[]): number | null {
  if (cards.length !== 3) {
    return null;
  }
  const firstSuit = cards[0]!.suit;
  if (!cards.every((c) => c.suit === firstSuit)) {
    return null;
  }
  return (
    20 +
    getEnvidoCardValue(cards[0]!.value) +
    getEnvidoCardValue(cards[1]!.value) +
    getEnvidoCardValue(cards[2]!.value)
  );
}

export function calculateFaltaEnvidoPoints(
  targetScore: number,
  scoreTeamA: number,
  scoreTeamB: number
): number {
  const maxScore = Math.max(scoreTeamA, scoreTeamB);
  return Math.max(1, targetScore - maxScore);
}
