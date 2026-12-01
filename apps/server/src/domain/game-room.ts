import { randomUUID } from "node:crypto";
import { SpectatorSeats } from "./spectator-seats.js";
import {
  BotSkillProfile,
  SignalGestureEvent,
  buildSpectatorView,
  Card,
  GameCommand,
  GameDomainEvent,
  GameError,
  GameErrorCode,
  MatchConfig,
  Player,
  PlayerGameView,
  PlayerId,
  RoomKind,
  RematchVoteSnapshot,
  RematchVotePayload,
  Team,
  TeamId,
  TrucoEngine
} from "@liars-truco/shared";
import {
  PublicEmoteEvent,
  PublicEmoteType,
  SignalAccusationEvent,
  SignalType,
  TeammateSignalEvent
} from "@liars-truco/shared";
import { signalForHand } from "./bot-signals.js";
import { BluffMemory, memoryAdjustments } from "./bluff-memory.js";
import { BotPlayer } from "./bot-player.js";

export interface ConnectedPlayer {
  readonly id: PlayerId;
  readonly displayName: string;
  readonly teamId: string;
  readonly seat: number;
  connected: boolean;
  ready: boolean;
  socketId: string;
  sessionToken: string;
  userId?: string;
}

export interface ConnectedSpectator {
  readonly id: string;
  readonly displayName: string;
  readonly socketId: string;
}

type BotSignalDelivery = { teammateSocketId: string; event: TeammateSignalEvent };

export class GameRoom {
  private isDisposed = false;
  public readonly roomId: string;
  public readonly code: string;
  public readonly createdAt: number;
  public readonly config: MatchConfig;
  public readonly roomKind: RoomKind;
  public readonly turnTimeoutMs: number;

  public status: "LOBBY" | "PLAYING" | "FINISHED";
  public players: ConnectedPlayer[] = [];
  public spectators: ConnectedSpectator[] = [];
  public readonly invitedSpectatorSeats = new SpectatorSeats();
  public teams: Team[] = [];
  public engine: TrucoEngine | null = null;
  public botPlayers: BotPlayer[] = [];

  public get botPlayer(): BotPlayer | null {
    return this.botPlayers[0] || null;
  }

  private readonly abandonments = new Map<string, { playerId: PlayerId; matchGeneration: number; roundNumber: number; timestamp: number }>();
  private readonly bluffMemory = new BluffMemory();
  private matchGeneration = 0;
  private readonly rematchResults = new Map<string, { generation: number; result: { started: boolean; snapshot: RematchVoteSnapshot; events: GameDomainEvent[]; replayed: boolean } }>();
  private readonly rematchVotes = new Set<PlayerId>();
  private openingDealerIndex = 0;

  private commandQueue: Promise<unknown> = Promise.resolve();
  private readonly processedActionIds: Set<string> = new Set();
  private botSignalRound = "";
  private botSignalLifecycle = 0;
  private readonly botSignalPlans = new Map<PlayerId, SignalType | null>();
  private readonly botSignalRetryTimers = new Map<PlayerId, NodeJS.Timeout>();
  private readonly botSignals = new Map<PlayerId, TeammateSignalEvent>();
  private readonly botSignalRecipients = new Map<PlayerId, string>();
  private readonly pendingSignalGestures = new Map<PlayerId,SignalGestureEvent>();
  private readonly recentSignalWindows = new Map<PlayerId, { signal: SignalType; expiresAt: number; accused: boolean }>();
  private readonly accuseCooldowns = new Map<PlayerId, number>();
  private readonly signalTimestamps: Map<PlayerId, number> = new Map();
  private readonly emoteTimestamps: Map<PlayerId, number> = new Map();
  private roundAdvanceTimer: NodeJS.Timeout | null = null;
  private turnTimer: NodeJS.Timeout | null = null;
  private static readonly SIGNAL_COOLDOWN_MS = 3000;
  private static readonly ACCUSE_WINDOW_MS = 2200;
  private static readonly ACCUSE_COOLDOWN_MS = 6000;
  private static readonly EMOTE_COOLDOWN_MS = 2500;

