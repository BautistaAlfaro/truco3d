import { describe, expect, it } from "vitest";
import { metadata } from "./layout";

describe("experimental 3D studio privacy",()=>{
  it("does not offer internal preview routes to search crawlers",()=>{
    expect(metadata.robots).toMatchObject({ index:false, follow:false, nocache:true });
  });
});
