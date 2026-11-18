import {
  BotSkillProfile,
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

export class GameRoom {
  public readonly roomId: string;
  public readonly code: string;
  public readonly createdAt: number;
  public readonly config: MatchConfig;
  public readonly roomKind: RoomKind;

  public status: "LOBBY" | "PLAYING" | "FINISHED";
  public players: ConnectedPlayer[] = [];
  public teams: Team[] = [];
  public engine: TrucoEngine | null = null;
  public botPlayers: BotPlayer[] = [];

  public get botPlayer(): BotPlayer | null {
    return this.botPlayers[0] || null;
  }

  private commandQueue: Promise<unknown> = Promise.resolve();
  private readonly processedActionIds: Set<string> = new Set();
  private readonly signalTimestamps: Map<PlayerId, number> = new Map();
  private readonly emoteTimestamps: Map<PlayerId, number> = new Map();
  private roundAdvanceTimer: NodeJS.Timeout | null = null;
  private static readonly SIGNAL_COOLDOWN_MS = 3000;
  private static readonly EMOTE_COOLDOWN_MS = 2500;

  constructor(
    roomId: string,
    code: string,
    config: MatchConfig,
    roomKind: RoomKind = "STANDARD"
  ) {
    this.roomId = roomId;
    this.code = code;
    this.config = config;
    this.roomKind = roomKind;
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

  public clearTimers(): void {
    if (this.roundAdvanceTimer) {
      clearTimeout(this.roundAdvanceTimer);
      this.roundAdvanceTimer = null;
    }
  }

  public restartRematch(): { events: GameDomainEvent[] } {
    if (this.status !== "FINISHED") {
      throw new GameError(
        GameErrorCode.INVALID_GAME_PHASE,
        "La revancha solo está disponible al finalizar la partida."
      );
    }
    this.clearTimers();
    this.processedActionIds.clear();
    this.teams = this.teams.map((t) => ({ ...t, score: 0 }));
    this.status = "PLAYING";
    this.engine = TrucoEngine.createMatch(
      this.roomId,
      this.players,
      this.teams,
      this.config
    );
    const { events } = this.engine.startNewRound();
    return { events };
  }

  public scheduleRoundAdvanceIfNeeded(onEvents: (events: GameDomainEvent[]) => void): void {
    if (!this.engine || this.status !== "PLAYING") {
      this.clearTimers();
      return;
    }

    const state = this.engine.getState();
    if (state.phase !== "ROUND_END" || state.winnerTeamId !== null) {
      this.clearTimers();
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
