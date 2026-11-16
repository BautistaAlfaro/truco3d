import { AddressInfo } from "node:net";
import { describe, expect, it } from "vitest";
import { createServer } from "../src/server.js";

describe("health endpoint cache policy",()=>{
  it("returns fresh JSON rather than stale CDN status",async()=>{
    const app=createServer();
    await new Promise<void>(resolve=>app.httpServer.listen(0,resolve));
    try {
      const port=(app.httpServer.address() as AddressInfo).port;
      const response=await fetch("http://127.0.0.1:"+port+"/health");
      expect(response.status).toBe(200);
      expect(response.headers.get("cache-control")).toBe("no-store");
      expect((await response.json()).status).toBe("ok");
    }finally {
      await new Promise<void>(resolve=>app.io.close(()=>resolve()));
    }
  });
});