  constructor(
    roomId: string,
    code: string,
    config: MatchConfig,
    roomKind: RoomKind = "STANDARD",
    turnTimeoutMs: number = 0
  ) {
    this.roomId = roomId;
    this.code = code;
    this.config = config;
    this.roomKind = roomKind;
    this.turnTimeoutMs = turnTimeoutMs;
    this.createdAt = Date.now();
    this.status = "LOBBY";

    this.teams = [
      { id: "team_a", name: "Nosotros", playerIds: [], score: 0 },
      { id: "team_b", name: "Ellos", playerIds: [], score: 0 }
    ];
  }

  public getMaxPlayers(): number {
    return this.config.mode === "1V1" ? 2 : 4;
  }

  public enqueueCommand<T>(fn: () => Promise<T> | T): Promise<T> {
    const next = this.commandQueue.then(fn, fn);
    this.commandQueue = next.then(() => {}, () => {});
    return next;
  }

  public checkAndRegisterActionId(actionId: string): void {
    if (this.processedActionIds.has(actionId)) {
      throw new GameError(
        GameErrorCode.ACTION_ALREADY_PROCESSED,
        `Action ${actionId} was already processed`
      );
    }
    this.processedActionIds.add(actionId);
    if (this.processedActionIds.size > 500) {
      const first = this.processedActionIds.values().next().value;
      if (first) this.processedActionIds.delete(first);
    }
  }

  public addPlayer(
    id: PlayerId,
    displayName: string,
    socketId: string,
    sessionToken: string,
    userId?: string
  ): ConnectedPlayer {
    if (this.status !== "LOBBY") {
      throw new GameError(GameErrorCode.INVALID_GAME_PHASE, "Game already in progress");
    }

    if (this.players.length >= this.getMaxPlayers()) {
      throw new GameError(GameErrorCode.ROOM_FULL, "Room is full");
    }

    const seat = this.players.length;
    // Alternating seats: 0 -> Team A, 1 -> Team B, 2 -> Team A, 3 -> Team B
    const teamId: TeamId = seat % 2 === 0 ? "team_a" : "team_b";

    const newPlayer: ConnectedPlayer = {
      id,
      displayName,
      teamId,
      seat,
      connected: true,
      ready: false,
      socketId,
      sessionToken,
      ...(userId ? { userId } : {})
    };

    this.rematchVotes.clear();
    this.players.push(newPlayer);
    this.teams = this.teams.map(t => {
      if (t.id === teamId) {
        return { ...t, playerIds: [...t.playerIds, id] };
      }
      return t;
    });

    return newPlayer;
  }

  public addBotPlayer(
    customId?: string,
    displayName?: string,
    skillProfile?: BotSkillProfile
  ): ConnectedPlayer {
    const botId = customId || `bot_${this.players.length}`;
    const name = displayName || `Gaucho Bot ${this.players.length} 🤖`;
    const bot = this.addPlayer(botId, name, `socket_${botId}`, `session_${botId}`);
    bot.ready = true;
    const botInstance = new BotPlayer(botId, name, this, skillProfile);
    this.botPlayers.push(botInstance);
    return bot;
  }

  public reconnectPlayer(sessionToken: string, newSocketId: string): ConnectedPlayer {
    const player = this.players.find(p => p.sessionToken === sessionToken);
    if (!player || player.id.startsWith("bot_")) {
      // Bot tokens are internal implementation details, never valid credentials.
      throw new GameError(GameErrorCode.PLAYER_NOT_FOUND, "Player session not found");
    }

    player.connected = true;
    player.socketId = newSocketId;
    return player;
  }

