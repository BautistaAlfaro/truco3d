# Automatic PR quality gates

This PR adds a reproducible GitHub Actions pipeline using Node 22 and the root `packageManager` version (`pnpm@10.18.0`).

Every pull request targeting `main`, the cinematic landing, or its growth branch will run:

1. `pnpm install --frozen-lockfile`
2. `pnpm typecheck`
3. `pnpm test`
4. Standalone `node --test scripts/*.test.mjs` if those scripts exist
5. `pnpm build`

It also runs after a push to `main`, and allows manual `workflow_dispatch`. Read-only repo permissions and cancellation of obsolete runs limit unnecessary privileges/cost.

**Important:** Creating this workflow does not itself guarantee tests run. GitHub Actions must be enabled and have available runners/quota. If a workflow produces `startup_failure`, investigate repository billing/permissions/Actions configuration rather than labeling the source code green.

These checks do not replace browser WebGL screenshots, cross-device WebSockets, asset licensing review or deploy smoke tests. Do not publish the beta automatically after a green build.

Current GitHub `main` is older than Antigravity's integrated branch. Once updated, the same checks should apply to the new game/landing code.
