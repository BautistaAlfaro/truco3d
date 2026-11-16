import {
  calculateEnvido,
  calculateFaltaEnvidoPoints,
  Card,
  CardValue,
  compareCards,
  createCard,
  getTrucoRank,
  Suit
} from "@liars-truco/shared";

export const ACADEMY_SUITS: readonly Suit[] = [
  Suit.ESPADA,
  Suit.BASTO,
  Suit.ORO,
  Suit.COPA
];

export const ACADEMY_RANKS: readonly CardValue[] = [1, 2, 3, 4, 5, 6, 7, 10, 11, 12];

export const SUIT_LABELS: Record<Suit, string> = {
  [Suit.ESPADA]: "Espadas",
  [Suit.BASTO]: "Bastos",
  [Suit.ORO]: "Oros",
  [Suit.COPA]: "Copas"
};

export const ALL_SPANISH_CARDS: readonly Card[] = ACADEMY_SUITS.flatMap((suit) =>
  ACADEMY_RANKS.map((rank) => createCard(suit, rank))
);

export function formatCardName(card: Card): string {
  return `${card.value} de ${SUIT_LABELS[card.suit]}`;
}

export interface EnvidoBreakdown {
  readonly points: number;
  readonly ruleApplied: "THREE_SAME_SUIT" | "TWO_SAME_SUIT" | "ALL_DIFFERENT";
  readonly formulaText: string;
}

export function explainEnvidoCalculation(cards: readonly Card[]): EnvidoBreakdown {
  const points = calculateEnvido(cards);
  const bySuit = new Map<Suit, Card[]>();
  for (const card of cards) {
    const group = bySuit.get(card.suit) ?? [];
    group.push(card);
    bySuit.set(card.suit, group);
  }

  for (const [suit, group] of bySuit.entries()) {
    if (group.length === 3) {
      const vals = group.map((c) => calculateEnvido([c])).sort((a, b) => b - a);
      return {
        points,
        ruleApplied: "THREE_SAME_SUIT",
        formulaText: `3 de ${SUIT_LABELS[suit]}: se suman las 2 más altas (${vals[0]} + ${vals[1]}) + 20 = ${points}`
      };
    }
    if (group.length === 2) {
      const v0 = calculateEnvido([group[0]]);
      const v1 = calculateEnvido([group[1]]);
      return {
        points,
        ruleApplied: "TWO_SAME_SUIT",
        formulaText: `2 de ${SUIT_LABELS[suit]}: ${v0} + ${v1} + 20 = ${points}`
      };
    }
  }

  const highest = Math.max(0, ...cards.map((c) => calculateEnvido([c])));
  return {
    points,
    ruleApplied: "ALL_DIFFERENT",
    formulaText: `3 palos distintos (sin flor/pareja): vale la carta más alta = ${highest}`
  };
}

export interface CardComparisonResult {
  readonly winner: "A" | "B" | "TIE";
  readonly rankA: number;
  readonly rankB: number;
  readonly explanation: string;
}

export function compareAcademyCards(cardA: Card, cardB: Card): CardComparisonResult {
  const cmp = compareCards(cardA, cardB);
  const rankA = getTrucoRank(cardA);
  const rankB = getTrucoRank(cardB);

  if (cmp > 0) {
    return {
      winner: "A",
      rankA,
      rankB,
      explanation: `${formatCardName(cardA)} (jerarquía ${rankA}) le gana a ${formatCardName(cardB)} (jerarquía ${rankB}).`
    };
  }
  if (cmp < 0) {
    return {
      winner: "B",
      rankA,
      rankB,
      explanation: `${formatCardName(cardB)} (jerarquía ${rankB}) le gana a ${formatCardName(cardA)} (jerarquía ${rankA}).`
    };
  }
  return {
    winner: "TIE",
    rankA,
    rankB,
    explanation: `¡Parda! Ambas cartas comparten la jerarquía ${rankA}.`
  };
}

export type TrucoCallOption =
  | "TRUCO"
  | "RETRUCO"
  | "VALE_CUATRO"
  | "ENVIDO"
  | "REAL_ENVIDO"
  | "FALTA_ENVIDO";

export interface CallSimulationResult {
  readonly acceptedPoints: number;
  readonly declinedPoints: number;
  readonly summary: string;
}

export function simulateCallPoints(
  call: TrucoCallOption,
  nosotrosScore: number,
  ellosScore: number,
  targetScore: 15 | 30 = 15
): CallSimulationResult {
  switch (call) {
    case "TRUCO":
      return {
        acceptedPoints: 2,
        declinedPoints: 1,
        summary: "Truco aceptado vale 2 puntos. Si el rival dice No Quiero, ganás 1 punto."
      };
    case "RETRUCO":
      return {
        acceptedPoints: 3,
        declinedPoints: 2,
        summary: "Retruco aceptado vale 3 puntos. Si lo rechazan, cobrás los 2 puntos del Truco."
      };
    case "VALE_CUATRO":
      return {
        acceptedPoints: 4,
        declinedPoints: 3,
        summary: "Vale Cuatro aceptado vale 4 puntos. Si lo rechazan, cobrás los 3 puntos del Retruco."
      };
    case "ENVIDO":
      return {
        acceptedPoints: 2,
        declinedPoints: 1,
        summary: "Envido aceptado suma 2 puntos al ganador del tanto. Rechazado suma 1 punto."
      };
    case "REAL_ENVIDO":
      return {
        acceptedPoints: 3,
        declinedPoints: 1,
        summary: "Real Envido directo suma 3 puntos si se acepta, o 1 punto si se rechaza."
      };
    case "FALTA_ENVIDO": {
      const falta = calculateFaltaEnvidoPoints(targetScore, nosotrosScore, ellosScore);
      return {
        acceptedPoints: falta,
        declinedPoints: 1,
        summary: `Falta Envido con marcador ${nosotrosScore}-${ellosScore} (a ${targetScore}): vale ${falta} puntos al ganador.`
      };
    }
  }
}