  public disconnectPlayer(socketId: string): ConnectedPlayer | null {
    const player = this.players.find(p => p.socketId === socketId);
    if (player) {
      player.connected = false;
      this.rematchVotes.clear();
      if (!this.players.some(candidate => candidate.connected && !this.botPlayers.some(bot => bot.id === candidate.id))) {
        this.botPlayers.forEach(bot => bot.cleanup());
        this.clearBotSignalRetries();
      }
      return player;
    }
    return null;
  }

  public setPlayerReady(playerId: PlayerId, ready: boolean): boolean {
    const player = this.players.find(p => p.id === playerId);
    if (!player) {
      throw new GameError(GameErrorCode.PLAYER_NOT_FOUND, "Player not found");
    }
    player.ready = ready;

    const allReady =
      this.players.length === this.getMaxPlayers() &&
      this.players.every(p => p.ready);

    return allReady;
  }

  public startGame(options?: {
    seededHands?: Record<PlayerId, Card[]>;
  }): { events: GameDomainEvent[] } {
    if (this.status !== "LOBBY") {
      throw new GameError(GameErrorCode.INVALID_GAME_PHASE, "Game already started");
    }

    this.status = "PLAYING";
    this.engine = TrucoEngine.createMatch(
      this.roomId,
      this.players,
      this.teams,
      this.config
    );

    const { events } = this.engine.startNewRound(options);
    return { events };
  }

  public handleSignal(
    senderPlayerId: PlayerId,
    signal: SignalType,
    options?: { isBluff?: boolean; fastPublic?: boolean }
  ): { teammateSocketId: string | null; event: TeammateSignalEvent | null } {
    if (this.isDisposed || this.status !== "PLAYING" || this.engine?.getState().phase !== "PLAYING_HAND") {
      throw new GameError(GameErrorCode.INVALID_GAME_PHASE, "Match is not in active play");
    }

    if (this.config.mode !== "2V2") {
      throw new GameError(GameErrorCode.INVALID_SIGNAL, "Signals are only available in 2V2 matches");
    }

    const sender = this.players.find(p => p.id === senderPlayerId);
    if (!sender?.connected) {
      throw new GameError(GameErrorCode.PLAYER_NOT_FOUND, "Sender not found");
    }

    // Rate limiting cooldown
    const now = Date.now();
    const lastSignal = this.signalTimestamps.get(senderPlayerId) || 0;
    if (now - lastSignal < GameRoom.SIGNAL_COOLDOWN_MS) {
      throw new GameError(GameErrorCode.INVALID_SIGNAL, "Signal cooldown is active. Wait a few seconds.");
    }
    // Record the cooldown only once the signal can actually be delivered.
    // A disconnected teammate must not consume the sender's 3-second window.

    // Find teammate (same team, different id)
    const teammate = this.players.find(
      p => p.teamId === sender.teamId && p.id !== sender.id && p.connected
    );
    if (!teammate) {
      throw new GameError(GameErrorCode.INVALID_SIGNAL, "No active teammate connected to receive signal");
    }
    this.signalTimestamps.set(senderPlayerId, now);
    const isBluff = Boolean(options?.isBluff);
    const durationMs = options?.fastPublic ? 450 : 1800;

    let teammateEvent: TeammateSignalEvent | null = null;
    if (!isBluff) {
      teammateEvent = { senderPlayerId: sender.id, senderDisplayName: sender.displayName, signal, timestamp: now };
      this.botPlayers.find(bot => bot.id === teammate.id)?.receiveTeammateSignal(teammateEvent);
    }

    const state = this.engine!.getState();
    this.pendingSignalGestures.set(sender.id, {
      eventId: randomUUID(),
      roomId: this.roomId,
      matchGeneration: this.matchGeneration,
      roundNumber: state.roundNumber,
      actorPlayerId: sender.id,
      gesture: signal,
      issuedAt: now,
      durationMs
    });
    this.recentSignalWindows.set(sender.id, {
      signal,
      expiresAt: now + GameRoom.ACCUSE_WINDOW_MS,
      accused: false
    });
    return { teammateSocketId: isBluff ? null : teammate.socketId, event: teammateEvent };
  }

