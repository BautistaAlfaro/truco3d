export type SpanishSuit = "ESPADA" | "BASTO" | "ORO" | "COPA";

export interface SimpleCard {
  value: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 10 | 11 | 12;
  suit: SpanishSuit;
}

export interface EnvidoBreakdown {
  score: number;
  method: "PAIR_SAME_SUIT" | "HIGHEST_SINGLE" | "EMPTY";
  explanation: string;
}

export function cardEnvidoValue(value: SimpleCard["value"]): number {
  return value >= 10 ? 0 : value;
}

export function calculateHandEnvido(cards: SimpleCard[]): EnvidoBreakdown {
  if (cards.length === 0) {
    return {
      score: 0,
      method: "EMPTY",
      explanation: "Seleccioná entre 1 y 3 cartas españolas para calcular tu Envido."
    };
  }

  const bySuit = new Map<SpanishSuit, SimpleCard[]>();
  for (const card of cards) {
    const list = bySuit.get(card.suit) || [];
    list.push(card);
    bySuit.set(card.suit, list);
  }

  let bestPairScore = -1;
  let bestSuit: SpanishSuit | null = null;
  let bestPairCards: [SimpleCard, SimpleCard] | null = null;

  for (const [suit, list] of bySuit.entries()) {
    if (list.length >= 2) {
      const sorted = [...list].sort(
        (a, b) => cardEnvidoValue(b.value) - cardEnvidoValue(a.value)
      );
      const score = 20 + cardEnvidoValue(sorted[0].value) + cardEnvidoValue(sorted[1].value);
      if (score > bestPairScore) {
        bestPairScore = score;
        bestSuit = suit;
        bestPairCards = [sorted[0], sorted[1]];
      }
    }
  }

  if (bestPairScore >= 0 && bestPairCards && bestSuit) {
    const [c1, c2] = bestPairCards;
    return {
      score: bestPairScore,
      method: "PAIR_SAME_SUIT",
      explanation: `Tenés 2 cartas de ${bestSuit} (${c1.value} = ${cardEnvidoValue(c1.value)} pts y ${c2.value} = ${cardEnvidoValue(c2.value)} pts): 20 + ${cardEnvidoValue(c1.value)} + ${cardEnvidoValue(c2.value)} = ${bestPairScore} de Envido.`
    };
  }

  const sortedSingles = [...cards].sort(
    (a, b) => cardEnvidoValue(b.value) - cardEnvidoValue(a.value)
  );
  const top = sortedSingles[0];
  const val = cardEnvidoValue(top.value);
  return {
    score: val,
    method: "HIGHEST_SINGLE",
    explanation: `Cartas de distinto palo: cuenta la de mayor puntaje (${top.value} de ${top.suit} = ${val} puntos; 10, 11 y 12 valen 0).`
  };
}
