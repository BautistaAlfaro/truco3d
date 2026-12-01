import {
  BOT_SKILL_PROFILES,
  BotSkillProfile,
  calculateEnvido,
  Card,
  GameDomainEvent,
  TeammateSignalEvent,
  getTrucoRank
} from "@liars-truco/shared";
import { chooseCoordinatedCard, signalRank } from "./bot-signals.js";
import { getBotThinkDelay } from "./bot-timing.js";
import { DemoBotPolicy } from "./demo-bot-policy.js";
import { GameRoom } from "./game-room.js";

export class BotPlayer {
  public readonly id: string;
  public readonly displayName: string;
  public readonly skillProfile: BotSkillProfile;
  private readonly room: GameRoom;
  private thinkTimer: NodeJS.Timeout | null = null;
  private lifecycleVersion = 0;
  private scheduledVersion: number | null = null;
  private actionSequence = 0;
  private teammateSignal: { event: TeammateSignalEvent; round: number; generation: number } | null = null;

  constructor(
    id: string,
    displayName: string,
    room: GameRoom,
    skillProfile: BotSkillProfile = BOT_SKILL_PROFILES[1],
    private readonly rng: () => number = Math.random
  ) {
    this.id = id;
    this.displayName = displayName;
    this.room = room;
    this.skillProfile = skillProfile;
  }

  public receiveTeammateSignal(event: TeammateSignalEvent): void {
    const sender = this.room.players.find(player => player.id === event.senderPlayerId && player.connected);
    const self = this.room.players.find(player => player.id === this.id);
    if (!sender || !self || sender.id === self.id || sender.teamId !== self.teamId || this.room.config.mode !== "2V2" || this.room.engine?.getState().phase !== "PLAYING_HAND") return;
    this.teammateSignal = { event, round: this.room.engine.getState().roundNumber, generation: this.room.getRematchVote().matchGeneration };
  }

  public clearTeammateSignal(): void { this.teammateSignal = null; }

  public getTeammateSignalRank(): number | null {
    const memory = this.teammateSignal;
    const state = this.room.engine?.getState();
    const sender = this.room.players.find(player => player.id === memory?.event.senderPlayerId);
    const self = this.room.players.find(player => player.id === this.id);
    if (!memory || !state || state.phase !== "PLAYING_HAND" || memory.round !== state.roundNumber || memory.generation !== this.room.getRematchVote().matchGeneration || !sender?.connected || sender.teamId !== self?.teamId) {
      this.teammateSignal = null;
      return null;
    }
    return signalRank(memory.event.signal);
  }

  public notifyStateChange(onEvents: (events: GameDomainEvent[]) => void): void {
    const state = this.room.engine?.getState();
    if (this.room.status !== "PLAYING" || state?.phase !== "PLAYING_HAND" || !this.hasConnectedHuman()) {
      this.cleanup();
      return;
    }
    if (this.thinkTimer && this.scheduledVersion === state.version) return;
    this.cleanup();
    const isDemo = this.room.roomKind === "DEMO_GUIDED_MATCH";
    const ownHand = state.hands[this.id] || [];
    const topRank = ownHand.length ? Math.max(...ownHand.map(card => getTrucoRank(card))) : 0;
    const obvious = ownHand.length === 1 || topRank >= 12;
    const highTier = this.skillProfile.tier === "TAIMADO" || this.skillProfile.tier === "LEYENDA";
    let bluff: "CALL_RETRUCO" | "CALL_FALTA_ENVIDO" | null = null;
    const actions = this.room.getPlayerView(this.id).availableActions;
    if(actions.canCallFlor || actions.canPassFlor || (state.pendingCall?.type==="FLOR" && actions.canAcceptCall)) {
      const type=actions.canCallFlor?"CALL_FLOR":actions.canPassFlor?"PASS_FLOR":"ACCEPT_CALL";
      this.scheduleDecision(state.version,600,()=>{const {events}=this.room.executeGameCommand({type,playerId:this.id,actionId:`bot_flor_${this.id}_${++this.actionSequence}`});onEvents(events);});
      return;
    }
    const callerId = state.pendingCall?.type === "ENVIDO" ? state.envido.callerPlayerId : state.truco.calledByPlayerId;
    const read = this.room.getBotMemoryAdjustment(this.id, state.pendingCall?.type === "ENVIDO" ? "ENVIDO" : "TRUCO", callerId ?? undefined);
    const bluffRate = Math.max(0, Math.min(1, this.skillProfile.bluffRate + read.counterBluff));
    if (!isDemo && highTier) {
      if (actions.canCallRetruco && topRank < 8 && this.rng() < bluffRate * 0.4) bluff = "CALL_RETRUCO";
      else if (actions.canCallFaltaEnvido && calculateEnvido(ownHand) < this.skillProfile.envidoAcceptThreshold && this.rng() < bluffRate * 0.2) bluff = "CALL_FALTA_ENVIDO";
    }
    if (state.pendingCall) {
      if (!actions.canAcceptCall) return;
      const responder = this.room.botPlayers.find(bot => state.players.find(player => player.id === bot.id)?.teamId === state.players.find(player => player.id === this.id)?.teamId);
      if (responder && responder.id !== this.id) return;
      const delayMs = isDemo ? DemoBotPolicy.thinkDelayMs() : getBotThinkDelay(this.skillProfile.tier, "RESPONSE", bluff !== null, obvious, this.rng);
      this.scheduleDecision(state.version, delayMs, () => {
        if (bluff) {
          const { events } = this.room.executeGameCommand({ type: bluff, playerId: this.id, actionId: `bot_${this.id}_${++this.actionSequence}` });
          onEvents(events);
        } else this.decideCallResponse(onEvents);
      });
      return;
    }

    // 2. Check if it is bot turn to play a card
    if (state.currentTurnPlayerId === this.id && state.pendingCall === null) {
      const delayMs = isDemo ? DemoBotPolicy.thinkDelayMs() : getBotThinkDelay(this.skillProfile.tier, "PLAY", bluff !== null, obvious, this.rng);
      this.scheduleDecision(state.version, delayMs, () => {
        if (bluff) {
          const { events } = this.room.executeGameCommand({ type: bluff, playerId: this.id, actionId: `bot_${this.id}_${++this.actionSequence}` });
          onEvents(events);
        } else this.decidePlayCard(onEvents);
      });
    }
  }

