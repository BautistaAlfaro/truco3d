/**
 * Explicit browser-origin policy for HTTP CORS AND the Engine.IO handshake.
 * CORS headers alone do not reject cross-site WebSocket connections.
 */
export function parseAllowedOrigins(raw: string | undefined, production: boolean): string[] {
  const value = raw?.trim() || (production ? "" : "http://localhost:3000");
  if (!value) throw new Error("CLIENT_ORIGIN must be set to the public frontend origin in production");

  const origins = value.split(",").map(entry => {
    const item = entry.trim();
    if (!item || item === "*" || item.includes("*")) {
      throw new Error("CLIENT_ORIGIN must contain explicit origins (no wildcard)");
    }
    let url: URL;
    try { url = new URL(item); } catch { throw new Error("Invalid CLIENT_ORIGIN: " + item); }
    if (!["https:","http:"].includes(url.protocol) || !url.hostname || url.username || url.password ||
        url.pathname !== "/" || url.search || url.hash) {
      throw new Error("CLIENT_ORIGIN must contain origins only, not paths or credentials: " + item);
    }
    if (production && url.protocol !== "https:") {
      throw new Error("Production CLIENT_ORIGIN must use HTTPS: " + item);
    }
    return url.origin;
  });
  return [...new Set(origins)];
}

export function isAllowedBrowserOrigin(origin: string | undefined, allowedOrigins: readonly string[]): boolean {
  // Native clients and server-to-server requests may not send Origin.
  // This is a browser cross-site protection, not client authentication.
  if (origin === undefined) return true;
  return allowedOrigins.includes(origin);
}
