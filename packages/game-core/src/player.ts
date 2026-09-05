export type PlayerId = string;

export interface Player {
  readonly id: PlayerId;
  readonly displayName: string;
  readonly teamId: string;
  readonly seat: number;
  readonly connected: boolean;
  readonly ready: boolean;
}

export interface PlayerPublicDto {
  readonly id: PlayerId;
  readonly displayName: string;
  readonly teamId: string;
  readonly seat: number;
  readonly connected: boolean;
  readonly ready: boolean;
  readonly cardCount: number;
}