  private hasConnectedHuman(): boolean {
    return this.room.players.some(player => player.connected && !this.room.botPlayers.some(bot => bot.id === player.id));
  }

  private scheduleDecision(version: number, delayMs: number, decide: () => void): void {
    this.scheduledVersion = version;
    const lifecycleVersion = this.lifecycleVersion;
    this.thinkTimer = setTimeout(() => {
      this.thinkTimer = null;
      this.scheduledVersion = null;
      void this.room.enqueueCommand(() => {
        if (this.lifecycleVersion !== lifecycleVersion || this.room.status !== "PLAYING" || this.room.engine?.getState().phase !== "PLAYING_HAND" || this.room.engine.getState().version !== version || !this.hasConnectedHuman()) return;
        decide();
      }).catch(() => {});
    }, delayMs);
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
      const read = this.room.getBotMemoryAdjustment(this.id, "ENVIDO", state.envido.callerPlayerId ?? undefined);
      const threshold = this.skillProfile.envidoAcceptThreshold + read.envidoThreshold;
      const willAccept =
        envidoScore >= threshold ||
        (envidoScore >= threshold - 3 && this.rng() < Math.max(0, Math.min(1, 0.4 + this.skillProfile.bluffRate * 0.45 + read.acceptChance)));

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
      const read = this.room.getBotMemoryAdjustment(this.id, "TRUCO", state.truco.calledByPlayerId ?? undefined);
      const willAccept =
        hasStrongCard || this.rng() < Math.max(0, Math.min(1, 0.4 + this.skillProfile.trucoAggression * 0.4 + read.acceptChance));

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
      this.room.getPlayerView(this.id).availableActions.canCallEnvido &&
      state.currentRound.trickNumber === 1 &&
      state.envido.status === "IDLE" &&
      trickCards.length === 0
    ) {
      const envidoScore = calculateEnvido(hand);
      if (envidoScore >= 28 && this.rng() < 0.4 + this.skillProfile.trucoAggression * 0.45) {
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
    const teammateStrength = this.getTeammateSignalRank();
    const shouldCallTruco =
      (teammateStrength !== null && teammateStrength >= 11 && topRank >= 7 && this.rng() < this.skillProfile.trucoAggression) ||
      (topRank >= 11 && this.rng() < 0.25 + this.skillProfile.trucoAggression * 0.6) ||
      this.rng() < Math.max(0, Math.min(1, this.skillProfile.bluffRate + this.room.getBotMemoryAdjustment(this.id, "TRUCO").counterBluff)) * 0.4;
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

    const self = state.players.find(player => player.id === this.id)!;
    const teammateId = state.players.find(player => player.teamId === self.teamId && player.id !== this.id)?.id ?? null;
    chosenCard = chooseCoordinatedCard(hand, trickCards, teammateStrength, teammateId, self.teamId) ?? chosenCard;
    const { events } = this.room.executeGameCommand({
      type: "PLAY_CARD",
      playerId: this.id,
      cardId: chosenCard.id,
      actionId
    });
    onEvents(events);
  }

  public cleanup(): void {
    this.lifecycleVersion++;
    this.scheduledVersion = null;
    if (this.thinkTimer) {
      clearTimeout(this.thinkTimer);
      this.thinkTimer = null;
    }
  }
}
