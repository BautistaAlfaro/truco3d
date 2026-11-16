import { describe, it } from "node:test";
import assert from "node:assert/strict";
import config from "../../next.config.mjs";

describe("private email-link pages",()=>{
  it("never leak confirmation or unsubscribe URLs via referrers or caches",async()=>{
    const rules=await config.headers();
    for(const page of ["/confirmar","/baja"]) {
      const rule=rules.find(item=>item.source===page);
      assert.ok(rule);
      const headers=Object.fromEntries(rule.headers.map(h=>[h.key.toLowerCase(),h.value]));
      assert.equal(headers["referrer-policy"],"no-referrer");
      assert.match(headers["cache-control"],/no-store/);
      assert.match(headers["x-robots-tag"],/noindex/);
    }
  });
});
