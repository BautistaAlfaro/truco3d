import { AddressInfo } from "node:net";
import { io as connect, Socket } from "socket.io-client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createServer, ServerInstance } from "../src/server.js";

describe("real client reconnect contract", () => {
  let instance: ServerInstance;
  let url: string;
  const sockets: Socket[] = [];

  const open = async () => {
    const socket = connect(url, { reconnection: false, transports: ["websocket"] });
    sockets.push(socket);
    await new Promise<void>((resolve, reject) => {
      socket.once("connect", resolve);
      socket.once("connect_error", reject);
    });
    return socket;
  };

  const ack = (socket: Socket, name: string, payload: unknown) =>
    new Promise<any>(resolve => socket.timeout(5000).emit(name,payload,(error: Error | null,result: unknown) => resolve(error ? {success:false,error} : result)));

  beforeAll(async () => {
    instance = createServer();
    await new Promise<void>(resolve => instance.httpServer.listen(0,resolve));
    url = "http://127.0.0.1:" + (instance.httpServer.address() as AddressInfo).port;
  });
  afterAll(async () => {
    for (const socket of sockets) socket.disconnect();
    await new Promise<void>(resolve => instance.io.close(() => resolve()));
  });

  it("resumes the same seat with the same server-generated token", async () => {
    const original = await open();
    const created = await ack(original,"create_room",{displayName:"Jugador A",mode:"1V1",targetScore:15});
    expect(created.success).toBe(true);
    expect(created.sessionToken).toMatch(/^[0-9a-f-]{36}$/);
    expect(created.playerId).toBeTruthy();
    original.disconnect();
    await new Promise(resolve => setTimeout(resolve,30));

    const reconnected = await open();
    const joined = await ack(reconnected,"join_room",{
      roomId: created.code, displayName:"Jugador A",
      sessionToken: created.sessionToken
    });
    expect(joined.success).toBe(true);
    expect(joined.playerId).toBe(created.playerId);
    expect(joined.seat).toBe(created.seat);
    expect(joined.teamId).toBe(created.teamId);
    expect(joined.sessionToken).toBe(created.sessionToken);

    const attacker = await open();
    const invalid = await ack(attacker,"join_room",{
      roomId: created.code, displayName:"Atacante",
      sessionToken:"incorrect-token"
    });
    // An invalid token can be treated as a new player in an unfilled lobby;
    // it must never let the caller steal the original seat.
    if (invalid.success) {
      expect(invalid.playerId).not.toBe(created.playerId);
      expect(invalid.sessionToken).not.toBe(created.sessionToken);
      expect(invalid.seat).not.toBe(created.seat);
    }
  }, 15000);
});
