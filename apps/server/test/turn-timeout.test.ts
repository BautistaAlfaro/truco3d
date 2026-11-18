import { AddressInfo } from "node:net";
import { io as ClientIO, Socket as ClientSocket } from "socket.io-client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createServer, ServerInstance } from "../src/server.js";

describe("LT-081 — Configurable Anti-AFK Turn Timeout", () => {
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

  it("auto-plays a card when turnTimeoutMs expires without player input", async () => {
    c1 = ClientIO(serverUrl, { reconnection: false });
    c2 = ClientIO(serverUrl, { reconnection: false });
    await Promise.all([
      new Promise<void>((r) => c1.on("connect", () => r())),
      new Promise<void>((r) => c2.on("connect", () => r()))
    ]);

    const createRes = await new Promise<any>((r) =>
      c1.emit(
        "create_room",
        { displayName: "Bauti", targetScore: 15, mode: "1V1", turnTimeoutMs: 120 },
        r
      )
    );
    expect(createRes.success).toBe(true);

    await new Promise<any>((r) =>
      c2.emit("join_room", { roomId: createRes.code, displayName: "Rival" }, r)
    );

    const states: any[] = [];
    c1.on("game_state_updated", (st) => states.push(st));

    await new Promise<any>((r) => c1.emit("set_ready", { ready: true }, r));
    await new Promise<any>((r) => c2.emit("set_ready", { ready: true }, r));

    // Wait for turnTimeoutMs (120ms) to auto-advance at least 1 play
    await new Promise((r) => setTimeout(r, 420));

    const latest = states[states.length - 1];
    expect(latest).toBeDefined();
    expect(latest.version).toBeGreaterThan(1);
    const totalPlayed =
      (latest.currentRound.currentTrickCards?.length ?? 0) +
      latest.currentRound.tricks.reduce(
        (acc: number, t: any) => acc + (t.cards?.length ?? 0),
        0
      );
    expect(totalPlayed).toBeGreaterThanOrEqual(1);
  });
});
