export * from "@liars-truco/game-core";
export * from "./socket-events.js";
export * from "./bot-profiles.js";

export interface RoomSummaryDto {
  readonly roomId: string;
  readonly code: string;
  readonly playerCount: number;
  readonly maxPlayers: number;
  readonly mode: "1V1" | "2V2";
  readonly status: "LOBBY" | "PLAYING" | "FINISHED";
}
