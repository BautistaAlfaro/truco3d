import { PlayerId } from "./player.js";

export type TeamId = string;

export interface Team {
  readonly id: TeamId;
  readonly name: string;
  readonly playerIds: readonly PlayerId[];
  readonly score: number;
}
