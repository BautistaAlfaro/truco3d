import { randomBytes, randomInt } from "node:crypto";
import { MatchConfig } from "@liars-truco/shared";
import { GameRoom } from "./game-room.js";

export class RoomManager {
  private readonly rooms: Map<string, GameRoom> = new Map();
  private readonly codeToRoomId: Map<string, string> = new Map();
  private readonly cleanupTimers: Map<string, NodeJS.Timeout> = new Map();

  private static readonly ROOM_INACTIVITY_TTL_MS = 15 * 60 * 1000; // 15 mins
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

  public createRoom(config: MatchConfig): GameRoom {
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
    const room = new GameRoom(roomId, code, config);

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

    this.codeToRoomId.delete(room.code);
    this.rooms.delete(roomId);
    return true;
  }

  public getActiveRoomCount(): number {
    return this.rooms.size;
  }
}
