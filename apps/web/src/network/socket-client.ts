import { VisualGestureBuffer } from "../lib/visual-gestures";
import { HapticGate } from "../lib/touch-gameplay";
import { io, Socket } from "socket.io-client";
import { getConfirmActiveLeave, requestLeaveConfirmation } from "../lib/leave-confirmation";
import { createActionId } from "./action-id";
import { buildResumeSession } from "./resume-session";
import {
  InvitedSpectatorSeat,
  BotSkillTier,
  ChatMessageEvent,
  EnvidoCall,
  GameActionResponse,
  GameDomainEvent,
  GameErrorCode,
  HallChatMessageEvent,
  LobbyHallSnapshot,
  PlayerGameView,
  PublicEmoteEvent,
  PublicEmoteType,
  PublicRoomSummary,
  RematchVoteSnapshot,
  SpectatorRosterSnapshot,
  RematchVoteResponse,
  LeaveRoomResponse,
  SignalType,
  SignalAccusationEvent,
  SignalGestureEventSchema,
  TableActivityPulse,
  TournamentBracket,
  TrucoCall,
  VoiceBurstChunkPayload,
  VoiceBurstEvent
} from "@liars-truco/shared";
import { LobbyInfo, useGameStore } from "../store/game-store";
import { trackEvent } from "../lib/analytics";
import { presentationBus } from "../presentation/presentation-bus";

const SESSION_STORAGE_KEY = "liars_truco_session";
const AUTH_SESSION_TOKEN_KEY = "lt_auth_session_token";

function readAuthSessionToken(): string | undefined {
  if (typeof window === "undefined") return undefined;
  try {
    const val = window.localStorage.getItem(AUTH_SESSION_TOKEN_KEY)?.trim();
    return val && val.length >= 16 ? val : undefined;
  } catch {
    return undefined;
  }
}

interface PersistedSession {
  roomCode: string;
  sessionToken: string;
  displayName: string;
  isBotRoom: boolean;
}

function savePersistedSession(data: PersistedSession): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota or private-mode restrictions
  }
}

function loadPersistedSession(): PersistedSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as PersistedSession;
  } catch {
    return null;
  }
}

export function clearPersistedSession(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
  } catch {
    // Ignore storage restrictions
  }
}

export type RoomSessionResponse =
  | {
      readonly success: true;
      readonly roomId: string;
      readonly code: string;
      readonly playerId: string;
      readonly sessionToken: string;
      readonly teamId: string;
      readonly seat: number;
    }
  | {
      readonly success: false;
      readonly code?: GameErrorCode;
      readonly message: string;
    };

export type SignalResponse =
  | { readonly success: true }
  | {
      readonly success: false;
      readonly code?: GameErrorCode;
      readonly message: string;
    };

type GameActionEventName =
  | "play_card"
  | "call_flor" | "pass_flor" | "call_contraflor" | "call_contraflor_al_resto"
  | "call_envido"
  | "call_real_envido"
  | "call_falta_envido"
  | "call_truco"
  | "call_retruco"
  | "call_vale_cuatro"
  | "accept_call"
  | "reject_call"
  | "fold";

const COMMAND_ACK_TIMEOUT_MS = 10000;
const PENDING_FALLBACK_CLEAR_MS = 1500;

export const formatEnvidoCall = (call?: EnvidoCall | string): string => {
  switch (call?.toUpperCase()) {
    case "ENVIDO":
      return "Envido";
    case "REAL_ENVIDO":
      return "Real Envido";
    case "FALTA_ENVIDO":
      return "Falta Envido";
    default:
      return "Envido";
  }
};

export const formatTrucoCall = (call?: TrucoCall | string): string => {
  switch (call?.toUpperCase()) {
    case "TRUCO":
      return "Truco";
    case "RETRUCO":
      return "Retruco";
    case "VALE_CUATRO":
      return "Vale Cuatro";
    default:
      return "Truco";
  }
};

class SocketClient {
  private socket: Socket | null = null;
  private readonly hapticGate = new HapticGate();
  private matchmakingToken: string | undefined;
  private pendingSearch: { searchId: string; finish: (session?: RoomSessionResponse, error?: string) => void } | null = null;
  private readonly serverUrl: string;
  private readonly visualGestures = new VisualGestureBuffer();
  private readonly signalTimers: Set<ReturnType<typeof setTimeout>> = new Set();
  private readonly emoteTimers: Set<ReturnType<typeof setTimeout>> = new Set();
  private readonly pendingClearTimers: Set<ReturnType<typeof setTimeout>> = new Set();
  private pingInterval: ReturnType<typeof setInterval> | null = null;
  private voiceBurstHandler: ((event: VoiceBurstEvent) => void) | null = null;

  public setVoiceBurstHandler(handler: ((event: VoiceBurstEvent) => void) | null): void {
    this.voiceBurstHandler = handler;
  }

  constructor() {
    this.serverUrl =
      process.env.NEXT_PUBLIC_GAME_SERVER_URL || "http://localhost:3001";
  }

