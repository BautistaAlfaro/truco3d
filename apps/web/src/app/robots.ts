import type { MetadataRoute } from "next";
import { normalizeSiteOrigin } from "../lib/site-origin";

export default function robots(): MetadataRoute.Robots {
  const base = normalizeSiteOrigin(process.env.NEXT_PUBLIC_SITE_URL, process.env.NODE_ENV === "production");
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/jugar", "/api/", "/confirmar"] }],
    sitemap: base ? base + "/sitemap.xml" : undefined
  };
}
