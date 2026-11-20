import { AddressInfo } from "node:net";
import { io as ClientIO, Socket as ClientSocket } from "socket.io-client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createServer, ServerInstance } from "../src/server.js";

describe("LT-089 & LT-091 — Ping Check & Explicit Leave Room", () => {
  let serverInstance: ServerInstance;
  let serverUrl: string;
  let c1: ClientSocket;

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
    await new Promise<void>((resolve) => {
      serverInstance.io.close(() => serverInstance.httpServer.close(() => resolve()));
    });
  });

  it("responds to ping_check and allows leave_room without dropping socket transport", async () => {
    c1 = ClientIO(serverUrl, { reconnection: false });
    await new Promise<void>((r) => c1.on("connect", () => r()));

    const pingRes = await new Promise<any>((r) => c1.emit("ping_check", r));
    expect(pingRes.ok).toBe(true);
    expect(typeof pingRes.ts).toBe("number");

    const create1 = await new Promise<any>((r) =>
      c1.emit("create_room", { displayName: "Bauti", targetScore: 15, mode: "1V1" }, r)
    );
    expect(create1.success).toBe(true);

    const leaveRes = await new Promise<any>((r) => c1.emit("leave_room", r));
    expect(leaveRes.success).toBe(true);
    expect(c1.connected).toBe(true);

    // Can immediately create a fresh room on the same connected socket
    const create2 = await new Promise<any>((r) =>
      c1.emit("create_room", { displayName: "Bauti", targetScore: 30, mode: "1V1" }, r)
    );
    expect(create2.success).toBe(true);
    expect(create2.code).not.toBe(create1.code);
  });
  it("records explicit active leave once, excluding spectators, outsiders and transport loss", async () => {
    await new Promise(resolve => c1.emit("leave_room", resolve));
    const created: any = await new Promise(resolve => c1.emit("create_room", { displayName: "Leaving", mode: "1V1", targetScore: 15 }, resolve));
    const room = serverInstance.roomManager.findRoom(created.roomId)!;
    room.addPlayer("other", "Other", "fake", "token"); room.startGame();
    const outsider = ClientIO(serverUrl, { reconnection: false });
    await new Promise<void>(resolve => outsider.once("connect", resolve));
    try {
      const payload = { actionId: "leave-once", roomId: created.roomId, matchGeneration: 0 };
      await new Promise(resolve => outsider.emit("leave_room", payload, resolve));
      expect(room.getAbandonments()).toHaveLength(0);
      await new Promise(resolve => outsider.emit("join_as_spectator", { roomId: created.roomId, displayName: "Watcher" }, resolve));
      const spectatorLeave: any = await new Promise(resolve => outsider.emit("leave_room", payload, resolve));
      expect(spectatorLeave.abandonmentRegistered).toBe(false);
      expect(room.getAbandonments()).toHaveLength(0);
      const invalid: any = await new Promise(resolve => c1.emit("leave_room", { ...payload, matchGeneration: 100 }, resolve));
      expect(invalid.success).toBe(false);
      expect(room.players[0].connected).toBe(true);
      const first: any = await new Promise(resolve => c1.emit("leave_room", payload, resolve));
      expect(first.abandonmentRegistered).toBe(true);
      const again: any = await new Promise(resolve => c1.emit("leave_room", payload, resolve));
      expect(again.abandonmentRegistered).toBe(false);
      expect(room.getAbandonments()).toHaveLength(1);
      expect(room.getAbandonments()[0].playerId).toBe(created.playerId);
      expect(c1.connected).toBe(true);
    } finally { outsider.disconnect(); }
  });

});
