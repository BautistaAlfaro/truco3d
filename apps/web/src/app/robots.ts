import type { MetadataRoute } from "next";
import { isSearchPreview } from "../lib/deployment-stage";

export default function robots(): MetadataRoute.Robots {
  if (isSearchPreview(process.env)) return { rules: [{ userAgent: "*", disallow: "/" }] };
  const base = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/jugar", "/api/", "/confirmar"] }],
    sitemap: base ? base + "/sitemap.xml" : undefined
  };
}
