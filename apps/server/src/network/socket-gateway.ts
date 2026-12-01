import crypto from "node:crypto";
import { Server as SocketIOServer, Socket } from "socket.io";
import {
  AccuseSignalPayloadSchema,
  BaseActionPayloadSchema,
  CancelMatchSearchPayloadSchema,
  CreateDemoRoomPayloadSchema,
  CreateSpectatorInvitePayloadSchema,
  CreateRoomPayloadSchema,
  CreateTournamentPayloadSchema,
  GameActionResponse,
  GameDomainEvent,
  GameError,
  GameErrorCode,
  HallChatMessageEvent,
  HallChatPayloadSchema,
  JoinAsSpectatorPayloadSchema,
  JoinRoomPayloadSchema,
  LeaveRoomPayloadSchema,
  LeaveRoomResponse,
  JoinTournamentPayloadSchema,
  pickRandomBotProfiles,
  PlayCardPayloadSchema,
  PlayerLookPayloadSchema,
  QuickMatchPayloadSchema,
  RematchVotePayloadSchema,
  ReportTournamentMatchPayloadSchema,
  SendChatPayloadSchema,
  SendEmotePayloadSchema,
  SetReadyPayloadSchema,
  SendSignalPayloadSchema,
  SignalType,
  SubscribeHallPayloadSchema,
  TableActivityPulse,
  VoiceBurstChunkPayloadSchema,
  VoiceBurstEvent
} from "@liars-truco/shared";
import { createPerfectDemoDeal } from "../domain/demo-bot-policy.js";
import { GameRoom } from "../domain/game-room.js";
import { ORIGINAL_BOT_CAST } from "../domain/original-bot-cast.js";
import { MatchQueue, SessionRatings, SearchTicket } from "../domain/matchmaking.js";
import { RoomManager } from "../domain/room-manager.js";
import { TournamentManager } from "../domain/tournament-manager.js";
import { ChatCooldown } from "../domain/chat-cooldown.js";
import { GazeThrottle } from "../domain/gaze-throttle.js";
import { VoiceBurstGate } from "../domain/voice-burst-gate.js";
import { InMemoryPersistenceStore, PersistenceStore } from "../persistence/persistence-store.js";

interface SocketSession {
  roomId: string;
  playerId: string;
  sessionToken: string;
}

export class SocketGateway {
  private readonly searches = new MatchQueue();
  private readonly sessionRatings: SessionRatings;
  private readonly searchResults = new Map<string, Map<string, { status: "cancelled" | "matched"; session?: Record<string, unknown> }>>();
  private searchTimer: NodeJS.Timeout | null = null;
  private readonly io: SocketIOServer;
  private readonly roomManager: RoomManager;
  private readonly tournamentManager = new TournamentManager();
  private readonly socketSessions: Map<string, SocketSession> = new Map();
  private readonly spectatorRooms: Map<string, string> = new Map();
  private readonly chatCooldown = new ChatCooldown();
  private readonly gazeThrottle = new GazeThrottle();
  private readonly voiceBurstGate = new VoiceBurstGate();
  private readonly persistenceStore: PersistenceStore;
  private readonly persistedClosures = new Set<string>();
  private static readonly HALL_OBSERVERS_ROOM = "hall_observers";
  private static readonly HALL_CHAT_COOLDOWN_MS = 2000;
  private hallBroadcastTimer: NodeJS.Timeout | null = null;
  private readonly hallChatCooldown = new Map<string, number>();
  private readonly lastRoulettePulseRound = new Map<string, number>();

  constructor(io: SocketIOServer, roomManager: RoomManager, persistenceStore?: PersistenceStore) {
    this.io = io;
    this.roomManager = roomManager;
    this.persistenceStore = persistenceStore ?? new InMemoryPersistenceStore();
    this.sessionRatings = new SessionRatings({ protectedTokens: () => new Set([...this.roomManager.retainedSessionTokens(), ...this.searches.values().map(ticket => ticket.token)]) });
    this.roomManager.onRoomDestroyed(room => {
      this.sessionRatings.disposeRoom(room);
      this.lastRoulettePulseRound.delete(room.roomId);
      for (const key of this.persistedClosures) {
        if (key.startsWith(`${room.roomId}:`)) this.persistedClosures.delete(key);
      }
      this.scheduleHallSnapshotBroadcast();
    });
    this.registerHandlers();
  }

  private emitRoomDomainEvents(room: GameRoom, events: readonly GameDomainEvent[]): void {
    for (const ev of events) {
      this.io.to(room.roomId).emit("domain_event", ev);
    }
    this.emitHallActivityPulses(room, events);
  }

  private scheduleHallSnapshotBroadcast(): void {
    if (this.hallBroadcastTimer) return;
    this.hallBroadcastTimer = setTimeout(() => {
      this.hallBroadcastTimer = null;
      this.io.to(SocketGateway.HALL_OBSERVERS_ROOM).emit(
        "lobby_hall_snapshot",
        this.roomManager.buildLobbyHallSnapshot()
      );
    }, 350);
    this.hallBroadcastTimer.unref();
  }

  private emitHallActivityPulses(room: GameRoom, events: readonly GameDomainEvent[]): void {
    if (room.roomKind !== "STANDARD") return;
    const now = Date.now();
    for (const ev of events) {
      let pulse: TableActivityPulse | null = null;
      if (ev.type === "CARD_PLAYED") {
        const actor = room.players.find((p) => p.id === ev.playerId);
        pulse = {
          pulseId: `pulse_${crypto.randomUUID().slice(0, 12)}`,
          roomId: room.roomId,
          code: room.code,
          type: "CARD_PLAYED",
          actorSeat: actor?.seat,
          actorName: actor?.displayName,
          label: `${actor?.displayName ?? "Jugador"} jugó carta`,
          timestamp: now
        };
      } else if (ev.type === "TRUCO_CALLED") {
        const actor = room.players.find((p) => p.id === ev.callerPlayerId);
        const label = ev.call === "VALE_CUATRO" ? "¡Vale Cuatro!" : ev.call === "RETRUCO" ? "¡Retruco!" : "¡Truco!";
        pulse = {
          pulseId: `pulse_${crypto.randomUUID().slice(0, 12)}`,
          roomId: room.roomId,
          code: room.code,
          type: "TRUCO_CALLED",
          actorSeat: actor?.seat,
          actorName: actor?.displayName,
          label,
          timestamp: now
        };
      } else if (ev.type === "ENVIDO_CALLED") {
        const actor = room.players.find((p) => p.id === ev.callerPlayerId);
        const label = ev.call === "FALTA_ENVIDO" ? "¡Falta Envido!" : ev.call === "REAL_ENVIDO" ? "¡Real Envido!" : "¡Envido!";
        pulse = {
          pulseId: `pulse_${crypto.randomUUID().slice(0, 12)}`,
          roomId: room.roomId,
          code: room.code,
          type: "ENVIDO_CALLED",
          actorSeat: actor?.seat,
          actorName: actor?.displayName,
          label,
          timestamp: now
        };
      } else if (ev.type === "FLOR_CALLED") {
        const actor = room.players.find((p) => p.id === ev.callerPlayerId);
        pulse = {
          pulseId: `pulse_${crypto.randomUUID().slice(0, 12)}`,
          roomId: room.roomId,
          code: room.code,
          type: "FLOR_CALLED",
          actorSeat: actor?.seat,
          actorName: actor?.displayName,
          label: "¡Flor!",
          timestamp: now
        };
      } else if (ev.type === "ROUND_COMPLETED") {
        pulse = {
          pulseId: `pulse_${crypto.randomUUID().slice(0, 12)}`,
          roomId: room.roomId,
          code: room.code,
          type: "ROUND_WON",
          label: `Mano #${ev.roundNumber} cerrada`,
          timestamp: now
        };
      } else if (ev.type === "MATCH_COMPLETED") {
        pulse = {
          pulseId: `pulse_${crypto.randomUUID().slice(0, 12)}`,
          roomId: room.roomId,
          code: room.code,
          type: "MATCH_WON",
          label: "Partida finalizada",
          timestamp: now
        };
      }

      if (pulse) {
        this.io.to(SocketGateway.HALL_OBSERVERS_ROOM).emit("table_activity_pulse", pulse);
      }
    }
  }

