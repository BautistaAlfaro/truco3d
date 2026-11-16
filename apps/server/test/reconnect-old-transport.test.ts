import { AddressInfo } from "node:net";
import { describe, expect, it } from "vitest";
import { io as client, Socket } from "socket.io-client";
import { createServer } from "../src/server.js";

function connect(address: string): Promise<Socket> {
  return new Promise((resolve, reject) => {
    const socket = client(address, { transports: ["websocket"], reconnection: false });
    socket.once("connect", () => resolve(socket));
    socket.once("connect_error", reject);
  });
}
const ack = (socket: Socket, event: string, payload: unknown) =>
  new Promise<any>((resolve, reject) => socket.timeout(3000).emit(event, payload, (error: Error | null, result: unknown) => error ? reject(error) : resolve(result)));

describe("reconnect revokes obsolete socket", () => {
  it("moves the session, removes the old subscriber, and retains seat", async () => {
    const instance = createServer();
    await new Promise<void>(resolve => instance.httpServer.listen(0, resolve));
    const address = "http://127.0.0.1:" + (instance.httpServer.address() as AddressInfo).port;
    const peers: Socket[] = [];
    try {
      const original = await connect(address); peers.push(original);
      const created = await ack(original, "create_room", { displayName: "Gaucho", mode: "1V1", targetScore: 15 });
      expect(created.success).toBe(true);
      let oldEvents = 0;
      original.on("lobby_updated", () => oldEvents++);
      const replacement = await connect(address); peers.push(replacement);
      const joined = await ack(replacement, "join_room", {
        roomId: created.roomId, displayName: "Gaucho", sessionToken: created.sessionToken
      });
      expect(joined.success).toBe(true);
      expect(joined.playerId).toBe(created.playerId);
      expect(joined.seat).toBe(created.seat);
      await new Promise(resolve => setTimeout(resolve, 50));
      expect(original.connected).toBe(false);
      expect(original.disconnected).toBe(true);
      expect(replacement.connected).toBe(true);
      expect(instance.roomManager.findRoom(created.roomId)?.players[0]?.socketId).toBe(replacement.id);
      expect(oldEvents).toBe(0);
    } finally {
      peers.forEach(socket => socket.disconnect());
      await new Promise<void>(resolve => instance.io.close(() => resolve()));
    }
  }, 10000);
});
