// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import { trapDialogTab } from "./trailer-focus";

describe("Trailer focus containment", () => {
  let dialog: HTMLDivElement;
  let first: HTMLButtonElement;
  let last: HTMLButtonElement;
  beforeEach(() => {
    document.body.innerHTML = '<button id="outside">Outside</button><div id="dialog" tabindex="-1"><button id="first">Close</button><button id="last">Play</button></div>';
    dialog = document.getElementById("dialog") as HTMLDivElement;
    first = document.getElementById("first") as HTMLButtonElement;
    last = document.getElementById("last") as HTMLButtonElement;
  });
  it("wraps Tab from last to first", () => {
    last.focus();
    const event = new KeyboardEvent("keydown",{key:"Tab",bubbles:true,cancelable:true});
    trapDialogTab(dialog,event);
    expect(document.activeElement).toBe(first);
    expect(event.defaultPrevented).toBe(true);
  });
  it("wraps Shift+Tab from first to last", () => {
    first.focus();
    const event = new KeyboardEvent("keydown",{key:"Tab",shiftKey:true,cancelable:true});
    trapDialogTab(dialog,event);
    expect(document.activeElement).toBe(last);
    expect(event.defaultPrevented).toBe(true);
  });
  it("brings focus from outside back into modal", () => {
    (document.getElementById("outside") as HTMLButtonElement).focus();
    trapDialogTab(dialog,new KeyboardEvent("keydown",{key:"Tab",bubbles:true,cancelable:true}));
    expect(document.activeElement).toBe(first);
  });
});
