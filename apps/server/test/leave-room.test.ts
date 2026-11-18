import { AddressInfo } from "node:net";
import { io as ClientIO, Socket as ClientSocket } from "socket.io-client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createServer, ServerInstance } from "../src/server.js";

describe("LT-089 & LT-091 — Ping Check & Explicit Leave Room", () => {
  let serverInstance: ServerInstance;
  let serverUrl: string;
  let c1: ClientSocket;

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
    await new Promise<void>((resolve) => {
      serverInstance.io.close(() => serverInstance.httpServer.close(() => resolve()));
    });
  });

  it("responds to ping_check and allows leave_room without dropping socket transport", async () => {
    c1 = ClientIO(serverUrl, { reconnection: false });
    await new Promise<void>((r) => c1.on("connect", () => r()));

    const pingRes = await new Promise<any>((r) => c1.emit("ping_check", r));
    expect(pingRes.ok).toBe(true);
    expect(typeof pingRes.ts).toBe("number");

    const create1 = await new Promise<any>((r) =>
      c1.emit("create_room", { displayName: "Bauti", targetScore: 15, mode: "1V1" }, r)
    );
    expect(create1.success).toBe(true);

    const leaveRes = await new Promise<any>((r) => c1.emit("leave_room", r));
    expect(leaveRes.success).toBe(true);
    expect(c1.connected).toBe(true);

    // Can immediately create a fresh room on the same connected socket
    const create2 = await new Promise<any>((r) =>
      c1.emit("create_room", { displayName: "Bauti", targetScore: 30, mode: "1V1" }, r)
    );
    expect(create2.success).toBe(true);
    expect(create2.code).not.toBe(create1.code);
  });
});