  private clearActiveTimers(): void {
    this.visualGestures.reset();
    useGameStore.getState().setSignalGestures({});
    this.signalTimers.forEach((timerId) => clearTimeout(timerId));
    this.signalTimers.clear();
    this.emoteTimers.forEach((timerId) => clearTimeout(timerId));
    this.emoteTimers.clear();
    this.pendingClearTimers.forEach((timerId) => clearTimeout(timerId));
    this.pendingClearTimers.clear();
    if (this.pingInterval) {
      clearInterval(this.pingInterval);
      this.pingInterval = null;
    }
  }

  private measurePing(): void {
    if (!this.socket || !this.socket.connected) return;
    const started = performance.now();
    this.socket.emit("ping_check", (res?: { ok?: boolean }) => {
      if (res?.ok) {
        const ms = Math.max(1, Math.round(performance.now() - started));
        useGameStore.getState().setLatencyMs(ms);
      }
    });
  }

  private clearPendingActionIfMatches(actionId: string): void {
    const store = useGameStore.getState();
    if (store.pendingActionId === actionId) {
      store.setPendingActionId(null);
    }
  }

  private handleDomainEvent(event: GameDomainEvent): void {
    const store = useGameStore.getState();
    if (event.type === "TRUCO_CALLED" || event.type === "ENVIDO_CALLED") {
      const state = store.gameState;
      const key = `${store.roomId}:${store.rematchVote?.matchGeneration ?? 0}:${state?.roundNumber}:${event.type}:${event.callerPlayerId}:${event.call}`;
      const nav = typeof navigator === "undefined" ? null : navigator;
      this.hapticGate.deliver(key, {
        enabled: store.accessibilitySettings.touchHaptics,
        reduced: store.accessibilitySettings.reduceEffects,
        coarse: typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(pointer: coarse)").matches,
        visible: typeof document !== "undefined" && document.visibilityState === "visible",
        activated: nav?.userActivation?.hasBeenActive ?? false,
        seated: !!state?.players.some(player => player.id === store.playerId),
        vibrate: typeof nav?.vibrate === "function" ? duration => nav.vibrate(duration) : undefined
      });
    }
    const gamePlayers = store.gameState?.players || [];
    const lobbyPlayers = store.lobbyInfo?.players || [];

    const getPlayerName = (id: string): string => {
      const fromGame = gamePlayers.find((p) => p.id === id)?.displayName;
      if (fromGame) return fromGame;
      const fromLobby = lobbyPlayers.find((p) => p.id === id)?.displayName;
      return fromLobby || "Jugador";
    };

    let logText: string | null = null;
    switch (event.type) {
      case "FLOR_DECLARED": logText=`[FLOR] ${getPlayerName(event.playerId)}: ${event.hasFlor?"Flor":"sin Flor"}.`;break;
      case "FLOR_CALLED": logText=`[FLOR] ${getPlayerName(event.callerPlayerId)}: ${event.call.replaceAll("_"," ")}.`;break;
      case "FLOR_RESOLVED": logText=`[FLOR] ${event.points} puntos para ${store.gameState?.teams.find(team=>team.id===event.winnerTeamId)?.name ?? event.winnerTeamId}${event.declined?" (achico)":""}.`;break;

      case "CARD_PLAYED": {
        const pName = getPlayerName(event.playerId);
        logText = `[MESA] ${pName} jugó ${event.card.value} de ${event.card.suit.toLowerCase()}.`;
        break;
      }
      case "ENVIDO_CALLED": {
        const pName = getPlayerName(event.callerPlayerId);
        logText = `[ENVIDO] ${pName} cantó ${formatEnvidoCall(event.call)}.`;
        break;
      }
      case "ENVIDO_ACCEPTED": {
        logText = `[ENVIDO] ${getPlayerName(event.responderPlayerId)} dijo ¡Quiero!`;
        break;
      }
      case "ENVIDO_REJECTED": {
        logText = `[ENVIDO] ${getPlayerName(event.responderPlayerId)} dijo No Quiero (+${event.pointsAwarded} pts).`;
        break;
      }
      case "ENVIDO_RESOLVED": {
        logText = `[ENVIDO] ${getPlayerName(event.winnerPlayerId)} ganó el envido (+${event.points} pts).`;
        break;
      }
      case "TRUCO_CALLED": {
        const pName = getPlayerName(event.callerPlayerId);
        logText = `[TRUCO] ${pName} cantó ${formatTrucoCall(event.call)}.`;
        break;
      }
      case "TRUCO_ACCEPTED": {
        logText = `[TRUCO] ${getPlayerName(event.responderPlayerId)} dijo ¡Quiero! En juego: ${formatTrucoCall(event.level)}.`;
        break;
      }
      case "TRUCO_REJECTED": {
        logText = `[TRUCO] ${getPlayerName(event.responderPlayerId)} dijo No Quiero (+${event.pointsAwarded} pts).`;
        break;
      }
      case "TRICK_COMPLETED": {
        if (event.winnerTeamId === "TIE") {
          logText = `[BAZA] Baza ${event.trickNumber}: Parda (empate).`;
        } else {
          const pName = event.winnerPlayerId
            ? getPlayerName(event.winnerPlayerId)
            : event.winnerTeamId;
          logText = `[BAZA] Baza ${event.trickNumber} ganada por ${pName}.`;
        }
        break;
      }
      case "PLAYER_FOLDED": {
        logText = `[MAZO] ${getPlayerName(event.playerId)} se fue al mazo (+${event.pointsAwarded} pts).`;
        break;
      }
      case "ROUND_STARTED": {
        logText = `[SISTEMA] Mano #${event.roundNumber} iniciada.`;
        break;
      }
      case "ROUND_COMPLETED": {
        const teamName = event.winnerTeamId === "team_a" ? "Nosotros" : "Ellos";
        logText = `[SISTEMA] Mano finalizada. Puntos para ${teamName} (+${event.pointsAwarded} pts).`;
        break;
      }
    }

    if (logText) {
      store.addChatMessage({
        id: `sys_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        senderId: "system",
        senderDisplayName: "SISTEMA",
        text: logText,
        timestamp: Date.now(),
        isSystem: true
      });
    }
  }

  public connect(): Socket {
    if (this.socket) return this.socket;

    this.socket = io(this.serverUrl, {
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000
    });

    this.socket.on("connect", () => {
      const store = useGameStore.getState();
      store.setConnected(true);
      this.measurePing();
      if (!this.pingInterval) {
        this.pingInterval = setInterval(() => this.measurePing(), 10000);
      }
      const spectator = store.spectatorSession;
      if (spectator) {
        void this.joinAsSpectator(spectator.roomId, spectator.displayName, true).catch(error => {
          const current = useGameStore.getState();
          if (current.spectatorSession !== spectator) return;
          current.resetGame();
          useGameStore.getState().setLastError(error instanceof Error ? error.message : "No se pudo volver a mirar la mesa.");
        });
        return;
      }
      const resume = buildResumeSession(store);
      if (resume) {
        // Transport reconnects do not automatically restore a server-side
        // SocketGateway session. Ask the server to validate the original token.
        this.socket?.timeout(8000).emit("join_room", {
          roomId: resume.roomId,
          displayName: resume.displayName,
          sessionToken: resume.sessionToken
        }, (error: Error | null, result: RoomSessionResponse | undefined) => {
          const current = useGameStore.getState();
          // Ignore an outdated ACK if the user has switched or left the table.
          if (current.roomId !== resume.roomId || current.sessionToken !== resume.sessionToken) return;

          if (error) {
            current.setLastError("No se pudo reconectar a la mesa. Revisá tu conexión.");
            return;
          }
          if (!result?.success || result.playerId !== resume.expectedPlayerId) {
            const message = !result?.success ? (result?.message || "La sala ya no está disponible.")
              : "La sesión anterior ya no es válida.";
            current.resetGame();
            useGameStore.setState({ sessionToken: null, playerId: null, teamId: null, seat: null, displayName: "" });
            useGameStore.getState().setLastError(message);
            return;
          }
          current.setSession({
            roomId: result.roomId,
            roomCode: result.code,
            sessionToken: result.sessionToken,
            playerId: result.playerId,
            teamId: result.teamId,
            seat: result.seat,
            displayName: resume.displayName
          });
        });
      } else {
        const saved = loadPersistedSession();
        if (saved && !saved.isBotRoom && saved.roomCode && saved.sessionToken) {
          const alreadyInRoom = store.roomCode === saved.roomCode && store.sessionToken === saved.sessionToken;
          if (!alreadyInRoom || store.gameState) {
            void this.joinRoom(saved.roomCode, saved.displayName, saved.sessionToken).catch(() => {
              clearPersistedSession();
            });
          }
        }
      }
    });

    this.socket.on("connect_error", (err) => {
      trackEvent("connection_error", { reason: err?.message || "connect_error" });
    });

    this.socket.on("disconnect", () => {
      this.clearActiveTimers();
      const store = useGameStore.getState();
      store.setConnected(false);
      store.setPendingActionId(null);
    });

    this.socket.on("spectators_updated", (snapshot: SpectatorRosterSnapshot) => {
      const store = useGameStore.getState();
      if (snapshot.roomId === store.roomId) store.setSpectatorRoster(snapshot);
    });

    this.socket.on("rematch_updated", (snapshot: RematchVoteSnapshot) => {
      const store = useGameStore.getState();
      if (snapshot.roomId === store.roomId) store.setRematchVote(snapshot);
    });

    this.socket.on("lobby_updated", (info: LobbyInfo) => {
      useGameStore.getState().setLobbyInfo(info);
    });

    this.socket.on("game_state_updated", (state: PlayerGameView) => {
      const prevPhase = useGameStore.getState().gameState?.phase;
      useGameStore.getState().setGameState(state);
      if (state.phase === "MATCH_END" && prevPhase !== "MATCH_END") {
        trackEvent("match_completed", {
          mode: state.config.mode,
          target_score: state.config.targetScore
        });
      }
    });

    // Tactical teammate packets are intentionally not interpreted by human clients.
    this.socket.on("signal_gesture", (payload: unknown) => {
      const store = useGameStore.getState();
      const state = store.gameState;
      if (!state) return;
      const context = { roomId: state.roomId, matchGeneration: store.rematchVote?.matchGeneration ?? 0, roundNumber: state.roundNumber, actors: state.players.map(player => player.id) };
      if (!this.visualGestures.receive(payload, context, Date.now())) return;
      const visible = this.visualGestures.snapshot(Date.now());
      store.setSignalGestures(visible);
      const accepted = SignalGestureEventSchema.parse(payload);
      const expiresIn = Math.max(0, accepted.issuedAt + accepted.durationMs - Date.now());
      const timer = setTimeout(() => {
        this.signalTimers.delete(timer);
        const current = useGameStore.getState();
        if (current.gameState?.roomId === context.roomId && current.gameState.roundNumber === context.roundNumber && (current.rematchVote?.matchGeneration ?? 0) === context.matchGeneration) current.setSignalGestures(this.visualGestures.snapshot(Date.now()));
      }, expiresIn);
      this.signalTimers.add(timer);
    });

    this.socket.on("public_emote", (event: PublicEmoteEvent) => {
      const store = useGameStore.getState();
      if (store.accessibilitySettings.mutePublicEmotes) return;

      store.setActivePublicEmote(event);
      presentationBus.emit("PUBLIC_EMOTE", event);

      const timerId = setTimeout(() => {
        this.emoteTimers.delete(timerId);
        const current = useGameStore.getState().activePublicEmote;
        if (current && current.id === event.id) {
          useGameStore.getState().setActivePublicEmote(null);
        }
      }, 2400);
      this.emoteTimers.add(timerId);
    });

    this.socket.on(
      "player_look_changed",
      (data: { playerId: string; row: number; col: number; yaw?: number; pitch?: number }) => {
        const store = useGameStore.getState();
        store.setPlayerLook(data.playerId, { row: data.row, col: data.col });
        if (typeof data.yaw === "number" && typeof data.pitch === "number") {
          store.setPlayerFreeGaze(data.playerId, { yaw: data.yaw, pitch: data.pitch });
        }
      }
    );

    this.socket.on("signal_accusation", (accusation: SignalAccusationEvent) => {
      useGameStore.getState().setLastSignalAccusation(accusation);
    });

    this.socket.on("voice_burst", (event: VoiceBurstEvent) => {
      this.voiceBurstHandler?.(event);
    });

    this.socket.on("chat_message", (msg: ChatMessageEvent) => {
      useGameStore.getState().addChatMessage(msg);
    });

    this.socket.on("lobby_hall_snapshot", (snapshot: LobbyHallSnapshot) => {
      useGameStore.getState().setHallSnapshot(snapshot);
    });

    this.socket.on("table_activity_pulse", (pulse: TableActivityPulse) => {
      useGameStore.getState().pushHallPulse(pulse);
    });

    this.socket.on("hall_chat_message", (message: HallChatMessageEvent) => {
      useGameStore.getState().pushHallChatMessage(message);
    });

    this.socket.on("domain_event", (event: GameDomainEvent) => {
      this.handleDomainEvent(event);
    });

    this.socket.on("game_started", (payload: { events?: GameDomainEvent[] }) => {
      const store = useGameStore.getState();
      trackEvent("match_started", {
        mode: store.lobbyInfo?.config.mode || "1V1",
        target_score: store.lobbyInfo?.config.targetScore || 15
      });
      payload?.events?.forEach((event) => {
        this.handleDomainEvent(event);
      });
    });

    return this.socket;
  }

  public sendChat(text: string): void {
    if (!this.socket?.connected || !text.trim()) return;
    this.socket.emit("send_chat", { text: text.trim() });
  }

  public async subscribeHall(subscribe: boolean): Promise<LobbyHallSnapshot | null> {
    const s = this.connect();
    return new Promise((resolve) => {
      s.timeout(5000).emit(
        "subscribe_hall",
        { subscribe },
        (error: Error | null, res?: { success?: boolean; snapshot?: LobbyHallSnapshot }) => {
          if (error || !res?.success) {
            resolve(null);
            return;
          }
          if (res.snapshot) {
            useGameStore.getState().setHallSnapshot(res.snapshot);
            resolve(res.snapshot);
            return;
          }
          resolve(null);
        }
      );
    });
  }

  public async getHallSnapshot(): Promise<LobbyHallSnapshot | null> {
    const s = this.connect();
    return new Promise((resolve) => {
      s.timeout(5000).emit(
        "get_hall_snapshot",
        (error: Error | null, res?: { success?: boolean; snapshot?: LobbyHallSnapshot }) => {
          if (error || !res?.success || !res.snapshot) {
            resolve(null);
            return;
          }
          useGameStore.getState().setHallSnapshot(res.snapshot);
          resolve(res.snapshot);
        }
      );
    });
  }

  public async sendHallChat(
    text: string,
    options?: { displayName?: string; barSeatIndex?: number }
  ): Promise<{ success: boolean; message?: string }> {
    const trimmed = text.trim();
    if (!trimmed) {
      return { success: false, message: "Escribí un mensaje antes de enviarlo." };
    }
    const s = this.connect();
    return new Promise((resolve) => {
      s.timeout(5000).emit(
        "send_hall_chat",
        {
          text: trimmed,
          ...(options?.displayName?.trim() ? { displayName: options.displayName.trim().slice(0, 24) } : {}),
          ...(options?.barSeatIndex !== undefined ? { barSeatIndex: options.barSeatIndex } : {})
        },
        (error: Error | null, res?: { success?: boolean; message?: string }) => {
          if (error) {
            resolve({ success: false, message: "No se pudo enviar el mensaje en la barra." });
            return;
          }
          resolve({
            success: Boolean(res?.success),
            message: typeof res?.message === "string" ? res.message : undefined
          });
        }
      );
    });
  }

  public sendLook(row: number, col: number, yaw?: number, pitch?: number): void {
    if (!this.socket?.connected) return;
    this.socket.emit("player_look", {
      row,
      col,
      ...(yaw !== undefined ? { yaw } : {}),
      ...(pitch !== undefined ? { pitch } : {})
    });
  }

  public sendVoiceBurstChunk(payload: VoiceBurstChunkPayload): void {
    if (!this.socket?.connected) return;
    this.socket.emit("voice_burst_chunk", payload);
  }

  public async accuseSignal(suspectPlayerId: string): Promise<SignalAccusationEvent | null> {
    const s = this.connect();
    const actionId = createActionId();
    return new Promise((resolve, reject) => {
      s.timeout(COMMAND_ACK_TIMEOUT_MS).emit(
        "accuse_signal",
        { suspectPlayerId, actionId },
        (error: Error | null, res?: { success?: boolean; accusation?: SignalAccusationEvent; message?: string }) => {
          if (error) {
            reject(new Error("No se confirmó la acusación."));
            return;
          }
          if (!res?.success || !res.accusation) {
            reject(new Error(res?.message || "No se pudo acusar la seña."));
            return;
          }
          resolve(res.accusation);
        }
      );
    });
  }

  public async createRoom(
    displayName: string,
    targetScore: 15 | 30 = 15,
    mode: "1V1" | "2V2" = "1V1",
    withFlor = false
  ): Promise<RoomSessionResponse> {
    const s = this.connect();
    const authSessionToken = readAuthSessionToken();
    return new Promise((resolve, reject) => {
      s.emit(
        "create_room",
        {
          displayName,
          targetScore,
          mode,
          ...(withFlor ? { withFlor: true } : {}),
          ...(authSessionToken ? { authSessionToken } : {})
        },
        (res: RoomSessionResponse) => {
          if (res.success) {
            savePersistedSession({
              roomCode: res.code,
              sessionToken: res.sessionToken,
              displayName,
              isBotRoom: false
            });
            trackEvent("room_created", { mode, target_score: targetScore, with_bots: false });
            useGameStore.getState().setSession({
              sessionToken: res.sessionToken,
              playerId: res.playerId,
              displayName,
              roomId: res.roomId,
              roomCode: res.code,
              teamId: res.teamId,
              seat: res.seat
            });
            resolve(res);
          } else {
            trackEvent("connection_error", { reason: res.code || "create_room_failed" });
            useGameStore.getState().setLastError(res.message);
            reject(new Error(res.message));
          }
        }
      );
    });
  }

  public async createRoomWithBot(
    displayName: string,
    targetScore: 15 | 30 = 15,
    mode: "1V1" | "2V2" = "1V1",
    botTier: BotSkillTier | "RANDOM" = "RANDOM"
  ): Promise<RoomSessionResponse> {
    const s = this.connect();
    clearPersistedSession();
    return new Promise((resolve, reject) => {
      s.emit(
        "create_room_with_bot",
        { displayName, targetScore, mode, botTier },
        (res: RoomSessionResponse) => {
          if (res.success) {
            trackEvent("room_created", { mode, target_score: targetScore, with_bots: true });
            useGameStore.getState().setSession({
              sessionToken: res.sessionToken,
              playerId: res.playerId,
              displayName,
              roomId: res.roomId,
              roomCode: res.code,
              teamId: res.teamId,
              seat: res.seat
            });
            resolve(res);
          } else {
            trackEvent("connection_error", { reason: res.code || "create_bot_room_failed" });
            useGameStore.getState().setLastError(res.message);
            reject(new Error(res.message));
          }
        }
      );
    });
  }

  public async createDemoRoom(
    displayName = "Parroquiano"
  ): Promise<RoomSessionResponse> {
    const s = this.connect();
    clearPersistedSession();
    return new Promise((resolve, reject) => {
      s.emit(
        "create_demo_room",
        { displayName },
        (res: RoomSessionResponse) => {
          if (res.success) {
            trackEvent("demo_started", { mode: "2V2" });
            useGameStore.getState().setSession({
              sessionToken: res.sessionToken,
              playerId: res.playerId,
              displayName,
              roomId: res.roomId,
              roomCode: res.code,
              teamId: res.teamId,
              seat: res.seat
            });
            resolve(res);
          } else {
            trackEvent("connection_error", { reason: res.code || "create_demo_room_failed" });
            useGameStore.getState().setLastError(res.message);
            reject(new Error(res.message));
          }
        }
      );
    });
  }

  public async listPublicRooms(): Promise<PublicRoomSummary[]> {
    const s = this.connect();
    return new Promise((resolve) => {
      s.emit("list_public_rooms", (res: { success?: boolean; rooms?: PublicRoomSummary[] }) => {
        resolve(res?.success && Array.isArray(res.rooms) ? res.rooms : []);
      });
    });
  }

  public async quickMatch(
    displayName: string,
    targetScore: 15 | 30 = 15,
    mode: "1V1" | "2V2" = "1V1"
  ): Promise<RoomSessionResponse> {
    if (this.pendingSearch) throw new Error("Ya hay una búsqueda activa.");
    const s = this.connect();
    const searchId = createActionId();
    clearPersistedSession();
    return new Promise((resolve, reject) => {
      const onFound = (event: { searchId: string; session: RoomSessionResponse }) => {
        if (event.searchId === searchId) finish(event.session);
      };
      const onCancelled = (event: { searchId: string; message?: string }) => {
        if (event.searchId === searchId) finish(undefined, event.message ?? "Búsqueda cancelada.");
      };
      const onDisconnect = () => finish(undefined, "La conexión se interrumpió durante la búsqueda.");
      const finish = (session?: RoomSessionResponse, error?: string) => {
        if (this.pendingSearch?.searchId !== searchId) return;
        this.pendingSearch = null;
        s.off("match_found", onFound); s.off("match_search_cancelled", onCancelled); s.off("disconnect", onDisconnect);
        if (session?.success) {
          this.matchmakingToken = session.sessionToken;
          useGameStore.getState().setSession({ sessionToken: session.sessionToken, playerId: session.playerId, displayName, roomId: session.roomId, roomCode: session.code, teamId: session.teamId, seat: session.seat });
          resolve(session);
        } else reject(new Error(error ?? "No se pudo encontrar mesa."));
      };
      this.pendingSearch = { searchId, finish };
      s.on("match_found", onFound); s.on("match_search_cancelled", onCancelled); s.on("disconnect", onDisconnect);
      const authSessionToken = readAuthSessionToken();
      s.timeout(5000).emit("quick_match", { searchId, displayName, targetScore, mode, sessionToken: this.matchmakingToken ?? useGameStore.getState().sessionToken ?? undefined, ...(authSessionToken ? { authSessionToken } : {}) }, (error: Error | null, response: { success: boolean; status?: string; sessionToken?: string; session?: RoomSessionResponse; message?: string }) => {
        if (this.pendingSearch?.searchId !== searchId) return;
        if (error) { s.disconnect(); finish(undefined, "No se pudo confirmar la búsqueda."); return; }
        if (!response?.success) { finish(undefined, response?.message); return; }
        if (response.status === "matched") { finish(response.session); return; }
        if (response.status === "cancelled") { finish(undefined, "Búsqueda cancelada."); return; }
        this.matchmakingToken = response.sessionToken;
      });
    });
  }

  public async cancelQuickMatch(): Promise<void> {
    const pending = this.pendingSearch;
    if (!pending || !this.socket) return;
    const socket = this.socket;
    await new Promise<void>(resolve => {
      socket.timeout(5000).emit("cancel_match_search", { searchId: pending.searchId }, (error: Error | null, response: { success: boolean; status?: string; session?: RoomSessionResponse; message?: string }) => {
        if (this.pendingSearch?.searchId !== pending.searchId) { resolve(); return; }
        if (error || !response?.success) {
          // Unknown settlement must not leave a live socket that can silently acquire a seat.
          socket.disconnect(); pending.finish(undefined, response?.message ?? "No se pudo confirmar la cancelación.");
        } else if (response.status === "matched") pending.finish(response.session);
        else pending.finish(undefined, "Búsqueda cancelada.");
        resolve();
      });
    });
  }

  public async requestRematch(): Promise<boolean> {
    const socket = this.connect();
    const snapshot = useGameStore.getState().rematchVote;
    if (!snapshot) throw new Error("La partida aún no está sincronizada.");
    const payload = { actionId: createActionId(), matchGeneration: snapshot.matchGeneration };
    return new Promise((resolve, reject) => {
      const onDisconnect = () => finish(new Error("Se perdió la conexión. Volvé a intentarlo al reconectar."));
      const timer = setTimeout(() => finish(new Error("No se recibió la confirmación de revancha. Intentá nuevamente.")), COMMAND_ACK_TIMEOUT_MS);
      let settled = false;
      const finish = (error?: Error, response?: RematchVoteResponse) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        socket.off("disconnect", onDisconnect);
        if (error) reject(error);
        else {
          if (response?.snapshot?.roomId === useGameStore.getState().roomId && !response.replayed) useGameStore.getState().setRematchVote(response.snapshot);
          resolve(true);
        }
      };
      socket.on("disconnect", onDisconnect);
      socket.emit("request_rematch", payload, (response: RematchVoteResponse) => {
        finish(response?.success ? undefined : new Error(response?.message || "No se pudo votar la revancha"), response);
      });
    });
  }

  public async joinRoom(
    codeOrId: string,
    displayName: string,
    explicitSessionToken?: string
  ): Promise<RoomSessionResponse> {
    const s = this.connect();
    const existingSession =
      explicitSessionToken || useGameStore.getState().sessionToken || undefined;
    const authSessionToken = readAuthSessionToken();

    return new Promise((resolve, reject) => {
      s.emit(
        "join_room",
        {
          roomId: codeOrId,
          displayName,
          sessionToken: existingSession,
          ...(authSessionToken ? { authSessionToken } : {})
        },
        (res: RoomSessionResponse) => {
          if (res.success) {
            savePersistedSession({
              roomCode: res.code,
              sessionToken: res.sessionToken,
              displayName,
              isBotRoom: false
            });
            trackEvent("room_joined", { reconnected: Boolean(explicitSessionToken) });
            useGameStore.getState().setSession({
              sessionToken: res.sessionToken,
              playerId: res.playerId,
              displayName,
              roomId: res.roomId,
              roomCode: res.code,
              teamId: res.teamId,
              seat: res.seat
            });
            resolve(res);
          } else {
            trackEvent("connection_error", { reason: res.code || "join_room_failed" });
            useGameStore.getState().setLastError(res.message);
            reject(new Error(res.message));
          }
        }
      );
    });
  }

  public setReady(ready: boolean): void {
    const s = this.connect();
    s.emit("set_ready", { ready });
  }

  private emitGameCommand<TPayload extends { readonly actionId: string }>(
    eventName: GameActionEventName,
    payload: TPayload
  ): Promise<void> {
    const s = this.connect();
    const { actionId } = payload;

    useGameStore.getState().setPendingActionId(actionId);

    return new Promise((resolve, reject) => {
      let settled = false;

      const cleanup = () => {
        clearTimeout(timeoutId);
        s.off("disconnect", onDisconnect);
      };

      const onDisconnect = () => {
        if (settled) return;
        settled = true;
        cleanup();
        this.clearPendingActionIfMatches(actionId);
        reject(new Error("Socket disconnected before action acknowledgement"));
      };

      const timeoutId = setTimeout(() => {
        if (settled) return;
        settled = true;
        cleanup();
        this.clearPendingActionIfMatches(actionId);
        reject(new Error(`Action "${eventName}" timed out waiting for server acknowledgement`));
      }, COMMAND_ACK_TIMEOUT_MS);

      s.on("disconnect", onDisconnect);

      s.emit(eventName, payload, (res: GameActionResponse) => {
        if (settled) return;
        settled = true;
        cleanup();

        if (!res.success) {
          useGameStore.getState().setLastError(res.message);
          this.clearPendingActionIfMatches(actionId);
          reject(new Error(res.message));
        } else {
          const fallbackTimerId = setTimeout(() => {
            this.pendingClearTimers.delete(fallbackTimerId);
            this.clearPendingActionIfMatches(actionId);
          }, PENDING_FALLBACK_CLEAR_MS);
          this.pendingClearTimers.add(fallbackTimerId);
          resolve();
        }
      });
    });
  }

  public async playCard(cardId: string): Promise<void> {
    const actionId = createActionId();
    return this.emitGameCommand("play_card", { cardId, actionId });
  }

  public async sendAction(
    eventName:
      | "call_flor" | "pass_flor" | "call_contraflor" | "call_contraflor_al_resto"
  | "call_envido"
      | "call_real_envido"
      | "call_falta_envido"
      | "call_truco"
      | "call_retruco"
      | "call_vale_cuatro"
      | "accept_call"
      | "reject_call"
      | "fold"
  ): Promise<void> {
    const actionId = createActionId();
    return this.emitGameCommand(eventName, { actionId });
  }

  public sendSignal(
    signal: SignalType,
    options?: { isBluff?: boolean; fastPublic?: boolean }
  ): void {
    const s = this.connect();
    s.emit(
      "send_signal",
      {
        signal,
        ...(options?.isBluff ? { isBluff: true } : {}),
        ...(options?.fastPublic ? { fastPublic: true } : {})
      },
      (res: SignalResponse) => {
        if (!res.success) {
          useGameStore.getState().setLastError(res.message);
        }
      }
    );
  }

  public sendEmote(emote: PublicEmoteType): void {
    const s = this.connect();
    s.emit("send_emote", { emote }, (res: SignalResponse) => {
      if (res?.success) {
        useGameStore.getState().setEmoteCooldownUntil(Date.now() + 2500);
      } else if (res?.message) {
        useGameStore.getState().setLastError(res.message);
      }
    });
  }

  public async listTournaments(): Promise<TournamentBracket[]> {
    const s = this.connect();
    return new Promise((resolve) => {
      s.emit("list_tournaments", (res: { success: boolean; tournaments?: TournamentBracket[] }) => {
        resolve(res?.success && Array.isArray(res.tournaments) ? res.tournaments : []);
      });
    });
  }

  public async createTournament(
    name: string,
    maxPlayers: 4 | 8,
    targetScore: 15 | 30,
    organizerName: string
  ): Promise<TournamentBracket> {
    const s = this.connect();
    return new Promise((resolve, reject) => {
      s.emit(
        "create_tournament",
        { name, maxPlayers, targetScore, organizerName },
        (res: { success: boolean; tournament?: TournamentBracket; message?: string }) => {
          if (res?.success && res.tournament) {
            resolve(res.tournament);
          } else {
            reject(new Error(res?.message || "No se pudo crear el torneo"));
          }
        }
      );
    });
  }

  public async joinTournament(
    tournamentId: string,
    displayName: string
  ): Promise<TournamentBracket> {
    const s = this.connect();
    return new Promise((resolve, reject) => {
      s.emit(
        "join_tournament",
        { tournamentId, displayName },
        (res: { success: boolean; tournament?: TournamentBracket; message?: string }) => {
          if (res?.success && res.tournament) {
            resolve(res.tournament);
          } else {
            reject(new Error(res?.message || "No se pudo inscribir al torneo"));
          }
        }
      );
    });
  }

  public async reportTournamentMatch(
    tournamentId: string,
    matchId: string,
    winnerId: string
  ): Promise<TournamentBracket> {
    const s = this.connect();
    return new Promise((resolve, reject) => {
      s.emit(
        "report_tournament_match",
        { tournamentId, matchId, winnerId },
        (res: { success: boolean; tournament?: TournamentBracket; message?: string }) => {
          if (res?.success && res.tournament) {
            resolve(res.tournament);
          } else {
            reject(new Error(res?.message || "No se pudo reportar el cruce"));
          }
        }
      );
    });
  }

  public async createSpectatorInvitation(): Promise<{roomId:string;invitationToken:string;expiresAt:number;seat:InvitedSpectatorSeat}> {
    const snapshot=useGameStore.getState().rematchVote;
    if(!snapshot)throw new Error("La partida aún no está sincronizada.");
    const socket=this.connect();
    return new Promise((resolve,reject)=>socket.timeout(COMMAND_ACK_TIMEOUT_MS).emit("create_spectator_invite",{actionId:createActionId(),matchGeneration:snapshot.matchGeneration},(error:Error|null,result:{success:boolean;roomId:string;invitationToken:string;expiresAt:number;seat:InvitedSpectatorSeat;message?:string})=>{
      if(error || !result?.success)reject(new Error(result?.message ?? "No se recibió la invitación."));else resolve(result);
    }));
  }

  public async joinAsSpectator(roomId: string, displayName: string, isResume = false, invitationToken?: string): Promise<void> {
    const expectedResume = isResume ? useGameStore.getState().spectatorSession : null;
    if (!isResume) clearPersistedSession();
    const s = this.connect();
    return new Promise((resolve, reject) => {
      s.timeout(COMMAND_ACK_TIMEOUT_MS).emit(
        "join_as_spectator",
        { roomId, displayName, invitationToken, spectatorSessionToken: expectedResume?.sessionToken },
        (error: Error | null, res: { success: boolean; roomId?: string; code?: string; spectatorId?: string; invitedSeat?: InvitedSpectatorSeat; spectatorSessionToken?: string; message?: string }) => {
          if (isResume && useGameStore.getState().spectatorSession !== expectedResume) { resolve(); return; }
          if (error) { reject(new Error("No se recibió la confirmación para mirar la mesa.")); return; }
          if (res?.success && res.code) {
            useGameStore.getState().resetGame();
            useGameStore.getState().setSession({
              sessionToken: "",
              playerId: res.spectatorId || "spectator",
              displayName,
              roomId: res.roomId || roomId,
              roomCode: res.code,
              teamId: "team_a",
              seat: 0
            });
            useGameStore.getState().setSpectatorSession({ roomId: res.roomId || roomId, displayName, seat: res.invitedSeat, sessionToken: res.spectatorSessionToken });
            resolve();
          } else {
            reject(new Error(res?.message || "No se pudo entrar como espectador"));
          }
        }
      );
    });
  }

  public async leaveRoom(): Promise<boolean> {
    const initial = useGameStore.getState();
    if (!initial.roomId) return true;
    const isSeated = !!initial.playerId && !!initial.gameState?.players.some(player => player.id === initial.playerId);
    if (isSeated && initial.gameState?.phase === "PLAYING_HAND" && getConfirmActiveLeave()) {
      if (!await requestLeaveConfirmation()) return false;
    }
    const current = useGameStore.getState();
    if (current.roomId !== initial.roomId || current.playerId !== initial.playerId) return false;
    if (!this.socket?.connected) throw new Error("Esperá a reconectar antes de salir de la mesa.");
    const payload = { actionId: createActionId(), roomId: current.roomId, matchGeneration: current.rematchVote?.matchGeneration };
    await new Promise<void>((resolve, reject) => {
      this.socket!.timeout(8000).emit("leave_room", payload, (error: Error | null, response: LeaveRoomResponse) => {
        if (error) reject(new Error("No se recibió la confirmación de salida. Intentá nuevamente."));
        else if (!response?.success) reject(new Error(response?.message || "No se pudo salir de la mesa."));
        else resolve();
      });
    });
    clearPersistedSession();
    useGameStore.getState().resetGame();
    return true;
  }

  public disconnect(): void {
    this.pendingSearch?.finish(undefined, "La búsqueda se interrumpió al desconectar.");
    this.clearActiveTimers();
    useGameStore.getState().setPendingActionId(null);
    if (this.socket) {
      this.socket.removeAllListeners();
      this.socket.disconnect();
      this.socket = null;
    }
  }
}

export const socketClient = new SocketClient();
