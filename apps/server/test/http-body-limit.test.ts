import { AddressInfo } from "node:net";
import { describe, expect, it } from "vitest";
import { createServer } from "../src/server.js";

describe("public HTTP hardening", () => {
  it("rejects oversized JSON before reaching HTTP handlers", async () => {
    const instance = createServer();
    await new Promise<void>(resolve => instance.httpServer.listen(0, resolve));
    const address = instance.httpServer.address() as AddressInfo;
    try {
      const root = `http://127.0.0.1:${address.port}`;
      const ok = await fetch(root + "/health");
      expect(ok.status).toBe(200);
      expect(ok.headers.get("x-powered-by")).toBeNull();
      expect((await ok.json()).status).toBe("ok");
      const tooLarge = await fetch(root + "/health", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ value: "A".repeat(20_000) })
      });
      expect(tooLarge.status).toBe(413);
    } finally {
      await new Promise<void>(resolve => instance.io.close(() => resolve()));
    }
  });
});
