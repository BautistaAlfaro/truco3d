import { io, Socket } from "socket.io-client";
import { buildResumeSession } from "./resume-session";
import {
  ChatMessageEvent,
  EnvidoCall,
  GameActionResponse,
  GameDomainEvent,
  GameErrorCode,
  PlayerGameView,
  SignalType,
  TeammateSignalEvent,
  TrucoCall
} from "@liars-truco/shared";
import { LobbyInfo, useGameStore } from "../store/game-store";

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
  private readonly serverUrl: string;
  private readonly signalTimers: Set<ReturnType<typeof setTimeout>> = new Set();
  private readonly pendingClearTimers: Set<ReturnType<typeof setTimeout>> = new Set();

  constructor() {
    this.serverUrl =
      process.env.NEXT_PUBLIC_GAME_SERVER_URL || "http://localhost:3001";
  }

  private clearActiveTimers(): void {
    this.signalTimers.forEach((timerId) => clearTimeout(timerId));
    this.signalTimers.clear();
    this.pendingClearTimers.forEach((timerId) => clearTimeout(timerId));
    this.pendingClearTimers.clear();
  }

  private clearPendingActionIfMatches(actionId: string): void {
    const store = useGameStore.getState();
    if (store.pendingActionId === actionId) {
      store.setPendingActionId(null);
    }
  }

  private handleDomainEvent(event: GameDomainEvent): void {
    const store = useGameStore.getState();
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
      const resume = buildResumeSession(store);
      if (!resume) return;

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
          // A restarted server or expired room must never silently assign a
          // different seat to the returning player.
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
    });

    this.socket.on("disconnect", () => {
      this.clearActiveTimers();
      const store = useGameStore.getState();
      store.setConnected(false);
      store.setPendingActionId(null);
    });

    this.socket.on("lobby_updated", (info: LobbyInfo) => {
      useGameStore.getState().setLobbyInfo(info);
    });

    this.socket.on("game_state_updated", (state: PlayerGameView) => {
      useGameStore.getState().setGameState(state);
    });

    this.socket.on("teammate_signal", (event: TeammateSignalEvent) => {
      useGameStore.getState().setTeammateSignal(event);

      const timerId = setTimeout(() => {
        this.signalTimers.delete(timerId);
        const current = useGameStore.getState().activeTeammateSignal;
        if (current && current.timestamp === event.timestamp) {
          useGameStore.getState().setTeammateSignal(null);
        }
      }, 1200);
      this.signalTimers.add(timerId);
    });

    this.socket.on("player_look_changed", (data: { playerId: string; row: number; col: number }) => {
      useGameStore.getState().setPlayerLook(data.playerId, { row: data.row, col: data.col });
    });

    this.socket.on("chat_message", (msg: ChatMessageEvent) => {
      useGameStore.getState().addChatMessage(msg);
    });

    this.socket.on("domain_event", (event: GameDomainEvent) => {
      this.handleDomainEvent(event);
    });

    this.socket.on("game_started", (payload: { events?: GameDomainEvent[] }) => {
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

  public sendLook(row: number, col: number): void {
    if (!this.socket?.connected) return;
    this.socket.emit("player_look", { row, col });
  }

  public async createRoom(
    displayName: string,
    targetScore: 15 | 30 = 15,
    mode: "1V1" | "2V2" = "1V1"
  ): Promise<RoomSessionResponse> {
    const s = this.connect();
    return new Promise((resolve, reject) => {
      s.emit(
        "create_room",
        { displayName, targetScore, mode },
        (res: RoomSessionResponse) => {
          if (res.success) {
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
    mode: "1V1" | "2V2" = "1V1"
  ): Promise<RoomSessionResponse> {
    const s = this.connect();
    return new Promise((resolve, reject) => {
      s.emit(
        "create_room_with_bot",
        { displayName, targetScore, mode },
        (res: RoomSessionResponse) => {
          if (res.success) {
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
            useGameStore.getState().setLastError(res.message);
            reject(new Error(res.message));
          }
        }
      );
    });
  }

  public async joinRoom(codeOrId: string, displayName: string): Promise<RoomSessionResponse> {
    const s = this.connect();
    const existingSession = useGameStore.getState().sessionToken;

    return new Promise((resolve, reject) => {
      s.emit(
        "join_room",
        {
          roomId: codeOrId,
          displayName,
          sessionToken: existingSession || undefined
        },
        (res: RoomSessionResponse) => {
          if (res.success) {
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
    const actionId = `act_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    return this.emitGameCommand("play_card", { cardId, actionId });
  }

  public async sendAction(
    eventName:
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
    const actionId = `act_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    return this.emitGameCommand(eventName, { actionId });
  }

  public sendSignal(signal: SignalType): void {
    const s = this.connect();
    s.emit("send_signal", { signal }, (res: SignalResponse) => {
      if (!res.success) {
        useGameStore.getState().setLastError(res.message);
      }
    });
  }

  public disconnect(): void {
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
