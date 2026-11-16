import { describe, expect, it, afterEach } from "vitest";
import { normalizeEmail, createWaitlistToken, verifyWaitlistToken } from "./waitlist";

afterEach(() => { delete process.env.WAITLIST_SIGNING_SECRET; });
describe("waitlist secure tokens", () => {
  it("normalizes acceptable addresses", () => { expect(normalizeEmail(" HELLO@Example.COM ")).toBe("hello@example.com"); expect(normalizeEmail("bad@")).toBeNull(); });
  it("validates purpose and tamper resistance", () => {
    process.env.WAITLIST_SIGNING_SECRET = "test-secret-at-least-32-characters-long";
    const token = createWaitlistToken("hello@example.com","confirm");
    expect(verifyWaitlistToken(token,"confirm")).toBe("hello@example.com");
    expect(verifyWaitlistToken(token,"unsubscribe")).toBeNull();
    expect(verifyWaitlistToken(token + "X","confirm")).toBeNull();
  });
  it("rejects expired tokens", () => {
    process.env.WAITLIST_SIGNING_SECRET = "test-secret-at-least-32-characters-long";
    const token = createWaitlistToken("hello@example.com","confirm",-1);
    expect(verifyWaitlistToken(token,"confirm")).toBeNull();
  });
});
