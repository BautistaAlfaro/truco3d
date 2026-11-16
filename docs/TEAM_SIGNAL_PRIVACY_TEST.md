# Private teammate signal E2E

Four real Socket.IO connections start a human-only 2v2 game. A signal from seat 0 must reach **only** teammate seat 2. Neither opponent (seats 1/3) nor sender gets `teammate_signal`. A repeated signal during the 3-second cooldown fails.

This test is crucial because UI privacy is not a substitute for server broadcast privacy. It does not inspect packets through lower-level packet captures; it verifies the public socket contract.

Run `pnpm --filter @liars-truco/server test`. Rebase as needed when the current server branch is pushed.
