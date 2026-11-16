import { describe, it } from "node:test";
import assert from "node:assert/strict";
import config from "../apps/web/next.config.mjs";

describe("Next.js public response headers", () => {
  it("sets consistent hardening headers for every route", async () => {
    const rules = await config.headers();
    const everyRoute = rules.find(rule => rule.source === "/(.*)");
    assert.ok(everyRoute, "A global route rule is required");
    const headers = Object.fromEntries(everyRoute.headers.map(item => [item.key.toLowerCase(), item.value]));
    assert.equal(headers["x-content-type-options"], "nosniff");
    assert.equal(headers["x-frame-options"], "DENY");
    assert.equal(headers["referrer-policy"], "strict-origin-when-cross-origin");
    assert.match(headers["permissions-policy"], /camera=\(\)/);
    assert.match(headers["permissions-policy"], /microphone=\(\)/);
    assert.match(headers["permissions-policy"], /geolocation=\(\)/);
    assert.equal(headers["content-security-policy"], undefined, "CSP requires testing Next scripts/nonces first");
  });

  it("keeps Three.js workspace transpilation enabled", () => {
    assert.ok(config.transpilePackages.includes("@liars-truco/game-core"));
    assert.ok(config.transpilePackages.includes("@liars-truco/shared"));
    assert.ok(config.transpilePackages.includes("three"));
  });
});
