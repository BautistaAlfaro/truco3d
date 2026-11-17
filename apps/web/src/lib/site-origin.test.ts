import { afterEach, describe, expect, it, vi } from "vitest";
import robots from "../app/robots";
import sitemap from "../app/sitemap";
import { resolveSiteOrigin } from "./site-origin";

afterEach(() => vi.unstubAllEnvs());

describe("resolveSiteOrigin", () => {
  it("uses the configured origin without a trailing slash", () => {
    expect(resolveSiteOrigin(" https://preview.example.com/ ", "production")).toBe(
      "https://preview.example.com"
    );
  });

  it("uses the deployed Vercel host when production configuration is missing", () => {
    expect(resolveSiteOrigin("", "production")).toBe("https://truco3d.vercel.app");
    expect(resolveSiteOrigin(undefined, "production")).toBe("https://truco3d.vercel.app");
  });

  it("keeps the local origin for unconfigured development", () => {
    expect(resolveSiteOrigin("", "development")).toBe("http://localhost:3000");
  });

  it("uses the Vercel deployment host for an unconfigured preview", () => {
    expect(resolveSiteOrigin("", "production", "preview", "truco3d-git-fix.example.vercel.app")).toBe(
      "https://truco3d-git-fix.example.vercel.app"
    );
    expect(() => resolveSiteOrigin("", "production", "preview", "")).toThrow("VERCEL_URL");
  });

  it.each(["not-a-url", "ftp://example.com", "https://example.com/path", "https://example.com?x=1"])(
    "rejects a non-origin configuration: %s",
    (value) => expect(() => resolveSiteOrigin(value, "production")).toThrow("NEXT_PUBLIC_SITE_URL")
  );

  it("emits the same configured host in robots and every sitemap URL", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://preview.example.com/");

    expect(robots().sitemap).toBe("https://preview.example.com/sitemap.xml");
    expect(sitemap().map((entry) => new URL(entry.url).origin)).toEqual(
      Array(sitemap().length).fill("https://preview.example.com")
    );
  });

  it("uses the production fallback in layout metadata for relative canonicals", async () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "");
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("VERCEL_ENV", "production");
    vi.resetModules();

    const { metadata } = await import("../app/layout");
    expect(metadata.metadataBase?.origin).toBe("https://truco3d.vercel.app");
    expect(new URL("/reglas-del-truco", metadata.metadataBase!).href).toBe(
      "https://truco3d.vercel.app/reglas-del-truco"
    );
  });

  it("uses the preview deployment host across layout, robots, and sitemap", async () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "");
    vi.stubEnv("VERCEL_ENV", "preview");
    vi.stubEnv("VERCEL_URL", "truco3d-git-fix.example.vercel.app");
    vi.resetModules();

    const { metadata } = await import("../app/layout");
    expect(metadata.metadataBase?.origin).toBe("https://truco3d-git-fix.example.vercel.app");
    expect(robots().sitemap).toBe("https://truco3d-git-fix.example.vercel.app/sitemap.xml");
    expect(sitemap().every((entry) => entry.url.startsWith("https://truco3d-git-fix.example.vercel.app/"))).toBe(true);
  });
});
