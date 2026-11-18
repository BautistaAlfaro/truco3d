import type { MetadataRoute } from "next";
import { isSearchPreview } from "../lib/deployment-stage";
import { normalizeSiteOrigin } from "../lib/site-origin";

export default function sitemap(): MetadataRoute.Sitemap {
  if (isSearchPreview(process.env)) return [];
  const origin = normalizeSiteOrigin(process.env.NEXT_PUBLIC_SITE_URL, process.env.NODE_ENV === "production");
  if (!origin) return [];
  const now = new Date();
  const pages = [
    { path: "/", priority: 1.0, changeFrequency: "daily" },
    { path: "/demo", priority: 0.95, changeFrequency: "weekly" },
    { path: "/jugar", priority: 0.9, changeFrequency: "weekly" },
    { path: "/torneos", priority: 0.85, changeFrequency: "weekly" },
    { path: "/ranking", priority: 0.8, changeFrequency: "weekly" },
    { path: "/academia/replays", priority: 0.8, changeFrequency: "monthly" },
    { path: "/reglas-del-truco", priority: 0.9, changeFrequency: "monthly" },
    { path: "/valor-de-las-cartas", priority: 0.9, changeFrequency: "monthly" },
    { path: "/calcular-envido", priority: 0.9, changeFrequency: "monthly" },
    { path: "/senas-del-truco", priority: 0.85, changeFrequency: "monthly" },
    { path: "/reglas-truco-argentino", priority: 0.7, changeFrequency: "monthly" },
    { path: "/jerarquia-cartas-truco", priority: 0.7, changeFrequency: "monthly" },
    { path: "/calculadora-envido", priority: 0.7, changeFrequency: "monthly" },
    { path: "/privacidad", priority: 0.2, changeFrequency: "yearly" }
  ] as const;

  return pages.map((page) => ({
    url: `${origin}${page.path}`,
    lastModified: now,
    priority: page.priority,
    changeFrequency: page.changeFrequency
  }));
}
