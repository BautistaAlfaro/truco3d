import { describe, expect, it } from "vitest";
import { readLimitedJsonBody, RequestBodyTooLargeError } from "./limited-json-body";

function request(body:string) {
  return new Request("https://example.com/api/waitlist/subscribe", {
    method:"POST", headers:{"Content-Type":"application/json"}, body
  });
}

describe("bounded waitlist JSON parsing",()=>{
  it("reads a normal small body",async()=>{
    expect(await readLimitedJsonBody(request(JSON.stringify({email:"test@example.com"})),8192))
      .toEqual({email:"test@example.com"});
  });
  it("rejects oversized payloads even without Content-Length",async()=>{
    await expect(readLimitedJsonBody(request(JSON.stringify({email:"x".repeat(10_000)})),8192))
      .rejects.toBeInstanceOf(RequestBodyTooLargeError);
  });
  it("rejects malformed JSON and empty bodies",async()=>{
    await expect(readLimitedJsonBody(request("{bad"),8192)).rejects.toThrow();
    await expect(readLimitedJsonBody(request(""),8192)).rejects.toThrow();
  });
});
