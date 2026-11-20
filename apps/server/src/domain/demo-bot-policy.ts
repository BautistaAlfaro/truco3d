import {
  Card,
  createCard,
  getTrucoRank,
  InternalGameState,
  Suit
} from "@liars-truco/shared";

/**
 * Canonical "Mano Perfecta" for LT-064:
 * 1 de Espadas + 7 de Espadas + 6 de Espadas = 33 de Envido (7 + 6 + 20)
 * plus two of the top three Truco hierarchy cards.
 */
export function createPerfectDemoHand(): Card[] {
  return [
    createCard(Suit.ESPADA, 1),
    createCard(Suit.ESPADA, 7),
    createCard(Suit.ESPADA, 6)
  ];
}

export function createPerfectDemoDeal(humanId: string, botIds: readonly string[]): Record<string, Card[]> {
  if (botIds.length !== 3 || new Set([humanId, ...botIds]).size !== 4) throw new Error("The guided demo requires one learner and three distinct bots");
  const suits = [Suit.ORO, Suit.COPA, Suit.BASTO];
  const deal: Record<string, Card[]> = { [humanId]: createPerfectDemoHand() };
  botIds.forEach((id, index) => {
    // Script the lesson, not scoring: competing33s otherwise win by mano.
    deal[id] = [createCard(suits[index], 4), createCard(suits[index], 5), createCard(suits[index], 10)];
  });
  return deal;
}

/**
 * Isolated bot decision policy for DEMO_GUIDED_MATCH.
 * Never alters core Truco rules or standard competitive bot heuristics.
 */
export const DemoBotPolicy = {
  thinkDelayMs(): number {
    return 650;
  },

  decideCallResponse(_state: InternalGameState): "ACCEPT_CALL" {
    // In the guided demo, bots accept Envido and Truco calls so the learner
    // experiences the full resolution of 33 Envido and Truco escalations.
    return "ACCEPT_CALL";
  },

  chooseCardToPlay(hand: readonly Card[]): Card {
    const sorted = [...hand].sort((a, b) => getTrucoRank(a) - getTrucoRank(b));
    return sorted[0];
  }
};
