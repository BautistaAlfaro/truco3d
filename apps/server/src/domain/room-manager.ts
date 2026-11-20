import { randomBytes, randomInt } from "node:crypto";
import { MatchConfig, PublicRoomSummary, RoomKind } from "@liars-truco/shared";
import { GameRoom } from "./game-room.js";

export class RoomManager {
  private readonly rooms: Map<string, GameRoom> = new Map();
  private readonly roomDestroyedListeners = new Set<(room: GameRoom) => void>();
  private readonly codeToRoomId: Map<string, string> = new Map();
  private readonly cleanupTimers: Map<string, NodeJS.Timeout> = new Map();

  private static readonly ROOM_INACTIVITY_TTL_MS = 15 * 60 * 1000; // 15 mins
  private static readonly MAX_MATCH_AGE_MS = 2 * 60 * 60 * 1000; // 2 hours
  private readonly maxRooms: number;

  constructor(maxRooms?: number) {
    const selected = maxRooms ?? Number(process.env.MAX_ACTIVE_ROOMS ?? 100);
    if (!Number.isSafeInteger(selected) || selected < 1 || selected > 100000) {
      throw new Error("MAX_ACTIVE_ROOMS must be an integer between 1 and 100000");
    }
    this.maxRooms = selected;
  }

  public generateRoomCode(): string {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let code = "";
    for (let i = 0; i < 6; i++) {
      code += chars.charAt(randomInt(chars.length));
    }
    return code;
  }

  public createRoom(
    config: MatchConfig,
    roomKind: RoomKind = "STANDARD",
    turnTimeoutMs: number = 0
  ): GameRoom {
    if (this.rooms.size >= this.maxRooms) {
      throw new Error("Room capacity reached. Try again later.");
    }

    // Bounded collision retries: a broken/test RNG must not hang a request.
    let code: string | null = null;
    for (let attempt = 0; attempt < 32; attempt++) {
      const candidate = this.generateRoomCode();
      if (!this.codeToRoomId.has(candidate)) {
        code = candidate;
        break;
      }
    }
    if (code === null) throw new Error("Could not allocate a unique room code");

    // Keep under JoinRoomPayloadSchema roomId max length (32 characters).
    const roomId = `room_${randomBytes(12).toString("hex")}`;
    const room = new GameRoom(roomId, code, config, roomKind, turnTimeoutMs);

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

    // An idle room must not prevent a shutting-down Node process from exiting.
    timer.unref();
    this.cleanupTimers.set(roomId, timer);
  }

  public destroyRoom(roomId: string): boolean {
    const room = this.rooms.get(roomId);
    if (!room) return false;

    if (this.cleanupTimers.has(roomId)) {
      clearTimeout(this.cleanupTimers.get(roomId)!);
      this.cleanupTimers.delete(roomId);
    }

    room.dispose();
    for (const listener of this.roomDestroyedListeners) listener(room);
    this.codeToRoomId.delete(room.code);
    this.rooms.delete(roomId);
    return true;
  }

  public getActiveRoomCount(): number {
    return this.rooms.size;
  }

  public listPublicRooms(): PublicRoomSummary[] {
    const open: PublicRoomSummary[] = [];
    for (const room of this.rooms.values()) {
      if (room.roomKind !== "STANDARD") continue;
      if (room.status !== "LOBBY" && room.status !== "PLAYING") continue;
      const maxPlayers = room.getMaxPlayers();
      if (room.status === "LOBBY" && room.players.length >= maxPlayers) continue;
      open.push({
        ...(room.config.withFlor ? {withFlor:true} : {}),
        status: room.status === "PLAYING" ? "IN_GAME" : "WAITING",
        roomId: room.roomId,
        code: room.code,
        mode: room.config.mode,
        targetScore: room.config.targetScore,
        playerCount: room.players.length,
        maxPlayers,
        hostDisplayName: room.players[0]?.displayName ?? "Parroquiano",
        createdAt: room.createdAt
      });
    }
    return open.sort((a, b) => b.createdAt - a.createdAt);
  }

  public onRoomDestroyed(listener: (room: GameRoom) => void): () => void {
    this.roomDestroyedListeners.add(listener);
    return () => { this.roomDestroyedListeners.delete(listener); };
  }

  public retainedSessionTokens(): ReadonlySet<string> {
    return new Set([...this.rooms.values()].flatMap(room => room.players.map(player => player.sessionToken)));
  }

  public connectedSessionRoom(token: string): string | null {
    for (const room of this.rooms.values()) {
      if (room.players.some(player => player.connected && player.sessionToken === token)) return room.roomId;
    }
    return null;
  }

  public findQuickMatchRoom(mode: "1V1" | "2V2", targetScore: 15 | 30): GameRoom | null {
    for (const room of this.rooms.values()) {
      if (room.roomKind !== "STANDARD" || room.status !== "LOBBY" || room.config.withFlor) continue;
      if (room.config.mode !== mode || room.config.targetScore !== targetScore) continue;
      if (room.players.length < room.getMaxPlayers()) {
        return room;
      }
    }
    return null;
  }
}
