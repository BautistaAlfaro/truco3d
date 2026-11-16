import { describe, expect, it } from "vitest";
import { GazeThrottle } from "../src/domain/gaze-throttle.js";

describe("GazeThrottle",()=>{
  it("limits head movement broadcasts by player, independently",()=>{
    let now=1000;
    const limiter=new GazeThrottle(100,()=>now);
    expect(limiter.allow("a")).toBe(true);
    expect(limiter.allow("a")).toBe(false);
    expect(limiter.allow("b")).toBe(true);
    now+=99;expect(limiter.allow("a")).toBe(false);
    now+=1;expect(limiter.allow("a")).toBe(true);
  });
  it("rejects impossible cooldowns",()=>{
    expect(()=>new GazeThrottle(0)).toThrow();
    expect(()=>new GazeThrottle(NaN)).toThrow();
  });
});
