/**
 * Convert a canonical site URL to a safe origin for SEO output.
 * Never publish localhost or arbitrary non-HTTPS links in production sitemap.
 */
export function normalizeSiteOrigin(value: string | undefined, production = false): string | null {
  if (!value?.trim()) return null;
  try {
    const url = new URL(value.trim());
    const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
    if (url.protocol !== "https:" && !(local && !production && url.protocol === "http:")) return null;
    if (url.username || url.password || url.pathname !== "/" || url.search || url.hash) return null;
    if (!url.hostname || (production && local)) return null;
    return url.origin;
  } catch {
    return null;
  }
}
