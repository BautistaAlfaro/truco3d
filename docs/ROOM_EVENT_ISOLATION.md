# Two-room isolation regression

Opens two distinct lobby rooms over real Socket.IO client connections. When a player in room A sends chat, it must arrive in room A and **never** in room B.

This test covers accidental broadcast leakage across unrelated games. It does not cover transport-level room membership forgery, authentication bypass or IP rate limits.

Run `pnpm --filter @liars-truco/server test`. Verify compatibility with the latest server before merging.
