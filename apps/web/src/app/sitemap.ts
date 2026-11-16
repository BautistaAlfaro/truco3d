import type { MetadataRoute } from "next";
import { isSearchPreview } from "../lib/deployment-stage";

export default function sitemap(): MetadataRoute.Sitemap {
  if (isSearchPreview(process.env)) return [];
  const origin = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");
  if (!origin) return [];
  const pages = [
    { path: "/", priority: 1, changeFrequency: "daily" },
    { path: "/reglas-del-truco", priority: 0.9, changeFrequency: "monthly" },
    { path: "/valor-de-las-cartas", priority: 0.9, changeFrequency: "monthly" },
    { path: "/calcular-envido", priority: 0.9, changeFrequency: "monthly" },
    { path: "/senas-del-truco", priority: 0.8, changeFrequency: "monthly" },
    { path: "/privacidad", priority: 0.2, changeFrequency: "yearly" }
  ] as const;
  return pages.map(page => ({
    url: origin + page.path,
    lastModified: new Date(),
    priority: page.priority,
    changeFrequency: page.changeFrequency
  }));
}
