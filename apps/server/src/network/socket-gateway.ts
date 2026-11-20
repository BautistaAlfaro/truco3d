import crypto from "node:crypto";
import { Server as SocketIOServer, Socket } from "socket.io";
import {
  BaseActionPayloadSchema,
  CreateDemoRoomPayloadSchema,
  CreateRoomPayloadSchema,
  CreateTournamentPayloadSchema,
  GameActionResponse,
  GameError,
  GameErrorCode,
  JoinAsSpectatorPayloadSchema,
  JoinRoomPayloadSchema,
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
  SignalType
} from "@liars-truco/shared";
import { createPerfectDemoHand } from "../domain/demo-bot-policy.js";
import { GameRoom } from "../domain/game-room.js";
import { ORIGINAL_BOT_CAST } from "../domain/original-bot-cast.js";
import { RoomManager } from "../domain/room-manager.js";
import { TournamentManager } from "../domain/tournament-manager.js";
import { ChatCooldown } from "../domain/chat-cooldown.js";
import { GazeThrottle } from "../domain/gaze-throttle.js";

interface SocketSession {
  roomId: string;
  playerId: string;
  sessionToken: string;
}

export class SocketGateway {
  private readonly io: SocketIOServer;
  private readonly roomManager: RoomManager;
  private readonly tournamentManager = new TournamentManager();
  private readonly socketSessions: Map<string, SocketSession> = new Map();
  private readonly spectatorRooms: Map<string, string> = new Map();
  private readonly chatCooldown = new ChatCooldown();
  private readonly gazeThrottle = new GazeThrottle();

