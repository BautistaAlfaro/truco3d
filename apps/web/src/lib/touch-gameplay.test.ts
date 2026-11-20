import { describe, expect, it } from "vitest";
import { isTouchLookEligible, classifyTouchCardSwipe, classifyTouchLook, TouchGestureTracker, HapticGate } from "./touch-gameplay";
describe("LT159 touch gesture eligibility", () => {
  it("requires a deliberate upward single-touch card swipe and classifies fast flicks", () => {
    expect(classifyTouchCardSwipe(0, -80, 120)).toEqual({ play: true, slap: true });
    expect(classifyTouchCardSwipe(0, -80, 700)).toEqual({ play: true, slap: false });
    expect(classifyTouchCardSwipe(80, -10, 120).play).toBe(false);
    expect(classifyTouchCardSwipe(0, 80, 120).play).toBe(false);
    expect(classifyTouchCardSwipe(0, -80, 0).play).toBe(false);
  });
  it("only moves existing gaze positions for deliberate top-edge horizontal swipes", () => {
    expect(classifyTouchLook(10, 100, 100, 105, 200, 400, 800, { row: 1, col: 1 })).toEqual({ row: 1, col: 0 });
    expect(classifyTouchLook(10, 100, 100, 105, 200, 400, 800, { row: 1, col: 2 })).toEqual({ row: 0, col: 1 });
    expect(classifyTouchLook(200, 600, 300, 605, 200, 400, 800, { row: 1, col: 1 })).toBeNull();
    expect(classifyTouchLook(10, 100, 20, 200, 200, 400, 800, { row: 1, col: 1 })).toBeNull();
  });
  it("cancels multi-touch and pointercancel instead of treating them as a play", () => {
    const tracker = new TouchGestureTracker(); tracker.start(1, 10, 100, 0, true); tracker.start(2, 20, 100, 0, true);
    expect(tracker.end(1, 100, 100, 200)).toBeNull(); expect(tracker.end(2, 100, 100, 200)).toBeNull();
    tracker.start(3, 10, 100, 0, false); expect(tracker.end(3, 100, 100, 200)).toBeNull();
    tracker.start(4, 10, 100, 0, true); tracker.cancel(); expect(tracker.end(4, 100, 100, 200)).toBeNull();
  });
  it("vibrates once per authoritative call only with preference, capability and effects enabled", () => {
    const gate = new HapticGate(); const calls: number[] = []; const vibrate = (duration: number) => { calls.push(duration); return true; };
    const context = { enabled: true, reduced: false, coarse: true, visible: true, activated: true, seated: true, vibrate };
    expect(gate.deliver("call1", context)).toBe(true); expect(gate.deliver("call1", context)).toBe(false);
    expect(gate.deliver("call2", { ...context, reduced: true })).toBe(false);
    expect(gate.deliver("call3", { ...context, seated: false })).toBe(false);
    expect(gate.deliver("call4", { ...context, vibrate: undefined })).toBe(false);
    expect(calls).toEqual([20]);
  });
  it("never owns touches on UI, modals, spectators or inactive hands", () => {
    expect(isTouchLookEligible("touch", true, false, true, true)).toBe(true);
    expect(isTouchLookEligible("touch", false, false, true, true)).toBe(false);
    expect(isTouchLookEligible("touch", true, true, true, true)).toBe(false);
    expect(isTouchLookEligible("touch", true, false, false, true)).toBe(false);
    expect(isTouchLookEligible("touch", true, false, true, false)).toBe(false);
    expect(isTouchLookEligible("mouse", true, false, true, true)).toBe(false);
  });
  it("does not revive a multi-touch gesture when one finger gets canceled", () => {
    const tracker = new TouchGestureTracker();
    tracker.start(1, 0, 100, 0, true); tracker.start(2, 20, 100, 0, true); tracker.cancelPointer(1);
    tracker.start(3, 0, 100, 0, true); expect(tracker.end(3, 100, 100, 200)).toBeNull();
    expect(tracker.end(2, 100, 100, 200)).toBeNull();
  });

});
