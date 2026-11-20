import { afterEach, describe, expect, it, vi } from "vitest";
import { createCard, SignalType, Suit } from "@liars-truco/shared";
import { accessibleSuitStyle, getHighContrastCards, setHighContrastCards, canShowPrivateSignal } from "./card-accessibility";
afterEach(() => vi.unstubAllGlobals());
describe("LT160 accessible cards and private signals", () => {
  it("distinguishes every suit geometrically and textually, not only by color", () => {
    const styles = Object.values(Suit).map(suit => accessibleSuitStyle[suit]);
    expect(new Set(styles.map(style => style.shape)).size).toBe(4);
    expect(new Set(styles.map(style => style.label)).size).toBe(4);
    for (const style of styles) { expect(style.foreground).toBe("#111111"); expect(style.background).toBe("#ffffff"); }
  });
  it("persists an opt-in safely", () => {
    const storage = new Map<string, string>();
    vi.stubGlobal("window", { localStorage: { getItem: (key: string) => storage.get(key) ?? null, setItem: (key: string, value: string) => storage.set(key, value) } });
    expect(getHighContrastCards()).toBe(false); setHighContrastCards(true); expect(getHighContrastCards()).toBe(true); setHighContrastCards(false); expect(getHighContrastCards()).toBe(false);
  });
  it("shows a signal only to its seated teammate, never spectators/opponents or stale rounds", () => {
    const view = { phase: "PLAYING_HAND", config: { mode: "2V2" }, players: [{ id: "me", teamId: "a" }, { id: "mate", teamId: "a" }, { id: "rival", teamId: "b" }] };
    const signal = { senderPlayerId: "mate", signal: SignalType.WINK };
    expect(canShowPrivateSignal(view, "me", signal)).toBe(true);
    expect(canShowPrivateSignal(view, "spectator", signal)).toBe(false);
    expect(canShowPrivateSignal(view, "rival", signal)).toBe(false);
    expect(canShowPrivateSignal({ ...view, phase: "ROUND_END" }, "me", signal)).toBe(false);
  });
});
