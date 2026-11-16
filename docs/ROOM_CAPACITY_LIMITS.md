# Public-beta room allocation hardening

**Why:** The online game stores rooms in memory. Without a server-side cap an unauthenticated client can create arbitrarily many rooms until the instance runs out of resources. Six-character room codes also benefit from a cryptographically secure source.

## Changes

- `RoomManager` generates room codes using `node:crypto.randomInt` and unique room identifiers using `randomUUID`.
- Generates at most 32 candidate codes per room; a collision or misbehaving RNG cannot trap the request in an infinite loop.
- Allows at most `MAX_ACTIVE_ROOMS` simultaneous rooms (default: **100**). The room-create ACK returns a human-readable capacity error when full.
- Cleans up room capacity when a room is destroyed or expires.
- Marks 15-minute inactivity timers as `unref()`, so timers alone do not block a Node process shutdown.

## Configure

For Render/Railway:

```env
MAX_ACTIVE_ROOMS=50
```

Choose a number appropriate to your instance memory and real load tests. This is a **coarse safety limit**, not rate limiting or per-IP access control. The server still requires anti-abuse protections at the edge and robust reconnection handling.

## Validate

```bash
pnpm --filter @liars-truco/server test
pnpm --filter @liars-truco/server typecheck
```

The room manager API is unchanged for existing call sites: `new RoomManager()` still works. A new optional numeric constructor argument permits deterministic unit tests.

**Integration note:** `main` in GitHub was older than Antigravity's unpushed LT-064–LT-067 work when this PR was authored. Rebase the branch before merge and verify concurrent room-lifecycle changes.
