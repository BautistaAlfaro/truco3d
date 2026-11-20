import { AddressInfo } from "node:net";
import { randomUUID } from "node:crypto";
import { io, Socket } from "socket.io-client";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { createCard, Suit } from "@liars-truco/shared";
import { createServer } from "../src/server.js";
const server = createServer();
const clients: Socket[] = [];
let url: string;
async function connect() { const socket = io(url, { reconnection: false }); clients.push(socket); await new Promise<void>(r => socket.once("connect", r)); return socket; }
const emit = (socket: Socket, event: string, payload: unknown) => new Promise<any>(resolve => socket.timeout(2000).emit(event, payload, (error: Error | null, response: unknown) => resolve(error ? { success: false, message: error.message } : response)));
beforeAll(async () => { await new Promise<void>(r => server.httpServer.listen(0, r)); url = `http://localhost:${(server.httpServer.address() as AddressInfo).port}`; });
afterAll(async () => { clients.forEach(c => c.disconnect()); await new Promise<void>(r => server.io.close(() => server.httpServer.close(() => r()))); });
describe("Flor opt-in socket contract", () => {
    it("keeps default quick matching without Flor and labels opt-in public rooms truthfully", () => {
        const flor = server.roomManager.createRoom({ mode: "1V1", targetScore: 15, withFlor: true });
        expect(server.roomManager.listPublicRooms().find(room => room.roomId === flor.roomId)?.withFlor).toBe(true);
        expect(server.roomManager.findQuickMatchRoom("1V1", 15)?.roomId).not.toBe(flor.roomId);
        const standard = server.roomManager.createRoom({ mode: "1V1", targetScore: 15 });
        expect(server.roomManager.findQuickMatchRoom("1V1", 15)?.roomId).toBe(standard.roomId);
        expect(server.roomManager.listPublicRooms().find(room => room.roomId === standard.roomId)).not.toHaveProperty("withFlor");
    });
    it("validates config, declarations, reconnect, privacy and duplicate scoring through actual ACK commands", async () => {
        const players = await Promise.all([connect(), connect(), connect(), connect()]);
        const spectator = await connect();
        expect((await emit(players[0], "create_room", { displayName: "Host", mode: "2V2", targetScore: 30, withFlor: "true" })).success).toBe(false);
        const created = await emit(players[0], "create_room", { displayName: "Host", mode: "2V2", targetScore: 30, withFlor: true });
        expect(created.success).toBe(true);
        const sessions = [created];
        for (let index = 1; index < 4; index++)
            sessions[index] = await emit(players[index], "join_room", { roomId: created.roomId, displayName: `P${index}` });
        const room = server.roomManager.findRoom(created.roomId)!;
        expect(room.config.withFlor).toBe(true);
        const suits = [Suit.ESPADA, Suit.BASTO, Suit.ORO, Suit.COPA];
        room.startGame({ seededHands: Object.fromEntries(room.players.map((player, index) => [player.id, ([1, 2, 3] as const).map(value => createCard(suits[index], value))])) });
        let view: any;
        spectator.on("game_state_updated", next => { view = next; });
        await emit(spectator, "join_as_spectator", { roomId: created.roomId, displayName: "Observer" });
        await vi.waitFor(() => expect(view?.flor?.declaredPlayerIds).toEqual([]));
        expect(view.flor.declaredValues).toEqual({});
        expect(view.myHand).toEqual([]);
        expect(view).not.toHaveProperty("hands");
        expect(view).not.toHaveProperty("deck");
        expect((await emit(spectator, "call_flor", { actionId: randomUUID() })).success).toBe(false);
        expect((await emit(players[0], "call_flor", { actionId: randomUUID(), playerId: sessions[1].playerId })).success).toBe(false);
        expect((await emit(players[1], "pass_flor", { actionId: randomUUID() })).success).toBe(false);
        expect((await emit(players[1], "call_flor", { actionId: randomUUID() })).success).toBe(true);
        const reconnected = await connect();
        const resumed = await emit(reconnected, "join_room", { roomId: created.roomId, displayName: "P2", sessionToken: sessions[2].sessionToken });
        expect(resumed.playerId).toBe(sessions[2].playerId);
        players[2] = reconnected;
        expect(room.getPlayerView(sessions[2].playerId).availableActions.canCallFlor).toBe(true);
        for (const index of [2, 3, 0])
            expect((await emit(players[index], "call_flor", { actionId: randomUUID() })).success).toBe(true);
        expect(room.engine!.getState().flor?.pointsAtStake).toBe(12);
        expect(view.flor.declaredValues).toEqual({});
        expect((await emit(players[0], "call_contraflor", { actionId: randomUUID() })).success).toBe(true);
        const actionId = randomUUID();
        expect((await emit(players[1], "reject_call", { actionId })).success).toBe(true);
        expect(room.engine!.getState().teams[0].score).toBe(4);
        expect((await emit(players[1], "reject_call", { actionId })).success).toBe(false);
        expect(room.engine!.getState().teams[0].score).toBe(4);
    });
});
