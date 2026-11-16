/**
 * Deployment-specific crawl policy. Vercel preview URLs are disposable and
 * should not compete with production for canonical SERP traffic.
 */
export function isSearchPreview(env: { VERCEL_ENV?: string; NEXT_PUBLIC_SITE_URL?: string }): boolean {
  return env.VERCEL_ENV === "preview" || env.VERCEL_ENV === "development";
}
