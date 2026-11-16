# Web beta: basic response header hardening

The Next.js frontend serves a public landing, a 3D game and SEO routes. This PR sets a narrow baseline:

| Header | Purpose |
|---|---|
| `X-Content-Type-Options: nosniff` | Discourages MIME sniffing |
| `X-Frame-Options: DENY` | Blocks cross-site iframe embedding (clickjacking reduction) |
| `Referrer-Policy: strict-origin-when-cross-origin` | Avoids disclosing full URL paths or query tokens as cross-origin referrers |
| `Permissions-Policy` | Disables camera, microphone and geolocation APIs on this origin until the product explicitly needs them |

**Not implemented:** A blanket CSP could break Next.js inline hydration scripts, WebGL assets and game functionality. Plan and test a nonce-based CSP after launch instead of copying an untested policy.

Run `node --test scripts/next-security-headers.test.mjs` and `pnpm --filter @liars-truco/web build`. On Vercel, confirm response headers on actual live `/`, `/jugar`, and `/calcular-envido` routes.

**Future requirement:** If Liar's Truco ever adds voice chat, camera, location, or iframe distribution, the corresponding headers and privacy documentation must be updated deliberately.

This branch is based on GitHub `main` from before Antigravity's unpushed integration. Please rebase/cherry-pick once the integrated frontend is published, without clobbering new Next config.
