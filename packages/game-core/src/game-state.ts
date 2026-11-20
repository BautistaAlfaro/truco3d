import { Card } from "./card.js";
import { Player, PlayerId, PlayerPublicDto } from "./player.js";
import { Team, TeamId } from "./team.js";

export enum GamePhase {
  LOBBY = "LOBBY",
  STARTING = "STARTING",
  DEALING = "DEALING",
  PLAYING_HAND = "PLAYING_HAND",
  RESOLVING_TRICK = "RESOLVING_TRICK",
  ROUND_END = "ROUND_END",
  RUSSIAN_ROULETTE_PUNISHMENT = "RUSSIAN_ROULETTE_PUNISHMENT",
  MATCH_END = "MATCH_END"
}

export interface MatchConfig {
  readonly targetScore: 15 | 30;
  readonly mode: "1V1" | "2V2";
  readonly withFlor?: boolean;
}

export interface TrickCard {
  readonly playerId: PlayerId;
  readonly teamId: TeamId;
  readonly card: Card;
  readonly playedAt: number;
}

export interface TrickResult {
  readonly trickNumber: number;
  readonly cards: readonly TrickCard[];
  readonly winnerPlayerId: PlayerId | null;
  readonly winnerTeamId: TeamId | "TIE";
}

export interface RoundState {
  readonly roundNumber: number;
  readonly trickNumber: 1 | 2 | 3;
  readonly tricks: readonly TrickResult[];
  readonly currentTrickCards: readonly TrickCard[];
  readonly roundWinnerTeamId: TeamId | null;
}

export type EnvidoCall = "ENVIDO" | "REAL_ENVIDO" | "FALTA_ENVIDO";

export interface EnvidoState {
  readonly status: "IDLE" | "PENDING_RESPONSE" | "ACCEPTED" | "REJECTED";
  readonly calls: readonly EnvidoCall[];
  readonly callerPlayerId: PlayerId | null;
  readonly callerTeamId: TeamId | null;
  readonly responderTeamId: TeamId | null;
  readonly pointsAtStake: number;
  readonly pointsIfDeclined: number;
  readonly pointsAwardedToTeamId: TeamId | null;
  readonly winnerPlayerId: PlayerId | null;
  readonly declaredValues: Readonly<Record<PlayerId, number>>;
}

export type TrucoCall = "TRUCO" | "RETRUCO" | "VALE_CUATRO";

export interface TrucoState {
  readonly level: "NONE" | "TRUCO" | "RETRUCO" | "VALE_CUATRO";
  readonly status: "IDLE" | "PENDING_RESPONSE" | "ACCEPTED" | "REJECTED";
  readonly calledByPlayerId: PlayerId | null;
  readonly calledByTeamId: TeamId | null;
  readonly awaitingResponseFromTeamId: TeamId | null;
  readonly pointsAtStake: number;
  readonly pointsIfDeclined: number;
}

export type FlorCall = "FLOR" | "CONTRAFLOR" | "CONTRAFLOR_AL_RESTO";
export interface FlorState {
  readonly status: "DECLARING" | "PENDING_RESPONSE" | "RESOLVED" | "NONE";
  readonly stage: FlorCall;
  readonly checkedPlayerIds: readonly PlayerId[];
  readonly declaredPlayerIds: readonly PlayerId[];
  readonly callerPlayerId: PlayerId | null;
  readonly callerTeamId: TeamId | null;
  readonly responderTeamId: TeamId | null;
  readonly pointsAtStake: number;
  readonly pointsAwarded: number;
  readonly winnerPlayerId: PlayerId | null;
  readonly winnerTeamId: TeamId | null;
  readonly declaredValues: Readonly<Record<PlayerId, number>>;
}

export type PendingCall =
  | { readonly type: "FLOR"; readonly call: FlorCall }
  | { readonly type: "ENVIDO"; readonly call: EnvidoCall }
  | { readonly type: "TRUCO"; readonly call: TrucoCall };

export interface PunishmentState {
  readonly targetPlayerId: PlayerId;
  readonly seed?: string;
  readonly animationStage: "AIMING" | "TRIGGER_PULLED" | "FINISHED";
  readonly result: "SAFE" | "ELIMINATED";
}

export interface InternalGameState {
  readonly roomId: string;
  readonly phase: GamePhase;
  readonly config: MatchConfig;
  readonly players: readonly Player[];
  readonly teams: readonly Team[];
  readonly dealerPlayerId: PlayerId;
  readonly manoPlayerId: PlayerId;
  readonly currentTurnPlayerId: PlayerId | null;
  readonly deck: readonly Card[];
  readonly hands: Readonly<Record<PlayerId, readonly Card[]>>;
  readonly currentRound: RoundState;
  readonly flor?: FlorState;
  readonly envido: EnvidoState;
  readonly truco: TrucoState;
  readonly pendingCall: PendingCall | null;
  readonly punishment: PunishmentState | null;
  readonly roundNumber: number;
  readonly winnerTeamId: TeamId | null;
  readonly version: number;
}

export interface AvailableActions {
  readonly canCallFlor?: boolean;
  readonly canPassFlor?: boolean;
  readonly canCallContraflor?: boolean;
  readonly canCallContraflorAlResto?: boolean;
  readonly canPlayCard: boolean;
  readonly playableCardIds: readonly string[];
  readonly canCallEnvido: boolean;
  readonly canCallRealEnvido: boolean;
  readonly canCallFaltaEnvido: boolean;
  readonly canCallTruco: boolean;
  readonly canCallRetruco: boolean;
  readonly canCallValeCuatro: boolean;
  readonly canAcceptCall: boolean;
  readonly canRejectCall: boolean;
  readonly canFold: boolean;
}

export interface PlayerGameView {
  readonly roomId: string;
  readonly phase: GamePhase;
  readonly config: MatchConfig;
  readonly players: readonly PlayerPublicDto[];
  readonly teams: readonly Team[];
  readonly dealerPlayerId: PlayerId;
  readonly manoPlayerId: PlayerId;
  readonly currentTurnPlayerId: PlayerId | null;
  readonly myHand: readonly Card[];
  readonly currentRound: RoundState;
  readonly flor?: FlorState;
  readonly envido: EnvidoState;
  readonly truco: TrucoState;
  readonly pendingCall: PendingCall | null;
  readonly punishment: PunishmentState | null;
  readonly roundNumber: number;
  readonly winnerTeamId: TeamId | null;
  readonly version: number;
  readonly availableActions: AvailableActions;
}
