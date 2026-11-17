import type { MetadataRoute } from "next";
import { resolveSiteOrigin } from "../lib/site-origin";

export default function robots(): MetadataRoute.Robots {
  const base = resolveSiteOrigin();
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
