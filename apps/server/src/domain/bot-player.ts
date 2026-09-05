import {
  calculateEnvido,
  Card,
  GameDomainEvent,
  getTrucoRank
} from "@liars-truco/shared";
import { GameRoom } from "./game-room.js";

export class BotPlayer {
  public readonly id: string;
  public readonly displayName: string;
  private readonly room: GameRoom;
  private thinkTimer: NodeJS.Timeout | null = null;

  constructor(id: string, displayName: string, room: GameRoom) {
    this.id = id;
    this.displayName = displayName;
    this.room = room;
  }

  public notifyStateChange(onEvents: (events: GameDomainEvent[]) => void): void {
    if (this.room.status !== "PLAYING" || !this.room.engine) return;

    const state = this.room.engine.getState();

    if (this.thinkTimer) {
      clearTimeout(this.thinkTimer);
      this.thinkTimer = null;
    }

    // Auto-advance if round has ended
    if (state.phase === "ROUND_END" && state.winnerTeamId === null) {
      this.thinkTimer = setTimeout(() => {
        if (this.room.engine && this.room.engine.getState().phase === "ROUND_END") {
          const { events } = this.room.engine.startNewRound();
          onEvents(events);
        }
      }, 4500);
      return;
    }

    if (state.phase !== "PLAYING_HAND") return;

    const botPlayer = this.room.players.find(p => p.id === this.id);
    if (!botPlayer) return;
    const botTeamId = botPlayer.teamId;

    // 1. Check if bot needs to respond to a pending call (Envido or Truco)
    if (state.pendingCall !== null) {
      const isAwaitingBot =
        (state.pendingCall.type === "ENVIDO" && state.envido.responderTeamId === botTeamId) ||
        (state.pendingCall.type === "TRUCO" && state.truco.awaitingResponseFromTeamId === botTeamId);

      if (isAwaitingBot) {
        this.thinkTimer = setTimeout(() => {
          this.decideCallResponse(onEvents);
        }, 1000 + Math.random() * 600);
        return;
      }
    }

    // 2. Check if it is bot turn to play a card
    if (state.currentTurnPlayerId === this.id && state.pendingCall === null) {
      this.thinkTimer = setTimeout(() => {
        this.decidePlayCard(onEvents);
      }, 1100 + Math.random() * 700);
    }
  }

  private decideCallResponse(onEvents: (events: GameDomainEvent[]) => void): void {
    if (!this.room.engine) return;
    const state = this.room.engine.getState();
    if (!state.pendingCall) return;

    const hand = state.hands[this.id] || [];
    const actionId = `bot_act_${Date.now()}`;

    if (state.pendingCall.type === "ENVIDO") {
      const envidoScore = calculateEnvido(hand);
      // AI Envido threshold
      const willAccept = envidoScore >= 26 || (envidoScore >= 23 && Math.random() < 0.5);

      const commandType = willAccept ? "ACCEPT_CALL" : "REJECT_CALL";
      const { events } = this.room.executeGameCommand({
        type: commandType,
        playerId: this.id,
        actionId
      });
      onEvents(events);
      return;
    }

    if (state.pendingCall.type === "TRUCO") {
      const ranks = hand.map(c => getTrucoRank(c)).sort((a, b) => b - a);
      const hasStrongCard = ranks.some(r => r >= 8); // 2s or higher
      const willAccept = hasStrongCard || Math.random() < 0.65;

      const commandType = willAccept ? "ACCEPT_CALL" : "REJECT_CALL";
      const { events } = this.room.executeGameCommand({
        type: commandType,
        playerId: this.id,
        actionId
      });
      onEvents(events);
    }
  }

  private decidePlayCard(onEvents: (events: GameDomainEvent[]) => void): void {
    if (!this.room.engine) return;
    const state = this.room.engine.getState();
    if (state.currentTurnPlayerId !== this.id || state.pendingCall !== null) return;

    const hand = state.hands[this.id] || [];
    if (hand.length === 0) return;

    const actionId = `bot_act_${Date.now()}`;
    const trickCards = state.currentRound.currentTrickCards;

    // Optional aggressive call before playing:
    // If trick 1 and envido is idle and bot has good envido, call envido!
    if (
      state.currentRound.trickNumber === 1 &&
      state.envido.status === "IDLE" &&
      trickCards.length === 0
    ) {
      const envidoScore = calculateEnvido(hand);
      if (envidoScore >= 29 && Math.random() < 0.7) {
        const { events } = this.room.executeGameCommand({
          type: "CALL_ENVIDO",
          playerId: this.id,
          actionId
        });
        onEvents(events);
        return;
      }
    }

    // Optional Truco call if holding a monster card
    const topRank = Math.max(...hand.map(c => getTrucoRank(c)));
    if (state.truco.level === "NONE" && topRank >= 11 && Math.random() < 0.35) {
      const { events } = this.room.executeGameCommand({
        type: "CALL_TRUCO",
        playerId: this.id,
        actionId
      });
      onEvents(events);
      return;
    }

    // Card Selection Heuristic:
    let chosenCard: Card;

    if (trickCards.length === 0) {
      // Bot plays first in trick: play lowest or middle card
      const sorted = [...hand].sort((a, b) => getTrucoRank(a) - getTrucoRank(b));
      chosenCard = sorted.length > 1 ? sorted[1] : sorted[0];
    } else {
      // Bot plays second in trick: response
      const opponentCard = trickCards[0].card;
      const opponentRank = getTrucoRank(opponentCard);

      // Find lowest card that beats opponent
      const winningCards = hand
        .filter(c => getTrucoRank(c) > opponentRank)
        .sort((a, b) => getTrucoRank(a) - getTrucoRank(b));

      if (winningCards.length > 0) {
        chosenCard = winningCards[0];
      } else {
        // Can we tie?
        const tyingCards = hand.filter(c => getTrucoRank(c) === opponentRank);
        if (tyingCards.length > 0 && state.currentRound.trickNumber === 1) {
          chosenCard = tyingCards[0];
        } else {
          // Cannot win or tie: throw lowest card away
          const sorted = [...hand].sort((a, b) => getTrucoRank(a) - getTrucoRank(b));
          chosenCard = sorted[0];
        }
      }
    }

    const { events } = this.room.executeGameCommand({
      type: "PLAY_CARD",
      playerId: this.id,
      cardId: chosenCard.id,
      actionId
    });
    onEvents(events);
  }

  public cleanup(): void {
    if (this.thinkTimer) {
      clearTimeout(this.thinkTimer);
      this.thinkTimer = null;
    }
  }
}
