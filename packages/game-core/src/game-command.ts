import { PlayerId } from "./player.js";

export type GameCommand =
  | { readonly type: "CALL_FLOR" | "PASS_FLOR" | "CALL_CONTRAFLOR" | "CALL_CONTRAFLOR_AL_RESTO"; readonly playerId: PlayerId; readonly actionId: string }
  | { readonly type: "PLAY_CARD"; readonly playerId: PlayerId; readonly cardId: string; readonly actionId: string }
  | { readonly type: "CALL_ENVIDO"; readonly playerId: PlayerId; readonly actionId: string }
  | { readonly type: "CALL_REAL_ENVIDO"; readonly playerId: PlayerId; readonly actionId: string }
  | { readonly type: "CALL_FALTA_ENVIDO"; readonly playerId: PlayerId; readonly actionId: string }
  | { readonly type: "CALL_TRUCO"; readonly playerId: PlayerId; readonly actionId: string }
  | { readonly type: "CALL_RETRUCO"; readonly playerId: PlayerId; readonly actionId: string }
  | { readonly type: "CALL_VALE_CUATRO"; readonly playerId: PlayerId; readonly actionId: string }
  | { readonly type: "ACCEPT_CALL"; readonly playerId: PlayerId; readonly actionId: string }
  | { readonly type: "REJECT_CALL"; readonly playerId: PlayerId; readonly actionId: string }
  | { readonly type: "FOLD"; readonly playerId: PlayerId; readonly actionId: string };
