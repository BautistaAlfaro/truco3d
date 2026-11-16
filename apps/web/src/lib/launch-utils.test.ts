import { describe, expect, it } from "vitest";
import { sanitizeAnalyticsParams } from "./analytics";
import { calculateHandEnvido } from "./envido-calc";
import { ALLOW_REAL_MONEY_WAGERING, canShowAdPlacement } from "./monetization";

describe("Launch analytics, Envido calculator & monetization guards", () => {
  it("strips private card and session fields from analytics payloads", () => {
    const clean = sanitizeAnalyticsParams({
      mode: "2V2",
      target_score: 15,
      myHand: ["1E", "1B", "7E"],
      cardId: "1E",
      sessionToken: "secret_tok",
      email: "user@example.com"
    });
    expect(clean).toEqual({ mode: "2V2", target_score: 15 });
  });

  it("calculates canonical Argentine Envido across pairs, figures and singles", () => {
    expect(
      calculateHandEnvido([
        { value: 7, suit: "ESPADA" },
        { value: 6, suit: "ESPADA" },
        { value: 12, suit: "ORO" }
      ]).score
    ).toBe(33);

    expect(
      calculateHandEnvido([
        { value: 12, suit: "ESPADA" },
        { value: 11, suit: "ESPADA" },
        { value: 4, suit: "COPA" }
      ]).score
    ).toBe(20);

    expect(
      calculateHandEnvido([
        { value: 10, suit: "ESPADA" },
        { value: 5, suit: "ORO" },
        { value: 1, suit: "COPA" }
      ]).score
    ).toBe(5);
  });

  it("disables ads during active hands and strictly forbids real-money wagering", () => {
    expect(ALLOW_REAL_MONEY_WAGERING).toBe(false);
    expect(canShowAdPlacement("INTER_MATCH_INTERSTITIAL", true)).toBe(false);
  });
});
