import { describe, expect, it } from "vitest";
import { ClipRingBuffer, VIRAL_CLIP_WATERMARK } from "./viral-clip-recorder";

describe("ClipRingBuffer & viral clip constants (LT-219)", () => {
  it("keeps chunks within the 15s sliding window and prunes expired chunks", () => {
    const ring = new ClipRingBuffer<string>(15000);
    ring.push("c1", 1000);
    ring.push("c2", 7000);
    ring.push("c3", 14000);
    expect(ring.snapshot(15000)).toEqual(["c1", "c2", "c3"]);

    // Pushing at t=17000 puts cutoff at 2000 -> prunes c1
    ring.push("c4", 17000);
    expect(ring.snapshot(17000)).toEqual(["c2", "c3", "c4"]);

    // Snapshot at t=25000 puts cutoff at 10000 -> prunes c2
    expect(ring.snapshot(25000)).toEqual(["c3", "c4"]);
    expect(ring.length).toBe(2);

    ring.clear();
    expect(ring.length).toBe(0);
    expect(ring.snapshot(25000)).toEqual([]);
  });

  it("exports canonical watermark text", () => {
    expect(VIRAL_CLIP_WATERMARK).toBe("JUGÁ GRATIS EN TRUCO3D.VERCEL.APP");
  });
});
