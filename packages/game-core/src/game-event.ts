import { Card } from "./card.js";
import { EnvidoCall, FlorCall, MatchConfig, TrucoCall } from "./game-state.js";
import { PlayerId } from "./player.js";
import { TeamId } from "./team.js";

export type GameDomainEvent =
  | { readonly type: "FLOR_DECLARED"; readonly playerId: PlayerId; readonly hasFlor: boolean }
  | { readonly type: "FLOR_CALLED"; readonly callerPlayerId: PlayerId; readonly call: FlorCall; readonly pointsAtStake: number }
  | { readonly type: "FLOR_RESOLVED"; readonly winnerPlayerId: PlayerId | null; readonly winnerTeamId: TeamId; readonly points: number; readonly declined: boolean }
  | { readonly type: "MATCH_STARTED"; readonly roomId: string; readonly config: MatchConfig }
  | { readonly type: "ROUND_STARTED"; readonly roundNumber: number; readonly manoPlayerId: PlayerId }
  | { readonly type: "CARDS_DEALT"; readonly roundNumber: number }
  | { readonly type: "CARD_PLAYED"; readonly playerId: PlayerId; readonly card: Card; readonly trickNumber: number }
  | { readonly type: "TRICK_COMPLETED"; readonly trickNumber: number; readonly winnerTeamId: TeamId | "TIE"; readonly winnerPlayerId: PlayerId | null }
  | { readonly type: "ENVIDO_CALLED"; readonly callerPlayerId: PlayerId; readonly call: EnvidoCall; readonly pointsAtStake: number }
  | { readonly type: "ENVIDO_ACCEPTED"; readonly responderPlayerId: PlayerId }
  | { readonly type: "ENVIDO_REJECTED"; readonly responderPlayerId: PlayerId; readonly pointsAwarded: number; readonly winnerTeamId: TeamId }
  | { readonly type: "ENVIDO_RESOLVED"; readonly winnerPlayerId: PlayerId; readonly winnerTeamId: TeamId; readonly points: number }
  | { readonly type: "TRUCO_CALLED"; readonly callerPlayerId: PlayerId; readonly call: TrucoCall; readonly pointsAtStake: number }
  | { readonly type: "TRUCO_ACCEPTED"; readonly responderPlayerId: PlayerId; readonly level: TrucoCall }
  | { readonly type: "TRUCO_REJECTED"; readonly responderPlayerId: PlayerId; readonly pointsAwarded: number; readonly winnerTeamId: TeamId }
  | { readonly type: "PLAYER_FOLDED"; readonly playerId: PlayerId; readonly pointsAwarded: number; readonly winnerTeamId: TeamId }
  | { readonly type: "ROUND_COMPLETED"; readonly roundNumber: number; readonly winnerTeamId: TeamId; readonly pointsAwarded: number }
  | { readonly type: "MATCH_COMPLETED"; readonly winnerTeamId: TeamId; readonly finalScore: Readonly<Record<TeamId, number>> };
