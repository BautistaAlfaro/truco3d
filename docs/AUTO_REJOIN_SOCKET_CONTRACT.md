# Restore a game-room session after Socket.IO transport reconnection

Socket.IO reconnects the transport automatically but assigns a **new server-side socket.id**. The server stores game sessions per socket.id, so the client must explicitly rejoin with its issued room ID and session token.

On a successful transport reconnect, this PR:
1. Checks that the current browser store has a complete prior room session.
2. Emits `join_room` with the original room ID, display name and session token.
3. Checks that the server returned **the same player ID** (never silently switch seats).
4. Updates room/session details after success; a server snapshot arrives separately.
5. If the room was deleted or server lost state, clears stale game/session data and shows a localized error.

It does not try to restore matches across Render/Railway **process restarts**. Those still lose in-memory rooms. It does not persist secrets in localStorage.

**QA:** run web tests/typecheck/build; disconnect a real client's network during a 1v1 and a 2v2 and verify automatic restoration. Test a server restart: the user should see an error and return to menu, not stay stuck with an abandoned room.

**Related PRs:** #32 (server side old-socket revocation) and #42 (room reset clears credentials). Reconcile these patches together after Antigravity pushes the newer integration; do not merge without a real multi-client reconnect test.
