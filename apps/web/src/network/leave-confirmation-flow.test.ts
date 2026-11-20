import { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { createServer } from "../../../server/src/server";
import { useGameStore } from "../store/game-store";
import { isLeaveConfirmationOpen, settleLeaveConfirmation } from "../lib/leave-confirmation";
vi.mock("../lib/analytics", () => ({ trackEvent: vi.fn() }));
const server = createServer();
let client: typeof import("./socket-client")["socketClient"];
beforeAll(async () => {
  await new Promise<void>(resolve => server.httpServer.listen(0, resolve));
  vi.stubEnv("NEXT_PUBLIC_GAME_SERVER_URL", `http://localhost:${(server.httpServer.address() as AddressInfo).port}`);
  client = (await import("./socket-client")).socketClient;
});
afterAll(async () => {
  settleLeaveConfirmation(false); client?.disconnect(); useGameStore.getState().resetGame(); vi.unstubAllEnvs();
  await new Promise<void>(resolve => server.io.close(() => server.httpServer.close(() => resolve())));
});
describe("LT112 explicit leave confirmation", () => {
  it("cancels without leaving, then confirms exactly one authoritative abandonment", async () => {
    await client.createRoomWithBot("Tester", 15, "1V1");
    await vi.waitFor(() => expect(useGameStore.getState().gameState?.phase).toBe("PLAYING_HAND"));
    expect(useGameStore.getState().rematchVote?.matchGeneration).toBe(0);
    const roomId = useGameStore.getState().roomId!;
    const room = server.roomManager.findRoom(roomId)!;
    const canceled = client.leaveRoom();
    expect(isLeaveConfirmationOpen()).toBe(true);
    settleLeaveConfirmation(false);
    expect(await canceled).toBe(false);
    expect(useGameStore.getState().roomId).toBe(roomId);
    expect(room.getAbandonments()).toHaveLength(0);
    const confirmed = client.leaveRoom();
    settleLeaveConfirmation(true);
    expect(await confirmed).toBe(true);
    expect(room.getAbandonments()).toHaveLength(1);
    expect(useGameStore.getState().roomId).toBeNull();
    await client.leaveRoom();
    expect(room.getAbandonments()).toHaveLength(1);
    expect(client.connect().connected).toBe(true);
  });
});
