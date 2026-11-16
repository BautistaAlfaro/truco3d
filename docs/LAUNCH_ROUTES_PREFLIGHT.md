# Landing release route contract

Run after the cinematic landing and growth pack have been integrated:

\`\`\`sh
node --test scripts/check-launch-routes.test.mjs
node scripts/check-launch-routes.mjs --json
\`\`\`

The check confirms required Next.js App Router pages, Open Graph generation, sitemap, robots and metadata/canonical presence for the five indexable SEO routes. It also warns if the email confirmation page stops declaring \`noindex\`.

This is **static source inspection**, not an SEO ranking check. Always run a production Next build and visit each route from a real external network. Avoid publishing an indexable route under the wrong temporary Vercel host.

Branch base: \`feat/launch-growth-pack\`. Antigravity is concurrently integrating and expanding the frontend; rebase when its branch is available.
