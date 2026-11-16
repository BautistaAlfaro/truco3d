import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  BaseActionPayloadSchema, CreateRoomPayloadSchema, JoinRoomPayloadSchema,
  PlayCardPayloadSchema, SendChatPayloadSchema, SendSignalPayloadSchema,
  SignalType, createSpanishDeck
} from "@liars-truco/shared";

describe("Socket.IO schema contract at the trust boundary", () => {
  it("accepts all 40 canonical deck card IDs and rejects invalid cards", () => {
    const deck = createSpanishDeck();
    expect(deck).toHaveLength(40);
    for (const card of deck) {
      expect(PlayCardPayloadSchema.safeParse({ cardId: card.id, actionId: "a1" }).success,card.id).toBe(true);
    }
    for (const cardId of ["8_espada","9_oro","13_basto","0_copa",
      "1_bastos","1_ESPADA","<script>","../../secret","1_espada\n"]) {
      expect(PlayCardPayloadSchema.safeParse({ cardId, actionId: "a1" }).success,cardId).toBe(false);
    }
  });

  it("sanitizes names and refuses whitespace-only room creation", () => {
    expect(CreateRoomPayloadSchema.parse({ displayName:"  Don Renzo  " }).displayName).toBe("Don Renzo");
    expect(CreateRoomPayloadSchema.safeParse({ displayName:"     " }).success).toBe(false);
    expect(CreateRoomPayloadSchema.safeParse({ displayName:"x".repeat(25) }).success).toBe(false);
    expect(CreateRoomPayloadSchema.safeParse({ displayName:"Gaucho", targetScore:500 }).success).toBe(false);
    expect(CreateRoomPayloadSchema.safeParse({ displayName:"Gaucho", mode:"5V5" }).success).toBe(false);
  });

  it("requires a bounded UUID for session reconnection", () => {
    const token = randomUUID();
    expect(JoinRoomPayloadSchema.parse({ roomId:" abc123 ",displayName:"  Ana  ",sessionToken:token })).toEqual({
      roomId:"abc123",displayName:"Ana",sessionToken:token
    });
    expect(JoinRoomPayloadSchema.safeParse({ roomId:"ABC123",displayName:"Ana",sessionToken:"fake" }).success).toBe(false);
    expect(JoinRoomPayloadSchema.safeParse({ roomId:"ABC123",displayName:"Ana",sessionToken:"a".repeat(20000) }).success).toBe(false);
    expect(JoinRoomPayloadSchema.safeParse({ roomId:"room_"+"a".repeat(24),displayName:"Ana" }).success).toBe(true);
    expect(JoinRoomPayloadSchema.safeParse({ roomId:"room_"+"a".repeat(28),displayName:"Ana" }).success).toBe(false);
  });

  it("trims chat before broadcast and rejects empty or oversized messages", () => {
    expect(SendChatPayloadSchema.parse({ text:"  Buenas!  " }).text).toBe("Buenas!");
    expect(SendChatPayloadSchema.safeParse({ text:"   " }).success).toBe(false);
    expect(SendChatPayloadSchema.safeParse({ text:"x".repeat(251) }).success).toBe(false);
  });

  it("preserves valid action and signal protocols", () => {
    expect(BaseActionPayloadSchema.parse({ actionId:"action_123:xyz" }).actionId).toBe("action_123:xyz");
    expect(BaseActionPayloadSchema.safeParse({ actionId:"x".repeat(65) }).success).toBe(false);
    expect(SendSignalPayloadSchema.parse({signal:SignalType.WINK}).signal).toBe(SignalType.WINK);
    expect(SendSignalPayloadSchema.safeParse({signal:"FAKE"}).success).toBe(false);
  });
});
