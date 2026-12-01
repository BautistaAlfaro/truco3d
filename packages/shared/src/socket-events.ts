import { z } from "zod";
import { GameErrorCode } from "@liars-truco/game-core";

export enum SignalType {
  WINK = "WINK",
  MOUTH_LEFT = "MOUTH_LEFT",
  MOUTH_RIGHT = "MOUTH_RIGHT",
  EYEBROWS = "EYEBROWS",
  KISS = "KISS"
}

export const JoinRoomPayloadSchema = z.object({
  roomId: z.string().trim().min(1).max(32),
  displayName: z.string().trim().min(1).max(24),
  sessionToken: z.string().uuid().optional()
});
export type JoinRoomPayload = z.infer<typeof JoinRoomPayloadSchema>;

export const CreateRoomPayloadSchema = z.object({
  withFlor: z.boolean().optional(),
  displayName: z.string().trim().min(1).max(24),
  targetScore: z.union([z.literal(15), z.literal(30)]).default(15),
  mode: z.union([z.literal("1V1"), z.literal("2V2")]).default("1V1"),
  botTier: z.enum(["RANDOM", "NOVATO", "ASTUTO", "TAIMADO", "LEYENDA"]).optional(),
  turnTimeoutMs: z.number().int().min(0).max(120000).optional()
});
export type CreateRoomPayload = z.infer<typeof CreateRoomPayloadSchema>;

export const SetReadyPayloadSchema = z.object({
  ready: z.boolean()
});
export type SetReadyPayload = z.infer<typeof SetReadyPayloadSchema>;

export const PlayCardPayloadSchema = z.object({
  // All 40 canonical IDs use <value>_<suit> (e.g. 7_espada).
  cardId: z.string().regex(/^(?:[1-7]|1[0-2])_(?:espada|basto|oro|copa)$/),
  actionId: z.string().min(1).max(64)
});
export type PlayCardPayload = z.infer<typeof PlayCardPayloadSchema>;

export const BaseActionPayloadSchema = z.object({
  actionId: z.string().min(1).max(64)
});
export type BaseActionPayload = z.infer<typeof BaseActionPayloadSchema>;

export const SendSignalPayloadSchema = z.object({
  signal: z.nativeEnum(SignalType)
});
export type SendSignalPayload = z.infer<typeof SendSignalPayloadSchema>;

export type GameActionResponse =
  | {
      readonly success: true;
      readonly actionId: string;
    }
  | {
      readonly success: false;
      readonly code: GameErrorCode;
      readonly message: string;
      readonly actionId?: string;
    };

export const SignalGestureEventSchema = z.object({
  eventId: z.string().uuid(), roomId: z.string().min(1).max(64),
  matchGeneration: z.number().int().nonnegative(), roundNumber: z.number().int().positive(),
  actorPlayerId: z.string().min(1).max(64), gesture: z.nativeEnum(SignalType),
  issuedAt: z.number().finite(), durationMs: z.literal(1800)
}).strict();
export type SignalGestureEvent = z.infer<typeof SignalGestureEventSchema>;

export interface TeammateSignalEvent {
  readonly senderPlayerId: string;
  readonly senderDisplayName: string;
  readonly signal: SignalType;
  readonly timestamp: number;
}

export const PlayerLookPayloadSchema = z.object({
  row: z.union([z.literal(0), z.literal(1), z.literal(2)]),
  col: z.union([z.literal(0), z.literal(1), z.literal(2)])
});
export type PlayerLookPayload = z.infer<typeof PlayerLookPayloadSchema>;

export interface PlayerLookEvent {
  readonly playerId: string;
  readonly row: number;
  readonly col: number;
}

export const SendChatPayloadSchema = z.object({
  text: z.string().trim().min(1).max(250)
});
export type SendChatPayload = z.infer<typeof SendChatPayloadSchema>;

export interface ChatMessageEvent {
  readonly id: string;
  readonly senderId: string;
  readonly senderDisplayName: string;
  readonly text: string;
  readonly timestamp: number;
  readonly isSystem: boolean;
}

export enum PublicEmoteType {
  LAUGH = "LAUGH",
  TABLE_SLAM = "TABLE_SLAM",
  IRONIC_APPLAUSE = "IRONIC_APPLAUSE",
  RAISE_GLASS = "RAISE_GLASS",
  TIP_HAT = "TIP_HAT",
  POINT_RIVAL = "POINT_RIVAL"
}

