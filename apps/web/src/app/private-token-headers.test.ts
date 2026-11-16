import { describe, expect, it } from "vitest";
import config from "../../../next.config.mjs";

describe("private email-link pages",()=>{
  it("never expose confirmation and unsubscribe token URLs to referrers or search",async()=>{
    const rules=await config.headers!();
    for(const path of ["/confirmar","/baja"]) {
      const rule=rules.find(rule=>rule.source===path);
      expect(rule).toBeDefined();
      const headers=Object.fromEntries(rule!.headers.map(h=>[h.key.toLowerCase(),h.value]));
      expect(headers["referrer-policy"]).toBe("no-referrer");
      expect(headers["cache-control"]).toContain("no-store");
      expect(headers["x-robots-tag"]).toContain("noindex");
    }
  });
});
