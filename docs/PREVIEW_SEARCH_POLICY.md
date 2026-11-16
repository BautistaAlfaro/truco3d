# Prevent SEO duplication on Vercel preview deployments

The public beta should use one indexable canonical origin when it launches. Vercel PR preview domains change frequently and must not compete in Google search results.

This PR:
- Sets root metadata `robots: noindex, nofollow` when `VERCEL_ENV=preview` or `development`.
- Serves `robots.txt` with `Disallow: /` and no sitemap link on preview deployments.
- Returns an empty sitemap on previews.
- Leaves production crawling policy unchanged. Existing robots disallows for API, gameplay and confirmation remain.

**Reminder:** robots.txt is advisory, not access control. Do not publish secrets under preview URLs.

QA: inspect page `<meta name="robots">`, `/robots.txt`, and `/sitemap.xml` on an actual Vercel preview and on production. Run frontend typecheck and tests. This branch is based on the prior growth pack; Antigravity may have additional Academy SEO routes that require integration.
