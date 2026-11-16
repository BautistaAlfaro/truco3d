# Abandoned room cleanup regression

Uses Vitest fake timers to prove the 15-minute room inactivity expiry, TTL reset on activity and explicit destruction remove both room ID and public lookup code.

**Important:** an active game with quiet connected humans can still hit the original 15-minute inactivity timer unless some server activity resets it. Preserve/adjust active-game semantics in the newer Antigravity branch. The test validates the current manager contract, not a fully solved game-lifecycle policy.

Run `pnpm --filter @liars-truco/server test` and check on real WebSockets after rebase.
