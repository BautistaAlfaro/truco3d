import { AddressInfo } from "node:net";
import { io as ClientIO, Socket as ClientSocket } from "socket.io-client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createServer, ServerInstance } from "../src/server.js";

describe("LT-082 — Spectator Mode Strict Privacy", () => {
  let serverInstance: ServerInstance;
  let serverUrl: string;
  let p1: ClientSocket;
  let p2: ClientSocket;
  let spec: ClientSocket;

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
    if (spec?.connected) spec.disconnect();
    await new Promise<void>((resolve) => {
      serverInstance.io.close(() => serverInstance.httpServer.close(() => resolve()));
    });
  });

  it("allows a spectator to observe live game state with empty myHand and zero action permissions", async () => {
    p1 = ClientIO(serverUrl, { reconnection: false });
    p2 = ClientIO(serverUrl, { reconnection: false });
    spec = ClientIO(serverUrl, { reconnection: false });
    await Promise.all([
      new Promise<void>((r) => p1.on("connect", () => r())),
      new Promise<void>((r) => p2.on("connect", () => r())),
      new Promise<void>((r) => spec.on("connect", () => r()))
    ]);

    const createRes = await new Promise<any>((r) =>
      p1.emit("create_room", { displayName: "P1", targetScore: 15, mode: "1V1" }, r)
    );
    await new Promise<any>((r) =>
      p2.emit("join_room", { roomId: createRes.code, displayName: "P2" }, r)
    );
    await new Promise<any>((r) => p1.emit("set_ready", { ready: true }, r));
    await new Promise<any>((r) => p2.emit("set_ready", { ready: true }, r));

    const specViews: any[] = [];
    let specSignals = 0;
    spec.on("game_state_updated", (st) => specViews.push(st));
    spec.on("teammate_signal", () => {
      specSignals += 1;
    });

    const specRes = await new Promise<any>((r) =>
      spec.emit("join_as_spectator", { roomId: createRes.code, displayName: "Mirón" }, r)
    );
    expect(specRes.success).toBe(true);

    await new Promise((r) => setTimeout(r, 80));
    expect(specViews.length).toBeGreaterThanOrEqual(1);
    const view = specViews[specViews.length - 1];
    expect(view.myHand).toEqual([]);
    expect(view.availableActions.canPlayCard).toBe(false);
    expect(view.availableActions.playableCardIds).toEqual([]);
    expect(view.players.every((p: any) => !("hand" in p) && p.cardCount === 3)).toBe(true);
    expect(specSignals).toBe(0);
  });
});
