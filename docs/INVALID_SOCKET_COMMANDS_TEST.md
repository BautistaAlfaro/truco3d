# Socket.IO malformed action regression

This standalone E2E test opens a real socket to the Node backend and checks invalid payloads for `play_card`, `call_envido`, `call_truco`, `accept_call`, `reject_call`, and `fold`.

The backend must acknowledge failure rather than crashing, disconnecting the player, or changing an active lobby's state. It also validates actions before session creation.

Run `pnpm --filter @liars-truco/server test`. It is not a fuzzing suite or an application-layer rate limiter; high volume abuse requires separate protection.

Once the newer Antigravity backend is pushed, reconcile its additional action types (e.g., emotes) before merging.
