import { describe, expect, it } from "vitest";
import { readAnalyticsPreference, saveAnalyticsPreference } from "./analytics-consent-storage";

describe("analytics consent storage fallback", () => {
  it("treats missing, invalid or blocked storage as no stored preference", () => {
    expect(readAnalyticsPreference(null)).toBeNull();
    expect(readAnalyticsPreference({getItem: () => "maybe"})).toBeNull();
    expect(readAnalyticsPreference({getItem: () => {throw new Error("SecurityError");}})).toBeNull();
  });
  it("persists an explicit affirmative or negative choice when allowed", () => {
    const values = new Map<string,string>();
    const storage = {
      getItem: (key:string) => values.get(key) ?? null,
      setItem: (key:string,value:string) => { values.set(key,value); }
    };
    expect(saveAnalyticsPreference(storage,"yes")).toBe(true);
    expect(readAnalyticsPreference(storage)).toBe("yes");
    expect(saveAnalyticsPreference(storage,"no")).toBe(true);
    expect(readAnalyticsPreference(storage)).toBe("no");
  });
  it("does not crash if the browser blocks saving a choice", () => {
    expect(saveAnalyticsPreference({setItem: () => {throw new Error("QuotaExceededError");}},"no")).toBe(false);
  });
});