  public handleSignalAccusation(
    accuserPlayerId: PlayerId,
    suspectPlayerId: PlayerId,
    now = Date.now()
  ): SignalAccusationEvent {
    if (this.isDisposed || this.status !== "PLAYING" || this.engine?.getState().phase !== "PLAYING_HAND") {
      throw new GameError(GameErrorCode.INVALID_GAME_PHASE, "Solo podés acusar señas durante una mano activa.");
    }
    if (this.config.mode !== "2V2") {
      throw new GameError(GameErrorCode.INVALID_SIGNAL, "Las señas solo existen en modo 2v2.");
    }
    const accuser = this.players.find((p) => p.id === accuserPlayerId && p.connected);
    const suspect = this.players.find((p) => p.id === suspectPlayerId);
    if (!accuser || !suspect) {
      throw new GameError(GameErrorCode.PLAYER_NOT_FOUND, "Jugador no encontrado en la mesa.");
    }
    if (accuser.teamId === suspect.teamId) {
      throw new GameError(GameErrorCode.INVALID_SIGNAL, "No podés acusar a tu propio compañero.");
    }
    const lastAccuse = this.accuseCooldowns.get(accuserPlayerId) ?? 0;
    if (now - lastAccuse < GameRoom.ACCUSE_COOLDOWN_MS) {
      throw new GameError(GameErrorCode.INVALID_SIGNAL, "Esperá unos segundos antes de acusar otra seña.");
    }
    this.accuseCooldowns.set(accuserPlayerId, now);

    const win = this.recentSignalWindows.get(suspectPlayerId);
    const caught = Boolean(win && !win.accused && now <= win.expiresAt);
    if (caught && win) {
      win.accused = true;
    }

    return {
      id: randomUUID(),
      accuserPlayerId: accuser.id,
      accuserName: accuser.displayName,
      suspectPlayerId: suspect.id,
      suspectName: suspect.displayName,
      caught,
      ...(caught && win ? { signalType: win.signal } : {}),
      timestamp: now
    };
  }

  public drainSignalGestures(): SignalGestureEvent[] {
    const state=this.engine?.getState();const gestures=[...this.pendingSignalGestures.values()];this.pendingSignalGestures.clear();
    if(this.isDisposed || this.status!=="PLAYING" || state?.phase!=="PLAYING_HAND")return [];
    return gestures.filter(event=>event.matchGeneration===this.matchGeneration && event.roundNumber===state.roundNumber && Date.now()-event.issuedAt<event.durationMs);
  }

  public collectBotSignals(onDeferredDelivery?: (delivery: BotSignalDelivery) => void): BotSignalDelivery[] {
    const state = this.engine?.getState();
    if (this.config.mode !== "2V2" || this.roomKind !== "STANDARD" || this.status !== "PLAYING" || state?.phase !== "PLAYING_HAND") {
      this.clearBotSignalRetries();
      return [];
    }
    const round = `${this.matchGeneration}:${state.roundNumber}`;
    if (round !== this.botSignalRound) {
      this.clearBotSignalRetries();
      this.botSignalPlans.clear(); this.botSignals.clear(); this.botSignalRecipients.clear(); this.botSignalRound = round;
      for (const bot of this.botPlayers) this.botSignalPlans.set(bot.id, signalForHand(state.hands[bot.id] ?? []));
      this.botPlayers.forEach(bot => bot.clearTeammateSignal());
    }
    const deliveries: { teammateSocketId: string; event: TeammateSignalEvent }[] = [];
    for (const bot of this.botPlayers) {
      const self = this.players.find(player => player.id === bot.id);
      const teammate = this.players.find(player => player.teamId === self?.teamId && player.id !== bot.id && player.connected );
      if (!teammate) continue;
      const recipientKey = bot.id;
      if (this.botSignalRecipients.get(recipientKey) === teammate.socketId) continue;
      let event = this.botSignals.get(bot.id);
      if (!event) {
        const signal = this.botSignalPlans.get(bot.id);
        if (!signal) continue;
        const wait = (this.signalTimestamps.get(bot.id) ?? 0) + GameRoom.SIGNAL_COOLDOWN_MS - Date.now();
        if (wait > 0) {
          if (onDeferredDelivery) this.scheduleBotSignalRetry(bot.id, round, wait, onDeferredDelivery);
          continue;
        }
        try {
          const handled = this.handleSignal(bot.id, signal);
          if (!handled.event) continue;
          event = handled.event;
        }
        catch { continue; }
        this.botSignals.set(bot.id, event);
      }
      deliveries.push({ teammateSocketId: teammate.socketId, event });
      this.botSignalRecipients.set(recipientKey, teammate.socketId);
    }
    return deliveries;
  }