  private rememberSearch(socketId: string, searchId: string, result: { status: "cancelled" | "matched"; session?: Record<string, unknown> }): void {
    let results = this.searchResults.get(socketId);
    if (!results) { results = new Map(); this.searchResults.set(socketId, results); }
    results.set(searchId, result);
    while (results.size > 16) results.delete(results.keys().next().value!);
  }

  private stopEmptySearchTimer(): void {
    if (this.searches.size === 0 && this.searchTimer) { clearTimeout(this.searchTimer); this.searchTimer = null; }
  }

  private cancelQueuedSearch(socketId: string): void {
    const ticket = this.searches.values().find(t => t.socketId === socketId);
    if (!ticket) return;
    this.searches.cancel(socketId);
    this.rememberSearch(socketId, ticket.searchId, { status: "cancelled" });
    this.io.to(socketId).emit("match_search_cancelled", { searchId: ticket.searchId });
    this.stopEmptySearchTimer();
  }

  private scheduleSearch(): void {
    if (this.searchTimer || this.searches.size === 0) return;
    this.searchTimer = setTimeout(() => {
      this.searchTimer = null;
      for (const ticket of this.searches.values()) {
        if (Date.now() - ticket.startedAt >= 120000 || !this.io.sockets.sockets.get(ticket.socketId)?.connected || this.socketSessions.has(ticket.socketId) || this.spectatorRooms.has(ticket.socketId)) this.cancelQueuedSearch(ticket.socketId);
      }
      let group: SearchTicket[] | null;
      while ((group = this.searches.next(Date.now()))) this.seatSearchGroup(group);
      this.scheduleSearch();
    }, 250);
    this.searchTimer.unref();
  }

  private seatSearchGroup(group: SearchTicket[]): void {
    // No await between membership validation and all seat allocations: one event-loop transaction.
    if (group.some(t => !this.io.sockets.sockets.get(t.socketId)?.connected || this.socketSessions.has(t.socketId) || this.spectatorRooms.has(t.socketId))) return;
    let room: GameRoom | null = null;
    try {
      room = this.roomManager.createRoom({ mode: group[0].mode, targetScore: group[0].targetScore });
      const sessions = group.map(ticket => {
        const socket = this.io.sockets.sockets.get(ticket.socketId)!;
        const player = room!.addPlayer(`p_${crypto.randomUUID().substring(0, 8)}`, ticket.displayName, socket.id, ticket.token);
        const session = { success: true, roomId: room!.roomId, code: room!.code, playerId: player.id, sessionToken: ticket.token, teamId: player.teamId, seat: player.seat, created: true };
        return { ticket, socket, player, session };
      });
      for (const { ticket, socket, player, session } of sessions) {
        this.cancelQueuedSearch(socket.id);
        this.socketSessions.set(socket.id, { roomId: room.roomId, playerId: player.id, sessionToken: ticket.token });
        socket.join(room.roomId);
        this.rememberSearch(socket.id, ticket.searchId, { status: "matched", session });
        socket.emit("match_found", { searchId: ticket.searchId, session });
      }
      this.broadcastLobbyUpdate(room);
    } catch (error) {
      if (room) this.roomManager.destroyRoom(room.roomId);
      for (const ticket of group) {
        this.rememberSearch(ticket.socketId, ticket.searchId, { status: "cancelled" });
        this.io.to(ticket.socketId).emit("match_search_cancelled", { searchId: ticket.searchId, message: error instanceof Error ? error.message : "No se pudo encontrar mesa." });
      }
    }
  }

  private registerHandlers(): void {
    this.io.on("connection", (socket: Socket) => {
      this.handleConnection(socket);
    });
  }

