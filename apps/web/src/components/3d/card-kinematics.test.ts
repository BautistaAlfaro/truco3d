import { describe, expect, it } from "vitest";
import { canReleaseCard, createDragMotion, updateDragMotion, resetDragMotion, sampleCardThrow, CardReleaseCache, acceptsDragPointer } from "./card-kinematics";
describe("LT136 presentation-only card kinematics", () => {
  it("bounds velocity/tilt and disables motion under reduced effects", () => {
    const motion = createDragMotion(); updateDragMotion(motion, 0, 0, 0.016, false); updateDragMotion(motion, 99, -99, 0.016, false);
    expect(Math.abs(motion.vx)).toBeLessThanOrEqual(4); expect(Math.abs(motion.pitch)).toBeLessThanOrEqual(0.22); expect(Math.abs(motion.roll)).toBeLessThanOrEqual(0.28);
    updateDragMotion(motion, 5, 5, 0.016, true); expect(motion.pitch).toBe(0); expect(motion.roll).toBe(0);
    resetDragMotion(motion); expect(motion.initialized).toBe(false);
  });
  it("uses a bounded parabolic arc/spin, lands exactly and never goes under the table", () => {
    const out = { x: 0, y: 0, z: 0, spin: 0, slap: 0, dust: 0 };
    sampleCardThrow(out, 0.16, [0, 0.16, 0.6], [0, 0.003, 0], 0.8, true, false);
    expect(out.y).toBeGreaterThan(0.003); expect(Math.abs(out.spin)).toBeGreaterThan(0);
    sampleCardThrow(out, 2, [0, 0.16, 0.6], [0, 0.003, 0], 0.8, true, false);
    expect(out).toEqual({ x: 0, y: 0.003, z: 0, spin: 0, slap: 0, dust: 0 });
    sampleCardThrow(out, 0.1, [0, 0.16, 0.6], [0, 0.003, 0], 0.8, true, true);
    expect(out).toEqual({ x: 0, y: 0.003, z: 0, spin: 0, slap: 0, dust: 0 });
  });
  it("bounds release hints, clears rejected/canceled hints and ignores other touch pointers", () => {
    const cache = new CardReleaseCache(); const hint = { x: 0, y: 0.1, z: 0.5, spin: 0.5, at: 10 };
    for (let i = 0; i < 10; i++) cache.set(`r:${i}`, hint);
    expect(cache.size).toBe(3); cache.reject("r:9"); expect(cache.get("r:9", 11)).toBeNull();
    expect(cache.get("r:8", 5000)).toBeNull(); cache.clear(); expect(cache.size).toBe(0);
    expect(acceptsDragPointer(1, 2)).toBe(false); expect(acceptsDragPointer(1, 1)).toBe(true); expect(acceptsDragPointer(1, undefined)).toBe(true);
  });
  it("never submits canceled/missed/outside/pending/disabled releases", () => {
    expect(canReleaseCard(true, true, 0.2, true, false)).toBe(true);
    expect(canReleaseCard(false, true, 0.2, true, false)).toBe(false);
    expect(canReleaseCard(true, false, 0.2, true, false)).toBe(false);
    expect(canReleaseCard(true, true, 0.9, true, false)).toBe(false);
    expect(canReleaseCard(true, true, 0.2, false, false)).toBe(false);
    expect(canReleaseCard(true, true, 0.2, true, true)).toBe(false);
    expect(canReleaseCard(true, true, Number.NaN, true, false)).toBe(false);
  });
  it("keeps a strong slap above the table and makes dust transient", () => {
    const pose = { x: 0, y: 0, z: 0, spin: 0, slap: 0, dust: 0 };
    let sawDust = false;
    for (let frame = 0; frame <= 100; frame++) {
      sampleCardThrow(pose, frame / 100, [0, 0.16, 0.6], [0, 0.003, 0], 99, true, false);
      expect(pose.y).toBeGreaterThanOrEqual(0.003);
      expect(Math.abs(pose.spin)).toBeLessThanOrEqual(1.2);
      sawDust ||= pose.dust > 0;
    }
    expect(sawDust).toBe(true); expect(pose.dust).toBe(0);
  });

});
