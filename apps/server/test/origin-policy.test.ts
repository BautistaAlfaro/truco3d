import { describe, expect, it } from "vitest";
import { parseAllowedOrigins, isAllowedBrowserOrigin } from "../src/origin-policy.js";

describe("production-safe Socket.IO origin allowlist", () => {
  it("defaults only to local development", () => {
    expect(parseAllowedOrigins(undefined,false)).toEqual(["http://localhost:3000"]);
    expect(() => parseAllowedOrigins(undefined,true)).toThrow(/CLIENT_ORIGIN/);
  });

  it("accepts explicit HTTPS production origins (including Vercel previews)", () => {
    const origins = parseAllowedOrigins(" https://liars-truco.vercel.app,https://staging.example.com/,https://liars-truco.vercel.app ",true);
    expect(origins).toEqual(["https://liars-truco.vercel.app","https://staging.example.com"]);
    expect(isAllowedBrowserOrigin("https://liars-truco.vercel.app",origins)).toBe(true);
    expect(isAllowedBrowserOrigin("https://staging.example.com",origins)).toBe(true);
    expect(isAllowedBrowserOrigin("https://evil.example.com",origins)).toBe(false);
    expect(isAllowedBrowserOrigin("https://liars-truco.vercel.app.evil.com",origins)).toBe(false);
  });

  it("rejects wildcard, credentials, paths, protocols and insecure production origins", () => {
    for (const invalid of [
      "*", "https://*.vercel.app", "https://site.example.com/evil",
      "https://user:pass@site.example.com", "javascript:alert(1)", "https://site.example.com?x=1",
      "https://site.example.com#hash", "http://site.example.com", ",https://site.example.com"
    ]) expect(() => parseAllowedOrigins(invalid,true),invalid).toThrow();
  });

  it("does not treat missing Origin as proof of authentication", () => {
    const origins = parseAllowedOrigins("https://liars-truco.vercel.app",true);
    expect(isAllowedBrowserOrigin(undefined,origins)).toBe(true);
    expect(isAllowedBrowserOrigin("null",origins)).toBe(false);
    expect(isAllowedBrowserOrigin("https://liars-truco.vercel.app/",origins)).toBe(false);
  });
});
