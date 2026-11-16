# Remote beta verification — Vercel + Render/Railway

This change **does not deploy anything** and requires no accounts, credentials or purchased domain.

Once the two services are publicly reachable, run:

```bash
node scripts/smoke-beta.mjs --frontend https://YOUR-PROJECT.vercel.app --backend https://YOUR-BACKEND.onrender.com
```

Machine-readable CI output:

```bash
node scripts/smoke-beta.mjs --frontend https://YOUR-PROJECT.vercel.app --backend https://YOUR-BACKEND.onrender.com --json
```

The command returns exit code **0** only if all nine checks pass; **1** for a failed check; **2** for invalid input. Use Node 20+.

Checks include:
- Landing and game pages
- Indexable rules guide, robots and sitemap (with no localhost canonical)
- Branded Open Graph image
- The actual cinematic hero video asset
- Backend `/health` JSON
- Engine.IO polling handshake and an exact cross-origin header match (checks the deployment URL instead of localhost)

The Engine.IO check validates the handshake endpoint and CORS; a real 1v1/2v2 game over WebSocket between different devices remains an **additional required launch gate**. A health endpoint and 200 responses alone do not prove gameplay works.

Use `node --test scripts/smoke-beta.test.mjs` for mocked script tests. No browser, GitHub tokens or user secrets are required.

**Current branch warning:** The online `main` branch was behind the private local Antigravity integration when this PR was created. Its paths only become available after the landing/growth integration is merged and deployed. Rebase this PR if needed; do not replace newer integration work.

Do not automatically activate `NEXT_PUBLIC_LIARS_TRUCO_LIVE` or `NEXT_PUBLIC_WAITLIST_ENABLED` based only on this smoke script.
