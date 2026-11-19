import { AddressInfo } from "node:net";
import { describe, expect, it } from "vitest";
import { createServer } from "../src/server.js";

describe("beta deploy readiness",()=>{
  it("offers an uncached, stable readiness endpoint distinct from health",async()=>{
    const instance=createServer();
    await new Promise<void>(resolve=>instance.httpServer.listen(0,resolve));
    try {
      const address=instance.httpServer.address() as AddressInfo;
      const base="http://127.0.0.1:"+address.port;
      const response=await fetch(base+"/ready");
      expect(response.status).toBe(200);
      expect(response.headers.get("cache-control")).toBe("no-store");
      expect(await response.json()).toEqual({ready:true,service:"liars-truco-server"});
      expect((await (await fetch(base+"/health")).json()).status).toBe("ok");
    } finally {
      await new Promise<void>(resolve=>instance.io.close(()=>resolve()));
    }
  });
});
