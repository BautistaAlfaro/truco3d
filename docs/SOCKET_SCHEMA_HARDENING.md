# Socket.IO protocol validation hardening

The server already uses Zod for game commands. This PR tightens four low-risk input boundaries in `packages/shared/src/socket-events.ts`:

1. Join/create display names are trimmed before storage. Whitespace-only names are rejected.
2. Join room IDs are trimmed and remain limited to 32 chars. All room IDs (including the secure IDs proposed in `hardening/room-allocation`) must fit that contract.
3. Reconnection tokens must be UUIDs. Server-generated session tokens currently use `crypto.randomUUID()`; unbounded arbitrary strings are rejected.
4. `play_card` accepts only the 40 canonical IDs from `createSpanishDeck()` (1–7 and 10–12 across 4 suits), while action ID semantics remain unchanged.
5. Chat messages are trimmed. Empty messages cannot be broadcast; the existing 250-char limit is preserved.

Tests in `apps/server/test/socket-schema-regression.test.ts` check all 40 legitimate card IDs plus invalid and oversized payloads.

## QA

Run:
```sh
pnpm --filter @liars-truco/server test
pnpm --filter @liars-truco/server typecheck
pnpm --filter @liars-truco/web typecheck
```

**Caveats**
- The newer Antigravity LT-064 demo, LT-049 public emotes, and LT-067 Academy may extend the protocol. Rebase and check their payloads before merging.
- UUID validation intentionally rejects older non-UUID reconnection tokens. Existing server sessions use `crypto.randomUUID()`; confirm any persisted or external integrations before enabling.
- Zod input validation is not rate limiting, authentication or chat moderation.
- No source files for gameplay visuals or game-core are changed in this PR.
