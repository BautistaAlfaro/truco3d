import { describe, it, expect } from "vitest";
import {
  handleRovingKeyDown,
  getNextRovingIndex,
  getRovingItemAria,
  RovingItem
} from "./roving-focus-engine";
import { createTypeahead } from "@ui-sdk/core";

const mockCharacters: RovingItem[] = [
  { id: "el_zorro", name: "Don Renzo Aguilera", moniker: "El Zorro" },
  { id: "el_carpincho", name: "Don Severo Morales", moniker: "El Carpincho" },
  { id: "el_yaguarete", name: "Mateo Luna", moniker: "El Yaguareté" },
  { id: "la_lechuza", name: "Doña Clara Varela", moniker: "La Lechuza", disabled: false }
];

describe("Pulpería Roving Focus Engine (@ui-sdk/core foundation)", () => {
  it("calculates forward and backward looping indexes correctly", () => {
    expect(getNextRovingIndex(0, 4, 1, true)).toBe(1);
    expect(getNextRovingIndex(3, 4, 1, true)).toBe(0); // wrap to start
    expect(getNextRovingIndex(0, 4, -1, true)).toBe(3); // wrap to end
    expect(getNextRovingIndex(3, 4, 1, false)).toBe(3); // no loop clamp
  });

  it("handles ArrowDown navigation and loops back to first element", () => {
    const step1 = handleRovingKeyDown("ArrowDown", "el_zorro", mockCharacters);
    expect(step1).toEqual({ type: "FOCUS", targetId: "el_carpincho" });

    const step2 = handleRovingKeyDown("ArrowDown", "el_carpincho", mockCharacters);
    expect(step2).toEqual({ type: "FOCUS", targetId: "el_yaguarete" });

    const step3 = handleRovingKeyDown("ArrowDown", "el_yaguarete", mockCharacters);
    expect(step3).toEqual({ type: "FOCUS", targetId: "la_lechuza" });

    // Loop from last to first
    const step4 = handleRovingKeyDown("ArrowDown", "la_lechuza", mockCharacters, { loop: true });
    expect(step4).toEqual({ type: "FOCUS", targetId: "el_zorro" });
  });

  it("handles ArrowUp navigation upwards and loops to last element", () => {
    const step1 = handleRovingKeyDown("ArrowUp", "el_zorro", mockCharacters, { loop: true });
    expect(step1).toEqual({ type: "FOCUS", targetId: "la_lechuza" });

    const step2 = handleRovingKeyDown("ArrowUp", "la_lechuza", mockCharacters);
    expect(step2).toEqual({ type: "FOCUS", targetId: "el_yaguarete" });
  });

  it("handles Home and End jump keys", () => {
    const home = handleRovingKeyDown("Home", "el_yaguarete", mockCharacters);
    expect(home).toEqual({ type: "FOCUS", targetId: "el_zorro" });

    const end = handleRovingKeyDown("End", "el_zorro", mockCharacters);
    expect(end).toEqual({ type: "FOCUS", targetId: "la_lechuza" });
  });

  it("selects on Enter or Space key", () => {
    const enter = handleRovingKeyDown("Enter", "el_carpincho", mockCharacters);
    expect(enter).toEqual({ type: "SELECT", targetId: "el_carpincho" });

    const space = handleRovingKeyDown(" ", "el_zorro", mockCharacters);
    expect(space).toEqual({ type: "SELECT", targetId: "el_zorro" });
  });

  it("handles Escape cancellation action", () => {
    const escape = handleRovingKeyDown("Escape", "el_zorro", mockCharacters);
    expect(escape).toEqual({ type: "ESCAPE" });
  });

  it("matches keys via @ui-sdk/core createTypeahead", () => {
    const typeahead = createTypeahead();

    // Typing "m" jumps to Mateo Luna (El Yaguareté)
    const matchM = handleRovingKeyDown("m", "el_zorro", mockCharacters, { typeahead });
    expect(matchM).toEqual({ type: "FOCUS", targetId: "el_yaguarete" });
  });

  it("produces compliant WAI-ARIA APG radio attributes and roving tabIndex", () => {
    const zorroAria = getRovingItemAria(mockCharacters[0], "el_zorro", "el_zorro");
    expect(zorroAria.role).toBe("radio");
    expect(zorroAria["aria-checked"]).toBe(true);
    expect(zorroAria.tabIndex).toBe(0);
    expect(zorroAria["data-selected"]).toBe("true");

    const carpinchoAria = getRovingItemAria(mockCharacters[1], "el_zorro", "el_zorro");
    expect(carpinchoAria.role).toBe("radio");
    expect(carpinchoAria["aria-checked"]).toBe(false);
    expect(carpinchoAria.tabIndex).toBe(-1);
    expect(carpinchoAria["data-selected"]).toBeUndefined();
  });
});
