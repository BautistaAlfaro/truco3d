import { describe, expect, it } from "vitest";
import { shouldPlayHeroVideo } from "./hero-playback";

describe("hero playback energy budget",()=>{
  it("plays only while visible and with reduced motion disabled",()=>{
    expect(shouldPlayHeroVideo({pageVisible:true,onScreen:true,prefersReducedMotion:false})).toBe(true);
    expect(shouldPlayHeroVideo({pageVisible:false,onScreen:true,prefersReducedMotion:false})).toBe(false);
    expect(shouldPlayHeroVideo({pageVisible:true,onScreen:false,prefersReducedMotion:false})).toBe(false);
    expect(shouldPlayHeroVideo({pageVisible:true,onScreen:true,prefersReducedMotion:true})).toBe(false);
  });
});
