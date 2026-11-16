import { describe, expect, it } from "vitest";
import { isSearchPreview } from "./deployment-stage";

describe("preview crawling policy",()=>{
  it("blocks Vercel preview and Vercel development",()=>{
    expect(isSearchPreview({VERCEL_ENV:"preview"})).toBe(true);
    expect(isSearchPreview({VERCEL_ENV:"development"})).toBe(true);
  });
  it("preserves crawlability on actual production or non-Vercel installs",()=>{
    expect(isSearchPreview({VERCEL_ENV:"production"})).toBe(false);
    expect(isSearchPreview({})).toBe(false);
  });
});
