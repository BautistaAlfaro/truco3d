import { io, Socket } from "socket.io-client";
import { GameActionResponse, PlayerGameView, SignalType, TeammateSignalEvent } from "@liars-truco/shared";
import { LobbyInfo, useGameStore } from "../store/game-store";

class SocketClient {
  private socket: Socket | null = null;
  private readonly serverUrl: string;

  constructor() {
    this.serverUrl =
      process.env.NEXT_PUBLIC_GAME_SERVER_URL || "http://localhost:3001";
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
      useGameStore.getState().setConnected(true);
    });

    this.socket.on("disconnect", () => {
      useGameStore.getState().setConnected(false);
    });

    this.socket.on("lobby_updated", (info: LobbyInfo) => {
      useGameStore.getState().setLobbyInfo(info);
    });

    this.socket.on("game_state_updated", (state: PlayerGameView) => {
      useGameStore.getState().setGameState(state);
    });

    this.socket.on("teammate_signal", (event: TeammateSignalEvent) => {
      useGameStore.getState().setTeammateSignal(event);

      setTimeout(() => {
        const current = useGameStore.getState().activeTeammateSignal;
        if (current && current.timestamp === event.timestamp) {
          useGameStore.getState().setTeammateSignal(null);
        }
      }, 1200);
    });

    this.socket.on("player_look_changed", (data: { playerId: string; row: number; col: number }) => {
      useGameStore.getState().setPlayerLook(data.playerId, { row: data.row, col: data.col });
    });

    this.socket.on("chat_message", (msg: any) => {
      useGameStore.getState().addChatMessage(msg);
    });

    this.socket.on("domain_event", (event: any) => {
      const state = useGameStore.getState().gameState;
      const players = state?.players || [];
      const getPlayerName = (id: string) => players.find((p) => p.id === id)?.displayName || "Jugador";

      let logText: string | null = null;
      switch (event.type) {
        case "CARD_PLAYED": {
          const pName = getPlayerName(event.playerId);
          logText = `[MESA] ${pName} jugo ${event.card.value} de ${event.card.suit.toLowerCase()}.`;
          break;
        }
        case "ENVIDO_CALLED": {
          const pName = getPlayerName(event.callerPlayerId);
          logText = `[ENVIDO] ${pName} canto ${event.call}.`;
          break;
        }
        case "ENVIDO_ACCEPTED": {
          logText = `[ENVIDO] Envido aceptado.`;
          break;
        }
        case "ENVIDO_RESOLVED": {
          const pName = getPlayerName(event.winnerPlayerId);
          logText = `[ENVIDO] ${pName} gano con ${event.points} pts.`;
          break;
        }
        case "TRUCO_CALLED": {
          const pName = getPlayerName(event.callerPlayerId);
          logText = `[TRUCO] ${pName} canto ${event.level}.`;
          break;
        }
        case "TRUCO_ACCEPTED": {
          logText = `[TRUCO] Truco aceptado. En juego: ${event.level}.`;
          break;
        }
        case "TRUCO_REJECTED": {
          logText = `[TRUCO] Truco rechazado.`;
          break;
        }
        case "TRICK_RESOLVED": {
          if (event.winnerTeamId === "TIE") {
            logText = `[BAZA] Baza ${event.trickNumber}: Parda (empate).`;
          } else {
            const pName = event.winnerPlayerId ? getPlayerName(event.winnerPlayerId) : event.winnerTeamId;
            logText = `[BAZA] Baza ${event.trickNumber} ganada por ${pName}.`;
          }
          break;
        }
        case "ROUND_STARTED": {
          logText = `[SISTEMA] Mano #${event.roundNumber} iniciada.`;
          break;
        }
        case "ROUND_COMPLETED": {
          const teamName = event.winnerTeamId === "team_a" ? "Nosotros" : "Ellos";
          logText = `[SISTEMA] Mano finalizada. Puntos para ${teamName}.`;
          break;
        }
      }

      if (logText) {
        useGameStore.getState().addChatMessage({
          id: `sys_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
          senderId: "system",
          senderDisplayName: "SISTEMA",
          text: logText,
          timestamp: Date.now(),
          isSystem: true
        });
      }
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
  ): Promise<any> {
    const s = this.connect();
    return new Promise((resolve, reject) => {
      s.emit(
        "create_room",
        { displayName, targetScore, mode },
        (res: any) => {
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
  ): Promise<any> {
    const s = this.connect();
    return new Promise((resolve, reject) => {
      s.emit(
        "create_room_with_bot",
        { displayName, targetScore, mode },
        (res: any) => {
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

  public async joinRoom(codeOrId: string, displayName: string): Promise<any> {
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
        (res: any) => {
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

  public async playCard(cardId: string): Promise<void> {
    const s = this.connect();
    const actionId = `act_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;

    useGameStore.getState().setPendingActionId(actionId);

    return new Promise((resolve, reject) => {
      s.emit(
        "play_card",
        { cardId, actionId },
        (res: GameActionResponse) => {
          if (!res.success) {
            useGameStore.getState().setLastError(res.message);
            useGameStore.getState().setPendingActionId(null);
            reject(new Error(res.message));
          } else {
            resolve();
          }
        }
      );
    });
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
    const s = this.connect();
    const actionId = `act_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;

    return new Promise((resolve, reject) => {
      s.emit(eventName, { actionId }, (res: GameActionResponse) => {
        if (!res.success) {
          useGameStore.getState().setLastError(res.message);
          reject(new Error(res.message));
        } else {
          resolve();
        }
      });
    });
  }

  public sendSignal(signal: SignalType): void {
    const s = this.connect();
    s.emit("send_signal", { signal }, (res: any) => {
      if (!res.success) {
        useGameStore.getState().setLastError(res.message);
      }
    });
  }
}

export const socketClient = new SocketClient();
