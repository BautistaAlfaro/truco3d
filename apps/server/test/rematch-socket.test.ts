import { AddressInfo } from "node:net";
import { io, Socket } from "socket.io-client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { RematchVoteResponse, RematchVoteSnapshot } from "@liars-truco/shared";
import { createServer, ServerInstance } from "../src/server.js";

describe("LT-098 rematch socket votes", () => {
  let server: ServerInstance;
  let url: string;
  const sockets: Socket[] = [];
  async function connect() {
    const socket = io(url, { reconnection: false }); sockets.push(socket);
    await new Promise<void>(resolve => socket.on("connect", resolve));
    return socket;
  }
  beforeAll(async () => {
    server = createServer();
    await new Promise<void>(resolve => server.httpServer.listen(0, resolve));
    url = `http://localhost:${(server.httpServer.address() as AddressInfo).port}`;
  });
  afterAll(async () => {
    sockets.forEach(socket => socket.disconnect());
    await new Promise<void>(resolve => server.io.close(() => server.httpServer.close(() => resolve())));
  });
  it("broadcasts safe votes, restores a reconnect snapshot, and starts exactly once on unanimity", async () => {
    const a = await connect(); const b = await connect(); const spectator = await connect();
    const created = await new Promise<any>(resolve => a.emit("create_room", { displayName: "A", mode: "1V1", targetScore: 15 }, resolve));
    const joined = await new Promise<any>(resolve => b.emit("join_room", { roomId: created.code, displayName: "B" }, resolve));
    const room = server.roomManager.findRoom(created.roomId)!;
    room.startGame();
    const payload = { actionId: "vote-a", matchGeneration: room.getRematchVote().matchGeneration };
    const invalid = await new Promise<RematchVoteResponse>(resolve => a.emit("request_rematch", payload, resolve));
    expect(invalid.success).toBe(false);
    await new Promise<any>(resolve => spectator.emit("join_as_spectator", { roomId: created.roomId, displayName: "Watcher" }, resolve));
    room.status = "FINISHED";
    const denied = await new Promise<RematchVoteResponse>(resolve => spectator.emit("request_rematch", payload, resolve));
    expect(denied.success).toBe(false);
    const snapshots: RematchVoteSnapshot[] = [];
    b.on("rematch_updated", snapshot => snapshots.push(snapshot));
    const first = await new Promise<RematchVoteResponse>(resolve => a.emit("request_rematch", payload, resolve));
    expect(first.started).toBe(false);
    expect(first.snapshot?.readyPlayerIds).toEqual([created.playerId]);
    expect(Object.keys(first.snapshot!).sort()).toEqual(["roomId", "matchGeneration", "eligiblePlayerIds", "readyPlayerIds"].sort());
    const duplicate = await new Promise<RematchVoteResponse>(resolve => a.emit("request_rematch", payload, resolve));
    expect(duplicate.snapshot).toEqual(first.snapshot);
    const replacement = await connect();
    const restored = new Promise<RematchVoteSnapshot>(resolve => replacement.once("rematch_updated", resolve));
    await new Promise<any>(resolve => replacement.emit("join_room", { roomId: created.roomId, displayName: "B", sessionToken: joined.sessionToken }, resolve));
    expect(await restored).toEqual(first.snapshot);
    let starts = 0; a.on("game_started", () => starts++);
    const oldVersion = room.engine!.getState().version;
    const last = await new Promise<RematchVoteResponse>(resolve => replacement.emit("request_rematch", { ...payload, actionId: "vote-b" }, resolve));
    expect(last.started).toBe(true);
    expect(room.engine!.getState().version).toBeGreaterThan(oldVersion);
    expect(starts).toBe(1);
    const finalPayload = { ...payload, actionId: "vote-b" };
    const replay = await new Promise<RematchVoteResponse>(resolve => replacement.emit("request_rematch", finalPayload, resolve));
    expect(replay).toMatchObject({ success: true, started: true, replayed: true });
    room.status = "FINISHED";
    const laterReplay = await new Promise<RematchVoteResponse>(resolve => replacement.emit("request_rematch", finalPayload, resolve));
    expect(laterReplay).toEqual(replay);
    expect(room.getRematchVote().readyPlayerIds).toEqual([]);
    const stale = await new Promise<RematchVoteResponse>(resolve => replacement.emit("request_rematch", { ...payload, actionId: "new-stale" }, resolve));
    expect(stale.success).toBe(false);
    const malformed = await new Promise<RematchVoteResponse>(resolve => replacement.emit("request_rematch", { actionId: "missing-generation" }, resolve));
    expect(malformed.success).toBe(false);
    expect(starts).toBe(1);
    expect(snapshots.some(snapshot => snapshot.readyPlayerIds.length === 1)).toBe(true);
  });
});
