# Backend browser-origin policy — beta

The Socket.io server now uses the same explicit `CLIENT_ORIGIN` allowlist for Express CORS and the Engine.IO handshake. Setting only CORS headers is not enough to prevent cross-site WebSocket connections.

**Render/Railway production variable**:

```env
NODE_ENV=production
CLIENT_ORIGIN=https://your-project.vercel.app
```

To allow a specific second preview, separate origins with commas:

```env
CLIENT_ORIGIN=https://your-project.vercel.app,https://preview.example.com
```

No wildcard, credentials, paths, URL fragments, HTTP production origins, or empty production configuration. Restart the backend after changing this variable.

**Security limits:** Origin checks protect **browser-initiated requests**, not native clients that can omit or forge an Origin header. They are not user authentication, rate limiting, or DDoS protection. Continue to validate game commands and session tokens on the server. Do not open up `CLIENT_ORIGIN=*` to make a deployment work.

**Test locally**:
- `pnpm --filter @liars-truco/server test`
- `pnpm --filter @liars-truco/server typecheck`
- Start backend in production-like env with a real HTTPS frontend origin; ensure that Vercel can connect, and that a browser on an unlisted origin cannot establish the socket.

**Caution for Antigravity integration:** `feat/unified-launch-beta` is only local at the time this PR was created. Reconcile newer socket and deployment changes when that branch reaches GitHub; cherry-pick/rebase rather than overwrite.
