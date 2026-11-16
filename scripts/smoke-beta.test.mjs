import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { parseBaseUrl, parseSmokeArgs, probeBeta } from "./smoke-beta.mjs";

describe("public launch smoke checks", () => {
  it("requires exact origin URLs and TLS except localhost", () => {
    assert.equal(parseBaseUrl("https://trucoweb.vercel.app"), "https://trucoweb.vercel.app");
    assert.equal(parseBaseUrl("http://localhost:3000"), "http://localhost:3000");
    for (const bad of [
      "http://trucoweb.vercel.app", "ftp://example.com", "https://example.com/path",
      "https://example.com/?secret=123", "https://user:pass@example.com"
    ]) assert.throws(() => parseBaseUrl(bad));
    assert.deepEqual(parseSmokeArgs([
      "--frontend", "https://trucoweb.vercel.app",
      "--backend", "https://game.onrender.com", "--json"
    ]), { frontend:"https://trucoweb.vercel.app", backend:"https://game.onrender.com", asJson:true });
  });

  function mockFetch(withCors=true) {
    return async (url) => {
      const pathname = new URL(url).pathname;
      if (pathname === "/health") return new Response(JSON.stringify({status:"ok",activeRooms:0}),{status:200,headers:{"Content-Type":"application/json"}});
      if (pathname === "/socket.io/") return new Response('0{"sid":"abc","upgrades":["websocket"]}',{
        status:200,headers:{"Access-Control-Allow-Origin":withCors?"https://trucoweb.vercel.app":"https://wrong.example"}
      });
      if (pathname === "/sitemap.xml") return new Response('<urlset><url>https://trucoweb.vercel.app</url></urlset>',{status:200});
      if (pathname.endsWith(".mp4") || pathname === "/robots.txt" || pathname === "/opengraph-image") return new Response("",{status:200});
      return new Response("<!DOCTYPE html><html><head></head><body>OK</body></html>",{status:200});
    };
  }

  it("passes a healthy remote deployment", async () => {
    const result = await probeBeta({
      frontend:"https://trucoweb.vercel.app",backend:"https://game.onrender.com",fetcher:mockFetch()
    });
    assert.equal(result.ok,true);
    assert.equal(result.checks.length,9);
    assert.ok(result.checks.every(c => c.ok));
  });

  it("reports broken WebSocket CORS and fails the gate", async () => {
    const result = await probeBeta({
      frontend:"https://trucoweb.vercel.app",backend:"https://game.onrender.com",fetcher:mockFetch(false)
    });
    assert.equal(result.ok,false);
    assert.equal(result.checks.find(c=>c.label.includes("Socket.io"))?.ok,false);
  });

  it("fails on offline assets without claiming the site works", async () => {
    const base = mockFetch();
    const result = await probeBeta({
      frontend:"https://trucoweb.vercel.app",backend:"https://game.onrender.com",
      fetcher:async (url,options) => url.endsWith("hero-pulperia.mp4") ? new Response("",{status:404}) : base(url,options)
    });
    assert.equal(result.ok,false);
    assert.equal(result.checks.find(c=>c.label.includes("Hero video"))?.status,404);
  });
});
