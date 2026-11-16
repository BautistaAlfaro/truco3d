# Liar's Truco — Free Public Beta Deployment Guide (`LT-066`)

> **Target Launch**: December 1, 2026 (Free Public Beta — **$0/month**, no credit card, no paid plans, no ads, waitlist disabled).

---

## 1. Architecture Overview (Free Tier)

| Component | Platform | Plan | Temporary URL | Role |
| --- | --- | --- | --- | --- |
| **Frontend (`apps/web`)** | **Vercel** | Hobby (Free) | `https://<project>.vercel.app` | Next.js 14 App Router, SEO pages, 3D Canvas, `/demo`, `/jugar` |
| **Game Server (`apps/server`)** | **Render** | Free (Docker) | `https://<service>.onrender.com` | Authoritative Express + Socket.io (`wss://`), bots, rooms, `/health` |

> **Why Render Free for Socket.io?**
> Vercel Serverless Functions do not support persistent stateful Socket.io rooms or long-lived WebSocket servers. Render's Free Web Service supports Docker + WebSockets (`wss://`) without requiring a credit card.

---

## 2. Known Free-Tier Tradeoffs & Caveats

1. **Render Cold Start (~50–60s after 15 min idle)**:
   - Render Free spins down the container after 15 minutes with no inbound HTTP/WS traffic.
   - The first player hitting `/jugar` after an idle period will experience ~50–60s reconnect delay until `/health` responds `200 OK`.
   - Mitigation: Render's `/health` endpoint returns `{ status: "ok", version: "0.2.0-beta", activeRooms, uptimeSeconds, timestamp }`, and the client Socket.io reconnects automatically with `sessionToken`.
2. **Ephemeral Memory**:
   - Active rooms live in memory (`RoomManager`). A Render redeploy or idle sleep clears active rooms.
3. **Temporary URLs (Before Custom Domain)**:
   - Everything works on `*.vercel.app` + `*.onrender.com` over HTTPS/WSS.
   - When `liarstruco.com` is purchased later, only `CLIENT_ORIGIN` (Render) and `NEXT_PUBLIC_SITE_URL` (Vercel) need to be updated.

---

## 3. Step 1 — Deploy Socket.io Server on Render (Free)

1. Connect the GitHub repository `BautistaAlfaro/truco3d` in [Render Dashboard](https://dashboard.render.com) -> **New +** -> **Blueprint** (auto-detects `render.yaml`) or **Web Service (Docker)**.
2. Verify settings from `render.yaml`:
   - **Runtime**: `Docker`
   - **Dockerfile Path**: `./apps/server/Dockerfile`
   - **Plan**: `Free`
   - **Health Check Path**: `/health`
3. Environment variables on Render:
   - `NODE_ENV=production`
   - `PORT=3001` (Render injects `PORT` dynamically; `apps/server/src/index.ts` reads `process.env.PORT`)
   - `CLIENT_ORIGIN=https://<your-vercel-app>.vercel.app,http://localhost:3000` *(comma-separated, no trailing slashes)*
4. After deploy finishes, verify:
   ```bash
   curl https://<your-render-service>.onrender.com/health
   # Expected: {"status":"ok","version":"0.2.0-beta","activeRooms":0,...}
   ```

### Server Build & Entrypoint Note (Fixed in `LT-066`)
- `apps/server/tsconfig.json` compiles to `apps/server/dist/src/index.js` (not `dist/index.js`).
- `packages/shared` and `packages/game-core` export TypeScript sources (`"main": "./src/index.ts"`), so `apps/server/package.json` uses `"start": "node --import tsx dist/src/index.js"` with `tsx` in `dependencies`, and `apps/server/Dockerfile` runs `CMD ["pnpm", "--filter", "@liars-truco/server", "start"]` with `pnpm@10.18.0`.

---

## 4. Step 2 — Deploy Frontend on Vercel (Free)

1. Import `BautistaAlfaro/truco3d` in [Vercel Dashboard](https://vercel.com/new).
2. Configure Project Settings:
   - **Framework Preset**: `Next.js`
   - **Root Directory**: `apps/web`
   - **Install Command**: `pnpm install --frozen-lockfile` *(run from monorepo root automatically by Vercel when `pnpm-workspace.yaml` is detected, or leave default)*
   - **Build Command**: `pnpm --filter @liars-truco/web run build` (or default `next build` when Root Directory is `apps/web`)
3. Set Environment Variables on Vercel (Production & Preview):
   - `NEXT_PUBLIC_SITE_URL=https://<your-vercel-app>.vercel.app`
   - `NEXT_PUBLIC_GAME_SERVER_URL=https://<your-render-service>.onrender.com`
   - `NEXT_PUBLIC_ADS_ENABLED=false`
   - `NEXT_PUBLIC_WAITLIST_ENABLED=false`
   - *(Optional)* `NEXT_PUBLIC_GA_MEASUREMENT_ID=G-XXXXXXXXXX` (only if GA4 property is ready; otherwise omit)
4. Deploy and copy the resulting `https://<your-vercel-app>.vercel.app` URL back into Render's `CLIENT_ORIGIN` env var (so CORS allows WebSocket upgrades).

---

## 5. Post-Deploy Verification Checklist

- [ ] `GET https://<render>.onrender.com/health` returns `200 OK`.
- [ ] `https://<vercel>.vercel.app/` loads landing page with zero console errors.
- [ ] `https://<vercel>.vercel.app/jugar` connects over `wss://` to `<render>.onrender.com` and starts a 1v1 match vs Don Renzo V3.
- [ ] `https://<vercel>.vercel.app/robots.txt` and `/sitemap.xml` return valid responses.
- [ ] `https://<vercel>.vercel.app/jugar?room=TEST12` includes `noindex, follow` meta tag.
- [ ] `NEXT_PUBLIC_ADS_ENABLED` and `NEXT_PUBLIC_WAITLIST_ENABLED` remain `false`.
