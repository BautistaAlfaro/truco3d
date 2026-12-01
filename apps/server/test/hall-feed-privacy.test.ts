import { AddressInfo } from "node:net";
import { io as ClientIO, Socket as ClientSocket } from "socket.io-client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  HallChatMessageEvent,
  LobbyHallSnapshot,
  LobbyHallSnapshotSchema,
  TableActivityPulse,
  TableActivityPulseSchema
} from "@liars-truco/shared";
import { createServer, ServerInstance } from "../src/server.js";

describe("LT-172 — Grand Hall Live Snapshot, Activity Pulses & Strict Privacy", () => {
  let serverInstance: ServerInstance;
  let serverUrl: string;
  let p1: ClientSocket;
  let p2: ClientSocket;
  let walker: ClientSocket;

  beforeAll(async () => {
    serverInstance = createServer();
    await new Promise<void>((resolve) => {
      serverInstance.httpServer.listen(0, () => resolve());
    });
    const addr = serverInstance.httpServer.address() as AddressInfo;
    serverUrl = `http://localhost:${addr.port}`;
  });

  afterAll(async () => {
    if (p1?.connected) p1.disconnect();
    if (p2?.connected) p2.disconnect();
    if (walker?.connected) walker.disconnect();
    await new Promise<void>((resolve) => {
      serverInstance.io.close(() => serverInstance.httpServer.close(() => resolve()));
    });
  });

  it("streams sanitized hall snapshots, live table pulses, and bar chat without leaking hands or sessionTokens", async () => {
    p1 = ClientIO(serverUrl, { reconnection: false });
    p2 = ClientIO(serverUrl, { reconnection: false });
    walker = ClientIO(serverUrl, { reconnection: false });
    await Promise.all([
      new Promise<void>((r) => p1.on("connect", () => r())),
      new Promise<void>((r) => p2.on("connect", () => r())),
      new Promise<void>((r) => walker.on("connect", () => r()))
    ]);

    const snapshots: LobbyHallSnapshot[] = [];
    const pulses: TableActivityPulse[] = [];
    const barMessages: HallChatMessageEvent[] = [];
    let leakedSignals = 0;
    let leakedGameStates = 0;

    walker.on("lobby_hall_snapshot", (s: LobbyHallSnapshot) => snapshots.push(s));
    walker.on("table_activity_pulse", (p: TableActivityPulse) => pulses.push(p));
    walker.on("hall_chat_message", (m: HallChatMessageEvent) => barMessages.push(m));
    walker.on("teammate_signal", () => {
      leakedSignals += 1;
    });
    walker.on("game_state_updated", () => {
      leakedGameStates += 1;
    });

    const subRes = await new Promise<any>((r) =>
      walker.emit("subscribe_hall", { subscribe: true }, r)
    );
    expect(subRes.success).toBe(true);
    expect(() => LobbyHallSnapshotSchema.parse(subRes.snapshot)).not.toThrow();

    const createRes = await new Promise<any>((r) =>
      p1.emit("create_room", { displayName: "Bautista", targetScore: 15, mode: "1V1" }, r)
    );
    expect(createRes.success).toBe(true);
    expect(typeof createRes.sessionToken).toBe("string");

    await new Promise<any>((r) =>
      p2.emit("join_room", { roomId: createRes.code, displayName: "Renzo" }, r)
    );
    await new Promise<any>((r) => p1.emit("set_ready", { ready: true }, r));
    await new Promise<any>((r) => p2.emit("set_ready", { ready: true }, r));

    // Wait for debounced hall broadcast + initial game state
    await new Promise((r) => setTimeout(r, 500));

    const getRes = await new Promise<any>((r) => walker.emit("get_hall_snapshot", r));
    expect(getRes.success).toBe(true);
    const liveSnap = LobbyHallSnapshotSchema.parse(getRes.snapshot);
    expect(liveSnap.totalActiveTables).toBeGreaterThanOrEqual(1);
    const table = liveSnap.tables.find((t) => t.roomId === createRes.roomId);
    expect(table).toBeDefined();
    expect(table?.status).toBe("IN_GAME");
    expect(table?.seats.length).toBe(2);

    // Inspect serialized snapshots for sensitive token/hand leaks
    const serializedSnaps = JSON.stringify([...snapshots, liveSnap]);
    expect(serializedSnaps).not.toContain(createRes.sessionToken);
    expect(serializedSnaps).not.toContain("myHand");
    expect(serializedSnaps).not.toContain("deck");
    expect(serializedSnaps).not.toContain("teammate_signal");

    // Player 1 calls truco (if allowed on turn, capture pulse whether TRUCO_CALLED or CARD_PLAYED)
    const statePromise = new Promise<any>((r) => {
      p1.once("game_state_updated", r);
      p1.emit("call_truco", { actionId: "hall-pulse-1" }, () => {});
    });
    await statePromise;

    await new Promise((r) => setTimeout(r, 100));
    expect(pulses.length).toBeGreaterThanOrEqual(1);
    for (const pulse of pulses) {
      expect(() => TableActivityPulseSchema.parse(pulse)).not.toThrow();
    }
    const serializedPulses = JSON.stringify(pulses);
    expect(serializedPulses).not.toContain(createRes.sessionToken);
    expect(serializedPulses).not.toContain("myHand");
    expect(leakedSignals).toBe(0);
    expect(leakedGameStates).toBe(0);

    // Bar chat broadcast + rate limit check
    const chatRes = await new Promise<any>((r) =>
      walker.emit(
        "send_hall_chat",
        { text: "Un vermut por acá, cantinero", displayName: "El Gaucho", barSeatIndex: 3 },
        r
      )
    );
    expect(chatRes.success).toBe(true);
    expect(barMessages.some((m) => m.senderName === "El Gaucho" && m.barSeatIndex === 3)).toBe(true);

    const spamRes = await new Promise<any>((r) =>
      walker.emit("send_hall_chat", { text: "spam inmediato" }, r)
    );
    expect(spamRes.success).toBe(false);

    // Unsubscribe stops further pulses/chats
    await new Promise<any>((r) => walker.emit("subscribe_hall", { subscribe: false }, r));
    const countBeforeUnsub = pulses.length;
    await new Promise<any>((r) => p1.emit("fold", { actionId: "hall-pulse-fold" }, r));
    await new Promise((r) => setTimeout(r, 150));
    expect(pulses.length).toBe(countBeforeUnsub);
  });
});
