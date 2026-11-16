import type { MetadataRoute } from "next";
import { isSearchPreview } from "../lib/deployment-stage";
import { normalizeSiteOrigin } from "../lib/site-origin";

export default function robots(): MetadataRoute.Robots {
  if (isSearchPreview(process.env)) return { rules: [{ userAgent: "*", disallow: "/" }] };
  const base = normalizeSiteOrigin(process.env.NEXT_PUBLIC_SITE_URL, process.env.NODE_ENV === "production");
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/api/", "/confirmar", "/experiments/", "/*?room=*"]
      }
    ],
    sitemap: `${base}/sitemap.xml`
  };
}