  private clearBotSignalRetries(): void {
    this.botSignalLifecycle++;
    for (const timer of this.botSignalRetryTimers.values()) clearTimeout(timer);
    this.botSignalRetryTimers.clear();
  }

  private scheduleBotSignalRetry(botId: PlayerId, round: string, wait: number, emit: (delivery: BotSignalDelivery) => void): void {
    if (this.botSignalRetryTimers.has(botId)) return;
    const lifecycle = this.botSignalLifecycle;
    const timer = setTimeout(() => {
      this.botSignalRetryTimers.delete(botId);
      void this.enqueueCommand(() => {
        const state = this.engine?.getState();
        if (this.botSignalLifecycle !== lifecycle || this.status !== "PLAYING" || state?.phase !== "PLAYING_HAND" || `${this.matchGeneration}:${state.roundNumber}` !== round) return;
        for (const delivery of this.collectBotSignals(emit)) emit(delivery);
      }).catch(() => {});
    }, Math.min(GameRoom.SIGNAL_COOLDOWN_MS, wait));
    this.botSignalRetryTimers.set(botId, timer);
  }

  public handlePublicEmote(
    senderPlayerId: PlayerId,
    emote: PublicEmoteType
  ): PublicEmoteEvent {
    if (this.status !== "PLAYING" || !this.engine) {
      throw new GameError(GameErrorCode.INVALID_GAME_PHASE, "Match is not in active play");
    }

    const sender = this.players.find(p => p.id === senderPlayerId);
    if (!sender) {
      throw new GameError(GameErrorCode.PLAYER_NOT_FOUND, "Sender not found");
    }

    const now = Date.now();
    const lastEmote = this.emoteTimestamps.get(senderPlayerId) || 0;
    if (now - lastEmote < GameRoom.EMOTE_COOLDOWN_MS) {
      throw new GameError(GameErrorCode.INVALID_CALL, "Emote cooldown is active.");
    }
    this.emoteTimestamps.set(senderPlayerId, now);

    return {
      id: `emote_${now}_${sender.seat}`,
      senderPlayerId: sender.id,
      senderDisplayName: sender.displayName,
      seat: sender.seat,
      emote,
      timestamp: now
    };
  }

  public getPlayerView(playerId: PlayerId): PlayerGameView {
    if (!this.engine) {
      throw new GameError(GameErrorCode.INVALID_GAME_PHASE, "Game has not started yet");
    }
    return this.engine.getPlayerView(playerId);
  }

  public executeGameCommand(command: GameCommand): { events: GameDomainEvent[] } {
    if (!this.engine) {
      throw new GameError(GameErrorCode.INVALID_GAME_PHASE, "Game engine not initialized");
    }

    const { state, events } = this.engine.executeCommand(command);
    const publicView = this.getSpectatorView();
    if (publicView && this.roomKind === "STANDARD") this.bluffMemory.observe(publicView, events, this.players.filter(player => !this.botPlayers.some(bot => bot.id === player.id)));

    if (state.phase === "MATCH_END") {
      this.status = "FINISHED";
      this.clearTimers();
    }

    return { events };
  }