export const SendEmotePayloadSchema = z.object({
  emote: z.nativeEnum(PublicEmoteType)
});
export type SendEmotePayload = z.infer<typeof SendEmotePayloadSchema>;

export interface PublicEmoteEvent {
  readonly id: string;
  readonly senderPlayerId: string;
  readonly senderDisplayName: string;
  readonly seat: number;
  readonly emote: PublicEmoteType;
  readonly timestamp: number;
}

export type RoomKind = "STANDARD" | "DEMO_GUIDED_MATCH";

export const CreateDemoRoomPayloadSchema = z.object({
  displayName: z.string().min(1).max(24).default("Parroquiano")
});
export type CreateDemoRoomPayload = z.infer<typeof CreateDemoRoomPayloadSchema>;

export const MatchSearchIdSchema = z.string().min(8).max(80).regex(/^[A-Za-z0-9_-]+$/);
export const CancelMatchSearchPayloadSchema = z.object({ searchId: MatchSearchIdSchema });

export const QuickMatchPayloadSchema = z.object({
  searchId: MatchSearchIdSchema.optional(),
  sessionToken: z.string().uuid().optional(),
  displayName: z.string().trim().min(1).max(24),
  targetScore: z.union([z.literal(15), z.literal(30)]).default(15),
  mode: z.union([z.literal("1V1"), z.literal("2V2")]).default("1V1")
});
export type QuickMatchPayload = z.infer<typeof QuickMatchPayloadSchema>;

export interface PublicRoomSummary {
  readonly withFlor?: boolean;
  readonly status: "WAITING" | "IN_GAME";
  readonly roomId: string;
  readonly code: string;
  readonly mode: "1V1" | "2V2";
  readonly targetScore: 15 | 30;
  readonly playerCount: number;
  readonly maxPlayers: number;
  readonly hostDisplayName: string;
  readonly createdAt: number;
}

export interface InvitedSpectatorSeat { readonly hostPlayerId: string; readonly hostSeat: number; readonly slot: 0 | 1 | 2; }
export const CreateSpectatorInvitePayloadSchema = z.object({ actionId: z.string().min(1).max(64), matchGeneration: z.number().int().nonnegative().safe() });
export const JoinAsSpectatorPayloadSchema = z.object({
  invitationToken: z.string().uuid().optional(),
  spectatorSessionToken: z.string().uuid().optional(),
  roomId: z.string().trim().min(1).max(32),
  displayName: z.string().trim().min(1).max(24).default("Espectador")
});
export type JoinAsSpectatorPayload = z.infer<typeof JoinAsSpectatorPayloadSchema>;

export const CreateTournamentPayloadSchema = z.object({
  name: z.string().trim().min(2).max(40),
  maxPlayers: z.union([z.literal(4), z.literal(8)]).default(4),
  targetScore: z.union([z.literal(15), z.literal(30)]).default(15),
  organizerName: z.string().trim().min(1).max(24)
});
export type CreateTournamentPayload = z.infer<typeof CreateTournamentPayloadSchema>;

export const JoinTournamentPayloadSchema = z.object({
  tournamentId: z.string().trim().min(1).max(48),
  displayName: z.string().trim().min(1).max(24)
});
export type JoinTournamentPayload = z.infer<typeof JoinTournamentPayloadSchema>;

export const ReportTournamentMatchPayloadSchema = z.object({
  tournamentId: z.string().trim().min(1).max(48),
  matchId: z.string().trim().min(1).max(64),
  winnerId: z.string().trim().min(1).max(64)
});
export type ReportTournamentMatchPayload = z.infer<typeof ReportTournamentMatchPayloadSchema>;




export const RematchVotePayloadSchema = BaseActionPayloadSchema.extend({
  matchGeneration: z.number().int().nonnegative().safe()
});
export type RematchVotePayload = z.infer<typeof RematchVotePayloadSchema>;

export interface RematchVoteSnapshot {
  readonly matchGeneration: number;
  readonly roomId: string;
  readonly eligiblePlayerIds: readonly string[];
  readonly readyPlayerIds: readonly string[];
}

export interface RematchVoteResponse {
  readonly success: boolean;
  readonly started?: boolean;
  readonly replayed?: boolean;
  readonly snapshot?: RematchVoteSnapshot;
  readonly message?: string;
}

