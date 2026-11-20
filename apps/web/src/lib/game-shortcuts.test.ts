import { describe, expect, it } from "vitest";
import { shouldIgnoreGameShortcut } from "./game-shortcuts";
function element(matches: boolean) { return { closest: () => matches ? {} : null } as unknown as Element; }
function doc(modal: boolean, active: Element | null) {
  return { querySelector: () => modal ? {} : null, activeElement: active } as unknown as Document;
}
describe("global gameplay shortcut ownership", () => {
  it("does not consume Enter or Space owned by a modal button", () => {
    expect(shouldIgnoreGameShortcut({ target: element(false), defaultPrevented: false, repeat: false }, doc(true, element(false)))).toBe(true);
  });
  it("does not consume focused form/button/link or editable controls", () => {
    const event = { target: element(true), defaultPrevented: false, repeat: false };
    expect(shouldIgnoreGameShortcut(event, doc(false, null))).toBe(true);
    expect(shouldIgnoreGameShortcut({ ...event, target: element(false) }, doc(false, element(true)))).toBe(true);
  });
  it("leaves unobstructed gameplay shortcuts enabled and ignores consumed/repeated keys", () => {
    const event = { target: element(false), defaultPrevented: false, repeat: false };
    expect(shouldIgnoreGameShortcut(event, doc(false, element(false)))).toBe(false);
    expect(shouldIgnoreGameShortcut({ ...event, defaultPrevented: true }, doc(false, null))).toBe(true);
    expect(shouldIgnoreGameShortcut({ ...event, repeat: true }, doc(false, null))).toBe(true);
  });
});
