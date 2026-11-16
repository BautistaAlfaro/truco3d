# LT-064 — La Mano Perfecta (`/demo`)

## 1. Purpose

`/demo` gives first-time visitors an instant, zero-friction playable 2v2 Truco Argentino experience against 3 bots (`Don Renzo`, `El Chueco`, `La Turca`) where the human player is dealt the canonical **"Mano Perfecta"**:

- `1 de Espadas` (Ancho de Espadas — highest Truco card)
- `7 de Espadas` (3rd highest Truco card)
- `6 de Espadas` (`7 + 6 + 20 = 33` de Envido — maximum Envido score)

---

## 2. Architecture & Isolation

1. **Pure Engine Support (`packages/game-core/src/engine.ts`)**:
   - `TrucoEngine.startNewRound({ seededHands })` validates that seeded cards exist in the 40-card Spanish deck with zero duplicates, removes them from the shuffle pool, and deals non-duplicate cards to the remaining 3 seats.
   - Standard Truco rules (`calculateEnvido`, `calculateFaltaEnvidoPoints`, `evaluateTrick`, `resolveRoundWinner`) remain 100% untouched.
2. **Contract (`packages/shared/src/socket-events.ts`)**:
   - Added `RoomKind` (`"STANDARD" | "DEMO_GUIDED_MATCH"`) and `CreateDemoRoomPayloadSchema`.
3. **Server Demo Policy (`apps/server/src/domain/demo-bot-policy.ts`, `bot-player.ts`, `socket-gateway.ts`)**:
   - `create_demo_room` creates an isolated `DEMO_GUIDED_MATCH` 2v2 room (`targetScore: 15`).
   - `DemoBotPolicy` only applies when `room.roomKind === "DEMO_GUIDED_MATCH"`: bots respond predictably (`ACCEPT_CALL`) and play their lowest card at 650ms cadence without interrupting the guided tutorial.
   - Fixed 2v2 team-bot pending-call race in `BotPlayer` so only the first bot on the responding team answers a pending `ENVIDO` or `TRUCO` call.
4. **Frontend (`/demo`, `DemoClient.tsx`, `DemoGuideOverlay.tsx`)**:
   - Auto-starts `createDemoRoom("Aprendiz")` on mount, renders the full 3D Pulpería canvas and HUD, and presents a 4-step collapsible tutorial overlay with restart and direct CTAs to `/jugar` and `/reglas-del-truco`.
   - Fires consent/privacy-safe GA4 events (`demo_started`, `demo_step_completed`, `demo_completed`, `demo_cta_jugar_clicked`).

---

## 3. Verification

- `apps/server/test/demo-perfect-hand.test.ts`: verifies `1_espada, 7_espada, 6_espada` (= 33 Envido), 0 duplicate cards across all 12 dealt cards, `call_envido` + `call_truco` resolution with `DemoBotPolicy`.
- Full monorepo `typecheck`, `test`, `build`, `/browser` walkthrough on `http://localhost:3020/demo`, and independent diff review.