  private handleConnection(socket: Socket): void {
    // 1. Create Room
    socket.on("create_room", async (payload: unknown, ack?: (res: any) => void) => {
      if (this.socketSessions.has(socket.id)) {
        if (ack) ack({ success: false, message: "Ya estás conectado a una sala. Desconectate para cambiar de mesa." });
        return;
      }
      try {
        const parsed = CreateRoomPayloadSchema.parse(payload);
        const room = this.roomManager.createRoom(
          {
            targetScore: parsed.targetScore,
            mode: parsed.mode,
            ...(parsed.withFlor ? {withFlor:true} : {})
          },
          "STANDARD",
          parsed.turnTimeoutMs ?? 0
        );

        const playerId = `p_${crypto.randomUUID().substring(0, 8)}`;
        const sessionToken = crypto.randomUUID();
        const verifiedAuth = parsed.authSessionToken
          ? await this.persistenceStore.verifyAuthSession(parsed.authSessionToken)
          : null;

        const player = room.addPlayer(playerId, parsed.displayName, socket.id, sessionToken, verifiedAuth?.userId);
        this.cancelQueuedSearch(socket.id);
        this.socketSessions.set(socket.id, { roomId: room.roomId, playerId, sessionToken });
        socket.join(room.roomId);

        const response = {
          success: true,
          roomId: room.roomId,
          code: room.code,
          playerId: player.id,
          sessionToken,
          teamId: player.teamId,
          seat: player.seat
        };

        if (ack) ack(response);
        this.broadcastLobbyUpdate(room);
      } catch (err: any) {
        if (ack) ack({ success: false, message: err.message });
      }
    });

    // 1.1 Create Room With Bot (Instant 1v1 vs Bot)
    socket.on("create_room_with_bot", async (payload: unknown, ack?: (res: any) => void) => {
      if (this.socketSessions.has(socket.id)) {
        if (ack) ack({ success: false, message: "Ya estás conectado a una sala. Desconectate para cambiar de mesa." });
        return;
      }
      let createdRoomId: string | null = null;
      try {
        const parsed = CreateRoomPayloadSchema.parse(payload);
        const is2v2 = parsed.mode === "2V2";
        const room = this.roomManager.createRoom({
          targetScore: parsed.targetScore,
          mode: is2v2 ? "2V2" : "1V1",
          ...(parsed.withFlor ? {withFlor:true} : {})
        });

        createdRoomId = room.roomId;
        const playerId = `p_${crypto.randomUUID().substring(0, 8)}`;
        const sessionToken = crypto.randomUUID();

        const human = room.addPlayer(playerId, parsed.displayName, socket.id, sessionToken);
        human.ready = true;

        const assignedBots = pickRandomBotProfiles(is2v2 ? 3 : 1, parsed.botTier ?? "RANDOM");

        if (is2v2) {
          // Seat 1: Team B (Rival 1)
          const rival1 = assignedBots[0];
          room.addBotPlayer(
            ORIGINAL_BOT_CAST.rivalLeft.id,
            `${rival1.displayName} [${rival1.tierLabel}]`,
            rival1
          );
          // Seat 2: Team A (Human's teammate)
          const ally = assignedBots[1];
          room.addBotPlayer(
            ORIGINAL_BOT_CAST.ally.id,
            `${ally.displayName} [${ally.tierLabel}]`,
            ally
          );
          // Seat 3: Team B (Rival 2)
          const rival2 = assignedBots[2];
          room.addBotPlayer(
            ORIGINAL_BOT_CAST.rivalRight.id,
            `${rival2.displayName} [${rival2.tierLabel}]`,
            rival2
          );
        } else {
          const solo = assignedBots[0];
          room.addBotPlayer(
            ORIGINAL_BOT_CAST.solo.id,
            `${solo.displayName} [${solo.tierLabel}]`,
            solo
          );
        }

        this.cancelQueuedSearch(socket.id);
        this.socketSessions.set(socket.id, { roomId: room.roomId, playerId, sessionToken });
        socket.join(room.roomId);

        const response = {
          success: true,
          roomId: room.roomId,
          code: room.code,
          playerId: human.id,
          sessionToken,
          teamId: human.teamId,
          seat: human.seat,
          botProfiles: assignedBots.map((b) => ({
            id: b.id,
            displayName: b.displayName,
            tier: b.tier,
            tierLabel: b.tierLabel,
            tagline: b.tagline
          }))
        };

        // Report success only after match setup is complete.
        const { events } = room.startGame();
        createdRoomId = null;
        if (ack) ack(response);
        this.io.to(room.roomId).emit("game_started", { events });
        this.broadcastGameState(room);
      } catch (err: any) {
        if (createdRoomId) {
          this.roomManager.destroyRoom(createdRoomId);
          socket.leave(createdRoomId);
          this.socketSessions.delete(socket.id);
        }
        if (ack) ack({ success: false, message: err.message });
      }
    });

    // 1.2 Create Guided Demo Room ("La Mano Perfecta" 2v2 vs 3 Bots)
    socket.on("create_demo_room", async (payload: unknown, ack?: (res: any) => void) => {
      try {
        const parsed = CreateDemoRoomPayloadSchema.parse(payload ?? {});
        const room = this.roomManager.createRoom(
          { targetScore: 15, mode: "2V2" },
          "DEMO_GUIDED_MATCH"
        );

        const playerId = `demo_${crypto.randomUUID().substring(0, 8)}`;
        const sessionToken = crypto.randomUUID();

        const human = room.addPlayer(playerId, parsed.displayName, socket.id, sessionToken);
        human.ready = true;

        // Seat 1: Team B (Rival 1)
        room.addBotPlayer("bot_demo_renzo", "Don Renzo");
        // Seat 2: Team A (Human's teammate)
        room.addBotPlayer("bot_demo_chueco", "El Chueco");
        // Seat 3: Team B (Rival 2)
        room.addBotPlayer("bot_demo_turca", "La Turca");

        this.cancelQueuedSearch(socket.id);
        this.socketSessions.set(socket.id, { roomId: room.roomId, playerId, sessionToken });
        socket.join(room.roomId);

        const response = {
          success: true,
          roomId: room.roomId,
          code: room.code,
          playerId: human.id,
          sessionToken,
          teamId: human.teamId,
          seat: human.seat,
          roomKind: room.roomKind
        };

        if (ack) ack(response);

        const { events } = room.startGame({
          seededHands: createPerfectDemoDeal(human.id, room.botPlayers.map(bot => bot.id))
        });
        this.io.to(room.roomId).emit("game_started", { events });
        this.broadcastGameState(room);
      } catch (err: any) {
        if (ack) ack({ success: false, message: err.message });
      }
    });

    // 1.3 List Public Open Rooms (LT-074)
    socket.on("list_public_rooms", (ack?: (res: any) => void) => {
      if (ack) {
        ack({ success: true, rooms: this.roomManager.listPublicRooms() });
      }
    });

    // 1.3b Grand Hall Live Observer Feed & Bar Chat (LT-172 / LT-174)
    socket.on("subscribe_hall", (payload: unknown, ack?: (res: any) => void) => {
      try {
        const parsed = SubscribeHallPayloadSchema.parse(payload ?? { subscribe: true });
        if (parsed.subscribe) {
          socket.join(SocketGateway.HALL_OBSERVERS_ROOM);
          const snapshot = this.roomManager.buildLobbyHallSnapshot();
          socket.emit("lobby_hall_snapshot", snapshot);
          ack?.({ success: true, snapshot });
        } else {
          socket.leave(SocketGateway.HALL_OBSERVERS_ROOM);
          ack?.({ success: true });
        }
      } catch (err: any) {
        ack?.({ success: false, message: err instanceof Error ? err.message : "Suscripción al salón inválida." });
      }
    });

    socket.on("get_hall_snapshot", (ack?: (res: any) => void) => {
      const snapshot = this.roomManager.buildLobbyHallSnapshot();
      ack?.({ success: true, snapshot });
    });

    socket.on("send_hall_chat", (payload: unknown, ack?: (res: any) => void) => {
      try {
        const parsed = HallChatPayloadSchema.parse(payload);
        const text = parsed.text.trim();
        if (!text) {
          ack?.({ success: false, message: "El mensaje no puede estar vacío." });
          return;
        }
        const now = Date.now();
        const lastSent = this.hallChatCooldown.get(socket.id) ?? 0;
        if (now - lastSent < SocketGateway.HALL_CHAT_COOLDOWN_MS) {
          ack?.({ success: false, message: "Esperá un momento antes de hablar de nuevo en la barra." });
          return;
        }
        this.hallChatCooldown.set(socket.id, now);
        const session = this.socketSessions.get(socket.id);
        const sessionRoom = session ? this.roomManager.findRoom(session.roomId) : undefined;
        const seatedName = session && sessionRoom ? sessionRoom.players.find((p) => p.id === session.playerId)?.displayName : undefined;
        const senderName = (parsed.displayName ?? seatedName ?? "Parroquiano").trim();
        const message: HallChatMessageEvent = {
          id: crypto.randomUUID(),
          senderName,
          text,
          ...(parsed.barSeatIndex !== undefined ? { barSeatIndex: parsed.barSeatIndex } : {}),
          timestamp: now
        };
        this.io.to(SocketGateway.HALL_OBSERVERS_ROOM).emit("hall_chat_message", message);
        ack?.({ success: true, message });
      } catch (err: any) {
        ack?.({ success: false, message: err instanceof Error ? err.message : "No se pudo enviar el mensaje en la barra." });
      }
    });

    // 1.4 Quick Matchmaking (LT-076)
    socket.on("quick_match", async (payload: unknown, ack?: (res: any) => void) => {
      try {
        const parsed = QuickMatchPayloadSchema.parse(payload);
        const previous = parsed.searchId ? this.searchResults.get(socket.id)?.get(parsed.searchId) : undefined;
        if (previous) { ack?.({ success: true, searchId: parsed.searchId, ...previous }); return; }
        if (this.socketSessions.has(socket.id) || this.spectatorRooms.has(socket.id)) throw new Error("Salí de tu mesa antes de buscar otra.");
        if (parsed.searchId) {
          const waiting = this.searches.values().find(ticket => ticket.socketId === socket.id);
          if (waiting?.searchId === parsed.searchId) {
            ack?.({ success: true, status: "waiting", searchId: waiting.searchId, sessionToken: waiting.token, rating: waiting.rating, provisional: true });
            return;
          }
          const token = parsed.sessionToken && this.sessionRatings.trusted(parsed.sessionToken)
            ? parsed.sessionToken : crypto.randomUUID();
          if (this.roomManager.connectedSessionRoom(token)) throw new Error("Esta sesión ya está sentada en otra mesa.");
          if (!this.sessionRatings.issue(token)) throw new Error("La cola está llena. Intentá más tarde.");
          this.searches.add({ searchId: parsed.searchId, socketId: socket.id, token, displayName: parsed.displayName, mode: parsed.mode, targetScore: parsed.targetScore, rating: this.sessionRatings.get(token), startedAt: Date.now() });
          ack?.({ success: true, status: "waiting", searchId: parsed.searchId, sessionToken: token, rating: this.sessionRatings.get(token), provisional: true });
          this.scheduleSearch();
          return;
        }

        let room = this.roomManager.findQuickMatchRoom(parsed.mode, parsed.targetScore);
        let isNewRoom = false;
        if (!room) {
          room = this.roomManager.createRoom({
            targetScore: parsed.targetScore,
            mode: parsed.mode
          });
          isNewRoom = true;
        }

        const playerId = `p_${crypto.randomUUID().substring(0, 8)}`;
        const sessionToken = crypto.randomUUID();
        const verifiedAuth = parsed.authSessionToken
          ? await this.persistenceStore.verifyAuthSession(parsed.authSessionToken)
          : null;
        const player = room.addPlayer(playerId, parsed.displayName, socket.id, sessionToken, verifiedAuth?.userId);

        this.cancelQueuedSearch(socket.id);
        this.socketSessions.set(socket.id, { roomId: room.roomId, playerId, sessionToken });
        socket.join(room.roomId);
        this.roomManager.resetRoomInactivityTimer(room.roomId);

        if (ack) {
          ack({
            success: true,
            roomId: room.roomId,
            code: room.code,
            playerId: player.id,
            sessionToken,
            teamId: player.teamId,
            seat: player.seat,
            created: isNewRoom
          });
        }
        this.broadcastLobbyUpdate(room);
      } catch (err: any) {
        if (ack) ack({ success: false, message: err.message });
      }
    });

    socket.on("cancel_match_search", (payload: unknown, ack?: (result: unknown) => void) => {
      try {
        const { searchId } = CancelMatchSearchPayloadSchema.parse(payload);
        const previous = this.searchResults.get(socket.id)?.get(searchId);
        if (previous) { ack?.({ success: true, searchId, ...previous }); return; }
        this.searches.cancel(socket.id, searchId);
        this.rememberSearch(socket.id, searchId, { status: "cancelled" });
        this.stopEmptySearchTimer();
        ack?.({ success: true, searchId, status: "cancelled" });
      } catch (error) { ack?.({ success: false, message: error instanceof Error ? error.message : "Búsqueda inválida." }); }
    });

    // 1.5 Instant Rematch in Same Room (LT-077)
    socket.on("request_rematch", async (payload: unknown, ack?: (res: any) => void) => {
      const session = this.socketSessions.get(socket.id);
      if (!session) {
        if (ack) ack({ success: false, message: "No hay sesión activa en una sala." });
        return;
      }
      const room = this.roomManager.findRoom(session.roomId);
      if (!room) {
        if (ack) ack({ success: false, message: "La sala ya no existe." });
        return;
      }
      try {
        const parsed = RematchVotePayloadSchema.parse(payload);
        const result = await room.enqueueCommand(() => room.voteRematch(session.playerId, parsed));
        if (!result.replayed) {
          this.io.to(room.roomId).emit("rematch_updated", result.snapshot);
          if (result.started) this.io.to(room.roomId).emit("game_started", { events: result.events });
          this.broadcastGameState(room);
        }
        if (ack) ack({ success: true, started: result.started, replayed: result.replayed, snapshot: result.snapshot });
      } catch (err: any) {
        if (ack) ack({ success: false, message: err.message });
      }
    });

    // 2. Join Room (or Reconnect)
    socket.on("join_room", async (payload: unknown, ack?: (res: any) => void) => {
      if (this.socketSessions.has(socket.id)) {
        if (ack) ack({ success: false, message: "Ya estás conectado a una sala. Desconectate para cambiar de mesa." });
        return;
      }
      try {
        const parsed = JoinRoomPayloadSchema.parse(payload);
        const room = this.roomManager.findRoom(parsed.roomId);

        if (!room) {
          if (ack) ack({ success: false, code: GameErrorCode.ROOM_NOT_FOUND, message: "Room not found" });
          return;
        }

        let player;
        let sessionToken = parsed.sessionToken;

        if (sessionToken) {
          const activeRoom = this.roomManager.connectedSessionRoom(sessionToken);
          if (activeRoom && activeRoom !== room.roomId) throw new Error("Esta sesión ya está sentada en otra mesa.");
          for (const ticket of this.searches.values()) if (ticket.token === sessionToken) this.cancelQueuedSearch(ticket.socketId);
        }

        // Check if reconnecting with existing session token
        if (sessionToken && room.players.some(p => p.sessionToken === sessionToken)) {
          const prior = room.players.find(p => p.sessionToken === sessionToken)!;
          const previousSocketId = prior.socketId;
          player = room.reconnectPlayer(sessionToken, socket.id);
          if (previousSocketId !== socket.id) {
            // A reconnect transfers ownership. The old transport must not
            // keep receiving private room broadcasts or issuing commands.
            this.socketSessions.delete(previousSocketId);
            const obsoleteSocket = this.io.sockets.sockets.get(previousSocketId);
            if (obsoleteSocket) {
              obsoleteSocket.leave(room.roomId);
              obsoleteSocket.disconnect(true);
            }
          }
        } else {
          sessionToken = crypto.randomUUID();
          const playerId = `p_${crypto.randomUUID().substring(0, 8)}`;
          const verifiedAuth = parsed.authSessionToken
            ? await this.persistenceStore.verifyAuthSession(parsed.authSessionToken)
            : null;
          player = room.addPlayer(playerId, parsed.displayName, socket.id, sessionToken, verifiedAuth?.userId);
        }

        this.cancelQueuedSearch(socket.id);
        this.socketSessions.set(socket.id, { roomId: room.roomId, playerId: player.id, sessionToken });
        socket.join(room.roomId);
        this.roomManager.resetRoomInactivityTimer(room.roomId);

        const response = {
          success: true,
          roomId: room.roomId,
          code: room.code,
          playerId: player.id,
          sessionToken,
          teamId: player.teamId,
          seat: player.seat
        };

        if (ack) ack(response);

        if (room.status === "LOBBY") {
          this.broadcastLobbyUpdate(room);
        } else {
          this.broadcastGameState(room);
        }
      } catch (err: any) {
        if (ack) ack({ success: false, message: err.message });
      }
    });

    // 3. Set Ready & Start Game
    socket.on("set_ready", async (payload: unknown, ack?: (res: any) => void) => {
      try {
        const session = this.socketSessions.get(socket.id);
        if (!session) return;

        const room = this.roomManager.findRoom(session.roomId);
        if (!room) return;

        const validated = SetReadyPayloadSchema.parse(payload);
        const allReady = room.setPlayerReady(session.playerId, validated.ready);
        this.broadcastLobbyUpdate(room);

        if (allReady) {
          const { events } = room.startGame();
          this.io.to(room.roomId).emit("game_started", { events });
          this.broadcastGameState(room);
        }

        if (ack) ack({ success: true });
      } catch (err: any) {
        if (ack) ack({ success: false, message: err.message });
      }
    });

    // 4. Play Card
    socket.on("play_card", async (payload: unknown, ack?: (res: GameActionResponse) => void) => {
      await this.handleGameAction(socket, ack, async (room, session) => {
        const parsed = PlayCardPayloadSchema.parse(payload);
        room.checkAndRegisterActionId(parsed.actionId);

        const { events } = room.executeGameCommand({
          type: "PLAY_CARD",
          playerId: session.playerId,
          cardId: parsed.cardId,
          actionId: parsed.actionId
        });

        for (const ev of events) {
          this.io.to(room.roomId).emit("domain_event", ev);
        }
        this.emitHallActivityPulses(room, events);

        return parsed.actionId;
      });
    });

    for(const [event,type] of [["call_flor","CALL_FLOR"],["pass_flor","PASS_FLOR"],["call_contraflor","CALL_CONTRAFLOR"],["call_contraflor_al_resto","CALL_CONTRAFLOR_AL_RESTO"]] as const) {
      socket.on(event,async(payload:unknown,ack?:(response:GameActionResponse)=>void)=>{
        await this.handleGameAction(socket,ack,async(room,session)=>{
          const parsed=BaseActionPayloadSchema.parse(payload);room.checkAndRegisterActionId(parsed.actionId);
          const {events}=room.executeGameCommand({type,playerId:session.playerId,actionId:parsed.actionId});
          this.emitRoomDomainEvents(room, events);
          return parsed.actionId;
        });
      });
    }

    // 5. Calls & Responses
    socket.on("call_envido", async (payload: unknown, ack?: (res: GameActionResponse) => void) => {
      await this.handleGameAction(socket, ack, async (room, session) => {
        const parsed = BaseActionPayloadSchema.parse(payload);
        room.checkAndRegisterActionId(parsed.actionId);

        const { events } = room.executeGameCommand({
          type: "CALL_ENVIDO",
          playerId: session.playerId,
          actionId: parsed.actionId
        });

        this.emitRoomDomainEvents(room, events);
        return parsed.actionId;
      });
    });

    socket.on("call_real_envido", async (payload: unknown, ack?: (res: GameActionResponse) => void) => {
      await this.handleGameAction(socket, ack, async (room, session) => {
        const parsed = BaseActionPayloadSchema.parse(payload);
        room.checkAndRegisterActionId(parsed.actionId);

        const { events } = room.executeGameCommand({
          type: "CALL_REAL_ENVIDO",
          playerId: session.playerId,
          actionId: parsed.actionId
        });

        this.emitRoomDomainEvents(room, events);
        return parsed.actionId;
      });
    });

    socket.on("call_falta_envido", async (payload: unknown, ack?: (res: GameActionResponse) => void) => {
      await this.handleGameAction(socket, ack, async (room, session) => {
        const parsed = BaseActionPayloadSchema.parse(payload);
        room.checkAndRegisterActionId(parsed.actionId);

        const { events } = room.executeGameCommand({
          type: "CALL_FALTA_ENVIDO",
          playerId: session.playerId,
          actionId: parsed.actionId
        });

        this.emitRoomDomainEvents(room, events);
        return parsed.actionId;
      });
    });

    socket.on("call_truco", async (payload: unknown, ack?: (res: GameActionResponse) => void) => {
      await this.handleGameAction(socket, ack, async (room, session) => {
        const parsed = BaseActionPayloadSchema.parse(payload);
        room.checkAndRegisterActionId(parsed.actionId);

        const { events } = room.executeGameCommand({
          type: "CALL_TRUCO",
          playerId: session.playerId,
          actionId: parsed.actionId
        });

        this.emitRoomDomainEvents(room, events);
        return parsed.actionId;
      });
    });

    socket.on("call_retruco", async (payload: unknown, ack?: (res: GameActionResponse) => void) => {
      await this.handleGameAction(socket, ack, async (room, session) => {
        const parsed = BaseActionPayloadSchema.parse(payload);
        room.checkAndRegisterActionId(parsed.actionId);

        const { events } = room.executeGameCommand({
          type: "CALL_RETRUCO",
          playerId: session.playerId,
          actionId: parsed.actionId
        });

        this.emitRoomDomainEvents(room, events);
        return parsed.actionId;
      });
    });

    socket.on("call_vale_cuatro", async (payload: unknown, ack?: (res: GameActionResponse) => void) => {
      await this.handleGameAction(socket, ack, async (room, session) => {
        const parsed = BaseActionPayloadSchema.parse(payload);
        room.checkAndRegisterActionId(parsed.actionId);

        const { events } = room.executeGameCommand({
          type: "CALL_VALE_CUATRO",
          playerId: session.playerId,
          actionId: parsed.actionId
        });

        this.emitRoomDomainEvents(room, events);
        return parsed.actionId;
      });
    });

    socket.on("accept_call", async (payload: unknown, ack?: (res: GameActionResponse) => void) => {
      await this.handleGameAction(socket, ack, async (room, session) => {
        const parsed = BaseActionPayloadSchema.parse(payload);
        room.checkAndRegisterActionId(parsed.actionId);

        const { events } = room.executeGameCommand({
          type: "ACCEPT_CALL",
          playerId: session.playerId,
          actionId: parsed.actionId
        });

        this.emitRoomDomainEvents(room, events);
        return parsed.actionId;
      });
    });

    socket.on("reject_call", async (payload: unknown, ack?: (res: GameActionResponse) => void) => {
      await this.handleGameAction(socket, ack, async (room, session) => {
        const parsed = BaseActionPayloadSchema.parse(payload);
        room.checkAndRegisterActionId(parsed.actionId);

        const { events } = room.executeGameCommand({
          type: "REJECT_CALL",
          playerId: session.playerId,
          actionId: parsed.actionId
        });

        this.emitRoomDomainEvents(room, events);
        return parsed.actionId;
      });
    });

    socket.on("fold", async (payload: unknown, ack?: (res: GameActionResponse) => void) => {
      await this.handleGameAction(socket, ack, async (room, session) => {
        const parsed = BaseActionPayloadSchema.parse(payload);
        room.checkAndRegisterActionId(parsed.actionId);

        const { events } = room.executeGameCommand({
          type: "FOLD",
          playerId: session.playerId,
          actionId: parsed.actionId
        });

        this.emitRoomDomainEvents(room, events);
        return parsed.actionId;
      });
    });

    // 6. Signals (2v2 Private Teammate Routing + Public Gesture + LT-216 Bluff/Accuse)
    socket.on("send_signal", async (payload: unknown, ack?: (res: any) => void) => {
      try {
        const session = this.socketSessions.get(socket.id);
        if (!session) throw new GameError(GameErrorCode.PLAYER_NOT_FOUND, "No seated session");
        const room = this.roomManager.findRoom(session.roomId);
        if (!room) throw new GameError(GameErrorCode.ROOM_NOT_FOUND, "Room not found");
        const parsed = SendSignalPayloadSchema.parse(payload);
        const { teammateSocketId, event } = await room.enqueueCommand(() => {
          if (this.roomManager.findRoom(session.roomId) !== room || this.socketSessions.get(socket.id) !== session || !room.players.some(player => player.id === session.playerId && player.socketId === socket.id && player.connected)) throw new GameError(GameErrorCode.PLAYER_NOT_FOUND, "Seat session changed");
          return room.handleSignal(session.playerId, parsed.signal, {
            isBluff: parsed.isBluff,
            fastPublic: parsed.fastPublic
          });
        });
        if (teammateSocketId && event) {
          this.io.to(teammateSocketId).emit("teammate_signal", event);
        }
        this.emitSignalGestures(room);
        ack?.({ success: true });
      } catch (error) {
        ack?.({ success: false, code: error instanceof GameError ? error.code : GameErrorCode.INVALID_SIGNAL, message: error instanceof Error ? error.message : "Invalid signal" });
      }
    });

    // 6.0b Public Signal Accusation ("¡Te vi la seña!" — LT-216)
    socket.on("accuse_signal", async (payload: unknown, ack?: (res: any) => void) => {
      try {
        const session = this.socketSessions.get(socket.id);
        if (!session) throw new GameError(GameErrorCode.PLAYER_NOT_FOUND, "No seated session");
        const room = this.roomManager.findRoom(session.roomId);
        if (!room) throw new GameError(GameErrorCode.ROOM_NOT_FOUND, "Room not found");
        const parsed = AccuseSignalPayloadSchema.parse(payload);
        const accusation = await room.enqueueCommand(() => {
          if (this.roomManager.findRoom(session.roomId) !== room || this.socketSessions.get(socket.id) !== session) {
            throw new GameError(GameErrorCode.PLAYER_NOT_FOUND, "Seat session changed");
          }
          room.checkAndRegisterActionId(parsed.actionId);
          return room.handleSignalAccusation(session.playerId, parsed.suspectPlayerId);
        });
        this.io.to(room.roomId).emit("signal_accusation", accusation);
        ack?.({ success: true, accusation });
      } catch (error) {
        ack?.({
          success: false,
          code: error instanceof GameError ? error.code : GameErrorCode.INVALID_SIGNAL,
          message: error instanceof Error ? error.message : "No se pudo acusar la seña."
        });
      }
    });

    // 6.1 Player Look (3x3 Matrix + Continuous Free Look LT-213/LT-228)
    socket.on("player_look", (payload: unknown) => {
      try {
        const session = this.socketSessions.get(socket.id);
        if (!session) return;

        const parsed = PlayerLookPayloadSchema.parse(payload);
        if (!this.gazeThrottle.allow(session.playerId)) return;
        // Broadcast to all other players in the room so their avatars rotate heads
        socket.to(session.roomId).emit("player_look_changed", {
          playerId: session.playerId,
          row: parsed.row,
          col: parsed.col,
          ...(parsed.yaw !== undefined ? { yaw: parsed.yaw } : {}),
          ...(parsed.pitch !== undefined ? { pitch: parsed.pitch } : {})
        });
      } catch {
        // Ignore invalid look packet
      }
    });

    // 6.1b Voice Burst Chunks (LT-128 / LT-141 / LT-168)
    socket.on("voice_burst_chunk", (payload: unknown, ack?: (res: any) => void) => {
      try {
        const session = this.socketSessions.get(socket.id);
        if (!session) {
          ack?.({ success: false, message: "No tenés asiento en la mesa." });
          return;
        }
        const room = this.roomManager.findRoom(session.roomId);
        const player = room?.players.find((p) => p.id === session.playerId);
        if (!room || !player || !player.connected) {
          ack?.({ success: false, message: "Mesa no disponible." });
          return;
        }
        const parsed = VoiceBurstChunkPayloadSchema.parse(payload);
        const decision = this.voiceBurstGate.allowChunk(
          session.playerId,
          parsed.burstId,
          parsed.seq,
          Boolean(parsed.isFinal)
        );
        if (!decision.allowed) {
          ack?.({ success: false, message: decision.reason ?? "Ráfaga rechazada." });
          return;
        }
        const voiceEvent: VoiceBurstEvent = {
          senderPlayerId: session.playerId,
          senderSeat: player.seat,
          burstId: parsed.burstId,
          seq: parsed.seq,
          rms: parsed.rms,
          pitchBand: parsed.pitchBand,
          ...(parsed.audioBase64 !== undefined ? { audioBase64: parsed.audioBase64 } : {}),
          ...(parsed.mimeType !== undefined ? { mimeType: parsed.mimeType } : {}),
          ...(parsed.isFinal !== undefined ? { isFinal: parsed.isFinal } : {}),
          timestamp: Date.now()
        };
        socket.to(room.roomId).emit("voice_burst", voiceEvent);
        ack?.({ success: true });
      } catch (error) {
        ack?.({
          success: false,
          message: error instanceof Error ? error.message : "Paquete de voz inválido."
        });
      }
    });

    // 6.2 Player Chat
    socket.on("send_chat", (payload: unknown) => {
      try {
        const session = this.socketSessions.get(socket.id);
        if (!session) return;

        const room = this.roomManager.findRoom(session.roomId);
        if (!room) return;

        const parsed = SendChatPayloadSchema.parse(payload);
        const text = parsed.text.trim();
        if (!text || !this.chatCooldown.allow(session.playerId)) return;
        const player = room.players.find((p) => p.id === session.playerId);
        const senderName = player ? player.displayName : "Jugador";

        const messageEvent = {
          id: crypto.randomUUID(),
          senderId: session.playerId,
          senderDisplayName: senderName,
          text,
          timestamp: Date.now(),
          isSystem: false
        };

        this.io.to(session.roomId).emit("chat_message", messageEvent);
      } catch {
        // Ignore invalid chat packet
      }
    });

    // 6.3 Public Table Emotes (Presentation-only, zero GameEngine / hand mutation)
    socket.on("send_emote", (payload: unknown, ack?: (res: any) => void) => {
      try {
        const session = this.socketSessions.get(socket.id);
        if (!session) {
          if (ack) {
            ack({
              success: false,
              code: GameErrorCode.PLAYER_NOT_FOUND,
              message: "No active session for socket"
            });
          }
          return;
        }

        const room = this.roomManager.findRoom(session.roomId);
        if (!room) {
          if (ack) {
            ack({
              success: false,
              code: GameErrorCode.ROOM_NOT_FOUND,
              message: "Room not found"
            });
          }
          return;
        }

        const parsed = SendEmotePayloadSchema.parse(payload);
        const event = room.handlePublicEmote(session.playerId, parsed.emote);

        this.io.to(room.roomId).emit("public_emote", event);
        if (ack) ack({ success: true, event });
      } catch (err: any) {
        if (ack) {
          ack({
            success: false,
            code: err instanceof GameError ? err.code : GameErrorCode.INVALID_CALL,
            message: err.message
          });
        }
      }
    });

    // 6.5 Spectator Mode (LT-082)
    socket.on("create_spectator_invite", async (payload: unknown, ack?: (response: unknown) => void) => {
      try {
        const parsed = CreateSpectatorInvitePayloadSchema.parse(payload);
        const session = this.socketSessions.get(socket.id);
        const room = session && this.roomManager.findRoom(session.roomId);
        if (!session || !room) throw new Error("No hay una sesión activa de jugador.");
        const invitation = await room.enqueueCommand(() => room.createSpectatorInvitation(session.playerId, socket.id, parsed.actionId, parsed.matchGeneration));
        ack?.({success:true,roomId:room.roomId,...invitation});
      } catch (error) { ack?.({success:false,message:error instanceof Error ? error.message : "No se pudo invitar."}); }
    });

    socket.on("join_as_spectator", async (payload: unknown, ack?: (res: any) => void) => {
      if (this.socketSessions.has(socket.id)) {
        if (ack) ack({ success: false, message: "Ya estás sentado como jugador en una sala." });
        return;
      }
      try {
        const parsed = JoinAsSpectatorPayloadSchema.parse(payload);
        const room = this.roomManager.findRoom(parsed.roomId);
        if (!room) {
          if (ack) ack({ success: false, message: "Sala no encontrada." });
          return;
        }
        if (room.status !== "PLAYING" || !room.engine) {
          if (ack) ack({ success: false, message: "La mesa no está en partida." });
          return;
        }
        const { invited, spectator } = await room.enqueueCommand(() => {
          if (!socket.connected || this.socketSessions.has(socket.id) || this.roomManager.findRoom(room.roomId) !== room || room.status !== "PLAYING") throw new Error("La partida o tu sesión ya no están disponibles.");
          if (parsed.invitationToken && parsed.spectatorSessionToken) throw new Error("Usá una invitación o una sesión, no ambas.");
          const invited = parsed.spectatorSessionToken
            ? room.invitedSpectatorSeats.resume(parsed.spectatorSessionToken, socket.id)
            : parsed.invitationToken ? room.invitedSpectatorSeats.join(parsed.invitationToken, socket.id, parsed.displayName) : room.invitedSpectatorSeats.forSocket(socket.id);
          const previousRoomId = this.spectatorRooms.get(socket.id);
          if (previousRoomId && previousRoomId !== room.roomId) {
            const previousRoom = this.roomManager.findRoom(previousRoomId);
            previousRoom?.invitedSpectatorSeats.release(socket.id);previousRoom?.removeSpectatorBySocket(socket.id);
            socket.leave(previousRoomId);if(previousRoom)this.broadcastSpectators(previousRoom);
          }
          if (invited && "previousSocketId" in invited && invited.previousSocketId && invited.previousSocketId !== socket.id) {
            const previousId = invited.previousSocketId as string;
            this.spectatorRooms.delete(previousId); room.removeSpectatorBySocket(previousId);
            const previous = this.io.sockets.sockets.get(previousId); previous?.leave(room.roomId); previous?.disconnect(true);
          }
          const spectator = room.addSpectator(`spec_${crypto.randomUUID().substring(0, 8)}`, invited?.displayName ?? parsed.displayName, socket.id);
          this.cancelQueuedSearch(socket.id);this.spectatorRooms.set(socket.id, room.roomId);socket.join(room.roomId);
          return {invited,spectator};
        });
        const spectatorId = spectator.id;

        if (ack) {
          ack({
            success: true,
            roomId: room.roomId,
            code: room.code,
            spectatorId,
            invitedSeat: invited?.seat,
            spectatorSessionToken: invited?.sessionToken,
            status: room.status
          });
        }
        this.broadcastSpectators(room);
        const view = room.getSpectatorView();
        if (view) socket.emit("game_state_updated", view);
      } catch (err: any) {
        if (ack) ack({ success: false, message: err.message });
      }
    });

    // 6.6 Online Tournaments (LT-079)
    socket.on("list_tournaments", (ack?: (res: any) => void) => {
      try {
        const tournaments = this.tournamentManager.listTournaments();
        if (ack) ack({ success: true, tournaments });
      } catch (err: any) {
        if (ack) ack({ success: false, message: err.message });
      }
    });

    socket.on("create_tournament", (payload: unknown, ack?: (res: any) => void) => {
      try {
        const parsed = CreateTournamentPayloadSchema.parse(payload);
        const organizerId = `p_${crypto.randomUUID().substring(0, 8)}`;
        const tournament = this.tournamentManager.createTournament(
          parsed.name,
          parsed.maxPlayers,
          parsed.targetScore,
          organizerId,
          parsed.organizerName
        );
        this.io.emit("tournaments_updated", this.tournamentManager.listTournaments());
        if (ack) ack({ success: true, tournament, participantId: organizerId });
      } catch (err: any) {
        if (ack) ack({ success: false, message: err.message });
      }
    });

    socket.on("join_tournament", (payload: unknown, ack?: (res: any) => void) => {
      try {
        const parsed = JoinTournamentPayloadSchema.parse(payload);
        const participantId = `p_${crypto.randomUUID().substring(0, 8)}`;
        const tournament = this.tournamentManager.joinTournament(
          parsed.tournamentId,
          participantId,
          parsed.displayName
        );
        this.io.emit("tournaments_updated", this.tournamentManager.listTournaments());
        if (ack) ack({ success: true, tournament, participantId });
      } catch (err: any) {
        if (ack) ack({ success: false, message: err.message });
      }
    });

    socket.on("report_tournament_match", (payload: unknown, ack?: (res: any) => void) => {
      try {
        const parsed = ReportTournamentMatchPayloadSchema.parse(payload);
        const tournament = this.tournamentManager.reportMatchWinner(
          parsed.tournamentId,
          parsed.matchId,
          parsed.winnerId
        );
        this.io.emit("tournaments_updated", this.tournamentManager.listTournaments());
        if (ack) ack({ success: true, tournament });
      } catch (err: any) {
        if (ack) ack({ success: false, message: err.message });
      }
    });

    // 6.7 Latency Ping Check & Explicit Leave Room (LT-089 & LT-091)
    socket.on("ping_check", (ack?: (res: { ok: boolean; ts: number }) => void) => {
      if (ack) ack({ ok: true, ts: Date.now() });
    });

    socket.on("leave_room", async (payloadOrAck: unknown, providedAck?: (res: LeaveRoomResponse) => void) => {
      const legacy = typeof payloadOrAck === "function";
      const ack = legacy ? payloadOrAck as (res: LeaveRoomResponse) => void : providedAck;
      try {
        const parsed = legacy ? null : LeaveRoomPayloadSchema.parse(payloadOrAck);
        const specRoomId = this.spectatorRooms.get(socket.id);
        if (specRoomId) {
          if (parsed && parsed.roomId !== specRoomId) throw new Error("La solicitud no corresponde a tu mesa.");
          this.spectatorRooms.delete(socket.id);
          const room = this.roomManager.findRoom(specRoomId);
          room?.invitedSpectatorSeats.release(socket.id);
          room?.removeSpectatorBySocket(socket.id);
          socket.leave(specRoomId);
          if (room) this.broadcastSpectators(room);
          ack?.({ success: true, abandonmentRegistered: false });
          return;
        }
        const session = this.socketSessions.get(socket.id);
        if (!session) { ack?.({ success: true, abandonmentRegistered: false }); return; }
        if (parsed && parsed.roomId !== session.roomId) throw new Error("La solicitud no corresponde a tu mesa.");
        const room = this.roomManager.findRoom(session.roomId);
        let abandonmentRegistered = false;
        if (room) {
          await room.enqueueCommand(() => {
            if (this.socketSessions.get(socket.id) !== session) return;
            if (!parsed && room.status !== "LOBBY") throw new Error("Actualizá el juego antes de abandonar la mesa.");
            if (parsed && parsed.matchGeneration === undefined && room.status !== "LOBBY") throw new Error("La partida aún no está sincronizada.");
            if (parsed?.matchGeneration !== undefined) abandonmentRegistered = room.registerAbandonment(session.playerId, socket.id, parsed.matchGeneration);
            const leavingPlayer = room.players.find((p) => p.id === session.playerId);
            if (abandonmentRegistered) {
              void this.persistenceStore.recordAbandonment({
                roomId: room.roomId,
                matchGeneration: parsed?.matchGeneration ?? room.getRematchVote().matchGeneration,
                userId: leavingPlayer?.userId ?? null,
                playerId: session.playerId,
                roundNumber: room.engine?.getState().roundNumber ?? 0,
                recordedAt: Date.now()
              }).catch(() => {});
            }
            this.voiceBurstGate.clear(session.playerId);
            this.socketSessions.delete(socket.id);
            room.disconnectPlayer(socket.id);
            socket.leave(room.roomId);
            this.io.to(room.roomId).emit("player_disconnected", { playerId: session.playerId });
            if (room.status === "LOBBY") this.broadcastLobbyUpdate(room);
            else this.broadcastGameState(room);
          });
        } else this.socketSessions.delete(socket.id);
        ack?.({ success: true, abandonmentRegistered });
      } catch (error) {
        ack?.({ success: false, message: error instanceof Error ? error.message : "No se pudo salir de la mesa." });
      }
    });

    // 7. Disconnect
    socket.on("disconnect", () => {
      this.cancelQueuedSearch(socket.id);
      this.searchResults.delete(socket.id);
      this.hallChatCooldown.delete(socket.id);
      const specRoomId = this.spectatorRooms.get(socket.id);
      if (specRoomId) {
        this.spectatorRooms.delete(socket.id);
        const specRoom = this.roomManager.findRoom(specRoomId);
        specRoom?.invitedSpectatorSeats.disconnect(socket.id);
        specRoom?.removeSpectatorBySocket(socket.id);
        if (specRoom) this.broadcastSpectators(specRoom);
      }
      const session = this.socketSessions.get(socket.id);
      if (!session) return;
      this.voiceBurstGate.clear(session.playerId);

      const room = this.roomManager.findRoom(session.roomId);
      if (room) {
        room.disconnectPlayer(socket.id);
        this.io.to(room.roomId).emit("player_disconnected", { playerId: session.playerId });

        // If all players disconnected, ensure inactivity timer is active
        const hasConnected = room.players.some(p => p.connected);
        if (!hasConnected) {
          this.roomManager.resetRoomInactivityTimer(room.roomId);
        } else if (room.status === "LOBBY") {
          this.broadcastLobbyUpdate(room);
        } else {
          this.broadcastGameState(room);
        }
      }

      this.socketSessions.delete(socket.id);
      // Do not reset cooldown on reconnect: playerId remains stable.
      // Expired entries are pruned automatically when the map grows.
    });
  }

