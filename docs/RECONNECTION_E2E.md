# Reconnection E2E regression

This tests a real Socket.IO client creating a room, disconnecting and reconnecting to the same seat using the original server-generated `sessionToken`. It also asserts that an invalid token cannot steal that seat.

**Scope:** lobby reconnection; recovery of a live game in progress is a separate launch gate (Antigravity's LT-045 / upcoming demo work may cover it). The server retains its in-memory room until cleanup; restart persistence is not supported.

Run `pnpm --filter @liars-truco/server test`. Rebase after the Antigravity integration reaches GitHub.