  public getBotMemoryAdjustment(botId: PlayerId, kind: "ENVIDO" | "TRUCO", callerId?: PlayerId) {
    const bot = this.botPlayers.find(candidate => candidate.id === botId);
    const teamId = this.players.find(player => player.id === botId)?.teamId;
    return memoryAdjustments(bot?.skillProfile.tier ?? "NOVATO", teamId ? this.bluffMemory.readRivals(teamId, kind, callerId) : { bluffs: 0, truthful: 0, unknown: 0 });
  }

  public dispose(): void {
    this.isDisposed = true;
    this.invitedSpectatorSeats.clear();
    this.pendingSignalGestures.clear();
    this.clearTimers();
    this.bluffMemory.clear();
    this.botSignalPlans.clear(); this.botSignals.clear(); this.botSignalRecipients.clear();
    this.botPlayers.forEach(bot => bot.clearTeammateSignal());
  }

  public createSpectatorInvitation(playerId: string, socketId: string, actionId: string, matchGeneration: number) {
    const player = this.players.find(candidate => candidate.id === playerId && candidate.socketId === socketId && candidate.connected);
    if (this.isDisposed || !player || this.botPlayers.some(bot => bot.id === playerId) || this.status !== "PLAYING" || matchGeneration !== this.matchGeneration) throw new Error("Solo un jugador de esta partida activa puede invitar.");
    this.invitedSpectatorSeats.sync(this.matchGeneration);
    return this.invitedSpectatorSeats.invite(playerId, player.seat, actionId);
  }

  public addSpectator(id: string, displayName: string, socketId: string): ConnectedSpectator {
    const existing = this.spectators.find((s) => s.socketId === socketId);
    if (existing) return existing;
    const spectator: ConnectedSpectator = { id, displayName, socketId };
    this.spectators.push(spectator);
    return spectator;
  }

  public removeSpectatorBySocket(socketId: string): boolean {
    const before = this.spectators.length;
    this.spectators = this.spectators.filter((s) => s.socketId !== socketId);
    return this.spectators.length < before;
  }

  public getSpectatorView(): PlayerGameView | null {
    if (!this.engine) return null;
    return buildSpectatorView(this.engine.getState());
  }

  public clearTimers(): void {
    this.clearBotSignalRetries();
    this.botPlayers.forEach(bot => bot.cleanup());
    if (this.roundAdvanceTimer) {
      clearTimeout(this.roundAdvanceTimer);
      this.roundAdvanceTimer = null;
    }
    if (this.turnTimer) {
      clearTimeout(this.turnTimer);
      this.turnTimer = null;
    }
  }