  private async handleGameAction(
    socket: Socket,
    ack: ((res: GameActionResponse) => void) | undefined,
    action: (room: GameRoom, session: SocketSession) => Promise<string>
  ): Promise<void> {
    const session = this.socketSessions.get(socket.id);
    if (!session) {
      if (ack) {
        ack({
          success: false,
          code: GameErrorCode.PLAYER_NOT_FOUND,
          message: "No active session for socket"
        });
      }
      return;
    }

    const room = this.roomManager.findRoom(session.roomId);
    if (!room) {
      if (ack) {
        ack({
          success: false,
          code: GameErrorCode.ROOM_NOT_FOUND,
          message: "Room not found"
        });
      }
      return;
    }

    const participant = room.players.find(p => p.id === session.playerId);
    if (!participant || !participant.connected || participant.socketId !== socket.id) {
      this.socketSessions.delete(socket.id);
      if (ack) ack({ success: false, code: GameErrorCode.PLAYER_NOT_FOUND,
        message: "Session was replaced by a newer connection" });
      return;
    }

    try {
      const actionId = await room.enqueueCommand(() => {
        // Recheck inside the serialized command queue: ownership may change
        // while another command is waiting to execute.
        if (participant.socketId !== socket.id || !participant.connected) {
          throw new GameError(GameErrorCode.PLAYER_NOT_FOUND, "Session is no longer active");
        }
        return action(room, session);
      });
      this.roomManager.resetRoomInactivityTimer(room.roomId);

      if (ack) ack({ success: true, actionId });
      this.broadcastGameState(room);
    } catch (err: any) {
      if (ack) {
        const code = err instanceof GameError ? err.code : GameErrorCode.INVALID_CALL;
        ack({ success: false, code, message: err.message });
      }
    }
  }

