import { afterEach, describe, expect, it, vi } from "vitest";
import { createCard, Suit } from "@liars-truco/shared";
import { drawAccessibleCardFace } from "./accessible-card-face";
import { getCardFrontTexture } from "./CardTexture";
function context() {
  return { fillRect: vi.fn(), strokeRect: vi.fn(), save: vi.fn(), restore: vi.fn(), translate: vi.fn(), rotate: vi.fn(), fillText: vi.fn(), beginPath: vi.fn(), arc: vi.fn(), stroke: vi.fn(), moveTo: vi.fn(), lineTo: vi.fn(), closePath: vi.fn() };
}
afterEach(() => vi.unstubAllGlobals());
describe("high-contrast canvas card faces", () => {
  it.each(Object.values(Suit))("keeps both rank indices and explicit %s label outside the central emblem", suit => {
    const ctx = context(); drawAccessibleCardFace(ctx as unknown as CanvasRenderingContext2D, createCard(suit, 12));
    expect(ctx.fillText.mock.calls.filter(call => call[0] === "12")).toEqual([["12", 86, 34], ["12", 86, 34]]);
    expect(ctx.rotate).toHaveBeenCalledWith(Math.PI);
    expect(ctx.fillText).toHaveBeenCalledWith(suit, 256, 575);
    expect(ctx.strokeRect).toHaveBeenCalledWith(16, 16, 480, 736);
  });
  it("caches accessible fronts without an asynchronous SVG overwriting the contrast art", () => {
    const ctx = context();
    const canvas = { width: 512, height: 768, getContext: () => ctx };
    const image = vi.fn();
    vi.stubGlobal("Image", image);
    vi.stubGlobal("document", { createElement: () => canvas });
    const card = createCard(Suit.COPA, 7);
    const texture = getCardFrontTexture(card, true);
    expect(getCardFrontTexture(card, true)).toBe(texture);
    expect(image).not.toHaveBeenCalled();
    expect(ctx.fillText).toHaveBeenCalledWith("COPA", 256, 575);
  });
});
