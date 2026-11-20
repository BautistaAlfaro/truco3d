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
    const rosters: any[] = [];
    p1.on("spectators_updated", roster => rosters.push(roster));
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
    expect(view).not.toHaveProperty("hands");
    expect(view).not.toHaveProperty("deck");
    expect(rosters.at(-1)).toEqual({ roomId: createRes.roomId, spectators: [{ id: specRes.spectatorId, displayName: "Mirón" }] });
    await new Promise<any>(resolve => spec.emit("join_as_spectator", { roomId: createRes.code, displayName: "Mirón" }, resolve));
    expect(serverInstance.roomManager.findRoom(createRes.roomId)!.spectators).toHaveLength(1);
    const empty = new Promise<any>(resolve => {
      const listener = (snapshot: any) => {
        if (snapshot.spectators.length === 0) { p1.off("spectators_updated", listener); resolve(snapshot); }
      };
      p1.on("spectators_updated", listener);
    });
    spec.disconnect();
    expect((await empty).spectators).toEqual([]);
  });
  it("never routes private 2v2 teammate signals to spectators or opponents", async () => {
    const sockets = Array.from({ length: 5 }, () => ClientIO(serverUrl, { reconnection: false }));
    try {
      await Promise.all(sockets.map(socket => new Promise<void>(resolve => socket.once("connect", resolve))));
      const created: any = await new Promise(resolve => sockets[0].emit("create_room", { displayName: "A", mode: "2V2", targetScore: 15 }, resolve));
      for (let i = 1; i < 4; i++) await new Promise(resolve => sockets[i].emit("join_room", { roomId: created.code, displayName: `P${i}` }, resolve));
      for (let i = 0; i < 4; i++) await new Promise(resolve => sockets[i].emit("set_ready", { ready: true }, resolve));
      const joined: any = await new Promise(resolve => sockets[4].emit("join_as_spectator", { roomId: created.code, displayName: "Observer" }, resolve));
      expect(joined.success).toBe(true);
      let leaked = 0;
      for (const index of [1, 3, 4]) sockets[index].on("teammate_signal", () => leaked++);
      const teammate = new Promise<any>(resolve => sockets[2].once("teammate_signal", resolve));
      const ack: any = await new Promise(resolve => sockets[0].emit("send_signal", { signal: "WINK" }, resolve));
      expect(ack.success).toBe(true);
      expect(await teammate).toMatchObject({ signal: "WINK" });
      await new Promise(resolve => setTimeout(resolve, 60));
      expect(leaked).toBe(0);
    } finally { sockets.forEach(socket => socket.disconnect()); }
  });

});