  public scheduleTurnTimeoutIfNeeded(onEvents: (events: GameDomainEvent[]) => void): void {
    if (this.turnTimer) {
      clearTimeout(this.turnTimer);
      this.turnTimer = null;
    }
    if (this.turnTimeoutMs <= 0 || !this.engine || this.status !== "PLAYING") {
      return;
    }

    const state = this.engine.getState();
    if (state.phase !== "PLAYING_HAND" || state.winnerTeamId !== null) {
      return;
    }

    const botIds = new Set(this.botPlayers.map((b) => b.id));
    let targetPlayerId: PlayerId | null = null;
    let isPendingCall = false;

    if(state.pendingCall?.type==="FLOR") {
      const target=state.players.find(player=>!botIds.has(player.id) && (()=>{const actions=this.getPlayerView(player.id).availableActions;return actions.canCallFlor || actions.canPassFlor || actions.canRejectCall;})());
      targetPlayerId=target?.id ?? null;isPendingCall=state.flor?.status!=="DECLARING";
    } else if (state.pendingCall) {
      isPendingCall = true;
      const awaitingTeamId =
        state.pendingCall.type === "ENVIDO"
          ? state.envido.responderTeamId
          : state.truco.awaitingResponseFromTeamId;
      const responder = this.players.find(
        (p) => p.teamId === awaitingTeamId && !botIds.has(p.id)
      );
      if (responder) targetPlayerId = responder.id;
    } else if (state.currentTurnPlayerId && !botIds.has(state.currentTurnPlayerId)) {
      targetPlayerId = state.currentTurnPlayerId;
    }

    if (!targetPlayerId) return;

    const expectedVersion = state.version;
    this.turnTimer = setTimeout(() => {
      this.turnTimer = null;
      this.enqueueCommand(() => {
        if (!this.engine || this.status !== "PLAYING") return;
        const latest = this.engine.getState();
        if (
          latest.phase !== "PLAYING_HAND" ||
          latest.winnerTeamId !== null ||
          latest.version !== expectedVersion
        ) {
          return;
        }
        const actionId = `afk_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
        let command: GameCommand;
        const florActions=this.getPlayerView(targetPlayerId!).availableActions;
        if(florActions.canCallFlor || florActions.canPassFlor) {
          command={type:florActions.canCallFlor?"CALL_FLOR":"PASS_FLOR",playerId:targetPlayerId!,actionId};
        } else if (isPendingCall) {
          command = {
            type: "REJECT_CALL",
            playerId: targetPlayerId!,
            actionId
          };
        } else {
          const hand = latest.hands[targetPlayerId!] || [];
          command =
            hand.length > 0
              ? {
                  type: "PLAY_CARD",
                  playerId: targetPlayerId!,
                  cardId: hand[0]!.id,
                  actionId
                }
              : {
                  type: "FOLD",
                  playerId: targetPlayerId!,
                  actionId
                };
        }
        const { events } = this.executeGameCommand(command);
        onEvents(events);
      }).catch(() => {});
    }, this.turnTimeoutMs);
  }

  public registerAbandonment(playerId: PlayerId, socketId: string, matchGeneration: number): boolean {
    const player = this.players.find(candidate => candidate.id === playerId);
    if (!player?.connected || player.socketId !== socketId || this.botPlayers.some(bot => bot.id === playerId)) {
      throw new GameError(GameErrorCode.PLAYER_NOT_FOUND, "Only the connected seated player can leave this seat");
    }
    if (matchGeneration !== this.matchGeneration) throw new GameError(GameErrorCode.INVALID_GAME_PHASE, "Leave request belongs to a different match");
    if (this.status !== "PLAYING" || this.engine?.getState().phase !== "PLAYING_HAND") return false;
    const key = `${matchGeneration}:${playerId}`;
    if (this.abandonments.has(key)) return false;
    this.abandonments.set(key, { playerId, matchGeneration, roundNumber: this.engine.getState().roundNumber, timestamp: Date.now() });
    return true;
  }

  public getAbandonments() {
    return [...this.abandonments.values()].map(record => ({ ...record }));
  }

  public getRematchVote(): RematchVoteSnapshot {
    return {
      roomId: this.roomId,
      matchGeneration: this.matchGeneration,
      eligiblePlayerIds: this.players.map(player => player.id),
      readyPlayerIds: this.status === "FINISHED"
        ? this.players.filter(player => this.rematchVotes.has(player.id) || this.botPlayers.some(bot => bot.id === player.id)).map(player => player.id)
        : []
    };
  }

  public voteRematch(playerId: PlayerId, payload: RematchVotePayload): { started: boolean; snapshot: RematchVoteSnapshot; events: GameDomainEvent[]; replayed: boolean } {
    const player = this.players.find(candidate => candidate.id === playerId);
    if (!player || !player.connected || this.botPlayers.some(bot => bot.id === playerId)) {
      throw new GameError(GameErrorCode.PLAYER_NOT_FOUND, "Solo los jugadores sentados pueden votar la revancha.");
    }
    const key = `${playerId}:${payload.actionId}`;
    const previous = this.rematchResults.get(key);
    if (previous) {
      if (previous.generation !== payload.matchGeneration) throw new GameError(GameErrorCode.INVALID_GAME_PHASE, "El identificador de voto pertenece a otra partida.");
      return { ...previous.result, replayed: true };
    }
    if (payload.matchGeneration !== this.matchGeneration) {
      throw new GameError(GameErrorCode.INVALID_GAME_PHASE, "La solicitud de revancha pertenece a otra partida.");
    }
    if (this.rematchResults.size >= 1000) throw new GameError(GameErrorCode.INVALID_GAME_PHASE, "Se alcanzó el límite de solicitudes de esta sala.");
    if (this.status !== "FINISHED") {
      throw new GameError(GameErrorCode.INVALID_GAME_PHASE, "La revancha solo está disponible al finalizar la partida.");
    }
    this.rematchVotes.add(playerId);
    const snapshot = this.getRematchVote();
    const allReady = this.players.length === this.getMaxPlayers() &&
      this.players.every(candidate => candidate.connected && snapshot.readyPlayerIds.includes(candidate.id));
    const result = allReady
      ? { started: true, events: this.restartRematch().events, snapshot: this.getRematchVote(), replayed: false }
      : { started: false, snapshot, events: [], replayed: false };
    this.rematchResults.set(key, { generation: payload.matchGeneration, result });
    return result;
  }

  private restartRematch(): { events: GameDomainEvent[] } {
    const previousVersion = this.engine?.getState().version ?? 0;
    this.clearTimers();
    this.processedActionIds.clear();
    this.rematchVotes.clear();
    this.recentSignalWindows.clear();
    this.accuseCooldowns.clear();
    this.teams = this.teams.map(team => ({ ...team, score: 0 }));
    this.status = "PLAYING";
    this.matchGeneration++;
    this.invitedSpectatorSeats.sync(this.matchGeneration);
    this.bluffMemory.beginMatch();
    this.openingDealerIndex = (this.openingDealerIndex + 1) % this.players.length;
    const fresh = TrucoEngine.createMatch(this.roomId, this.players, this.teams, this.config).getState();
    this.engine = new TrucoEngine({ ...fresh, version: previousVersion + 1 });
    return this.engine.startNewRound({ firstDealerPlayerId: this.players[this.openingDealerIndex].id });
  }

  public scheduleRoundAdvanceIfNeeded(onEvents: (events: GameDomainEvent[]) => void): void {
    if (!this.engine || this.status !== "PLAYING") {
      if (this.roundAdvanceTimer) {
        clearTimeout(this.roundAdvanceTimer);
        this.roundAdvanceTimer = null;
      }
      return;
    }

    const state = this.engine.getState();
    if (state.phase !== "ROUND_END" || state.winnerTeamId !== null) {
      if (this.roundAdvanceTimer) {
        clearTimeout(this.roundAdvanceTimer);
        this.roundAdvanceTimer = null;
      }
      return;
    }

    if (this.roundAdvanceTimer) {
      return;
    }

    const rawDelay = process.env.ROUND_ADVANCE_DELAY_MS;
    const parsedDelay = rawDelay !== undefined ? Number(rawDelay) : 3500;
    const delayMs = Number.isFinite(parsedDelay) && parsedDelay >= 0 ? parsedDelay : 3500;

    this.roundAdvanceTimer = setTimeout(() => {
      this.roundAdvanceTimer = null;
      this.enqueueCommand(() => {
        if (!this.engine || this.status !== "PLAYING") return;
        const latest = this.engine.getState();
        if (latest.phase === "ROUND_END" && latest.winnerTeamId === null) {
          const { events } = this.engine.startNewRound();
          onEvents(events);
        }
      }).catch(() => {});
    }, delayMs);
  }
}
