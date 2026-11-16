import { describe, expect, it } from "vitest";
import { normalizeSiteOrigin } from "./site-origin";

describe("SEO canonical origin", () => {
  it("accepts real HTTPS origins and strips trailing slash", () => {
    expect(normalizeSiteOrigin("https://liarstruco.vercel.app/",true)).toBe("https://liarstruco.vercel.app");
    expect(normalizeSiteOrigin(" https://www.example.com ",true)).toBe("https://www.example.com");
  });
  it("refuses localhost, credentials, paths and insecure public URLs in production", () => {
    for (const raw of ["http://localhost:3000","http://example.com","https://example.com/private",
      "https://admin:secret@example.com","https://example.com?token=abcd","https://example.com#fragment","file:///etc/passwd"]) {
      expect(normalizeSiteOrigin(raw,true),raw).toBeNull();
    }
  });
  it("allows a local development origin only outside production", () => {
    expect(normalizeSiteOrigin("http://localhost:3000",false)).toBe("http://localhost:3000");
    expect(normalizeSiteOrigin("",true)).toBeNull();
    expect(normalizeSiteOrigin(undefined,true)).toBeNull();
  });
});
