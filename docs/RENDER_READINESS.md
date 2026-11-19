# Render/Railway service probes

Use `GET /ready` for lightweight platform readiness checks. It returns `200`, an uncached minimal JSON response and no private session details. The existing `GET /health` remains available for diagnostic `activeRooms` and `timestamp`.

Neither endpoint tests the 1v1/2v2 game engine, persistence or a real Socket.IO WebSocket session. Include the separate remote smoke and multi-device tests before turning on the public beta.

**Setup:** configure Render health check path `/ready` after integrating this PR. Do not confuse a healthy HTTP route with reliable gameplay under sleeping/free plans.

**QA:** `pnpm --filter @liars-truco/server test` and test both paths over the public HTTPS backend URL.
