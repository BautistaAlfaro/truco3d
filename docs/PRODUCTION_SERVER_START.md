# Production backend entrypoint — Render / Railway

The server TypeScript config declares `rootDir: "./"`, includes `src/**/*` plus `test/**/*`, and outputs to `dist`. Thus `src/index.ts` is emitted as `dist/src/index.js`, **not** `dist/index.js`.

This PR corrects `apps/server/package.json`:

- `build`: compile + assert `dist/src/index.js` exists.
- `start`: `node dist/src/index.js`.
- `index.ts`: bind to `0.0.0.0` on `PORT`, bounded SIGTERM/SIGINT cleanup using Socket.IO `close()`.

Typical configuration when **root directory is repository root**:

```sh
corepack enable
pnpm install --frozen-lockfile
pnpm --filter @liars-truco/server build
pnpm --filter @liars-truco/server start
```

Set `NODE_ENV=production`, a real HTTPS `CLIENT_ORIGIN` and other server variables as appropriate after integrating the Socket origin PR.

The service already exposes `GET /health`, which can serve as Render's health check path.

## Important caveats

- Rooms, active sessions, and games currently live in process memory: **SIGTERM stops active matches**, not seamless migration.
- This change attempts to close active sockets/HTTP connections and exits within a bounded deadline. It does **not** introduce persistence or a Redis adapter.
- Validate `pnpm --filter @liars-truco/server build`, `pnpm --filter @liars-truco/server test`, and a real host deploy before merging.
- This branch was built from remote `main` because the newer Antigravity integration was not yet pushed. Rebase against the latest code when available; do not overwrite newer server changes.
