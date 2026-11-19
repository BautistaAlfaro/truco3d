# Release environment preflight — without domain or payment card

Use Vercel-assigned and Render/Railway-assigned URLs until a custom domain becomes available.

The script inspects current process environment variables, never makes network calls, and never prints secret **values**.

## Frontend (Vercel)

Set:
```env
NEXT_PUBLIC_SITE_URL=https://YOUR-PROJECT.vercel.app
NEXT_PUBLIC_GAME_SERVER_URL=https://YOUR-BACKEND.onrender.com
NEXT_PUBLIC_WAITLIST_ENABLED=false
NEXT_PUBLIC_LIARS_TRUCO_LIVE=false
NEXT_PUBLIC_ADS_ENABLED=false
```

Run in an environment where the above values are loaded:
```sh
node scripts/preflight-env.mjs --target frontend
```

## Backend (Render or Railway)

Set:
```env
CLIENT_ORIGIN=https://YOUR-PROJECT.vercel.app
NODE_ENV=production
MAX_ACTIVE_ROOMS=50
```

```sh
node scripts/preflight-env.mjs --target backend
```

When both sets are present simultaneously:
```sh
node scripts/preflight-env.mjs --target combined --json
```

## Guardrails

- Public NEXT_PUBLIC URLs must be HTTPS origins, not localhost, paths or query strings.
- Private tokens and service-role keys must never be named `NEXT_PUBLIC_*`.
- If the waitlist is enabled, all Resend, Supabase, Turnstile and signing variables are required (and the signing secret is 32+ characters).
- `CLIENT_ORIGIN` must name the real frontend origin; combined mode checks it matches the frontend.
- The script reports warnings for enabled live-game/ads gates. **It does not publish a site, check licenses, guarantee safety or verify gameplay.**
- Review the media rights audit and remote smoke test PRs before declaring the beta ready.
- Test with `node --test scripts/preflight-env.test.mjs`.

**Integration:** Created against remote main, which may be older than unpushed Antigravity work. Rebase/cherry-pick when the integrated branch becomes available.
