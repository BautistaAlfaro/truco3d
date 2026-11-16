import { MatchConfig, RoomKind } from "@liars-truco/shared";
import { GameRoom } from "./game-room.js";

export class RoomManager {
  private readonly rooms: Map<string, GameRoom> = new Map();
  private readonly codeToRoomId: Map<string, string> = new Map();
  private readonly cleanupTimers: Map<string, NodeJS.Timeout> = new Map();

  private static readonly ROOM_INACTIVITY_TTL_MS = 15 * 60 * 1000; // 15 mins
  private static readonly MAX_MATCH_AGE_MS = 2 * 60 * 60 * 1000; // 2 hours

  public generateRoomCode(): string {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let code = "";
    for (let i = 0; i < 6; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
  }

  public createRoom(config: MatchConfig, roomKind: RoomKind = "STANDARD"): GameRoom {
    let code = this.generateRoomCode();
    while (this.codeToRoomId.has(code)) {
      code = this.generateRoomCode();
    }

    const roomId = `room_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
    const room = new GameRoom(roomId, code, config, roomKind);

    this.rooms.set(roomId, room);
    this.codeToRoomId.set(code, roomId);

    this.resetRoomInactivityTimer(roomId);
    return room;
  }

  public findRoom(codeOrId: string): GameRoom | null {
    const upper = codeOrId.toUpperCase();
    if (this.codeToRoomId.has(upper)) {
      const roomId = this.codeToRoomId.get(upper)!;
      return this.rooms.get(roomId) || null;
    }
    return this.rooms.get(codeOrId) || null;
  }

  public resetRoomInactivityTimer(roomId: string): void {
    if (this.cleanupTimers.has(roomId)) {
      clearTimeout(this.cleanupTimers.get(roomId)!);
    }

    const timer = setTimeout(() => {
      const room = this.rooms.get(roomId);
      if (!room) return;
      // A quiet human-only match may legitimately take >15 minutes. Keep
      // it alive while at least one human remains connected. Disconnected
      // matches, finished matches, and abandoned lobbies still expire.
      const connectedHumanInMatch = room.status === "PLAYING" &&
        room.players.some(player => player.connected && !player.id.startsWith("bot_"));
      if (connectedHumanInMatch && Date.now() - room.createdAt < RoomManager.MAX_MATCH_AGE_MS) {
        this.resetRoomInactivityTimer(roomId);
        return;
      }
      this.destroyRoom(roomId);
    }, RoomManager.ROOM_INACTIVITY_TTL_MS);

    this.cleanupTimers.set(roomId, timer);
  }

  public destroyRoom(roomId: string): boolean {
    const room = this.rooms.get(roomId);
    if (!room) return false;

    if (this.cleanupTimers.has(roomId)) {
      clearTimeout(this.cleanupTimers.get(roomId)!);
      this.cleanupTimers.delete(roomId);
    }

    this.codeToRoomId.delete(room.code);
    this.rooms.delete(roomId);
    return true;
  }

  public getActiveRoomCount(): number {
    return this.rooms.size;
  }
}
