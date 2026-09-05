# LIAR''S TRUCO — CHECKPOINT 1 STATUS

**Date**: 2026-09-05
**State**: Checkpoint 1 Reached (Stages 1 through 7 Complete)
**Next Step**: Stage 8 — 3D Bar Depth (Zones A, B, C)

---

## 1. Completed Stages (Phase 1: Tabletop & Presentation Core)

- [x] **Stage 1: Presentation Architecture & Event Bus**
  - Typed semantic event bus (presentationBus.ts) decoupling game-core engine from rendering.
  - PresentationDirector.tsx translating store transitions into presentation events.
  - Layered scene graph in GameScene.tsx (EnvironmentRoot, GameplayRoot, PresentationRoot, HUD).

- [x] **Stage 2: Camera Composition & Seated Eye-Level View**
  - First-person seated eye-level perspective ([0, 0.42, 3.10], target [0, -0.05, -0.8], FOV 48°).
  - 60% table felt framing, cards in lower 25%, opponent eye-contact in upper half.
  - Cardinal 3x3 gaze matrix with wide 93% central deadzone and strict 3.5% edge dwell.

- [x] **Stage 3: Hand UX & 3D Card Physics**
  - Ergonomic local card scaling (scale: 0.26) at [0, -0.06, 2.52].
  - Dynamic card fan (-12°, 0°, +12°) facing player POV.
  - 3D tactile drag-and-drop raycasting onto table felt plane (Y = -0.35) with spring return and click-to-play.

- [x] **Stage 4: Table Mesh & High-Quality Props**
  - High-definition Argentine green baize felt with woven fabric micro-noise and glass water marks.
  - Beveled dark oak rim with brass divider inlays.
  - High-detail 3D props: blued steel .38 revolver, lowball whiskey glass with brass coaster, Fragata matchbox with loose matches, cast-iron ashtray with burning cigar and rising smoke.

- [x] **Stage 5: Player Avatars & Procedural Look-At**
  - Procedural humanoid rigged avatars with full facial articulation.
  - Living micro-saccades every 4s and dynamic gaze tracking cards/table/opponents.
  - Skeletal gesture triggers (PLAY_CARD_SLAM on trumps, THINKING_CHIN on turn, CALL_TRUCO_CHALLENGE, WIN_CELEBRATE, LOSE_DISAPPOINT).

- [x] **Stage 6: Truco Cinematic Moments & Tension Spikes**
  - 3D high-res Canvas text banners (¡TRUCO!, ¡RETRUCO!, ¡VALE CUATRO!, ¡ENVIDO!).
  - Stroboscopic bulb flicker and crimson-amber interrogation spotlight on *Vale Cuatro*.
  - Screen micro-shake and audio ducking (ambient to 4% with heartbeat thud).
  - Acoustic Spanish guitar chord strum on *Envido*.

- [x] **Stage 7: Premium Radial Signal System & Señas del Truco**
  - Hotkey [Q] opens weapon-wheel style radial menu anchored directly to cursor position.
  - 5 traditional Argentine señas with custom SVG facial glyphs (zero emojis):
    - EYEBROWS (Cejas) -> 3s / 1s Falsos
    - WINK (Guiño) -> 1 de Espada / 1 de Basto
    - MOUTH_RIGHT (Mueca Derecha) -> 7 de Espada
    - KISS (Beso) -> Los 2s
    - MOUTH_LEFT (Mueca Izquierda) -> 7 de Oro
  - Circular SVG cooldown countdown timer (2.5s).
  - 1.2s partner facial blend animation & discreet private whisper alert notification.
  - Complete 100% private server routing (opponents never receive the packet).

---

## 2. Technical Health & Quality Gates
- **TypeScript**: 0 errors across 4 packages (pnpm -r run typecheck).
- **Tests**: 26/26 tests passing in Vitest (pnpm test).
- **Dev Servers**: Functional and verified on http://localhost:3000 & http://localhost:3001.

---

## 3. Up Next (Phase 2: Atmosphere & World Living)
- **Stage 8**: 3D Bar Depth (Zones A, B, C) — architectural expansion of the Argentine tavern.
- **Stage 9**: Dynamic Lighting Director (PBR mood transitions, soft bloom).
- **Stage 10**: Living Tavern NPCs (stochastic state machine, background patrons).
- **Stage 11**: Complete Audio Architecture (hierarchical audio buses, tavern ambient loop).
