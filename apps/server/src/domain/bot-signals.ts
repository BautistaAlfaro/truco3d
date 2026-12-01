import { Card, getTrucoRank, SignalType, TrickCard } from "@liars-truco/shared";

export function signalRank(signal: SignalType): number {
  return { WINK: 12, MOUTH_RIGHT: 11, MOUTH_LEFT: 10, EYEBROWS: 7, KISS: 8 }[signal];
}
export function signalForHand(hand: readonly Card[]): SignalType | null {
  const ranks = hand.map(getTrucoRank);
  if (ranks.some(rank => rank >= 12)) return SignalType.WINK;
  if (ranks.includes(11)) return SignalType.MOUTH_RIGHT;
  if (ranks.includes(10)) return SignalType.MOUTH_LEFT;
  if (ranks.includes(9)) return SignalType.EYEBROWS;
  if (ranks.includes(8)) return SignalType.KISS;
  if (ranks.includes(7)) return SignalType.EYEBROWS;
  return null;
}
export function chooseCoordinatedCard(hand: readonly Card[], plays: readonly TrickCard[], promisedRank: number | null, teammateId: string | null, ownTeamId: string): Card | null {
  if (!teammateId || hand.length === 0) return null;
  const sorted = [...hand].sort((a, b) => getTrucoRank(a) - getTrucoRank(b));
  const opponentTop = Math.max(-1, ...plays.filter(play => play.teamId !== ownTeamId).map(play => getTrucoRank(play.card)));
  const teammatePlay = plays.find(play => play.playerId === teammateId);
  if (teammatePlay && getTrucoRank(teammatePlay.card) > opponentTop) return sorted[0];
  if (promisedRank === null) return null;
  if (!teammatePlay && promisedRank > opponentTop) return sorted[0];
  return sorted.find(card => getTrucoRank(card) > opponentTop) ?? sorted[0];
}
