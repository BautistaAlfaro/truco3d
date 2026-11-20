import { AddressInfo } from "node:net";
import { randomUUID } from "node:crypto";
import { io, Socket } from "socket.io-client";
import { beforeAll, afterAll, describe, it, expect, vi } from "vitest";
import { createCard, Suit } from "@liars-truco/shared";
import { createServer } from "../../../server/src/server";
import { useGameStore } from "../store/game-store";
vi.mock("../lib/analytics", () => ({ trackEvent: vi.fn() }));
const server = createServer();
let client: typeof import("./socket-client")["socketClient"];
let rival: Socket;
let url: string;
beforeAll(async () => { await new Promise<void>(r => server.httpServer.listen(0, r)); url = `http://localhost:${(server.httpServer.address() as AddressInfo).port}`; vi.stubEnv("NEXT_PUBLIC_GAME_SERVER_URL", url); client = (await import("./socket-client")).socketClient; rival = io(url, { reconnection: false }); await new Promise<void>(r => rival.once("connect", r)); });
afterAll(async () => { client?.disconnect(); rival?.disconnect(); useGameStore.getState().resetGame(); vi.unstubAllEnvs(); await new Promise<void>(r => server.io.close(() => server.httpServer.close(() => r()))); });
describe("Flor client ACK flow", () => {
    it("creates an opt-in room, preserves pending snapshot on actions and waits for official scoring", async () => {
        const result = await client.createRoom("Host", 15, "1V1", true);
        if (!result.success)
            throw new Error(result.message);
        await new Promise(r => rival.emit("join_room", { roomId: result.roomId, displayName: "Rival" }, r));
        const room = server.roomManager.findRoom(result.roomId)!;
        room.startGame({ seededHands: { [room.players[0].id]: ([5, 6, 7] as const).map(value => createCard(Suit.ESPADA, value)), [room.players[1].id]: [createCard(Suit.ORO, 1), createCard(Suit.BASTO, 2), createCard(Suit.COPA, 3)] } });
        const passed: any = await new Promise(r => rival.emit("pass_flor", { actionId: randomUUID() }, r));
        expect(passed.success).toBe(true);
        await vi.waitFor(() => expect(useGameStore.getState().gameState?.availableActions.canCallFlor).toBe(true));
        expect(useGameStore.getState().gameState?.teams[0].score).toBe(0);
        await client.sendAction("call_flor");
        await vi.waitFor(() => expect(useGameStore.getState().gameState?.flor?.status).toBe("RESOLVED"));
        expect(useGameStore.getState().gameState?.teams[0].score).toBe(3);
        expect(useGameStore.getState().gameState?.availableActions.canCallEnvido).toBe(false);
    });
});
