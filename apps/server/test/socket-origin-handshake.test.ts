import { AddressInfo } from "node:net";
import { describe, expect, it } from "vitest";
import { createServer } from "../src/server.js";

describe("Engine.IO origin enforcement (real HTTP handshake)", () => {
  it("rejects cross-site polling and accepts the configured browser origin", async () => {
    const previousOrigin = process.env.CLIENT_ORIGIN;
    const previousNodeEnv = process.env.NODE_ENV;
    process.env.CLIENT_ORIGIN = "http://localhost:3000";
    process.env.NODE_ENV = "test";
    let instance: ReturnType<typeof createServer> | undefined;
    try {
      instance = createServer();
      await new Promise<void>(resolve => instance!.httpServer.listen(0,resolve));
      const port = (instance.httpServer.address() as AddressInfo).port;
      const handshake = `http://127.0.0.1:${port}/socket.io/?EIO=4&transport=polling`;

      const blocked = await fetch(handshake, { headers: { Origin:"https://untrusted.example" } });
      expect(blocked.status).toBe(403);

      const allowed = await fetch(handshake, { headers: { Origin:"http://localhost:3000" } });
      expect(allowed.status).toBe(200);
      expect(allowed.headers.get("access-control-allow-origin")).toBe("http://localhost:3000");
      expect((await allowed.text()).startsWith('0{"sid":')).toBe(true);
    } finally {
      if (previousOrigin === undefined) delete process.env.CLIENT_ORIGIN;
      else process.env.CLIENT_ORIGIN = previousOrigin;
      if (previousNodeEnv === undefined) delete process.env.NODE_ENV;
      else process.env.NODE_ENV = previousNodeEnv;

      if (instance) {
        await new Promise<void>(resolve => instance!.io.close(() => resolve()));
      }
    }
  });
});
