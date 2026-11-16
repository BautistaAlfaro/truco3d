import { AddressInfo } from "node:net";
import { describe, expect, it } from "vitest";
import { createServer } from "../src/server.js";

describe("Engine.IO limits", () => {
  it("sets a bounded packet limit without compression", async () => {
    const instance = createServer();
    await new Promise<void>(resolve => instance.httpServer.listen(0, resolve));
    try {
      const engine = instance.io.engine as unknown as {
        opts: { maxHttpBufferSize: number; perMessageDeflate: boolean }
      };
      expect(engine.opts.maxHttpBufferSize).toBe(16 * 1024);
      expect(engine.opts.perMessageDeflate).toBe(false);
      expect((instance.httpServer.address() as AddressInfo).port).toBeGreaterThan(0);
    } finally {
      await new Promise<void>(resolve => instance.io.close(() => resolve()));
    }
  });
});