  constructor(io: SocketIOServer, roomManager: RoomManager) {
    this.io = io;
    this.roomManager = roomManager;
    this.registerHandlers();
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
            mode: parsed.mode
          },
          "STANDARD",
          parsed.turnTimeoutMs ?? 0
        );

        const playerId = `p_${crypto.randomUUID().substring(0, 8)}`;
        const sessionToken = crypto.randomUUID();

        const player = room.addPlayer(playerId, parsed.displayName, socket.id, sessionToken);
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
          mode: is2v2 ? "2V2" : "1V1"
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
        this.io.to(room.roomId).emit("game_started", { events });
        this.broadcastGameState(room);
        createdRoomId = null;
        if (ack) ack(response);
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
          seededHands: {
            [human.id]: createPerfectDemoHand()
          }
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

    // 1.4 Quick Matchmaking (LT-076)
    socket.on("quick_match", async (payload: unknown, ack?: (res: any) => void) => {
      if (this.socketSessions.has(socket.id)) {
        if (ack) ack({ success: false, message: "Ya estás conectado a una sala. Desconectate para cambiar de mesa." });
        return;
      }
      try {
        const parsed = QuickMatchPayloadSchema.parse(payload);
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
        const player = room.addPlayer(playerId, parsed.displayName, socket.id, sessionToken);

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
          player = room.addPlayer(playerId, parsed.displayName, socket.id, sessionToken);
        }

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

        return parsed.actionId;
      });
    });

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

        for (const ev of events) this.io.to(room.roomId).emit("domain_event", ev);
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

        for (const ev of events) this.io.to(room.roomId).emit("domain_event", ev);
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

        for (const ev of events) this.io.to(room.roomId).emit("domain_event", ev);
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

        for (const ev of events) this.io.to(room.roomId).emit("domain_event", ev);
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

        for (const ev of events) this.io.to(room.roomId).emit("domain_event", ev);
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

        for (const ev of events) this.io.to(room.roomId).emit("domain_event", ev);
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

        for (const ev of events) this.io.to(room.roomId).emit("domain_event", ev);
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

        for (const ev of events) this.io.to(room.roomId).emit("domain_event", ev);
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

        for (const ev of events) this.io.to(room.roomId).emit("domain_event", ev);
        return parsed.actionId;
      });
    });

    // 6. Signals (2v2 Private Teammate Routing)
    socket.on("send_signal", (payload: unknown, ack?: (res: any) => void) => {
      try {
        const session = this.socketSessions.get(socket.id);
        if (!session) return;

        const room = this.roomManager.findRoom(session.roomId);
        if (!room) return;

        const parsed = SendSignalPayloadSchema.parse(payload);
        const { teammateSocketId, event } = room.handleSignal(session.playerId, parsed.signal);

        // Emit strictly to teammate socket! Opponents never receive this packet.
        this.io.to(teammateSocketId).emit("teammate_signal", event);

        if (ack) ack({ success: true });
      } catch (err: any) {
        if (ack) {
          ack({
            success: false,
            code: err instanceof GameError ? err.code : GameErrorCode.INVALID_SIGNAL,
            message: err.message
          });
        }
      }
    });

    // 6.1 Player Look (3x3 Matrix Head Sync)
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
          col: parsed.col
        });
      } catch {
        // Ignore invalid look packet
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
    socket.on("join_as_spectator", (payload: unknown, ack?: (res: any) => void) => {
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
        const previousRoomId = this.spectatorRooms.get(socket.id);
        if (previousRoomId && previousRoomId !== room.roomId) {
          const previousRoom = this.roomManager.findRoom(previousRoomId);
          previousRoom?.removeSpectatorBySocket(socket.id);
          socket.leave(previousRoomId);
          if (previousRoom) this.broadcastSpectators(previousRoom);
        }
        const spectator = room.addSpectator(`spec_${crypto.randomUUID().substring(0, 8)}`, parsed.displayName, socket.id);
        const spectatorId = spectator.id;
        this.spectatorRooms.set(socket.id, room.roomId);
        socket.join(room.roomId);

        if (ack) {
          ack({
            success: true,
            roomId: room.roomId,
            code: room.code,
            spectatorId,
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

    socket.on("leave_room", (ack?: (res: { success: boolean }) => void) => {
      const specRoomId = this.spectatorRooms.get(socket.id);
      if (specRoomId) {
        this.spectatorRooms.delete(socket.id);
        const specRoom = this.roomManager.findRoom(specRoomId);
        specRoom?.removeSpectatorBySocket(socket.id);
        if (specRoom) this.broadcastSpectators(specRoom);
        socket.leave(specRoomId);
      }

      const session = this.socketSessions.get(socket.id);
      if (session) {
        const room = this.roomManager.findRoom(session.roomId);
        this.socketSessions.delete(socket.id);
        if (room) {
          room.disconnectPlayer(socket.id);
          socket.leave(room.roomId);
          this.io.to(room.roomId).emit("player_disconnected", { playerId: session.playerId });
          if (room.status === "LOBBY") {
            this.broadcastLobbyUpdate(room);
          } else {
            this.broadcastGameState(room);
          }
        }
      }

      if (ack) ack({ success: true });
    });

    // 7. Disconnect
    socket.on("disconnect", () => {
      const specRoomId = this.spectatorRooms.get(socket.id);
      if (specRoomId) {
        this.spectatorRooms.delete(socket.id);
        const specRoom = this.roomManager.findRoom(specRoomId);
        specRoom?.removeSpectatorBySocket(socket.id);
        if (specRoom) this.broadcastSpectators(specRoom);
      }
      const session = this.socketSessions.get(socket.id);
      if (!session) return;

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
  }

  private broadcastSpectators(room: GameRoom): void {
    this.io.to(room.roomId).emit("spectators_updated", {
      roomId: room.roomId,
      spectators: room.spectators.map(({ id, displayName }) => ({ id, displayName }))
    });
  }

  private broadcastGameState(room: GameRoom): void {
    if (!room.engine) return;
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
      for (const ev of events) {
        this.io.to(room.roomId).emit("domain_event", ev);
      }
      this.broadcastGameState(room);
    });

    // Advance between rounds deterministically for human-only and mixed rooms
    room.scheduleRoundAdvanceIfNeeded((events) => {
      for (const ev of events) {
        this.io.to(room.roomId).emit("domain_event", ev);
      }
      this.broadcastGameState(room);
    });

    // Trigger AI bot reactions for all bots in room
    for (const bot of room.botPlayers) {
      bot.notifyStateChange((events) => {
        for (const ev of events) {
          this.io.to(room.roomId).emit("domain_event", ev);
        }
        this.broadcastGameState(room);
      });
    }
  }
}
