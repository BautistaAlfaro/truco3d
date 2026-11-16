# Do not index internal animation evaluation studios

The `/experiments/*` directory contains development tools (character deformation tests, UI SDK prototypes) rather than finished product pages. Publishing those as normal SEO pages can expose unpolished assets and create misleading search results.

A nested Next.js layout adds `robots: noindex, nofollow, nocache` metadata to experimental routes without disabling developer access.

This **does not provide authentication**. Private model files, secrets or user data must never be placed in experimental routes. For production, consider gating the routes entirely at the reverse proxy/build layer.

QA: view the `robots` meta tag on deployed `/experiments/character-eval` and `/experiments/character-selector`, and run `pnpm --filter @liars-truco/web test` and a web build.
