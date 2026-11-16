import { Card, PublicEmoteEvent, SignalType } from "@liars-truco/shared";

export type TrucoCallLevel = "truco" | "retruco" | "vale_cuatro";
export type EnvidoCallType = "envido" | "real_envido" | "falta_envido";

export interface PresentationEventMap {
  ROUND_STARTED: {
    roundNumber: number;
    dealerPlayerId: string;
    manoPlayerId: string;
  };
  CARD_DEALT: {
    roundNumber: number;
  };
  TURN_CHANGED: {
    previousTurnPlayerId: string | null;
    currentTurnPlayerId: string;
    isLocalTurn: boolean;
  };
  CARD_PLAYED: {
    playerId: string;
    card: Card;
    trickNumber: number;
    isLocalPlayer: boolean;
  };
  TRICK_RESOLVED: {
    trickNumber: number;
    winnerPlayerId: string | null;
    winnerTeamId: string | null;
    isTie: boolean;
  };
  TRUCO_CALLED: {
    callerPlayerId: string;
    level: TrucoCallLevel;
    isLocalPlayer: boolean;
  };
  ENVIDO_CALLED: {
    callerPlayerId: string;
    callType: EnvidoCallType;
    isLocalPlayer: boolean;
  };
  CALL_RESPONSE: {
    responderPlayerId: string;
    accepted: boolean;
    callCategory: "truco" | "envido";
  };
  SIGNAL_SENT: {
    senderPlayerId: string;
    signal: SignalType;
  };
  ROUND_OUTCOME: {
    winnerTeamId: string;
    pointsAwarded: number;
  };
  MATCH_OUTCOME: {
    winnerTeamId: string;
    scoreTeamA: number;
    scoreTeamB: number;
  };
  PUNISHMENT_TRIGGERED: {
    targetPlayerId: string;
    stage: string;
    result?: string;
  };
  PUBLIC_EMOTE: PublicEmoteEvent;
}

type Handler<T> = (data: T) => void;

class PresentationEventBus {
  private listeners: Map<keyof PresentationEventMap, Set<Handler<any>>> = new Map();

  public on<K extends keyof PresentationEventMap>(
    event: K,
    handler: Handler<PresentationEventMap[K]>
  ): () => void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    const set = this.listeners.get(event)!;
    set.add(handler);

    return () => {
      set.delete(handler);
    };
  }

  public emit<K extends keyof PresentationEventMap>(
    event: K,
    data: PresentationEventMap[K]
  ): void {
    const set = this.listeners.get(event);
    if (set) {
      set.forEach((handler) => {
        try {
          handler(data);
        } catch (err) {
          console.error(`[PresentationBus] Error in handler for event "${event}":`, err);
        }
      });
    }
  }

  public clear(): void {
    this.listeners.clear();
  }
}

export const presentationBus = new PresentationEventBus();
