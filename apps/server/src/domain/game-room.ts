import {
  BotSkillProfile,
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
  SignalType,
  TeammateSignalEvent
} from "@liars-truco/shared";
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
}

export interface ConnectedSpectator {
  readonly id: string;
  readonly displayName: string;
  readonly socketId: string;
}

export class GameRoom {
  public readonly roomId: string;
  public readonly code: string;
  public readonly createdAt: number;
  public readonly config: MatchConfig;
  public readonly roomKind: RoomKind;
  public readonly turnTimeoutMs: number;

  public status: "LOBBY" | "PLAYING" | "FINISHED";
  public players: ConnectedPlayer[] = [];
  public spectators: ConnectedSpectator[] = [];
  public teams: Team[] = [];
  public engine: TrucoEngine | null = null;
  public botPlayers: BotPlayer[] = [];

  public get botPlayer(): BotPlayer | null {
    return this.botPlayers[0] || null;
  }

  private matchGeneration = 0;
  private readonly rematchResults = new Map<string, { generation: number; result: { started: boolean; snapshot: RematchVoteSnapshot; events: GameDomainEvent[]; replayed: boolean } }>();
  private readonly rematchVotes = new Set<PlayerId>();
  private openingDealerIndex = 0;

  private commandQueue: Promise<unknown> = Promise.resolve();
  private readonly processedActionIds: Set<string> = new Set();
  private readonly signalTimestamps: Map<PlayerId, number> = new Map();
  private readonly emoteTimestamps: Map<PlayerId, number> = new Map();
  private roundAdvanceTimer: NodeJS.Timeout | null = null;
  private turnTimer: NodeJS.Timeout | null = null;
  private static readonly SIGNAL_COOLDOWN_MS = 3000;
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
    sessionToken: string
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
      sessionToken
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
    signal: SignalType
  ): { teammateSocketId: string; event: TeammateSignalEvent } {
    if (this.status !== "PLAYING" || !this.engine) {
      throw new GameError(GameErrorCode.INVALID_GAME_PHASE, "Match is not in active play");
    }

    if (this.config.mode !== "2V2") {
      throw new GameError(GameErrorCode.INVALID_SIGNAL, "Signals are only available in 2V2 matches");
    }

    const sender = this.players.find(p => p.id === senderPlayerId);
    if (!sender) {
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

    return {
      teammateSocketId: teammate.socketId,
      event: {
        senderPlayerId: sender.id,
        senderDisplayName: sender.displayName,
        signal,
        timestamp: now
      }
    };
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

    if (state.phase === "MATCH_END") {
      this.status = "FINISHED";
      this.clearTimers();
    }

    return { events };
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

    if (state.pendingCall) {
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
        if (isPendingCall) {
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
    this.teams = this.teams.map(team => ({ ...team, score: 0 }));
    this.status = "PLAYING";
    this.matchGeneration++;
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
