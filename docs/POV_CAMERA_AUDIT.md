# LT-065 — POV, 3D Proportions & Mobile HUD Audit

## 1. Problem Summary

Before LT-065, the gameplay camera and 3D layout had several playability and visual framing issues across desktop and mobile viewports:

1. **Player hand obstructed the center table & played cards**: In POV 1 and POV 2, the local player's 3-card fan sat too high (`y ~ 0.16–0.21`) and too far forward (`z ~ 0.60`), blocking the lower half of the felt where cards are played and making opponent plays harder to read.
2. **POV framing and portrait FOV clipping**: On narrow mobile portrait viewports (`aspect < 0.85`), the fixed `fov: 50` clipped the outer edges of the hand and side chairs/play sectors.
3. **Play sectors and baza piles spread too wide**: The four play sectors (`±0.22` / `±0.20`) and baza piles sat near the edges of the felt rather than comfortably inside the central camera cone.
4. **Mobile Emote Toast vs ScoreBoard HUD overlap**: In `PublicEmoteWheel.tsx`, the floating emote toast was centered at `top-20` on all viewports, colliding with the compact mobile `ScoreBoard` / action bar on narrow screens.
5. **Accessibility (`reduceEffects`)**: `VALE_CUATRO` camera shake and `ROUND_RESULT` camera sway did not yet honor `accessibilitySettings.reduceEffects`.

---

## 2. Geometry & Coordinate Reference (`GameTable` & `AvatarLayer`)

- **Table felt surface**: `Y = 0` (`feltRadius = 0.74`, `outerRimRadius = 0.88`)
- **Floor**: `Y = -0.66`
- **Seats**:
  - North (Opponent): `[0, -0.66, -1.21]`
  - South (Local Player): `[0, -0.66, 1.21]`
  - West / East (2v2): `[±1.11, -0.66, 0]`

---

## 3. Changes Applied

### A. Camera Presets & Responsive Portrait FOV (`CameraController.tsx` & `GameScene.tsx`)

| Preset | Base Camera `[x, y, z]` | LookAt Target `[x, y, z]` | Base FOV | Notes |
| --- | --- | --- | --- | --- |
| **POV 1 (Player First-Person)** | `[0, 0.50, 0.98]` | `[0, -0.02, -0.44]` | `52` | Lower, slightly closer first-person framing; sees felt center, opponent, and hand cleanly. |
| **POV 2 (Tactical / Pulpería)** | `[0, 0.72, 1.38]` | `[0, 0.06, -0.60]` | `58` | Wider mid-table tactical view showing all 4 seats in 2v2 and bar ambiance. |
| **POV 3 (Overhead Table)** | `[0, 1.12, 0.88]` | `[0, 0.02, -0.22]` | `54` | High-angle tabletop view for clear trick reading. |

- **Initial Canvas Camera (`GameScene.tsx`)**: Synchronized to `[0, 0.50, 0.98]`, `fov: 52`, `near: 0.05`, `far: 45`.
- **Responsive Portrait FOV**: When `aspect < 0.85`, FOV widens smoothly via `Math.min(64, targetCameraFov + (0.85 - aspect) * 14)`.
- **Accessibility**: `accessibilitySettings.reduceEffects` suppresses `VALE_CUATRO` camera shake and `ROUND_RESULT` camera sway.

### B. Local Player Hand Placement (`LocalPlayerHand.tsx`)

- **POV 1**: `targetY = isPortrait ? 0.165 : 0.175`, `targetZ = isPortrait ? 0.63 : 0.61`, `targetRotX = -0.30` (clears the bottom HTML action dock so all 3 cards remain legible and clickable while keeping the felt open).
- **POV 2**: `targetY = 0.215`, `targetZ = 0.70`, `targetRotX = -0.32`
- **POV 3**: `targetY = 0.24`, `targetZ = 0.34`, `targetRotX = -0.82`
- **Compact Fan & Scale**: Tighter horizontal spacing (`offset * 0.072`) and viewport-aware scale (`0.84` portrait / `0.92` landscape).

### C. Play Sectors & Baza Piles (`PlayZone.tsx` & `PlayedCards.tsx`)

- **PlayZone sectors**: Brought closer to table center (`[0, 0.002, ±0.155]` for South/North, `[±0.185, 0.002, 0]` for West/East).
- **Baza pile slots (`PlayedCards.tsx`)**: Adjusted to `x = -0.34 / -0.37` so collected trick piles stay cleanly framed on the felt.

### D. Mobile Emote Toast & Bottom Dock Overlap Fixes (`PublicEmoteWheel.tsx`, `ChatSidebar.tsx`, `CharacterSelectorModal.tsx`)

- Updated emote toast container positioning to `fixed top-3 left-3 lg:top-16 lg:left-1/2 lg:-translate-x-1/2 max-w-[54vw] lg:max-w-md` so mobile and narrow/tablet viewports (`< 1024px`) dock cleanly at top-left without colliding with the top-right `ScoreBoard`.
- Raised `Bitácora` and `Elenco` toggle buttons on `< 640px` (`bottom-[74px] sm:bottom-8` / `bottom-[74px] sm:bottom-6`) with icon-only compact labels on mobile so they never collide horizontally with the center action dock (`TRUCO / AL MAZO / GESTOS`) at `390px`–`468px`.

---

## 4. Verification Plan

1. `pnpm -r run typecheck` — zero TypeScript errors across all workspaces.
2. `pnpm test` — all unit/integration tests passing.
3. `pnpm build` — clean production Next.js + server build.
4. Playwright `/browser` visual QA on `http://localhost:3020/jugar`:
   - Desktop (`1366x768`) POV 1, POV 2, POV 3.
   - Mobile (`390x844` and `468px` width) checking hand cards at bottom border, played cards on felt, Don Renzo V3 upright, and zero emote/HUD overlap.
5. Independent read-only diff review (`APPROVED`).
