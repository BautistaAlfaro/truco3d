import { describe, expect, it } from "vitest";
import { ChatCooldown } from "../src/domain/chat-cooldown.js";

describe("ChatCooldown", () => {
  it("throttles per player while allowing other users", () => {
    let now = 1000;
    const limiter = new ChatCooldown(850, () => now);
    expect(limiter.allow("a")).toBe(true);
    expect(limiter.allow("a")).toBe(false);
    expect(limiter.allow("b")).toBe(true);
    now += 849;
    expect(limiter.allow("a")).toBe(false);
    now++;
    expect(limiter.allow("a")).toBe(true);
  });
  it("does not reset cooldown when sockets reconnect to the same player ID", () => {
    const limiter = new ChatCooldown(850, () => 123456);
    expect(limiter.allow("player-1")).toBe(true);
    expect(limiter.allow("player-1")).toBe(false);
  });
});
