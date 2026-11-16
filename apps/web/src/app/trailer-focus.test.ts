import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { trapDialogTab } from "./trailer-focus";

describe("Trailer focus containment", () => {
  let activeEl: unknown = null;
  let dialog: HTMLElement;
  let first: HTMLElement;
  let last: HTMLElement;
  let outside: HTMLElement;

  const makeEl = () => {
    const el = {
      focus: () => {
        activeEl = el;
      },
      getAttribute: () => null
    } as unknown as HTMLElement;
    return el;
  };

  beforeEach(() => {
    first = makeEl();
    last = makeEl();
    outside = makeEl();
    dialog = {
      querySelectorAll: () => [first, last],
      contains: (node: unknown) => node === first || node === last || node === dialog,
      focus: () => {
        activeEl = dialog;
      }
    } as unknown as HTMLElement;

    (globalThis as { document?: { activeElement: unknown } }).document = {
      get activeElement() {
        return activeEl;
      }
    };
  });

  afterEach(() => {
    delete (globalThis as { document?: unknown }).document;
  });

  it("wraps Tab from last to first", () => {
    last.focus();
    let prevented = false;
    const event = {
      key: "Tab",
      shiftKey: false,
      preventDefault: () => {
        prevented = true;
      }
    } as unknown as KeyboardEvent;
    trapDialogTab(dialog, event);
    expect(activeEl).toBe(first);
    expect(prevented).toBe(true);
  });

  it("wraps Shift+Tab from first to last", () => {
    first.focus();
    let prevented = false;
    const event = {
      key: "Tab",
      shiftKey: true,
      preventDefault: () => {
        prevented = true;
      }
    } as unknown as KeyboardEvent;
    trapDialogTab(dialog, event);
    expect(activeEl).toBe(last);
    expect(prevented).toBe(true);
  });

  it("brings focus from outside back into modal", () => {
    outside.focus();
    const event = {
      key: "Tab",
      shiftKey: false,
      preventDefault: () => {}
    } as unknown as KeyboardEvent;
    trapDialogTab(dialog, event);
    expect(activeEl).toBe(first);
  });
});
