#!/usr/bin/env node
/**
 * Liar's Truco public beta smoke checks (does not deploy or send credentials).
 * Usage: node scripts/smoke-beta.mjs --frontend https://PROJECT.vercel.app --backend https://BACKEND.onrender.com
 */
import { pathToFileURL } from "node:url";

export function parseBaseUrl(input) {
  if (!input) throw new Error("Missing public URL");
  const url = new URL(input);
  const local = ["localhost","127.0.0.1","[::1]"].includes(url.hostname);
  if (url.protocol !== "https:" && !(local && url.protocol === "http:")) {
    throw new Error("Use HTTPS for public beta URLs (HTTP only allowed for localhost)");
  }
  if (url.username || url.password || url.search || url.hash || url.pathname !== "/") {
    throw new Error("Supply the origin only, without credentials, paths or query parameters");
  }
  return url.origin;
}

export function parseSmokeArgs(args) {
  let frontend, backend, asJson = false;
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === "--json") asJson = true;
    else if (arg === "--frontend" && args[i + 1]) frontend = args[++i];
    else if (arg === "--backend" && args[i + 1]) backend = args[++i];
    else if (arg === "--help") return { help: true };
    else throw new Error("Invalid argument: " + arg);
  }
  if (!frontend || !backend) throw new Error("Both --frontend and --backend are required");
  return { frontend: parseBaseUrl(frontend), backend: parseBaseUrl(backend), asJson };
}

function safeError(error) {
  return error instanceof Error ? error.message.slice(0,220) : "Network failure";
}

export async function probeBeta({ frontend, backend, fetcher = fetch, timeoutMs = 12000 }) {
  const checks = [];
  async function check(label, url, validate, extra = {}) {
    let response;
    try {
      response = await fetcher(url, {
        redirect: "follow",
        signal: AbortSignal.timeout(timeoutMs),
        ...extra
      });
      const verdict = await validate(response);
      checks.push({ label, ok: response.ok && verdict.ok, status: response.status, detail: verdict.detail });
    } catch (error) {
      checks.push({ label, ok: false, status: null, detail: safeError(error) });
    } finally {
      try { await response?.body?.cancel(); } catch { /* consumed or cancelled */ }
    }
  }
  const html = async response => {
    const body = await response.text();
    return { ok: body.includes("<html") || body.includes("<!DOCTYPE html"), detail: "HTML served" };
  };
  const sitemap = async response => {
    const body = await response.text();
    return { ok: body.includes("<urlset") && !body.includes("localhost:3000"),
      detail: body.includes("localhost:3000") ? "Sitemap uses localhost" : "Sitemap XML available" };
  };
  const statusOnly = async response => ({ ok: response.ok, detail: "HTTP " + response.status });

  await check("Landing /", frontend + "/", html);
  await check("Juego /jugar", frontend + "/jugar", html);
  await check("Guía /reglas-del-truco", frontend + "/reglas-del-truco", html);
  await check("Robots /robots.txt", frontend + "/robots.txt", statusOnly);
  await check("Sitemap /sitemap.xml", frontend + "/sitemap.xml", sitemap);
  await check("Imagen social /opengraph-image", frontend + "/opengraph-image", statusOnly);
  await check("Hero video /launch/hero-pulperia.mp4", frontend + "/launch/hero-pulperia.mp4", statusOnly, {
    headers: { Range: "bytes=0-1" }
  });
  await check("Health del servidor", backend + "/health", async response => {
    let payload;
    try { payload = await response.json(); } catch { return { ok:false, detail:"Invalid JSON" }; }
    return { ok: payload?.status === "ok" && Number.isInteger(payload?.activeRooms),
      detail: payload?.status === "ok" ? "Server healthy" : "Unexpected health response" };
  });
  await check("Socket.io Engine.IO", backend + "/socket.io/?EIO=4&transport=polling", async response => {
    const payload = await response.text();
    const allowedOrigin = response.headers.get("access-control-allow-origin");
    return { ok: payload.startsWith('0{"sid":') && allowedOrigin === frontend,
      detail: allowedOrigin !== frontend ? "CORS mismatch (expected exact Vercel origin)" : "Engine.IO handshake accepted" };
  }, { headers: { Origin: frontend } });

  return { ok: checks.every(check => check.ok), checks };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const opts = parseSmokeArgs(process.argv.slice(2));
    if (opts.help) {
      console.log("Usage: node scripts/smoke-beta.mjs --frontend https://FRONTEND.vercel.app --backend https://BACKEND.onrender.com [--json]");
    } else {
      const result = await probeBeta(opts);
      if (opts.asJson) console.log(JSON.stringify(result, null, 2));
      else for (const check of result.checks) console.log((check.ok ? "PASS" : "FAIL") + " " + check.label + " — " + check.detail);
      if (!result.ok) process.exitCode = 1;
    }
  } catch (error) {
    console.error(safeError(error));
    process.exitCode = 2;
  }
}
