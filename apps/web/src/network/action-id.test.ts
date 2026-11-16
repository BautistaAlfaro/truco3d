import { describe, expect, it } from "vitest";
import { createActionId } from "./action-id";

describe("cryptographic game action IDs",()=>{
  it("produces bounded, unique, non-guessable-format IDs",()=>{
    const ids=new Set(Array.from({length:2000},createActionId));
    expect(ids.size).toBe(2000);
    for(const id of ids) {
      expect(id).toMatch(/^act_[0-9a-f]{8}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{12}$/);
      expect(id.length).toBeLessThanOrEqual(64);
    }
  });
});
