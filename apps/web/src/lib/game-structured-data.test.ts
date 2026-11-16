import { describe, expect, it } from "vitest";
import { videoGameStructuredData } from "./game-structured-data";

describe("search-friendly game structured data",()=>{
  it("publishes only truthful game metadata with the configured HTTPS origin",()=>{
    const data=videoGameStructuredData("https://liarstruco.vercel.app/");
    expect(data["@type"]).toBe("VideoGame");
    expect(data.playMode).toBe("MultiPlayer");
    expect(data.url).toBe("https://liarstruco.vercel.app");
    expect(JSON.stringify(data)).not.toMatch(/aggregateRating|review|price|datePublished/);
  });
  it("never embeds a localhost or a token-bearing URL",()=>{
    expect(videoGameStructuredData("http://localhost:3000")).not.toHaveProperty("url");
    expect(videoGameStructuredData("https://example.com?token=abc")).not.toHaveProperty("url");
  });
});