export interface SpectatorRosterSnapshot {
  readonly roomId: string;
  readonly spectators: readonly { readonly id: string; readonly displayName: string }[];
}

export const LeaveRoomPayloadSchema = BaseActionPayloadSchema.extend({
  roomId: z.string().min(1).max(64),
  matchGeneration: z.number().int().nonnegative().safe().optional()
});
export interface LeaveRoomResponse {
  readonly success: boolean;
  readonly abandonmentRegistered?: boolean;
  readonly message?: string;
}

// ---------------------------------------------------------------------------
// LT-172 — Authoritative Gran Salón Live Feed & Bar Social Chat
// ---------------------------------------------------------------------------

export const HallSeatSummarySchema = z.object({
  seat: z.number().int().min(0).max(3),
  displayName: z.string().min(1).max(24),
  teamId: z.string().min(1).max(16),
  characterId: z.string().min(1).max(32),
  isBot: z.boolean(),
  connected: z.boolean()
}).strict();
export type HallSeatSummary = z.infer<typeof HallSeatSummarySchema>;

export const HallTableSnapshotSchema = z.object({
  roomId: z.string().min(1).max(64),
  code: z.string().min(1).max(12),
  status: z.enum(["WAITING", "IN_GAME"]),
  mode: z.enum(["1V1", "2V2"]),
  targetScore: z.union([z.literal(15), z.literal(30)]),
  withFlor: z.boolean().optional(),
  isVip: z.boolean().optional(),
  playerCount: z.number().int().nonnegative(),
  maxPlayers: z.number().int().positive(),
  spectatorCount: z.number().int().nonnegative(),
  scores: z.object({
    team_a: z.number().int().nonnegative(),
    team_b: z.number().int().nonnegative()
  }).strict(),
  phase: z.string().min(1).max(40),
  roundNumber: z.number().int().nonnegative(),
  seats: z.array(HallSeatSummarySchema).max(4),
  createdAt: z.number().finite()
}).strict();
export type HallTableSnapshot = z.infer<typeof HallTableSnapshotSchema>;

export const LobbyHallSnapshotSchema = z.object({
  generatedAt: z.number().finite(),
  totalActiveTables: z.number().int().nonnegative(),
  totalOnlinePlayers: z.number().int().nonnegative(),
  tables: z.array(HallTableSnapshotSchema).max(20)
}).strict();
export type LobbyHallSnapshot = z.infer<typeof LobbyHallSnapshotSchema>;

export type TableActivityPulseType =
  | "CARD_PLAYED"
  | "TRUCO_CALLED"
  | "ENVIDO_CALLED"
  | "FLOR_CALLED"
  | "ROULETTE_TRIGGERED"
  | "ROUND_WON"
  | "MATCH_WON";

export const TableActivityPulseSchema = z.object({
  pulseId: z.string().min(1).max(64),
  roomId: z.string().min(1).max(64),
  code: z.string().min(1).max(12),
  type: z.enum([
    "CARD_PLAYED",
    "TRUCO_CALLED",
    "ENVIDO_CALLED",
    "FLOR_CALLED",
    "ROULETTE_TRIGGERED",
    "ROUND_WON",
    "MATCH_WON"
  ]),
  actorSeat: z.number().int().min(0).max(3).optional(),
  actorName: z.string().min(1).max(24).optional(),
  label: z.string().min(1).max(80),
  timestamp: z.number().finite()
}).strict();
export type TableActivityPulse = z.infer<typeof TableActivityPulseSchema>;

export const SubscribeHallPayloadSchema = z.object({
  subscribe: z.boolean()
}).strict();
export type SubscribeHallPayload = z.infer<typeof SubscribeHallPayloadSchema>;

export const HallChatPayloadSchema = z.object({
  text: z.string().trim().min(1).max(200),
  displayName: z.string().trim().min(1).max(24).optional(),
  barSeatIndex: z.number().int().min(0).max(9).optional()
}).strict();
export type HallChatPayload = z.infer<typeof HallChatPayloadSchema>;

export interface HallChatMessageEvent {
  readonly id: string;
  readonly senderName: string;
  readonly text: string;
  readonly barSeatIndex?: number;
  readonly timestamp: number;
}
