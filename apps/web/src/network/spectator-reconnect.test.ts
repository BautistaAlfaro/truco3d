import { AddressInfo } from "node:net";
import { io } from "socket.io-client";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { createServer } from "../../../server/src/server";
import { useGameStore } from "../store/game-store";

vi.mock("../lib/analytics", () => ({ trackEvent: vi.fn() }));
const server = createServer();
let client: typeof import("./socket-client")["socketClient"];
let raw: ReturnType<typeof io>;
beforeAll(async () => {
  await new Promise<void>(resolve => server.httpServer.listen(0, resolve));
  const url = `http://localhost:${(server.httpServer.address() as AddressInfo).port}`;
  vi.stubEnv("NEXT_PUBLIC_GAME_SERVER_URL", url);
  client = (await import("./socket-client")).socketClient;
  raw = io(url, { reconnection: false });
  await new Promise<void>(resolve => raw.once("connect", resolve));
});
afterAll(async () => {
  client?.disconnect(); raw?.disconnect(); vi.unstubAllEnvs(); useGameStore.getState().resetGame();
  await new Promise<void>(resolve => server.io.close(() => server.httpServer.close(() => resolve())));
});
describe("LT103 spectator transport recovery", () => {
  it("rejoins after a genuine transport loss and clears a rejected finished-table resume", async () => {
    const created: any = await new Promise(resolve => raw.emit("create_room", { displayName: "Host", mode: "1V1", targetScore: 15 }, resolve));
    const room = server.roomManager.findRoom(created.roomId)!;
    room.addPlayer("other", "Other", "fake", "token"); room.startGame();
    await client.joinAsSpectator(created.roomId, "Observer");
    await vi.waitFor(() => expect(useGameStore.getState().gameState?.roomId).toBe(created.roomId));
    const oldId = useGameStore.getState().playerId;
    const transport = client.connect();
    const removed = new Promise<void>(resolve => raw.on("spectators_updated", snapshot => { if (snapshot.spectators.length === 0) resolve(); }));
    transport.io.engine.close();
    await removed;
    await vi.waitFor(() => expect(room.spectators).toHaveLength(1), { timeout: 6000 });
    expect(useGameStore.getState().playerId).not.toBe(oldId);
    expect(useGameStore.getState().spectatorRoster?.spectators).toHaveLength(1);
    expect(useGameStore.getState().gameState?.myHand).toEqual([]);
    room.status = "FINISHED";
    transport.io.engine.close();
    await vi.waitFor(() => expect(useGameStore.getState().roomId).toBeNull(), { timeout: 6000 });
    expect(useGameStore.getState().gameState).toBeNull();
    expect(useGameStore.getState().lastError).toContain("no está en partida");
  }, 16000);
  it("clears stale spectator state when a deleted table rejects recovery", async () => {
    const room = server.roomManager.createRoom({ mode: "1V1", targetScore: 15 });
    room.addPlayer("a", "A", "fake-a", "token-a");
    room.addPlayer("b", "B", "fake-b", "token-b");
    room.startGame();
    await client.joinAsSpectator(room.roomId, "Observer");
    await vi.waitFor(() => expect(useGameStore.getState().gameState?.roomId).toBe(room.roomId));
    server.roomManager.destroyRoom(room.roomId);
    client.connect().io.engine.close();
    await vi.waitFor(() => expect(useGameStore.getState().roomId).toBeNull(), { timeout: 6000 });
    expect(useGameStore.getState().gameState).toBeNull();
    expect(useGameStore.getState().spectatorSession).toBeNull();
    expect(useGameStore.getState().spectatorRoster).toBeNull();
    expect(useGameStore.getState().lastError).toContain("no encontrada");
  }, 10000);

});