  private broadcastLobbyUpdate(room: GameRoom): void {
    this.io.to(room.roomId).emit("lobby_updated", {
      roomId: room.roomId,
      code: room.code,
      status: room.status,
      config: room.config,
      players: room.players.map(p => ({
        id: p.id,
        displayName: p.displayName,
        teamId: p.teamId,
        seat: p.seat,
        connected: p.connected,
        ready: p.ready
      }))
    });
    this.scheduleHallSnapshotBroadcast();
  }

  private emitSignalGestures(room: GameRoom): void {
    for(const event of room.drainSignalGestures())this.io.to(room.roomId).emit("signal_gesture",event);
  }

  private broadcastSpectators(room: GameRoom): void {
    this.io.to(room.roomId).emit("spectators_updated", {
      roomId: room.roomId,
      spectators: room.spectators.map(({ id, displayName }) => ({ id, displayName }))
    });
    this.scheduleHallSnapshotBroadcast();
  }

  private broadcastGameState(room: GameRoom): void {
    if (!room.engine) return;
    const state = room.engine.getState();
    if (
      room.roomKind === "STANDARD" &&
      state.phase === "RUSSIAN_ROULETTE_PUNISHMENT" &&
      this.lastRoulettePulseRound.get(room.roomId) !== state.roundNumber
    ) {
      this.lastRoulettePulseRound.set(room.roomId, state.roundNumber);
      this.io.to(SocketGateway.HALL_OBSERVERS_ROOM).emit("table_activity_pulse", {
        pulseId: `pulse_${crypto.randomUUID().slice(0, 12)}`,
        roomId: room.roomId,
        code: room.code,
        type: "ROULETTE_TRIGGERED",
        label: "¡Ruleta Rusa en curso!",
        timestamp: Date.now()
      } satisfies TableActivityPulse);
    }
    if (state.phase === "MATCH_END" && state.winnerTeamId) {
      const generation = room.getRematchVote().matchGeneration;
      const teams = room.teams.map(team => room.players.filter(p => p.teamId === team.id).map(p => p.sessionToken));
      const eligible = room.roomKind === "STANDARD" && room.botPlayers.length === 0 && room.players.length === room.getMaxPlayers() && !room.getAbandonments().some(a => a.matchGeneration === generation);
      this.sessionRatings.complete(room, generation, teams, room.teams.findIndex(team => team.id === state.winnerTeamId), eligible);

      const closureReceipt = `${room.roomId}:${generation}`;
      if (!this.persistedClosures.has(closureReceipt)) {
        this.persistedClosures.add(closureReceipt);
        const scoreTeamA = room.teams.find(t => t.id === "team_a")?.score ?? 0;
        const scoreTeamB = room.teams.find(t => t.id === "team_b")?.score ?? 0;
        const abandonedIds = new Set(room.getAbandonments().filter(a => a.matchGeneration === generation).map(a => a.playerId));
        void this.persistenceStore.recordMatchClosure({
          closureReceipt,
          roomId: room.roomId,
          matchGeneration: generation,
          roomKind: room.roomKind,
          mode: room.config.mode,
          targetScore: room.config.targetScore,
          rulesVersion: room.config.withFlor ? "truco-ar-flor-v1" : "truco-ar-classic-v1",
          winnerTeamId: state.winnerTeamId as "team_a" | "team_b",
          scoreTeamA,
          scoreTeamB,
          startedAt: room.createdAt,
          finishedAt: Date.now(),
          competitiveEligible: eligible,
          participants: room.players.map(p => ({
            seat: p.seat,
            userId: p.userId ?? null,
            playerId: p.id,
            displayName: p.displayName,
            teamId: p.teamId as "team_a" | "team_b",
            isBot: p.id.startsWith("bot_"),
            abandoned: abandonedIds.has(p.id)
          }))
        }).catch(() => {});
      }
    }

    this.broadcastSpectators(room);
    this.io.to(room.roomId).emit("rematch_updated", room.getRematchVote());

    for (const player of room.players) {
      if (player.connected && player.socketId) {
        const playerView = room.getPlayerView(player.id);
        this.io.to(player.socketId).emit("game_state_updated", playerView);
      }
    }

    if (room.spectators.length > 0) {
      const spectatorView = room.getSpectatorView();
      if (spectatorView) {
        for (const spec of room.spectators) {
          this.io.to(spec.socketId).emit("game_state_updated", spectatorView);
        }
      }
    }

    // Anti-AFK configurable turn timer (LT-081)
    room.scheduleTurnTimeoutIfNeeded((events) => {
      this.emitRoomDomainEvents(room, events);
      this.broadcastGameState(room);
    });

    // Advance between rounds deterministically for human-only and mixed rooms
    room.scheduleRoundAdvanceIfNeeded((events) => {
      this.emitRoomDomainEvents(room, events);
      this.broadcastGameState(room);
    });

    const emitBotSignal = (delivery: { teammateSocketId: string; event: import("@liars-truco/shared").TeammateSignalEvent }) => {
      this.io.to(delivery.teammateSocketId).emit("teammate_signal", delivery.event);
      this.emitSignalGestures(room);
    };
    for (const delivery of room.collectBotSignals(emitBotSignal)) emitBotSignal(delivery);

    // Trigger AI bot reactions for all bots in room
    for (const bot of room.botPlayers) {
      bot.notifyStateChange((events) => {
        this.emitRoomDomainEvents(room, events);
        this.broadcastGameState(room);
      });
    }

    this.scheduleHallSnapshotBroadcast();
  }
}
