import { describe, expect, it } from "vitest";
import {
  classifyCardMemeSituation,
  MEME_AUDIO_BANK,
  MEME_COOLDOWN_MS,
  pickCasualMemeAudio
} from "./meme-audio-bank";

describe("Situational Casual Meme Audio Bank", () => {
  it("classifies only extreme cards (Anchos/Sietes bravos vs 4s) and ignores average cards", () => {
    expect(classifyCardMemeSituation("1_espada")).toBe("CARD_HIGH");
    expect(classifyCardMemeSituation("7_oro")).toBe("CARD_HIGH");
    expect(classifyCardMemeSituation("4_copa")).toBe("CARD_LOW");
    expect(classifyCardMemeSituation("12_espada")).toBeNull();
    expect(classifyCardMemeSituation("6_basto")).toBeNull();
  });

  it("enforces global cooldown and probabilistic casual triggering", () => {
    // Cooldown blocks trigger even when rng() is 0.0
    expect(pickCasualMemeAudio("TRUCO", 50_000, 45_000, () => 0)).toBeNull();

    // Outside cooldown + low rng() picks a valid clip
    const clip = pickCasualMemeAudio("TRUCO", 100_000, 100_000 - MEME_COOLDOWN_MS - 1, () => 0.1);
    expect(clip).not.toBeNull();
    expect(MEME_AUDIO_BANK.TRUCO).toContain(clip);

    // High rng() skips casually so it doesn't play on every single action
    expect(pickCasualMemeAudio("CARD_HIGH", 100_000, 0, () => 0.9)).toBeNull();
  });
});
