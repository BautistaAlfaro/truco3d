export type Suit = "espadas" | "bastos" | "oros" | "copas";
export type EnvidoCard = { rank: number; suit: Suit };
export const SUITS: Suit[] = ["espadas", "bastos", "oros", "copas"];
export const RANKS = [1, 2, 3, 4, 5, 6, 7, 10, 11, 12] as const;
export function envidoValue(rank: number) { return rank >= 10 ? 0 : rank; }
export function calculateEnvido(cards: EnvidoCard[]): number | null {
  if (cards.length !== 3 || cards.some(card => !SUITS.includes(card.suit) || !(RANKS as readonly number[]).includes(card.rank))) return null;
  if (new Set(cards.map(card => card.suit + "-" + card.rank)).size !== 3) return null;
  const bySuit = SUITS.map(suit => cards.filter(card => card.suit === suit)).filter(group => group.length >= 2);
  if (bySuit.length) {
    const values = bySuit[0].map(card => envidoValue(card.rank)).sort((a,b) => b-a);
    return 20 + values[0] + values[1];
  }
  return Math.max(...cards.map(card => envidoValue(card.rank)));
}
