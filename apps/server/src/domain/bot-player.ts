import {
  BOT_SKILL_PROFILES,
  BotSkillProfile,
  calculateEnvido,
  Card,
  GameDomainEvent,
  getTrucoRank
} from "@liars-truco/shared";
import { DemoBotPolicy } from "./demo-bot-policy.js";
import { GameRoom } from "./game-room.js";

export class BotPlayer {
  public readonly id: string;
  public readonly displayName: string;
  public readonly skillProfile: BotSkillProfile;
  private readonly room: GameRoom;
  private thinkTimer: NodeJS.Timeout | null = null;

  constructor(
    id: string,
    displayName: string,
    room: GameRoom,
    skillProfile: BotSkillProfile = BOT_SKILL_PROFILES[1]
  ) {
    this.id = id;
    this.displayName = displayName;
    this.room = room;
    this.skillProfile = skillProfile;
  }

  public notifyStateChange(onEvents: (events: GameDomainEvent[]) => void): void {
    if (this.room.status !== "PLAYING" || !this.room.engine) return;

    const state = this.room.engine.getState();

    if (this.thinkTimer) {
      clearTimeout(this.thinkTimer);
      this.thinkTimer = null;
    }

    if (state.phase !== "PLAYING_HAND") return;

    const botPlayer = this.room.players.find(p => p.id === this.id);
    if (!botPlayer) return;
    const botTeamId = botPlayer.teamId;
    const isDemo = this.room.roomKind === "DEMO_GUIDED_MATCH";

    // 1. Check if bot needs to respond to a pending call (Envido or Truco)
    if (state.pendingCall !== null) {
      const isAwaitingBot =
        (state.pendingCall.type === "ENVIDO" && state.envido.responderTeamId === botTeamId) ||
        (state.pendingCall.type === "TRUCO" && state.truco.awaitingResponseFromTeamId === botTeamId);

      if (isAwaitingBot) {
        const firstTeamBot = this.room.players.find(
          p => p.teamId === botTeamId && p.socketId.startsWith("socket_bot_")
        );
        if (firstTeamBot && firstTeamBot.id !== this.id) {
          return;
        }
        const delayMs = isDemo ? DemoBotPolicy.thinkDelayMs() : 1000 + Math.random() * 600;
        this.thinkTimer = setTimeout(() => {
          this.decideCallResponse(onEvents);
        }, delayMs);
        return;
      }
    }

    // 2. Check if it is bot turn to play a card
    if (state.currentTurnPlayerId === this.id && state.pendingCall === null) {
      const delayMs = isDemo ? DemoBotPolicy.thinkDelayMs() : 1100 + Math.random() * 700;
      this.thinkTimer = setTimeout(() => {
        this.decidePlayCard(onEvents);
      }, delayMs);
    }
  }

  private decideCallResponse(onEvents: (events: GameDomainEvent[]) => void): void {
    if (!this.room.engine) return;
    const state = this.room.engine.getState();
    if (!state.pendingCall) return;

    const hand = state.hands[this.id] || [];
    const actionId = `bot_act_${this.id}_${Date.now()}`;

    if (this.room.roomKind === "DEMO_GUIDED_MATCH") {
      const commandType = DemoBotPolicy.decideCallResponse(state);
      const { events } = this.room.executeGameCommand({
        type: commandType,
        playerId: this.id,
        actionId
      });
      onEvents(events);
      return;
    }

    if (state.pendingCall.type === "ENVIDO") {
      const envidoScore = calculateEnvido(hand);
      const threshold = this.skillProfile.envidoAcceptThreshold;
      const willAccept =
        envidoScore >= threshold ||
        (envidoScore >= threshold - 3 && Math.random() < 0.4 + this.skillProfile.bluffRate * 0.45);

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
      const willAccept =
        hasStrongCard || Math.random() < 0.4 + this.skillProfile.trucoAggression * 0.4;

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

    if (this.room.roomKind === "DEMO_GUIDED_MATCH") {
      const demoCard = DemoBotPolicy.chooseCardToPlay(hand);
      const { events } = this.room.executeGameCommand({
        type: "PLAY_CARD",
        playerId: this.id,
        cardId: demoCard.id,
        actionId
      });
      onEvents(events);
      return;
    }

    const trickCards = state.currentRound.currentTrickCards;

    // Optional aggressive call before playing:
    // If trick 1 and envido is idle and bot has good envido, call envido!
    if (
      state.currentRound.trickNumber === 1 &&
      state.envido.status === "IDLE" &&
      trickCards.length === 0
    ) {
      const envidoScore = calculateEnvido(hand);
      if (envidoScore >= 28 && Math.random() < 0.4 + this.skillProfile.trucoAggression * 0.45) {
        const { events } = this.room.executeGameCommand({
          type: "CALL_ENVIDO",
          playerId: this.id,
          actionId
        });
        onEvents(events);
        return;
      }
    }

    // Truco call based on hand strength + bot bluff/aggression profile
    const topRank = Math.max(...hand.map(c => getTrucoRank(c)));
    const shouldCallTruco =
      (topRank >= 11 && Math.random() < 0.25 + this.skillProfile.trucoAggression * 0.6) ||
      Math.random() < this.skillProfile.bluffRate * 0.4;
    if (state.truco.level === "NONE" && shouldCallTruco) {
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
