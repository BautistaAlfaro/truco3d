import { AddressInfo } from "node:net";
import { io as ClientIO, Socket as ClientSocket } from "socket.io-client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createServer, ServerInstance } from "../src/server.js";

describe("LT-074 / LT-076 / LT-077 — Multi-Table Discovery, Quick Match & Rematch", () => {
  let serverInstance: ServerInstance;
  let serverUrl: string;
  let c1: ClientSocket;
  let c2: ClientSocket;

  beforeAll(async () => {
    serverInstance = createServer();
    await new Promise<void>((resolve) => {
      serverInstance.httpServer.listen(0, () => resolve());
    });
    const addr = serverInstance.httpServer.address() as AddressInfo;
    serverUrl = `http://localhost:${addr.port}`;
  });

  afterAll(async () => {
    if (c1?.connected) c1.disconnect();
    if (c2?.connected) c2.disconnect();
    await new Promise<void>((resolve) => {
      serverInstance.io.close(() => serverInstance.httpServer.close(() => resolve()));
    });
  });

  it("lists open public rooms via HTTP /rooms and Socket.io list_public_rooms, and pairs two players via quick_match", async () => {
    c1 = ClientIO(serverUrl, { reconnection: false });
    c2 = ClientIO(serverUrl, { reconnection: false });
    await Promise.all([
      new Promise<void>((r) => c1.on("connect", () => r())),
      new Promise<void>((r) => c2.on("connect", () => r()))
    ]);

    const q1: any = await new Promise((resolve) => {
      c1.emit("quick_match", { displayName: "Jugador 1", targetScore: 15, mode: "1V1" }, resolve);
    });
    expect(q1.success).toBe(true);
    expect(q1.created).toBe(true);

    // Verify /rooms HTTP endpoint and Socket list_public_rooms see the open table
    const httpRes = await fetch(`${serverUrl}/rooms`);
    expect(httpRes.status).toBe(200);
    const httpJson = (await httpRes.json()) as { rooms: any[] };
    expect(httpJson.rooms.some((r) => r.code === q1.code && r.playerCount === 1)).toBe(true);

    const listAck: any = await new Promise((resolve) => c2.emit("list_public_rooms", resolve));
    expect(listAck.success).toBe(true);
    expect(listAck.rooms.some((r: any) => r.code === q1.code)).toBe(true);

    // Second player quick_match joins the same room
    const q2: any = await new Promise((resolve) => {
      c2.emit("quick_match", { displayName: "Jugador 2", targetScore: 15, mode: "1V1" }, resolve);
    });
    expect(q2.success).toBe(true);
    expect(q2.created).toBe(false);
    expect(q2.roomId).toBe(q1.roomId);

    // Full room no longer appears in open public rooms
    const listAfter: any = await new Promise((resolve) => c2.emit("list_public_rooms", resolve));
    expect(listAfter.rooms.some((r: any) => r.code === q1.code)).toBe(false);
  });

  it("restarts a finished match cleanly via request_rematch", async () => {
    const room = serverInstance.roomManager.findRoom("invalid");
    expect(room).toBeNull();

    const c3 = ClientIO(serverUrl, { reconnection: false });
    await new Promise<void>((r) => c3.on("connect", () => r()));

    const botRes: any = await new Promise((resolve) => {
      c3.emit("create_room_with_bot", { displayName: "Revanchero", targetScore: 15, mode: "1V1" }, resolve);
    });
    expect(botRes.success).toBe(true);

    const createdRoom = serverInstance.roomManager.findRoom(botRes.roomId)!;
    createdRoom.status = "FINISHED";

    const rematchRes: any = await new Promise((resolve) => {
      c3.emit("request_rematch", resolve);
    });
    expect(rematchRes.success).toBe(true);
    expect(createdRoom.status).toBe("PLAYING");
    expect(createdRoom.teams.every((t) => t.score === 0)).toBe(true);
    c3.disconnect();
  });
});
