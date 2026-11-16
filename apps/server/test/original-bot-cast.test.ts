import { describe, expect, it } from "vitest";
import { ORIGINAL_BOT_CAST } from "../src/domain/original-bot-cast.js";

describe("Original Argentine bot character names", () => {
  it("keeps stable internal IDs used by the current clients", () => {
    expect(ORIGINAL_BOT_CAST.rivalLeft.id).toBe("bot_bills");
    expect(ORIGINAL_BOT_CAST.ally.id).toBe("bot_goku");
    expect(ORIGINAL_BOT_CAST.rivalRight.id).toBe("bot_mario");
    expect(ORIGINAL_BOT_CAST.solo.id).toBe("bot_gaucho");
  });
  it("does not ship third-party franchise character names as bot display names", () => {
    const names = Object.values(ORIGINAL_BOT_CAST).map(bot => bot.displayName);
    expect(names).toEqual(["Don Renzo", "El Carpincho", "La Lechuza", "Don Renzo"]);
    expect(names.every(name => name.length > 2 && name.length <= 24)).toBe(true);
  });
});
