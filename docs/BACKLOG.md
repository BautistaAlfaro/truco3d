# LIAR'S TRUCO — Backlog & Task Board (`LT-XXX`)

**Source Plan**: [MASTER_PLAN.md](./MASTER_PLAN.md)
**Last Updated**: 2026-11-19
**Rule**: No task may transition to `DONE` without verified `pnpm test`, `pnpm -r run typecheck`, `pnpm build` (if applicable), and `/browser` screenshot evidence for UI/3D work.

---

## Task Board (Single Source of Truth)

> **Board Usage**: This Markdown table is the authoritative project board. During active multi-agent execution, use Antigravity's native **Swarm UI Board** (`[Open the Swarm UI]`) to monitor live agent messages and worktree runs, and inspect this file in IDE Markdown Preview. No custom web dashboard is needed.

| BACKLOG | READY | IN PROGRESS | IN REVIEW | DONE | SUPERSEDED / ABSORBED |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **LT-014**, **LT-022**..**LT-024** *(V3.0)* | **LT-054** Auditoría WebGL & Purga Pop-Culture *(V2.5)* | **LT-034** Zero-Alloc `useFrame` & Damping *(Parcial: Camera/Deck/Roulette/Zorro OK; falta benchmark preset toggle & cleanup)* | *(empty)* | **LT-001**..**LT-012** Core, Privacy, Reconnect, Lighting, Audio & Full E2E<br>**LT-149** Envido primero *(core 12/12; demo server 1/1; suite completa 40 core + 59 server + 78 web; typecheck/build OK)* | **LT-013** → *Superseded by LT-039/LT-040* |
| **LT-019**, **LT-032** Voices/Lip-Sync *(V2.3/V3.0)* | **LT-063** Cloud Deploy *(Awaiting Approval)* | | | **LT-045**..**LT-053**, **LT-055** E2E, Baraja Meme, Emotes, Quips, Grips/Anim, Foley & A11y | **LT-017** → *Absorbed by Don Renzo V3* |
| **LT-025** Pop-Culture Purge *(Parcial · Registry/Bots OK)* | | | | **LT-056**..**LT-062**, **LT-064**..**LT-067B**, **LT-068**, **LT-016** Beta, Demo, Academia, Bot Skills & Asset Manifest | **LT-018** → *Absorbed by LT-039/LT-040* |
| **LT-026**..**LT-028**, **LT-030**..**LT-031** *(V3.0)* | | | | **LT-069**, **LT-070**, **LT-072**, **LT-073**, **LT-121** Don Renzo V4 Rig/Anims/Seat/Blink & Table Props R3F | **LT-020** → *Absorbed by LT-041* |
| **LT-033**, **LT-035**..**LT-036**, **LT-067C**, **LT-106**, **LT-122**, **LT-123** | | | | | **LT-021**, **LT-029** → *Absorbed by V1/V2* |

## Cohorte prioritaria — 15 LTs de Jugabilidad y UI/UX

Selección para maximizar el recorrido jugable —desde descubrir una mesa hasta volver por la revancha— y mejorar la experiencia en partida. Es una **priorización**, no una promoción de estado ni un cambio de dependencias: cada LT conserva su estado y prerequisitos en la tabla canónica de abajo.

| Recorrido | LT | Resultado buscado |
| :--- | :--- | :--- |
| Descubrir y entrar | **LT-126** | Landing noir editorial con un CTA claro y acceso al juego. |
| Descubrir y entrar | **LT-095** | Encontrar mesas por modo, puntaje, estado y anfitrión. |
| Descubrir y entrar | **LT-097** | Matchmaking por nivel con expansión progresiva de búsqueda. |
| Mirar y participar | **LT-103** | Ver espectadores activos y entrar a mirar una mesa en curso. |
| Mirar y participar | **LT-118** | Invitar espectadores a asientos seguros, sin revelar cartas. |
| Mirar y participar | **LT-112** | Evitar salidas accidentales y registrar abandonos durante la mano. |
| Jugar y leer la mesa | **LT-149** | Resolver correctamente la prioridad reglamentaria de Envido sobre Truco. |
| Jugar y leer la mesa | **LT-104** | Completar los cantos de Flor cuando la variante está habilitada. |
| Jugar y leer la mesa | **LT-151** | Dar a los bots memoria limitada del bluff entre manos. |
| Jugar y leer la mesa | **LT-152** | Habilitar coordinación privada por señas entre humano y bot compañero. |
| Jugar y leer la mesa | **LT-153** | Dar ritmo de decisión más humano a los bots de mayor dificultad. |
| Sentir la jugada | **LT-136** | Hacer más táctil el arrastre, lanzamiento y golpe de cartas en R3F. |
| Jugar en cualquier dispositivo | **LT-159** | Añadir gestos táctiles y háptica para acciones clave en móvil. |
| Jugar en cualquier dispositivo | **LT-160** | Mejorar legibilidad de palos y señas con alto contraste. |
| Volver a jugar | **LT-098** | Coordinar la revancha con confirmación de todos y cambio de mano. |

**Límite de producción:** esta cohorte no incluye modelado, diseño ni edición de assets con Blender; sus mejoras visuales se resuelven en UI, CSS o React Three Fiber. Las tareas pueden avanzar según sus dependencias y el flujo normal de revisión, sin que la cohorte las marque automáticamente como `READY`.

## Cierre de LT-126 — 2026-12-15

- Chrome a 390 y 1920 px: cuatro bloques sin desbordamiento horizontal, acceso a `/jugar`, apertura de las tres historias por doble clic y teclado, secretos `ESPADA1`, `truco` y `envido`, cierre con Escape y recuperación del foco. FPS solo con `?debug=1`. El calendario conserva `20261201T030000Z` (fecha ya transcurrida); no se infiere una nueva apertura.
- El tráiler local `apps/web/public/launch/trailer.mp4` se solicita al abrir el diálogo. Reproducción acelerada hasta el final en ambos tamaños, cierre con Escape y recuperación del foco. `ffprobe` confirmó 48 s de video H.264 a 1280×720 y 48 s de audio AAC. No se observaron identificadores privados en las 16 muestras visuales revisadas.
- 294 respuestas HTTP en la prueba de portada y 140 en la del tráiler, sin errores de red, consola ni página. Capturas locales: `2026/12/15/{noir390,noir1920,film390,film1920}`. Revisión independiente sin bloqueantes, 369 pruebas aprobadas y una omitida; typecheck recursivo, build (27/27 páginas) y `git diff --check` aprobados.

## Cierre de LT-136 y avance de LT-159 — 2026-12-15

- **LT-136:** Chrome de escritorio, arrastre y vuelo del 1 de basto con 21 llamadas de dibujo WebGL de ocho partículas. Tras ajustar el encuadre inicial y la altura de la mano, se comprobó la vista 2v2 y se repitieron el arrastre de escritorio y el lanzamiento táctil emulado. El abanico quedó completo y sin tapar la carta jugada en reposo. La revisión confirmó inclinación según velocidad, giro sobre la normal del naipe, golpe y polvo. Observación visual aparte: discontinuidad del antebrazo en escritorio.
- **LT-159:** Chrome con entrada táctil emulada a 390 px: giro desde el borde superior, llamada a `vibrate(20)` solo con la opción activada y lanzamiento rápido de 320 px en 69 ms con 33 llamadas de dibujo de partículas. Falta probar los gestos y la vibración física en un dispositivo compatible.
- Respuestas HTTP sin errores: 222 en la primera tanda, 77 al verificar el encuadre 2v2 y 149 al repetir los lanzamientos. Capturas locales: `2026/12/15/{drag136,drag-fixed,post136,post159,edge159}`. Revisión independiente sin bloqueantes para LT-136. 369 pruebas aprobadas y una omitida; typecheck recursivo, build (27/27 páginas) y `git diff --check` aprobados.

## Cierre de LT-118 y LT-160 — 2026-12-15

- **LT-118:** al elevar la cámara asignada de 0,55 a 1,65, el sombrero del anfitrión dejó de tapar las cartas públicas. Chrome 2v2, móvil (390 px) y escritorio: las tres cartas jugadas se vieron desde cada uno de los tres asientos. Se rechazó el cuarto invitado y el tercero recuperó el mismo encuadre al reconectar. En la prueba previa, la lista pasó de uno a tres espectadores y las teclas A/D/2 no cambiaron la vista. Las pruebas del servidor cubren la privacidad de manos y mazo. 233 respuestas HTTP sin errores tras el ajuste.
- **LT-160:** Chrome 2v2 a 1920 px: comparación de los cuatro palos en modo normal y de alto contraste, desactivado por defecto y persistente al activarlo y recargar. LT-152BIS sustituye el indicador privado por gestos del avatar visibles solo dentro del encuadre, sin avisos de señas para humanos. 287 respuestas HTTP sin errores.
- Sin errores de red, consola ni página. Capturas locales: `2026/12/15/{invited-higher,contrast,contrast3}`. Revisión independiente sin bloqueantes. 367 pruebas aprobadas y una omitida; typecheck recursivo, build (27/27 páginas) y `git diff --check` aprobados.

## Cierre de LT-104 y LT-112 — 2026-12-15

- **LT-104:** Chrome a 390×844 y 1920×1080. Con Flor habilitada, tres oros llevaron el marcador de 1–2 a 4–2. El servidor rechazó un pase redundante del cliente de prueba posterior a la resolución. Las pruebas del motor, no el navegador, cubrieron flores múltiples, Contraflor, achico y al resto.
- **LT-112:** foco inicial en «Seguir jugando», cancelación con Escape, salida confirmada y omisión del diálogo tras desactivar la preferencia y recargar. Las pruebas del servidor verificaron el registro único del abandono activo y la exclusión de desconexiones de transporte.
- **Verificación:** 305 respuestas HTTP en la primera tanda y 148 tras ajustar la posición y el desplazamiento del panel de Flor. En ambos tamaños se verificaron acceso a espectadores, «Sin Flor» y cancelación de salida con foco seguro tras el ajuste. Sin errores HTTP, de red, página ni consola. Capturas locales: `2026/12/15/{leave390,leave1920,flor-fixed390,flor-fixed1920}`.
- Revisión independiente sin bloqueantes. 366 pruebas aprobadas y una omitida; typecheck recursivo, build (27/27 páginas) y `git diff --check` aprobados.

## Cierre de LT-103 — 2026-12-13

**DONE · Espectador público.** En Chrome, desde Mesas Abiertas → Mirar, se verificó una partida 2v2 a 390×844 y 1920×1080. La cámara fija mostró las tres cartas jugadas y la lista de espectadores incluyó a «Vigia». El espectador conserva la bitácora sin montar el menú de jugador: «JUGAR» ya no tapa la etiqueta de vista fija.

- **QA posterior a la corrección:** 74 respuestas, sin errores HTTP, solicitudes fallidas ni errores de consola o página en ese recorrido. Capturas locales no versionadas: `2026/12/13/lt103/after/{390,1920}{,-roster}.png`. Se verificaron tamaños de ventana, no hardware táctil ni asientos invitados de LT-118.
- **Verificación:** revisión independiente sin bloqueantes; `pnpm test` (55 de motor, 129 de servidor y 181 de web aprobadas; 1 omitida en servidor), `pnpm -r run typecheck`, `pnpm build` (27/27) y `git diff --check` aprobados. Tras reiniciar, `/jugar` y el transporte de Socket.IO respondieron HTTP 200.

## Cierre de LT-095, LT-097 y LT-098 — 2026-12-13

Las tres tareas comparten la verificación del conjunto indicada en el cierre de LT-103. Se probaron en Chrome a 390×844 y 1920×1080. En los recorridos detallados no hubo errores de consola, página o HTTP ni solicitudes fallidas. Las capturas se conservan fuera del repositorio bajo `2026/12/13/`.

- **LT-095 · Filtros.** Con tres mesas reales se probaron modo, puntaje, estado y coincidencia parcial del anfitrión, filtros combinados, resultado vacío y limpieza.
- **LT-097 · Partida rápida.** Se cancelaron búsquedas tras 11,74 s y 12,12 s; luego dos jugadores coincidieron en la misma mesa (2/2). La captura conjunta con LT-095 registró 141 respuestas HTTP (`lt095097/`). Por separado, una prueba de `MatchQueue` con reloj real y niveles 1000 y 1150 no encontró pareja a los 9604 ms y sí a los 10 211 ms. Esta última prueba no se realizó en el navegador.
- **LT-098 · Revancha 1v1.** Con 1/2 votos, la partida permaneció en espera. La unanimidad reinició el marcador a 0–0, repartió tres cartas por jugador, alternó la mano, avanzó la generación de 0 a 1 y limpió los votos. 154 respuestas HTTP (`lt098/`).
- **LT-098 · Revancha 2v2.** Con Chrome a 390×844 y tres clientes locales, 2/4 y 3/4 votos mantuvieron `MATCH_END`. El cuarto voto produjo un solo reinicio, conservó equipos y asientos, alternó la mano, avanzó la generación de 0 a 1 y limpió los votos. 87 respuestas HTTP (`lt098/four/`).

**Seguimiento de LT-152BIS:** en la vista de jugador sentado en escritorio, «JUGAR» se superpone a la guía. Investigar también si la cámara queda descentrada tras una revancha. La validación de la votación no certifica el encuadre.

## Punto de entrega histórico — 2026-11-19

Se entrega el trabajo implementado de **LT-149, LT-095, LT-098 y LT-103**; no se inicia otra tarea de la cohorte. La entrega no equivale a completar los 15 LTs ni a dar por aprobada evidencia visual que falta.

**Verificación del conjunto:** revisiones independientes acotadas aprobadas; `pnpm test` pasó con **40 tests de game-core, 66 de servidor y 95 de web**; `pnpm -r run typecheck`, `pnpm build` y `git diff --check` pasaron. Las capturas de navegador se conservan como evidencia de sesión, no como archivos versionados.

| LT | Estado de entrega | Evidencia y pendiente |
| :--- | :--- | :--- |
| **LT-149** | `DONE` | Envido antes de la primera carta propia, restauración de Truco pendiente y puntaje de las tres cartas originales; regresiones y revisión independiente aprobadas. |
| **LT-095** | `IN PROGRESS` | Filtros de mesas por modo, puntaje, estado y anfitrión; descubrimiento público seguro sin cambiar elegibilidad de quick match. Capturas reales de filtros y estados vacíos; falta evidencia completa de errores de red del navegador. |
| **LT-098** | `IN PROGRESS` | Voto unánime, bots listos, generación e idempotencia, contador de preparación y alternancia de mano sin reasignar equipos. Capturas reales del flujo de revancha; falta evidencia completa de errores de red del navegador. |
| **LT-103** | `IN PROGRESS` | Botón Mirar, lista activa de espectadores, limpieza y recuperación tras desconexión real; pruebas de privacidad y rechazo de recuperación de mesa finalizada/eliminada. Capturas reales de escritorio; móvil no verificado y captura de fallos de red no disponible. |

**Límite de QA:** no se afirma cero errores de red sin captura verificable. LT-095/LT-098/LT-103 conservan `IN PROGRESS`; antes de cerrarlos se debe completar la evidencia faltante, incluida la comprobación móvil de LT-103. Los otros 11 LTs seleccionados siguen pendientes. No se realizaron trabajos de Blender.

---

## Milestone 1 — Foundation & Visual Baseline (`DONE`)

### `LT-001` — Monorepo Audit & TypeScript Baseline Sanitization
- **ID**: `LT-001`
- **Title**: Baseline Quality Gate & TypeScript Sanitization
- **Status**: `DONE`
- **Priority**: P0 (Blocker)
- **Owner**: `coordinator`
- **Dependencies**: None
- **Files Involved**:
  - `apps/web/src/components/3d/characters/GLBCharacterLoader.tsx`
  - `apps/web/src/components/ui/PovSwitcher.tsx`
- **Acceptance Criteria**:
  1. Resolve `robotScale` redeclaration in `GLBCharacterLoader.tsx`.
  2. Align `PovSwitcher.tsx` camera presets (`1 | 2 | 3`) with `game-store.ts` and `CameraController.tsx`.
  3. Restore `pnpm -r run typecheck` to 0 errors across all 4 workspace packages.
- **Required Tests**: `pnpm test`, `pnpm -r run typecheck`
- **Completion Evidence**:
  - `pnpm -r run typecheck`: 0 errors (`game-core`, `shared`, `server`, `web`).
  - `pnpm test`: 26/26 tests passing (`game-core`: 23, `server`: 3).

---

### `LT-002` — 3D Active Seat Turn Highlight
- **ID**: `LT-002`
- **Title**: 3D Seat Turn Highlight & Visual Feedback
- **Status**: `DONE`
- **Priority**: P1
- **Owner**: `dev-3d` (verified by `qa`)
- **Dependencies**: `LT-001`
- **Files Involved**:
  - `apps/web/src/components/3d/SeatTurnHighlight.tsx` (new)
  - `apps/web/src/components/3d/AvatarLayer.tsx`
- **Acceptance Criteria**:
  1. Visually highlight the active seat (`currentTurnPlayerId`) on the table rim and floor without modifying `game-core`, `shared`, or `server`.
  2. Add zero new shadow-casting lights; use additive blending and `THREE.MathUtils.damp` smooth fade.
  3. Pass `pnpm -r run typecheck` and `pnpm test`.
- **Required Tests**: `pnpm -r run typecheck`, `pnpm test`
- **Completion Evidence**:
  - Verified by `verifier` in Swarm #5: `pnpm -r run typecheck` passed, `pnpm test` passed (26/26).

---

### `LT-003` — First-Person Camera POV & Screen Sync
- **ID**: `LT-003`
- **Title**: Camera POV Transitions & Screen State Synchronization
- **Status**: `DONE`
- **Priority**: P0 (Blocker)
- **Owner**: `dev-3d` (verified by `qa`)
- **Dependencies**: `LT-001`
- **Files Involved**:
  - `apps/web/src/presentation/CameraController.tsx`
  - `apps/web/src/app/page.tsx`
- **Acceptance Criteria**:
  1. Synchronize `currentScreen` (`LANDING` / `MENU` / `GAME_TABLE`) with real match/lobby phase in `page.tsx`.
  2. Route `CameraController.tsx` to `POV_PRESETS[activePov]` whenever `isAtTable` is true or user switches POV (`1` Jugador, `2` Saloon, `3` Mesa).
  3. Smooth lerp to POV 1 (`[0, 0.38, 0.96]` looking at `[0, -0.04, -0.75]`, FOV `52`) verified in live browser.
- **Required Tests**: `pnpm -r run typecheck`, `pnpm test`, `/browser` inspection on `http://localhost:3000`.
- **Completion Evidence**:
  - Verified by `verifier` in Swarm #10 (`typecheck` + `test` clean) and visually confirmed by `/browser` subagent (`022eec61-1ae7-4b41-ae17-681de4929884`) across POV 1, 2, and 3.

---

### `LT-004` — 3D Seated Avatar Visibility & Scale Calibration
- **ID**: `LT-004`
- **Title**: 3D Seated Avatar Rendering & Frustum/Scale Normalization
- **Status**: `DONE`
- **Priority**: P0 (Blocker)
- **Owner**: `dev-3d` (verified by `qa` + `/browser`)
- **Dependencies**: `LT-003`
- **Files Involved**:
  - `apps/web/src/components/3d/characters/GLBCharacterLoader.tsx`
  - `apps/web/src/components/3d/AvatarLayer.tsx`
  - `apps/web/src/components/3d/characters/HumanoidCharacter.tsx`
- **Acceptance Criteria**:
  1. Confirm `/models/seated_player.glb` returns HTTP 200 and loads without aborted `HEAD` pre-flight blocks.
  2. Disable `frustumCulled` on skinned meshes so tiny unskinned FBX bounds do not cull visible characters.
  3. Calibrate seated scale (`0.74`) and remove `useFrame(..., 1)` render priority clash so the seated avatar is clearly framed across the table on the saloon chair.
  4. Pass `pnpm test`, `pnpm -r run typecheck`, `pnpm build`, and live `/browser` screenshot confirmation.
- **Required Tests**: `pnpm test`, `pnpm -r run typecheck`, `pnpm build`, `/browser` screenshot & console check.
- **Completion Evidence**:
  - `curl.exe -I http://localhost:3000/models/seated_player.glb` -> `200 OK` (7,409,764 bytes).
  - Verified by `verifier` in Swarm #15 (`typecheck`, 26/26 `test`, production `pnpm build` passed).
  - `/browser` subagent (`022eec61-1ae7-4b41-ae17-681de4929884`) captured `final_step_22.png` and `step_14_shot_1.png`: seated avatar visibly rendered on chair across the table with 0 console/network errors.

---

## Milestone 2 — Tabletop Ergonomics & Visual Fixes (`DONE`)

### `LT-005` — Unobstructed POV 1 Hand Framing & Opponent Held Cards
- **ID**: `LT-005`
- **Title**: Fix Bottom HUD Card Overlap & Align Opponent Held Cards
- **Status**: `DONE`
- **Priority**: P1
- **Owner**: `dev-3d` -> `qa` -> `reviewer`
- **Dependencies**: `LT-003`, `LT-004`
- **Files Involved**:
  - `apps/web/src/components/3d/LocalPlayerHand.tsx`
  - `apps/web/src/components/3d/Card3D.tsx`
  - `apps/web/src/components/3d/characters/GLBCharacterLoader.tsx`
  - `apps/web/src/components/3d/characters/HumanoidCharacter.tsx`
  - `apps/web/src/components/ui/ActionPanel.tsx`
- **Acceptance Criteria**:
  1. In POV 1 ("Ojo de Jugador"), all 3 local player cards are fully visible and clickable above the bottom `ActionPanel` buttons without occlusion at 1280x720 and 1920x1080.
  2. Seated opponents visibly display their `cardCount` card backs positioned naturally in front of their seated arms/chest (or attached cleanly without clipping the torso).
  3. Playing a card still updates remaining card counts and triggers drag/click smoothly.
- **Required Tests**: `pnpm test`, `pnpm -r run typecheck`, `pnpm build`, `/browser` screenshot check in POV 1 & POV 3.
- **Completion Evidence**:
  - `pnpm test`: 26/26 passed (`packages/game-core`: 4 files / 23 tests; `apps/server`: 2 files / 3 tests).
  - `pnpm -r run typecheck`: 0 errors across `game-core`, `shared`, `server`, `web`.
  - `pnpm build`: passed (`apps/server` `tsc` + `apps/web` `next build`, `/` 264 kB, `/_not-found` 872 B).
  - Independent `reviewer` (`30bc816e-a7d9-4c8b-b3d9-e66693547a90`): Cycle 1 fixes audited and returned Verdict `APPROVED` (imperative `useFrame` drag tracking, procedural fallback card height, non-colliding `ActionPanel` `[T]/[E]/[M]/[N]` hotkeys, zero `any`, zero per-frame allocations, zero changes outside `apps/web`).
  - `/browser` subagent (`cc9740fa-300d-45d8-aee1-0ca9b8496c58`): host-verified visit to `http://localhost:3000` (0 blocked origins, 0 console/network errors), verified POV 1 (720p & 1080p), POV 2, POV 3, and interactive card play; host-verified screenshot `final_step_52.png`.

---

### `LT-006` — Eliminate Spawn T-Pose Flash & Fix Envido Chat Log Bug
- **ID**: `LT-006`
- **Title**: Fix Avatar Initial Pose Blend & `socket-client.ts` Envido Log Undefined
- **Status**: `DONE`
- **Priority**: P1
- **Owner**: `dev-3d` -> `qa` -> `reviewer`
- **Dependencies**: `LT-004` (`DONE` — verified)
- **Files Involved**:
  - `apps/web/src/components/3d/characters/GLBCharacterLoader.tsx`
  - `apps/web/src/network/socket-client.ts`
  - `packages/shared/src/socket-events.ts` & `packages/game-core/src/game-event.ts` (read-only contract verification)
- **Acceptance Criteria**:
  1. When entering a match from the lobby, seated avatars mount directly into their idle sitting pose (no visible 1-frame standing T-pose flash in front of camera).
  2. Calling Envido/Real Envido/Falta Envido logs the exact Spanish call name in `ChatSidebar` instead of `"canto undefined"`.
  3. Zero modifications to `packages/game-core` or `packages/shared` contracts.
- **Required Tests**: `pnpm test`, `pnpm -r run typecheck`, `pnpm build`, `/browser` 1v1 bot match calling Envido + chat drawer inspection.
- **Completion Evidence**:
  - `pnpm test`: 26/26 passed (`packages/game-core`: 4 files / 23 tests; `apps/server`: 2 files / 3 tests).
  - `pnpm -r run typecheck`: 0 errors across `game-core`, `shared`, `server`, `web`.
  - `pnpm build`: passed (`apps/server` `tsc` + `apps/web` `next build`, `/` 265 kB, `/_not-found` 872 B).
  - Independent `reviewer` (`30bc816e-a7d9-4c8b-b3d9-e66693547a90`): Cycle 1 re-audit returned Verdict `APPROVED` (frame-0 seated bone rotation in `useMemo` + `useLayoutEffect` with `mixer.update(0)` and `!hasEmbeddedSitting` leg preservation; full `GameDomainEvent` Spanish formatting for `ENVIDO_CALLED`/`TRUCO_CALLED`/`TRUCO_ACCEPTED`/`TRICK_COMPLETED`; `emitGameCommand` timeout/disconnect/fallback lock cleanup; strict `RoomSessionResponse`/`SignalResponse` types; zero changes outside `apps/web`).
  - `/browser` subagent (`ffa6e387-cd19-4609-8706-198283a807b6`): host-verified visit to `http://localhost:3000` (0 blocked origins, 0 console errors, 0 failed network requests); confirmed immediate seated spawn with zero T-pose flash and real Envido/Truco flow logging `[ENVIDO] Gauchito cantó Envido.`, `[ENVIDO] Freezer dijo ¡Quiero!`, `[ENVIDO] Gauchito ganó el envido (+2 pts).`, `[TRUCO] Gauchito cantó Truco.` with zero `"undefined"`; host-verified screenshot `final_step_51.png`.

---

## Milestone 3 — Multiplayer Security & Contract Hardening (`READY`)

### `LT-007` — 2v2 Private Signal (`Señas`) Privacy Integration Tests
- **ID**: `LT-007`
- **Title**: Automated Socket.io Privacy Tests for 2v2 Teammate Signals
- **Status**: `READY` *(Next eligible task selected & brief prepared; paused awaiting user sign-off on `LT-006`)*
- **Priority**: P1
- **Owner**: `dev-backend` -> `qa` -> `reviewer`
- **Dependencies**: `LT-001` (`DONE` — verified)
- **Files Involved**:
  - `apps/server/test/signal-privacy.test.ts` (new)
  - `apps/server/src/network/socket-gateway.ts` (read/verify; fix only if leak found)
  - `apps/server/src/domain/game-room.ts` (read/verify; fix only if leak found)
- **Acceptance Criteria**:
  1. Connect 4 real Socket.io clients in a 2v2 room (`team_a`: P1 + P3, `team_b`: P2 + P4).
  2. When P1 sends a valid `seña` (`WINK`, `EYEBROWS`, etc.), ONLY P3 receives the `teammate_signal` event; P2 and P4 MUST NOT receive it.
  3. Verify cooldown anti-spam rejection and invalid payload Zod rejection return explicit error ACKs.
  4. Verify `buildPlayerView` never leaks opponent hand cards in 2v2 payloads.
- **Required Tests**: `pnpm test`, `pnpm -r run typecheck`
- **Completion Evidence**: Pending execution.

---

### `LT-008` — Reconnection & `actionId` Idempotency Integration Matrix
- **ID**: `LT-008`
- **Title**: Socket Reconnection (`sessionToken`) & Duplicate Command Idempotency Tests
- **Status**: `READY`
- **Priority**: P1
- **Owner**: `dev-backend` -> `qa` -> `reviewer`
- **Dependencies**: `LT-001`
- **Files Involved**:
  - `apps/server/test/reconnect-idempotency.test.ts` (new)
  - `apps/server/src/domain/GameRoom.ts` (read/verify)
  - `apps/server/src/network/SocketGateway.ts` (read/verify)
- **Acceptance Criteria**:
  1. Disconnecting a client mid-hand and reconnecting with `sessionToken` restores exact seat, hand cards, team, and `availableActions` without resetting the round.
  2. Sending duplicate commands with the same `actionId` executes the state mutation at most once and returns deterministic idempotent ACK behavior.
  3. Out-of-turn commands from a non-active socket are rejected with explicit error ACK without mutating game state.
- **Required Tests**: `pnpm test`, `pnpm -r run typecheck`
- **Completion Evidence**: Pending execution.

---

## Milestone 4 — Atmosphere, Lighting & Audio Verification (`BACKLOG`)

### `LT-009` — Bar Zones A/B/C & Dynamic Lighting Mood Verification
- **ID**: `LT-009`
- **Title**: Audit & Polish Dynamic Lighting Directors, Postprocessing & Saloon Zones
- **Status**: `BACKLOG`
- **Priority**: P2
- **Owner**: `scout` -> `dev-3d` -> `qa` -> `reviewer`
- **Dependencies**: `LT-005`, `LT-006`
- **Files Involved**:
  - `apps/web/src/presentation/LightingController.tsx`
  - `apps/web/src/components/3d/PostProcessingLayer.tsx`
  - `apps/web/src/components/3d/TavernEnvironment.tsx`
  - `apps/web/src/components/3d/environment/SaloonEnvironment.tsx`
- **Acceptance Criteria**:
  1. Verify lighting mood transitions across Normal, Envido, Truco, Retruco, Vale Cuatro, and Punishment states in live gameplay.
  2. Confirm single shadow-casting light discipline is maintained and Settings toggles (`Bloom`, `Vignette`, `High Quality`) function cleanly without runtime errors.
  3. Verify stable frame pacing and zero memory/listener leaks across scene re-renders.
- **Required Tests**: `pnpm -r run typecheck`, `pnpm build`, `/browser` screenshots across Truco/Envido escalation states.
- **Completion Evidence**: Pending execution.

---

### `LT-010` — Audio Architecture & Contextual Stingers QA
- **ID**: `LT-010`
- **Title**: Verify AudioManager Buses, Asset Paths & Listener Cleanup
- **Status**: `BACKLOG`
- **Priority**: P2
- **Owner**: `dev-3d` -> `qa` -> `reviewer`
- **Dependencies**: `LT-006`
- **Files Involved**:
  - `apps/web/src/presentation/AudioManager.ts`
  - `apps/web/src/components/ui/SettingsModal.tsx`
  - `apps/web/public/audio/`, `apps/web/public/sounds/`
- **Acceptance Criteria**:
  1. Confirm all referenced audio paths in `AudioManager.ts` exist and return HTTP 200 (zero 404 audio requests).
  2. Verify volume sliders in `SettingsModal.tsx` persist to `localStorage` and scale output correctly across buses.
  3. Confirm clean teardown of audio nodes and event listeners on unmount.
- **Required Tests**: `pnpm -r run typecheck`, `pnpm build`, `/browser` network & console audit during gameplay actions.
- **Completion Evidence**: Pending execution.

---

## Milestone 5 — Full Playable Release & E2E QA (`BACKLOG`)

### `LT-011` — Russian Roulette Climax & Match Outcome Loop Verification
- **ID**: `LT-011`
- **Title**: End-to-End Russian Roulette Framing & Rematch Flow Verification
- **Status**: `BACKLOG`
- **Priority**: P2
- **Owner**: `dev-3d` -> `qa` -> `reviewer`
- **Dependencies**: `LT-007`, `LT-008`, `LT-009`
- **Files Involved**:
  - `apps/web/src/components/3d/RussianRoulettePunishment.tsx`
  - `apps/web/src/components/ui/RussianRouletteOverlay.tsx`
  - `apps/web/src/components/ui/RoundOutcomeBanner.tsx`
  - `apps/web/src/presentation/CameraController.tsx`
- **Acceptance Criteria**:
  1. Trigger `PUNISHMENT` camera director framing cleanly onto the table revolver during Russian Roulette phase.
  2. Verify `RoundOutcomeBanner` displays match victory/defeat breakdown and cleanly supports Rematch / Return to Lobby without stale state.
- **Required Tests**: `pnpm test`, `pnpm -r run typecheck`, `pnpm build`, `/browser` match completion playthrough.
- **Completion Evidence**: Pending execution.

---

### `LT-012` — Release Readiness, Git Cleanup & Dual-Client E2E Sign-off
- **ID**: `LT-012`
- **Title**: Final Dual-Client 2v2/1v1 E2E QA & Repository Hygiene Check
- **Status**: `BACKLOG`
- **Priority**: P1
- **Owner**: `coordinator` + `qa` + `reviewer`
- **Dependencies**: `LT-009`, `LT-010`, `LT-011`
- **Files Involved**: Full monorepo (`packages/*`, `apps/*`, `docs/*`)
- **Acceptance Criteria**:
  1. Full 7-point release checklist passes: 0 TS errors, 100% Vitest suites green, clean `pnpm build`, dual-tab browser multiplayer session completed, screenshots archived, 0 console/network errors, `reviewer` final audit clean.
  2. Working tree sanitized (temporary debug scripts/artifacts separated or excluded) and ready for user-approved commit/merge.
- **Required Tests**: `pnpm test`, `pnpm -r run typecheck`, `pnpm build`, dual-client `/browser` E2E walkthrough.
- **Completion Evidence**: Pending execution.


---

## Milestone 6 — Art Direction, Concept Art & Technical Foundation (`READY — HUMAN GATE`)

### `LT-013` — Art Direction Bible, Color Script & El Zorro Orthographic Turnaround Sheet & 3D Base Prototype
- **ID**: `LT-013`
- **Title**: Author Formal Art Direction Guide, Lighting Color Script, El Zorro Turnaround Sheets & 3D In-Game Prototype
- **Status**: `IN REVIEW` (Human Gate Pending)
- **Priority**: P0 (Blocker for M7)
- **Owner**: `art-director` + `dev-3d` -> `coordinator`
- **Objective**: Lock the visual look, lighting color script, PBR roughness/metallic standards, produce approved turnaround and Truco señas sheets for **El Zorro** (*Don Renzo Aguilera*), build editable `.blend` source and runtime `.glb` base prototype, and verify in-game seating at table via live browser evidence.
- **Dependencies**: `LT-006` (`DONE`)
- **Files Delivered**:
  - `docs/ART_DIRECTION.md` (complete Bible with calibrated Truco señas and lighting key)
  - `apps/web/public/concepts/el_zorro_production_sheet.jpg` (3-view turnaround + insets + swatches)
  - `apps/web/public/concepts/el_zorro_expressions.jpg` (6 master Truco señas with antique plaques)
  - `apps/web/public/concepts/el_zorro_seated_table.jpg` (Cinematic in-game POV illustration)
  - `apps/web/public/concepts/pulperia_color_script.jpg` (Atmospheric lighting & palette script)
  - `assets-src/blender/build_zorro_prototype.py` (Headless Python script for reproducible geometry)
  - `assets-src/blender/el_zorro_prototype.blend` (163 KB editable Blender 5.2 master scene)
  - `apps/web/public/models/el_zorro_prototype.glb` (515 KB runtime GLB with shape keys and sitting animation)
  - `apps/web/public/concepts/el_zorro_pov1_live.png` (Live browser POV 1 "Ojo de Jugador" screenshot)
  - `apps/web/public/concepts/el_zorro_pov3_live.png` (Live browser POV 3 "Mesa" tactical screenshot)
- **Acceptance Criteria**:
  1. Complete `docs/ART_DIRECTION.md` auditing server señas contracts and clarifying lighting/materials. (PASSED)
  2. Production sheet with Front, Side, Rear views and detailed insets for paws, snout/eyes, and tail clearance. (PASSED)
  3. Working 3D prototype rendered seated at table with fox ears, snout, amber eyes, and compadrito attire. (PASSED)
  4. Non-obstructive card framing and zero console/network errors. (PASSED)
  5. Human Art Direction sign-off required before advancing to full high-poly sculpt / retopology (`LT-017`). (PENDING)
- **Required Evidence**: Inspected concept sheets, Blender exports, and live browser screenshots (`el_zorro_pov1_live.png`, `el_zorro_pov3_live.png`).

---

### `LT-014` — Turnaround Reference Sheets for El Carpincho, El Yaguareté & La Lechuza
- **ID**: `LT-014`
- **Title**: Produce Orthographic Front/Side/Back Reference Sheets for Remaining 3 Characters
- **Status**: `BACKLOG`
- **Priority**: P1
- **Owner**: `art-director` -> `coordinator`
- **Objective**: Generate matching orthographic turnaround sheets and facial expression sheets for **El Carpincho**, **El Yaguareté**, and **La Lechuza**, maintaining unified stylized caricature proportions against El Zorro.
- **Dependencies**: `LT-013`
- **Files Involved**:
  - `apps/web/public/concepts/el_carpincho_turnaround.png` (new)
  - `apps/web/public/concepts/el_yaguarete_turnaround.png` (new)
  - `apps/web/public/concepts/la_lechuza_turnaround.png` (new)
- **Acceptance Criteria**:
  1. All 3 sheets show Front, Left Profile, Back views, color HEX callouts, and garment chair-clearance notes (poncho fold, leather coat split, lace *mantilla* wing silhouette).
  2. Unified head-to-body ratio and eye/brow readability calibrated against El Zorro (`LT-013`).
- **Required Evidence**: Inspected concept sheets saved to `apps/web/public/concepts/` and human Art Direction sign-off.
- **Estimation**: 1 day
- **Risks**: Garment drape clipping through saloon chairs -> mitigated by marking chair backrest clearance zones on side views.

---

### `LT-015` — Pulpería Noir UI/UX Design System Tokens, Typography & Stitch Prototypes
- **ID**: `LT-015`
- **Title**: Build Exclusive "Pulpería Noir" Design System Tokens, Google Fonts & Stitch UI Prototypes (Powered by `@ui-sdk/core`)
- **Status**: `IN_PROGRESS`
- **Priority**: P1
- **Owner**: `ui-ux-designer` + `art-director` -> `reviewer`
- **Objective**: Establish the visual UI/UX design system replacing generic `slate-950` overlays with wood, leather, brass, parchment, and green baize tokens, typography (`Cinzel`, `Plus Jakarta Sans`, `JetBrains Mono`), and high-fidelity screen prototypes via StitchMCP. Standardize interactive HUD behaviors on `@ui-sdk/core` for accessibility, roving focus, checked attributes, and typeahead navigation without React 19 version lock.
- **Dependencies**: `LT-013`
- **Technical Architecture Decision**:
  - `@ui-sdk/core` (0 dependencies, framework-agnostic) is formally approved as the technical engine for HUD and modal interactions.
  - `@ui-sdk/react` is deferred because it requires React 19+, which conflicts with `@react-three/postprocessing` v2 and R3F v8 in our React 18.3.1 / Next.js 14 stack.
  - Implemented headless roving focus engine (`roving-focus-engine.ts`) with `createTypeahead()`, `isTypeaheadKey()`, and `checkedAttrs()`.
- **Files Involved**:
  - `docs/DESIGN_SYSTEM.md` (new)
  - `apps/web/package.json` (`@ui-sdk/core` installed)
  - `apps/web/src/components/ui/pulperia/roving-focus-engine.ts` (new)
  - `apps/web/src/components/ui/pulperia/usePulperiaRovingFocus.ts` (new)
  - `apps/web/src/components/ui/pulperia/PulperiaCharacterSelector.tsx` (new)
  - `apps/web/src/app/experiments/character-selector/page.tsx` (new)
  - `apps/web/tailwind.config.js`
  - `apps/web/src/app/layout.tsx`
  - `apps/web/src/app/globals.css`
- **Acceptance Criteria**:
  1. Load `Cinzel`, `Plus Jakarta Sans`, and `JetBrains Mono` cleanly via `next/font/google` with zero layout shift.
  2. Configure `pulperia.*` color tokens, etched brass borders, button state tokens, WCAG AA contrast (`>= 4.5:1`), and typographic scale in Tailwind + `docs/DESIGN_SYSTEM.md`.
  3. Interactive UI elements implement `@ui-sdk/core` keyboard roving focus, WAI-ARIA radio group semantics, and typeahead search.
  4. Unit test suite passes for focus management, arrow cycling, Escape handling, and selection.
  5. Generate StitchMCP interactive design references for Entry, Character Select, Table Lobby, Match HUD, and Match Outcome overlays.
- **Required Evidence**: `pnpm -r run typecheck`, `pnpm test` (all tests passing), `pnpm build`, Stitch screen exports, browser visual QA screenshots, and `reviewer` diff audit.
- **Completion Progress**:
  - Research & stack audit complete: `@ui-sdk/core@0.1.0-beta.3` installed.
  - Headless roving focus engine & React hook created with 8 unit tests in `vitest`.
  - Prototype character selector verified live in browser with gold focus ring, audio cues, and 3D preview.
- **Estimation**: 1 day
- **Risks**: Decorative typography reducing small-label legibility on 720p screens -> mitigated by restricting `Cinzel` to headers/banners and using `Plus Jakarta Sans` for HUD actions.

---

### `LT-016` — 3D Pipeline Validation, Asset Manifest & Placeholder Purge Plan
- **ID**: `LT-016`
- **Title**: Validate Blender MCP + `gltf-transform` Pipeline & Initialize `docs/ASSET_MANIFEST.md`
- **Status**: `BACKLOG`
- **Priority**: P1
- **Owner**: `character-artist` + `technical-animator` -> `reviewer`
- **Objective**: Verify end-to-end Blender MCP (`bpy`, viewport `look`, GLB export), `gltf-transform` compression (Meshopt + WebP), unified humanoid armature template (`Hips..Hand.L/R`, eye/jaw bones, 15 standard facial shape keys), and create `docs/ASSET_MANIFEST.md` logging provenance and licenses.
- **Dependencies**: `LT-013`
- **Files Involved**:
  - `docs/ASSET_MANIFEST.md` (new)
  - `assets-src/blender/rig_template_pulperia.blend` (new)
- **Acceptance Criteria**:
  1. Standardized Blender rig template created with `Hand.L` card-fan socket, seated pelvis alignment, and all 15 facial blendshape names tested in R3F (`SkeletonUtils` + `morphTargetInfluences`).
  2. Working optimization script verified compressing a test GLB cleanly under budget without broken normals or skin weights.
  3. `docs/ASSET_MANIFEST.md` documents every current asset on disk (marking pop-culture GLBs for deprecation in M8) and defines license audit schema.
- **Required Evidence**: Blender MCP viewport check (`look`), test GLB inspection output, and `docs/ASSET_MANIFEST.md` review.
- **Estimation**: 0.5–1 day
- **Risks**: Blender MCP or `gltf-transform` missing local CLI package -> mitigated by checking tooling availability before `LT-017` starts and documenting exact CLI step.

---

## Milestone 7 — First Production Character ("El Zorro") & Visual Vertical Slice (`BACKLOG`)

### `LT-017` — El Zorro 3D Modeling, Retopology, UV & PBR Texturing in Blender
- **ID**: `LT-017`
- **Title**: Produce Original Production 3D Model & Baked PBR Atlases for El Zorro
- **Status**: `BACKLOG`
- **Priority**: P0 (Vertical Slice Blocker)
- **Owner**: `character-artist` -> `art-director` + `qa`
- **Objective**: Create **El Zorro** (*Don Renzo Aguilera*) from the approved turnaround (`LT-013`), preserving `.blend` source and exporting optimized `.glb` (`<= 18,000` tris, `<= 4.0 MB`) with baked `BaseColor`, `Normal`, and `ORM` (`2048x2048`) PBR maps.
- **Dependencies**: `LT-013`, `LT-016`
- **Files Involved**:
  - `assets-src/blender/el_zorro.blend` (new)
  - `apps/web/public/models/el_zorro.glb` (new)
  - `docs/ASSET_MANIFEST.md`
- **Acceptance Criteria**:
  1. Clean quad-based retopology around eyes, muzzle, brows, elbows, and fingers; verified `<= 18,000` triangles total.
  2. Non-overlapping UV unwrap and calibrated PBR maps matching `LT-013` HEX palette (`#9A3412` fur, `#991B1B` silk *lengue*, `#D97706` brass watch).
  3. Seated proportions align cleanly with the saloon table rim and chair without intersecting table geometry.
- **Required Evidence**: Blender MCP `look` renders (Front/Side/Perspective), `gltf-transform` stat output (`<= 4 MB`), and `art-director` approval.
- **Estimation**: 1.5–2 days
- **Risks**: Raw AI blockout topology producing pinching during facial deformation -> mitigated by mandatory quad retopology around facial loops in Blender before baking.

---

### `LT-018` — El Zorro Humanoid Rig, Facial Señas Blendshapes & Seated Animation Suite
- **ID**: `LT-018`
- **Title**: Rig El Zorro, Author Facial Señas Blendshapes & Wire 3-Layer Event Animation System
- **Status**: `BACKLOG`
- **Priority**: P0 (Vertical Slice Blocker)
- **Owner**: `technical-animator` -> `qa` + `reviewer`
- **Objective**: Bind `el_zorro.blend` to the unified humanoid rig (`LT-016`), author all 15 facial blendshapes (blinks, visemes, `smirk`, *señas*) and seated NLA clips (`Idle_Seated_Breathing`, `Play_Card_RightHand`, `Call_Truco_TableSlam`, `Call_Envido_Gesture`, `React_Challenge_Lean`, `Win_Celebrate`, `Lose_Slump`), attach card fan to `Hand.L`, and wire `CharacterAnimationController.ts` + `GLBCharacterLoader.tsx` to `presentationBus`.
- **Dependencies**: `LT-017`
- **Files Involved**:
  - `assets-src/blender/el_zorro.blend`
  - `apps/web/public/models/el_zorro.glb`
  - `apps/web/src/components/3d/characters/GLBCharacterLoader.tsx`
  - `apps/web/src/components/3d/characters/CharacterAnimationController.ts`
- **Acceptance Criteria**:
  1. Mounts directly into `Idle_Seated_Breathing` on frame 0 with zero T-pose flash and left hand gripping `Card3D` fan cleanly.
  2. `Play_Card_RightHand` and `Call_Truco_TableSlam` fire smoothly via `presentationBus` without floating cards or arm/torso intersection.
  3. All *señas* (`wink_L`, `brow_raise_both`, `mouth_pout`, `mouth_side_L`, `nose_scrunch`) visibly deform the GLB face via `morphTargetInfluences`; zero allocations inside `useFrame`.
- **Required Evidence**: `pnpm -r run typecheck`, `pnpm build`, `/browser` screenshots capturing idle, card play, Truco slam, and *seña* blendshapes, plus `reviewer` audit.
- **Estimation**: 1.5–2 days
- **Risks**: Meshopt compression stripping morph targets if misconfigured -> mitigated by verifying `morphTargetDictionary` presence in `useGLTF` load test.

---

### `LT-019` — El Zorro Rioplatense Voice Bank, RMS Lip-Sync & Spatial Audio Prototype
- **ID**: `LT-019`
- **Title**: Produce El Zorro Voice Clips (`-16 LUFS`), Stereo Seat Panning & Jaw Lip-Sync
- **Status**: `BACKLOG`
- **Priority**: P1
- **Owner**: `audio-director` + `dev-3d` -> `qa`
- **Objective**: Create offline normalized Rioplatense voice clips for El Zorro (Truco, Envido, Quiero, No quiero, Victoria, Derrota, greeting), route through `AudioManager.ts` `VOICE` bus + seat `StereoPannerNode`, disable intrusive idle meme autoplay, and expose real-time RMS amplitude to drive `mouth_open`/`viseme_O` lip-sync on `el_zorro.glb`.
- **Dependencies**: `LT-018`
- **Files Involved**:
  - `apps/web/public/audio/voices/el_zorro/*.ogg` (new)
  - `apps/web/src/presentation/AudioManager.ts`
  - `apps/web/src/components/3d/characters/GLBCharacterLoader.tsx`
  - `docs/ASSET_MANIFEST.md`
- **Acceptance Criteria**:
  1. Clicking *Truco*, *Envido*, *Quiero*, or *No quiero* triggers spatialized Rioplatense El Zorro audio routed through `MASTER`/`VOICE` Web Audio buses (`SettingsModal` controls volume).
  2. Real-time jaw/mouth morph syncs cleanly with speech envelope and closes cleanly when audio stops.
  3. Zero 404 audio requests, zero meme scheduler firing in lobby/menus, and documented voice origin in `docs/ASSET_MANIFEST.md`.
- **Required Evidence**: `pnpm -r run typecheck`, `pnpm build`, `/browser` network audit (`0` 404s) + console check during live match calls.
- **Estimation**: 1 day
- **Risks**: Browser `AudioContext` autoplay policy muting early voice lines -> mitigated by clean resume on first user interaction before entering Act B/Match.

---

### `LT-020` — Saloon Sector Lighting Overhaul (Single-Shadow Chiaroscuro, IBL & Props Fix)
- **ID**: `LT-020`
- **Title**: Enforce Single-Shadow Chiaroscuro Lighting, Add IBL Environment & Fix Props/Roulette Placement
- **Status**: `BACKLOG`
- **Priority**: P0 (Vertical Slice Blocker)
- **Owner**: `dev-3d` + `art-director` -> `qa` + `reviewer`
- **Objective**: Refactor `SaloonEnvironment.tsx`, `LightingController.tsx`, `PostProcessingLayer.tsx`, `TableProps.tsx`, and `RussianRoulettePunishment.tsx` so the hero table sector achieves final *"Pulpería Nocturna"* quality inside performance budgets.
- **Dependencies**: `LT-006`, `LT-013`
- **Files Involved**:
  - `apps/web/src/components/3d/environment/SaloonEnvironment.tsx`
  - `apps/web/src/presentation/LightingController.tsx`
  - `apps/web/src/components/3d/PostProcessingLayer.tsx`
  - `apps/web/src/components/3d/TableProps.tsx`
  - `apps/web/src/components/3d/RussianRoulettePunishment.tsx`
- **Acceptance Criteria**:
  1. **Strictly 1 shadow-casting light** active in scene (remove `castShadow` from `SaloonEnvironment.tsx:48` pointLight; remove duplicate static `<ambientLight>` wash so chiaroscuro ambient drops `<= 0.35`).
  2. Disable `castShadow` on static outer saloon walls/floors; add lightweight warm bar `<Environment />` IBL so brass/wood/eyes catch specular highlights; enable subtle `N8AO` / `Bloom` / `ACES_FILMIC` tiers.
  3. Fix `TableProps.tsx` local scale-position bug keeping glasses/ashtrays off the play felt, render revolvers dynamically per active seat count, and raise `RussianRoulettePunishment.tsx` revolver onto tabletop (`Y = 0.02`) aligned with `AudioManager` stages.
- **Required Evidence**: `pnpm -r run typecheck`, `pnpm build`, `reviewer` audit, and `/browser` before/after screenshots showing shadow crispness & table prop framing.
- **Estimation**: 1.5 days
- **Risks**: Removing second shadow light darkening corner seats excessively -> mitigated by calibrated warm/cool non-shadow fill lights and IBL intensity tuning.

---

### `LT-021` — Visual Vertical Slice Integration & Gate Sign-Off (El Zorro + Bar + Diegetic HUD)
- **ID**: `LT-021`
- **Title**: Assemble & Sign Off Visual Vertical Slice with El Zorro, Chiaroscuro Table & Representative Pulpería Noir HUD
- **Status**: `BACKLOG`
- **Priority**: P0 (M8 Gate)
- **Owner**: `dev-3d` + `ui-ux-designer` -> `qa` + `art-director` + `reviewer`
- **Objective**: Integrate **El Zorro** (`LT-018`/`LT-019`), the overhauled hero lighting sector (`LT-020`), and a representative slice of the *"Pulpería Noir"* HUD (`LT-015`: loaded fonts, leather/brass `ActionPanel`, parchment `ScoreBoard` fixing `team_a`/`team_b`, carved-wood Truco banner replacing neon `Impact` box) and secure human Art Direction sign-off.
- **Dependencies**: `LT-015`, `LT-018`, `LT-019`, `LT-020`
- **Files Involved**:
  - `apps/web/src/config/character-registry.ts`
  - `apps/web/src/components/3d/GameEffectsDirector.tsx`
  - `apps/web/src/components/ui/ScoreBoard.tsx`
  - `apps/web/src/components/ui/ActionPanel.tsx`
- **Acceptance Criteria**:
  1. Vertical Slice renders El Zorro seated across the table holding cards (`Idle_Seated_Breathing`), playing a card, reacting to Truco, speaking with lip-sync, lit by final chiaroscuro lighting, behind the cohesive wood/brass/parchment HUD.
  2. Meets all Section 13 budgets for 1 hero scene (`1` shadow light, `0` per-frame allocs, `0` console/HTTP errors, legible POV 1 cards at `1280x720` & `1920x1080`).
  3. Approved explicitly by both `art-director` and user before starting `M8`.
- **Required Evidence**: `pnpm test`, `pnpm -r run typecheck`, `pnpm build`, `/browser` screenshots across POV 1–3 + Truco call banner, `reviewer` `APPROVED`, and human gate sign-off.
- **Estimation**: 1 day
- **Risks**: Visual disharmony between new El Zorro character fidelity and unoptimized table cards -> mitigated by verifying material roughness alignment inside the unified lighting pass.

---

## Milestone 8 — Full Four-Character Production Roster (`BACKLOG`)

### `LT-022` — El Carpincho — 3D Model, PBR, Facial Rig, Seated Animations & Voice Bank
- **ID**: `LT-022`
- **Title**: Complete Production Asset, Rig, Facial Señas & Voice Bank for El Carpincho
- **Status**: `BACKLOG`
- **Priority**: P1
- **Owner**: `character-artist` + `technical-animator` + `audio-director` -> `art-director` + `qa`
- **Objective**: Produce **El Carpincho** (*Bautista Sosa*) following `LT-014` turnaround and the proven M7 pipeline: `.blend` source, compressed `.glb` (`<= 18k` tris, `<= 4 MB`), poncho fold weights with zero arm clipping, 15 facial blendshapes, seated NLA variations, and normalized *litoraleño* voice bank.
- **Dependencies**: `LT-014`, `LT-021`
- **Files Involved**:
  - `assets-src/blender/el_carpincho.blend` (new)
  - `apps/web/public/models/el_carpincho.glb` (new)
  - `apps/web/public/audio/voices/el_carpincho/*.ogg` (new)
  - `docs/ASSET_MANIFEST.md`
- **Acceptance Criteria**:
  1. Stocky broad silhouette cleanly seated on stool without poncho intersecting table rim or held `Card3D` fan.
  2. All facial *señas* (`wink_L`, `mouth_pout`, `nose_scrunch`) and lip-sync visemes respond accurately to `presentationBus` & voice RMS envelope.
- **Required Evidence**: `gltf-transform inspect`, `pnpm -r run typecheck`, `pnpm build`, `/browser` visual QA screenshot, `art-director` sign-off.
- **Estimation**: 2–3 days
- **Risks**: Shoulder poncho intersecting left forearm while holding cards -> mitigated by baking dedicated corrective bone/fold clearance on `Poncho.L`.

---

### `LT-023` — El Yaguareté — 3D Model, PBR, Facial Rig, Seated Animations & Voice Bank
- **ID**: `LT-023`
- **Title**: Complete Production Asset, Rig, Facial Señas & Voice Bank for El Yaguareté
- **Status**: `BACKLOG`
- **Priority**: P1
- **Owner**: `character-artist` + `technical-animator` + `audio-director` -> `art-director` + `qa`
- **Objective**: Produce **El Yaguareté** (*Lucio Quiroga*) following `LT-014` turnaround: `.blend` source, compressed `.glb` (`<= 18k` tris, `<= 4 MB`), oiled leather coat collar clearance, gold signet detail, predatory table-slam clips, 15 facial blendshapes, and bass Rioplatense voice bank.
- **Dependencies**: `LT-014`, `LT-021`
- **Files Involved**:
  - `assets-src/blender/el_yaguarete.blend` (new)
  - `apps/web/public/models/el_yaguarete.glb` (new)
  - `apps/web/public/audio/voices/el_yaguarete/*.ogg` (new)
  - `docs/ASSET_MANIFEST.md`
- **Acceptance Criteria**:
  1. Broadcoat & heavy shoulders cleanly framed across table without blocking center play zone or card legs.
  2. Snarl/Truco-slam animation + jaw lip-sync + amber eye rim catchlights verified in live chiaroscuro lighting.
- **Required Evidence**: `gltf-transform inspect`, `pnpm -r run typecheck`, `pnpm build`, `/browser` visual QA screenshot, `art-director` sign-off.
- **Estimation**: 2–3 days
- **Risks**: Long coat tail clipping through chair seat -> mitigated by splitting rear coat hem into non-intersecting seated weight zones.

---

### `LT-024` — La Lechuza — 3D Model, PBR, Facial Rig, Seated Animations & Voice Bank
- **ID**: `LT-024`
- **Title**: Complete Production Asset, Rig, Facial Señas & Voice Bank for La Lechuza
- **Status**: `BACKLOG`
- **Priority**: P1
- **Owner**: `character-artist` + `technical-animator` + `audio-director` -> `art-director` + `qa`
- **Objective**: Produce **La Lechuza** (*Doña Clara Robledo*) following `LT-014` turnaround: `.blend` source, compressed `.glb` (`<= 18k` tris, `<= 4 MB`), crisp alpha-tested Chantilly lace *mantilla*, luminous amber eye catchlights, owl head-tilt idle & *señas* rig, and smoky contralto voice bank.
- **Dependencies**: `LT-014`, `LT-021`
- **Files Involved**:
  - `assets-src/blender/la_lechuza.blend` (new)
  - `apps/web/public/models/la_lechuza.glb` (new)
  - `apps/web/public/audio/voices/la_lechuza/*.ogg` (new)
  - `docs/ASSET_MANIFEST.md`
- **Acceptance Criteria**:
  1. Lace *mantilla* renders cleanly via `alphaTest: 0.5` (`transparent: false`) avoiding WebGL alpha-sorting glitches over background props.
  2. Smooth 45-degree owl head-tilt scan, wink/brow *señas*, and beak/disc speech visemes verified live in browser.
- **Required Evidence**: `gltf-transform inspect`, `pnpm -r run typecheck`, `pnpm build`, `/browser` visual QA screenshot, `art-director` sign-off.
- **Estimation**: 2–3 days
- **Risks**: Transparent lace texture sorting over transparent whiskey glasses -> mitigated by enforcing binary `alphaTest` cutout instead of blended transparency.

---

### `LT-025` — 4-Character Registry Sync, Legacy Pop-Culture GLB Removal & 2v2 Table Seating
- **ID**: `LT-025`
- **Title**: Purge Legacy Pop-Culture GLBs, Sync Selected Character IDs Over Socket.io & Verify 4-Seat Table
- **Status**: `BACKLOG`
- **Priority**: P1
- **Owner**: `dev-3d` + `dev-backend` -> `qa` + `reviewer`
- **Objective**: Replace the 21 pop-culture entries in `character-registry.ts` with strictly the 4 original heroes (`el_zorro`, `el_carpincho`, `el_yaguarete`, `la_lechuza`), remove unauthorized/unused pop-culture `.glb` files (`spiderman`, `goku`, `sonic`, `kratos`, `master_chief`, `pikachu`, `robot`, `seated_player`), add optional validated `characterId` metadata on room join/lobby DTOs (`shared` -> `server` -> `web` sequentially), and verify 2v2 all-4-characters simultaneous rendering within budgets.
- **Dependencies**: `LT-022`, `LT-023`, `LT-024`
- **Files Involved**:
  - `packages/shared/src/socket-events.ts` (character selection schema)
  - `apps/server/src/domain/game-room.ts`, `apps/server/src/network/socket-gateway.ts`
  - `apps/web/src/config/character-registry.ts`
  - `apps/web/src/store/game-store.ts`, `apps/web/src/network/socket-client.ts`
  - `apps/web/public/models/` (cleanup)
- **Acceptance Criteria**:
  1. `shared` -> `server` -> `web` sequential contract change passes all tests; all 4 characters render simultaneously in 2v2 (`<= 120k` total tris, `<= 18 MB` total assets).
  2. Zero third-party pop-culture `.glb` files remain in `apps/web/public/models/`.
  3. Zero `404` model requests and intact `buildPlayerView` hand/card privacy.
- **Required Evidence**: `pnpm test`, `pnpm -r run typecheck`, `pnpm build`, 2v2 `/browser` screenshot showing all 4 distinct characters seated together, `reviewer` audit.
- **Estimation**: 1.5 days
- **Risks**: Cross-layer contract change introducing type drift between `shared`, `server`, and `web` -> mitigated by strictly enforcing sequential coordination (`architecture-guard`).

---

## Milestone 9 — Bar Experience & Diegetic UI/UX Redesign (`BACKLOG`)

### `LT-026` — Act A — Nocturnal Bar Facade, Original Sign & Skippable Door Entry Transition
- **ID**: `LT-026`
- **Title**: Build Exterior Pulpería Facade, Original Hanging Sign & Skippable Camera Entry Sequence
- **Status**: `BACKLOG`
- **Priority**: P2
- **Owner**: `character-artist` + `dev-3d` -> `qa` + `art-director`
- **Objective**: Replace the static dark lobby blur with an inviting exterior nocturnal *pulpería* entryway featuring cobblestones, warm amber lantern light, swinging carved wood-and-brass *"La Pulpería"* sign, and a smooth 2.2s camera dolly through swinging doors into the interior (skippable via `[Space]`/`[Esc]` or `"Saltar intro"` toggle).
- **Dependencies**: `LT-020`, `LT-021`
- **Files Involved**:
  - `assets-src/blender/pulperia_facade.blend` (new) / `apps/web/public/models/saloon.glb`
  - `apps/web/src/components/3d/environment/SaloonEnvironment.tsx`
  - `apps/web/src/presentation/CameraController.tsx`
  - `apps/web/src/components/ui/LobbyView.tsx`
- **Acceptance Criteria**:
  1. Landing opens cleanly on the exterior facade with crisp brass/leather *"ENTRAR AL BAR"* plaque (zero full-screen backdrop blur; `PovSwitcher` hidden outside gameplay).
  2. Transition plays smoothly under 60 FPS and responds instantaneously to `[Esc]` / `[Space]` skip and `prefers-reduced-motion`.
- **Required Evidence**: `pnpm -r run typecheck`, `pnpm build`, `/browser` screenshots of Landing facade + mid-door entry, `art-director` + `reviewer` sign-off.
- **Estimation**: 2 days
- **Risks**: Adding exterior geometry inflating `saloon.glb` draw calls -> mitigated by culling/simplifying exterior meshes behind fog (`<= 5 MB` combined saloon budget).

---

### `LT-027` — Act B — 3D Character Selection Alcove with Live Poses & Voice Previews
- **ID**: `LT-027`
- **Title**: Create Interactive 3D Bar Alcove Character Selector with Voice & Posture Previews
- **Status**: `BACKLOG`
- **Priority**: P1
- **Owner**: `ui-ux-designer` + `dev-3d` -> `qa` + `reviewer`
- **Objective**: Implement Act B between bar entry and lobby/match: camera frames the 4 characters around a lit bar alcove; hovering or stepping (`Arrow` keys / click) plays a character-specific signature flourish and Rioplatense voice sample alongside a stitched-leather bio card before locking in selection.
- **Dependencies**: `LT-025`
- **Files Involved**:
  - `apps/web/src/components/ui/CharacterSelectView.tsx` (new)
  - `apps/web/src/components/3d/CharacterSelectStage.tsx` (new)
  - `apps/web/src/presentation/CameraController.tsx`
  - `apps/web/src/app/page.tsx`
- **Acceptance Criteria**:
  1. All 4 characters are selectable via mouse and keyboard (`Left`/`Right`/`Enter`), immediately triggering idle variation + 1 clean pre-recorded Rioplatense phrase.
  2. Choice persists cleanly in `game-store.ts` (`localStorage` + Socket.io sync).
- **Required Evidence**: `pnpm -r run typecheck`, `pnpm build`, `/browser` screenshot showcasing 3D selector + bio parchment panel, `reviewer` audit.
- **Estimation**: 1.5 days
- **Risks**: Rendering 4 animated GLBs on an alcove increasing initial page memory -> mitigated by reusing the single cached GLB instances already preloaded for the game table.

---

### `LT-028` — Act C — Diegetic 4-Seat Table Lobby & Team Mapping Fix (`team_a`/`team_b`)
- **ID**: `LT-028`
- **Title**: Redesign Waiting Room as Live 4-Seat 3D Table Lobby & Fix `team_a` Mapping
- **Status**: `BACKLOG`
- **Priority**: P1
- **Owner**: `ui-ux-designer` + `dev-3d` -> `qa` + `reviewer`
- **Objective**: Replace `LobbyView`'s full-screen `backdrop-blur-md` waiting wall with a compact leather-bound left ledger while the camera frames the live table; each joined human or bot visibly takes their actual 3D character seat around the baize, fixing the existing `p.teamId === "A"` bug to `"team_a"`/`"team_b"`.
- **Dependencies**: `LT-027`
- **Files Involved**:
  - `apps/web/src/components/ui/LobbyView.tsx`
  - `apps/web/src/components/3d/AvatarLayer.tsx`
  - `apps/web/src/presentation/CameraController.tsx`
- **Acceptance Criteria**:
  1. Zero full-screen `backdrop-blur` in lobby; joined players/bots appear seated in real time in Seats 0–3 with accurate `"Equipo Nosotros"` / `"Equipo Rivales"` (`team_a`/`team_b`) badges.
  2. Room code copy, 1v1/2v2 toggle, 15/30 pts toggle, bot quick-play, and Ready toggle remain keyboard-accessible and responsive down to small screens.
- **Required Evidence**: `pnpm test`, `pnpm -r run typecheck`, `pnpm build`, dual-tab `/browser` screenshot showing 2+ chosen characters seated around the lobby table.
- **Estimation**: 1.5 days
- **Risks**: Side ledger overlapping West player at narrow `1280x720` viewports -> mitigated by shifting Act C camera framing slightly right/elevated.

---

### `LT-029` — Act D — Pulpería Noir In-Game HUD, Unified 3D Card Mesh & Wood Call Banners
- **ID**: `LT-029`
- **Title**: Complete Diegetic Match HUD (`ChatSidebar`, `PovSwitcher`, `SettingsModal`) & Unified 3D Card Back Geometry
- **Status**: `BACKLOG`
- **Priority**: P1
- **Owner**: `ui-ux-designer` + `dev-3d` -> `qa` + `art-director` + `reviewer`
- **Objective**: Finish migrating every in-game UI surface (`ChatSidebar` replacing `slate-950`, compact `PovSwitcher`, `SignalRadialMenu`, `SettingsModal` with all 6 audio bus sliders) to the *"Pulpería Noir"* system, ensure `Card3D.tsx` renders unified 3D card thickness/geometry for both face-up and face-down cards (replacing `FallbackCardMesh` 2D planes), and refine `GameEffectsDirector` call banners.
- **Dependencies**: `LT-015`, `LT-021`
- **Files Involved**:
  - `apps/web/src/components/ui/ChatSidebar.tsx`
  - `apps/web/src/components/ui/PovSwitcher.tsx`
  - `apps/web/src/components/ui/SettingsModal.tsx`
  - `apps/web/src/components/ui/SignalRadialMenu.tsx`
  - `apps/web/src/components/3d/Card3D.tsx`
- **Acceptance Criteria**:
  1. Zero `slate-900`/`slate-950` dashboard remnants remain anywhere in the UI; `PovSwitcher` stays compact and hides outside gameplay.
  2. Face-down and face-up Spanish cards share matching physical bevel/thickness and linen PBR sheen without breaking `LocalPlayerHand` drag/hover or POV 1 clearance.
- **Required Evidence**: `pnpm test`, `pnpm -r run typecheck`, `pnpm build`, `/browser` screenshots at `1280x720` and `1920x1080` across POV 1–3 + chat drawer open.
- **Estimation**: 2 days
- **Risks**: Unified 3D geometry on opponent held cards increasing triangle counts -> mitigated by instancing/reusing a tiny 24-tri beveled card slab for all face-down backs.

---

### `LT-030` — Act E — Tabletop Russian Roulette Alignment, Victory/Defeat Choreography & In-Place Rematch
- **ID**: `LT-030`
- **Title**: Polish Russian Roulette Climax Camera/Prop, Match End Choreography & In-Place Rematch Option
- **Status**: `BACKLOG`
- **Priority**: P2
- **Owner**: `dev-3d` + `ui-ux-designer` -> `qa` + `reviewer`
- **Objective**: Polish the detailed 3D revolver prop positioned cleanly on the felt during Russian Roulette, sync character Victory/Defeat NLA loops and voice stingers, render an embossed parchment `RoundOutcomeBanner` showing match stats without obscuring avatars, and add an instant **"REVANCHA"** / **"VOLVER AL BAR"** flow.
- **Dependencies**: `LT-028`, `LT-029`
- **Files Involved**:
  - `apps/web/src/components/3d/RussianRoulettePunishment.tsx`
  - `apps/web/src/components/ui/RussianRouletteOverlay.tsx`
  - `apps/web/src/components/ui/RoundOutcomeBanner.tsx`
  - `apps/web/src/network/socket-client.ts` (read/verify room reset support)
- **Acceptance Criteria**:
  1. `PUNISHMENT` camera director frames the tabletop revolver crisply at `Y = 0.02`; trigger/blank/boom states align identically between `RussianRoulettePunishment.tsx`, `RussianRouletteOverlay.tsx`, and `AudioManager.ts`.
  2. Match end visibly plays loser slump + winner celebration + accurate victory/defeat audio and cleanly transitions back to Lobby or Rematch without stuck sockets.
- **Required Evidence**: `pnpm test`, `pnpm -r run typecheck`, `pnpm build`, `/browser` walkthrough screenshot of Punishment + Outcome screens, `reviewer` audit.
- **Estimation**: 1.5 days
- **Risks**: Rematch requiring server-side room reset if match terminates socket state -> mitigated by checking existing server rematch/restart support and coordinating sequentially with `dev-backend` only if a new event is needed.

---

## Milestone 10 — Audio Overhaul & WebGL Performance Optimization (`BACKLOG`)

### `LT-031` — Acoustic Foley SFX Bank (Cards, Wood Knock, Chips, Revolver) & Tavern Ambience
- **ID**: `LT-031`
- **Title**: Replace Raw Oscillator SFX with Pre-Recorded/Mastered Acoustic Pulpería Foley & Ambience
- **Status**: `BACKLOG`
- **Priority**: P2
- **Owner**: `audio-director` -> `qa` + `reviewer`
- **Objective**: Replace all oscillator-synthesized SFX (`playCardSlide`, `playCardHit`, `playTableKnock`, `playHammerClick`, `playGunBlast`, tavern creaks/murmurs/glass clinks) with mastered `.ogg`/`.mp3` Foley buffers loaded via `AudioManager.ts`, preserving Web Audio reverb/delay ambiance and instant fallback safety.
- **Dependencies**: `LT-019`
- **Files Involved**:
  - `apps/web/public/audio/sfx/*.ogg` (new)
  - `apps/web/public/audio/ambient/*.ogg` (new)
  - `apps/web/src/presentation/AudioManager.ts`
  - `docs/ASSET_MANIFEST.md`
- **Acceptance Criteria**:
  1. Card snap, felt slide, wood knuckle knock, revolver cylinder click/boom, and rain/bar ambient bed play cleanly from preloaded `AudioBuffer` caches routed through `SFX`/`AMBIENT` buses.
  2. Zero missing asset 404s, all licenses logged in `docs/ASSET_MANIFEST.md`, clean buffer disposal on unmount.
- **Required Evidence**: `pnpm -r run typecheck`, `pnpm build`, `/browser` network audit (`200 OK` on every audio asset, `0` console errors).
- **Estimation**: 1.5 days
- **Risks**: Total audio payload bloating initial load -> mitigated by encoding compact `44.1kHz` mono SFX (`.ogg`, `< 4 MB` total pack) and lazy-decoding ambient stems after menu interaction.

---

### `LT-032` — Full 4-Character Phrase Catalog Integration, Bus Routing & Meme Scheduler Removal
- **ID**: `LT-032`
- **Title**: Integrate Complete 9-Category Phrase Banks for All 4 Heroes, Fix Defeat Stingers & Purge Legacy Meme Autoplay
- **Status**: `BACKLOG`
- **Priority**: P2
- **Owner**: `audio-director` + `dev-3d` -> `qa` + `reviewer`
- **Objective**: Ship complete offline voice clip banks (`Truco`, `Retruco`, `Vale Cuatro`, `Envido`, `Quiero`, `No quiero`, `Victoria`, `Derrota`, `Burlas`) for all 4 original characters, remove `startRandomMemeScheduler()` and legacy `/sounds/andate_fernando/` dependencies, and route defeat vs victory stingers accurately on `MATCH_OUTCOME`.
- **Dependencies**: `LT-025`, `LT-031`
- **Files Involved**:
  - `apps/web/public/audio/voices/{el_zorro,el_carpincho,el_yaguarete,la_lechuza}/*.ogg` (new)
  - `apps/web/src/presentation/AudioManager.ts`
  - `apps/web/src/components/3d/GameScene.tsx`
  - `apps/web/src/components/ui/SettingsModal.tsx`
- **Acceptance Criteria**:
  1. Every Truco/Envido call triggers the speaking seat character's original Rioplatense phrase with stereo panning (`-0.65`, `0`, `+0.65`) and jaw lip-sync without overlapping double-speech (cooldown/queue per channel).
  2. Loss triggers defeat stinger + loser voice line; `SettingsModal` sliders control all 6 buses (`MASTER`, `MUSIC`, `AMBIENT`, `SFX`, `VOICE`, `UI`).
- **Required Evidence**: `pnpm -r run typecheck`, `pnpm build`, `/browser` gameplay audio verification + network clean check.
- **Estimation**: 1.5 days
- **Risks**: Simultaneous bot + player calls talking over each other -> mitigated by implementing a lightweight single-slot `VOICE` priority queue with `250ms` spacing.

---

### `LT-033` — Saloon & Character GLB Compression (Meshopt/WebP), Draw-Call & Shadow Pruning
- **ID**: `LT-033`
- **Title**: Optimize `saloon.glb` & Complete 3D Payload Under `<= 18 MB` Total and `<= 85` Draw Calls
- **Status**: `BACKLOG`
- **Priority**: P1
- **Owner**: `character-artist` + `dev-3d` -> `qa` + `reviewer`
- **Objective**: Optimize `saloon.glb` geometry (`10.64 MB` -> `<= 5.0 MB` via dead-mesh pruning + Meshopt + WebP textures), prune redundant materials/draw calls, confirm `castShadow=false` on non-hero static walls, and verify total runtime 3D+audio download footprint satisfies Section 13 hard gates.
- **Dependencies**: `LT-025`, `LT-026`
- **Files Involved**:
  - `assets-src/blender/saloon_pulperia.blend` (new)
  - `apps/web/public/models/saloon.glb`
  - `apps/web/public/models/spanish_playing_cards_low-poly.glb`
  - `apps/web/src/components/3d/environment/SaloonEnvironment.tsx`
  - `docs/ASSET_MANIFEST.md`
- **Acceptance Criteria**:
  1. Active 2v2 table renders `<= 120,000` triangles, `<= 85` draw calls (`High`), strictly `1` shadow-casting light, and `<= 18 MB` total `.glb` + audio runtime payload.
  2. Visual inspection confirms zero clipped geometry or blurred focal card/character textures.
- **Required Evidence**: `gltf-transform inspect` report, `pnpm build`, `/browser` `renderer.info` telemetry printout, `reviewer` audit.
- **Estimation**: 1.5 days
- **Risks**: Aggressive WebP downscaling softening Spanish card suit pip readability -> mitigated by locking card atlas resolution at `2048px` sharp nearest/anisotropic filtering while downscaling distant saloon background props to `512px`.

---

### `LT-034` — Zero-Allocation `useFrame` Audit, Post-Processing Quality Tiers & 60 FPS Benchmark
- **ID**: `LT-034`
- **Title**: Eliminate All Per-Frame Heap Allocations, Wire Graphics Quality Presets & Benchmark Frame Pacing
- **Status**: `IN_PROGRESS` *(Zero-alloc `useFrame` + `1 - exp(-lambda * dt)` damping implemented in `CameraController.tsx`, `TableDeck3D.tsx`, `RussianRoulettePunishment.tsx`, `CharacterAnimationController.ts`, and `GLBCharacterLoader.tsx`; verified via `typecheck`, 78/78 web tests & `build`. Remaining: live Low/High preset toggle verification, desktop 60 FPS telemetry printout, and cleanup of unused `TavernEnvironment.tsx` / `TavernNPCs.tsx`.)*
- **Priority**: P1
- **Owner**: `dev-3d` -> `qa` + `reviewer`
- **Objective**: Remove remaining per-frame `new THREE.Vector3()` allocations (`CameraController.tsx:347-348` and any sibling hooks), expose crisp Low / Medium / High quality tiers (`multisampling`, shadow map `1024`/`2048`, `N8AO` toggle, `Bloom`/`Vignette`), clean up dead unmounted files (`TavernEnvironment.tsx`, `TavernNPCs.tsx` unless integrated safely), and benchmark frame times in headless/live browser.
- **Dependencies**: `LT-030`, `LT-033`
- **Files Involved**:
  - `apps/web/src/presentation/CameraController.tsx`
  - `apps/web/src/components/3d/PostProcessingLayer.tsx`
  - `apps/web/src/store/game-store.ts`
  - `apps/web/src/components/ui/SettingsModal.tsx`
- **Acceptance Criteria**:
  1. Zero `new THREE.Vector3/Matrix4/Quaternion/Color` inside any `useFrame` callback across `apps/web/src/`.
  2. Toggling Low / High graphics presets works live mid-match without WebGL context loss or flicker; achieves smooth `>= 60 FPS` target on desktop WebGL.
- **Required Evidence**: `pnpm test`, `pnpm -r run typecheck`, `pnpm build`, `/browser` FPS/frame-time benchmark & context-loss check, `reviewer` `APPROVED`.
- **Estimation**: 1 day
- **Risks**: `N8AO` post-processing adding excessive GPU pass cost on integrated GPUs -> mitigated by enabling `N8AO` strictly on `highQuality: true` preset and falling back cleanly on `Medium`/`Low`.

---

## Milestone 11 — Final Visual QA & Commercial Indie Launch Sign-Off (`BACKLOG`)

### `LT-035` — Full 5-Act Visual, Audio & Art Direction Walkthrough (1v1 & 2v2 Browser QA)
- **ID**: `LT-035`
- **Title**: Execute Complete 5-Act 1v1 & 2v2 Playthrough Verification Across Visual, Audio & Art Direction Criteria
- **Status**: `BACKLOG`
- **Priority**: P0 (Release Blocker)
- **Owner**: `art-director` + `qa` -> `coordinator`
- **Objective**: Perform a full dual-client 2v2 + 1v1 playthrough from Act A (Facade Entry) -> Act B (Character Select) -> Act C (Table Lobby) -> Act D (Full Truco/Envido/Señas Hand) -> Act E (Roulette & Rematch), validating visual cohesion, lip-sync, audio buses, POV 1–3 readability, and 0 console/network errors.
- **Dependencies**: `LT-007`..`LT-012`, `LT-032`, `LT-034`
- **Files Involved**: Full application verification (read-only QA pass; fixes routed to bounded bugfix tickets if any defect is discovered)
- **Acceptance Criteria**:
  1. Complete 5-Act walkthrough passes in real browsers at `1280x720` and `1920x1080` with zero visual seams, zero T-poses, zero `"undefined"` logs, zero 404s, and zero privacy leaks.
  2. `art-director` formally signs off on character expressiveness, chiaroscuro lighting mood, and *"Pulpería Noir"* UI integration.
- **Required Evidence**: Multi-act `/browser` screenshot archive, `renderer.info` stats, network/console log audit, and `art-director` + `qa` reports.
- **Estimation**: 1 day
- **Risks**: Dual-client timing uncovering late edge cases in character asset preloading during lobby-to-match transition -> mitigated by pre-warming selected character `.glb` assets during Act C lobby seating.

---

### `LT-036` — Commercial Indie Release Candidate Sign-Off, Asset License Audit & Clean Branch
- **ID**: `LT-036`
- **Title**: Final Independent Review, Asset Provenance/License Sign-Off & Git Repository Hygiene Gate
- **Status**: `BACKLOG`
- **Priority**: P0 (Release Gate)
- **Owner**: `coordinator` + `reviewer` + `qa`
- **Objective**: Execute the final release checklist: verify `docs/ASSET_MANIFEST.md` proves clean provenance/licensing for 100% of 3D, font, concept, and audio files, sanitize temporary artifacts from git working tree, run all quality gates (`pnpm test`, `pnpm -r run typecheck`, `pnpm build`), and obtain final `reviewer` `APPROVED` sign-off before human merge/deploy authorization.
- **Dependencies**: `LT-035`
- **Files Involved**: `docs/ASSET_MANIFEST.md`, `docs/MASTER_PLAN.md`, `docs/BACKLOG.md`, full repository verification
- **Acceptance Criteria**:
  1. 100% of shipped assets trace back to original `.blend`/audio sources or verified permissive licenses in `docs/ASSET_MANIFEST.md`; zero unauthorized third-party IP remains.
  2. `pnpm test`, `pnpm -r run typecheck`, `pnpm build`, and `reviewer` full audit all pass cleanly after final cleanup.
  3. Zero remote git `push`/`merge`/`deploy` executed without explicit user command.
- **Required Evidence**: Final test/typecheck/build logs, `git status` clean inventory, `docs/ASSET_MANIFEST.md` verified, `reviewer` `APPROVED`.
- **Estimation**: 0.5 day
- **Risks**: Untracked scratch assets remaining in `public/` or root -> mitigated by full recursive asset directory diff against `docs/ASSET_MANIFEST.md`.


---

## Milestone V2 — Gameplay & Visual Polish (`LT-037`..`LT-043`)

| ID | Título | Owner | Estado | Dependencias |
| :--- | :--- | :--- | :--- | :--- |
| **LT-037** | Real WebGL FPS & Draw-Call Telemetry Overlay | `integration3d` | `DONE` | `v1-vertical-slice` |
| **LT-038** | 4-Sector Card Play, Trick Stack & Spanish Card Polish | `integration3d` | `DONE` | `v1-vertical-slice` |
| **LT-039** | Don Renzo V3 Hand Grip, Seated Pose & Chair Clearance (Blender) | `dev3d` | `DONE` | `v1-vertical-slice` |
| **LT-040** | Don Renzo V3 Exclusivity, Desynced Idle & Event Sync (R3F) | `integration3d` | `DONE` | `LT-039` |
| **LT-041** | Clean Table Center, Physical Score Notebook & Soft Dust/Lighting | `dev3d` + `integration3d` | `DONE` | `v1-vertical-slice` |
| **LT-042** | Pulpería Noir HUD Polish (Active Turn, Trick Winner, Call Feedback) | `frontend-ui` | `DONE` | `v1-vertical-slice` |
| **LT-043** | V2 Full 1v1/2v2 Browser QA, RX 6700 XT FPS & Before/After Sign-off | `verifier` | `DONE` | `LT-037`..`LT-042` |

---

## Reconciliación Histórica (`LT-001`..`LT-043`) al Cierre de V2

- **Realmente terminadas (`DONE` — 13 tareas):** `LT-001`..`LT-006` (baseline) y `LT-037`..`LT-043` (Vertical Slice V1 + Polish V2, verificadas con `42/42` tests, `typecheck`, `build` y navegador en RX 6700 XT).
- **Absorbidas / Superadas por V1+V2 (`SUPERSEDED / ABSORBED` — 7 tareas):**
  - `LT-013` → superada por Don Renzo V3 (`LT-039`, `LT-040`).
  - `LT-015` → implementada en `globals.css`, `@ui-sdk/core`, `LobbyView`, `ScoreBoard`, `ActionPanel`.
  - `LT-017`, `LT-018` → absorbidas por `el_zorro_v3_final.blend` / `el_zorro_v3.glb` (56 huesos, morphs, clips sentados).
  - `LT-020` → absorbida por `pulperia_noir.glb`, `pulperia_table.glb`, `LightingController.tsx` (`LT-041`).
  - `LT-021` → absorbida por el sign-off de `v1-vertical-slice` y `LT-043`.
  - `LT-029` → absorbida por `LT-038` (naipes/sectores) y `LT-042` (HUD Pulpería Noir).
- **Parcial (`1`):** `LT-025` (UI restringida a Don Renzo V3, pero los `.glb` pop-culture heredados siguen en disco hasta la purga física en V2.5).
- **Pendientes necesarias (`22` originales + `12` nuevas `LT-044`..`LT-055`):** distribuidas en `docs/ROADMAP.md` (V2.1 a V3.0).

---

## Roadmap Futuro — Nuevas Tareas Planificadas (`LT-044`..`LT-055`)

### V2.1 — Estabilidad Multijugador *(Prioridad: ALTA)*
- **`LT-044` — Manejo de Desconexiones y Grace Period en Partida Activa**
  - **Prioridad:** ALTA | **Dependencias:** `LT-008` | **Owner:** `gameplay` + `frontend-ui`
  - **Módulos:** `apps/server/src/domain/game-room.ts`, `apps/server/src/network/socket-gateway.ts`, `apps/web/src/components/ui/ScoreBoard.tsx`
  - **Complejidad:** Media | **Riesgo técnico:** Medio (timeouts/race conditions al reconectar)
  - **Criterio de aceptación:** Jugador desconectado muestra badge de estado sin congelar la sala; al reconectar con `sessionToken` recupera mano, asiento y turno intactos.
- **`LT-045` — QA E2E Multi-Cliente Real (1v1 y 2v2 Sin Bots)** *(Estado: `DONE`)*
  - **Prioridad:** ALTA | **Dependencias:** `LT-007`, `LT-008`, `LT-044` | **Owner:** `verifier`
  - **Módulos:** `packages/game-core/src/engine.ts`, `apps/server/src/domain/game-room.ts`, `apps/server/src/network/socket-gateway.ts`, `apps/server/src/domain/bot-player.ts`, `apps/server/test/multi-client-e2e.test.ts`
  - **Complejidad:** Media | **Riesgo técnico:** Bajo
  - **Criterio de aceptación:** Partida completa 1v1 y 2v2 con clientes independientes hasta 15 pts sin desincronización de bazas, señas ni marcador.
  - **Evidencia:** `TrucoEngine.resolveMatchEndIfReached` + `GameRoom.scheduleRoundAdvanceIfNeeded` verificados con `apps/server/test/multi-client-e2e.test.ts` (2/2 partidas completas 1v1 y 2v2 sin bots hasta `MATCH_END`, 0 fugas de mano ni señas).

### V2.2 — Baraja Meme Argentina *(Prioridad: ALTA)*
- **`LT-046` — Auditoría Legal, Sistema Visual y Manifiesto de las 40 Cartas Meme** *(Estado: `DONE`)*
  - **Prioridad:** ALTA | **Dependencias:** Ninguna | **Owner:** `coordinator` + `frontend-ui`
  - **Módulos:** `docs/BARAJA_MEME_MANIFEST.md` (nuevo), `apps/web/src/components/3d/CardTexture.ts`
  - **Complejidad:** Media | **Riesgo técnico:** Medio (derechos de imagen / licencias de memes y personas reales)
  - **Criterio de aceptación:** Informe legal de uso comercial + marco visual compartido + dorso original + catálogo cerrado de 40 cartas (1–7, 10–12 × 4 palos) sin ventajas de gameplay.
  - **Evidencia:** Publicado [BARAJA_MEME_MANIFEST.md](file:///c:/Users/bauti/Desktop/PROYECTOS/truco3d/docs/BARAJA_MEME_MANIFEST.md) con auditoría comercial IP-safe, especificación `512×768` / índices / *La Pinta* y catálogo completo de 40 cartas.
- **`LT-047` — Diseño, Integración y QA de 2 Cartas Piloto** *(Estado: `DONE`)*
  - **Prioridad:** ALTA | **Dependencias:** `LT-046` | **Owner:** `integration3d`
  - **Módulos:** `apps/web/src/components/3d/CardTexture.ts`, `apps/web/src/components/3d/__tests__/card-meme-pilot.test.ts`
  - **Complejidad:** Media | **Riesgo técnico:** Bajo
  - **Criterio de aceptación:** 2 cartas piloto renderizadas en `Card3D.tsx`, aprobadas visualmente en POV 1/2/3 con número y palo legibles antes de escalar a 40.
  - **Evidencia:** `ESPADA_1` (*"EL REY DEL ASADO"*) y `ORO_7` (*"YERBA DE PRIMERA"*) integradas en `CardTexture.ts` preservando esquinas y *pinta*; 3/3 unit tests en `card-meme-pilot.test.ts`, `typecheck`, `pnpm build` y smoke 3D en navegador (`0` errores) verdes.
- **`LT-048` — Producción e Integración de las 40 Ilustraciones en Three.js** *(Estado: `DONE`)*
  - **Prioridad:** ALTA | **Dependencias:** `LT-047` (`DONE`) | **Owner:** `integration3d`
  - **Módulos:** `apps/web/src/components/3d/CardTexture.ts`, `apps/web/src/components/3d/__tests__/card-meme-pilot.test.ts`
  - **Complejidad:** Alta | **Riesgo técnico:** Medio (consumo de VRAM por 40 texturas; usar caché)
  - **Criterio de aceptación:** 40 cartas reglamentarias integradas en WebGL sin caída debajo de 60 FPS ni cambios en `packages/game-core`.
  - **Evidencia:** `BARAJA_MEME_CATALOG` con las 40 cartas criollas verificadas en `card-meme-pilot.test.ts` (4/4 tests) y validadas en navegador (`84–124 FPS`, 0 errores) conservando jerarquías e índices.

### V2.3 — Social & Comedy Update *(Prioridad: ALTA / MEDIA)*
- **`LT-049` — Contrato `PresentationEvent` de Emotes Públicos + Accesibilidad** *(Estado: `DONE`)*
  - **Prioridad:** ALTA | **Dependencias:** `LT-007` | **Owner:** `gameplay` + `frontend-ui`
  - **Módulos:** `packages/shared/src/socket-events.ts`, `apps/server/src/domain/game-room.ts`, `apps/server/src/network/socket-gateway.ts`, `apps/web/src/presentation/presentation-bus.ts`, `apps/web/src/store/game-store.ts`, `apps/web/src/network/socket-client.ts`, `apps/web/src/components/ui/SettingsModal.tsx`
  - **Complejidad:** Media | **Riesgo técnico:** Bajo (mantener separación estricta de `GameEngine` y `SignalType`)
  - **Criterio de aceptación:** Emotes públicos viajan por evento separado sin tocar `PlayerGameView` ni revelar cartas; toggle en `SettingsModal` permite reducir efectos/sonidos/cámaras.
  - **Evidencia:** Contrato `PublicEmoteType` / `send_emote` / `public_emote` aislado de `SignalType` y `PlayerGameView`; toggles `"Accesibilidad y Gestos"` (`reduceEffects`, `mutePublicEmotes`) verificados en UI y tests (`public-emotes.test.ts`).
- **`LT-050` — Rueda de Gestos Públicos y Animaciones en Don Renzo V3** *(Estado: `DONE`)*
  - **Prioridad:** MEDIA | **Dependencias:** `LT-049` | **Owner:** `dev3d` + `integration3d`
  - **Módulos:** `apps/web/src/components/3d/characters/CharacterAnimationController.ts`, `apps/web/src/components/3d/characters/GLBCharacterLoader.tsx`, `apps/web/src/components/ui/PublicEmoteWheel.tsx`, `apps/web/src/components/ui/ActionPanel.tsx`, `apps/server/test/public-emotes.test.ts`
  - **Complejidad:** Alta | **Riesgo técnico:** Medio (mezcla de clips en `AnimationMixer`)
  - **Criterio de aceptación:** Risa, golpear mesa, aplauso irónico, levantar vaso, acomodar sombrero y señalar rival ejecutables con cooldown sin deformar el rig.
  - **Evidencia:** `PublicEmoteWheel` (`[G]`, `bindLayer`, toast público, 6 gestos) + `populateEmbeddedAdditivePose` aditivo sobre el rig sentado de Don Renzo V3 verificados en navegador y `public-emotes.test.ts`.
- **`LT-051` — Frases Argentinas Originales y Reacciones Breves de Truco** *(Estado: `READY`)*
  - **Prioridad:** MEDIA | **Dependencias:** `LT-049` (`DONE`) | **Owner:** `integration3d` + `frontend-ui`
  - **Módulos:** `apps/web/src/presentation/AudioManager.ts`, `apps/web/public/audio/`
  - **Complejidad:** Media | **Riesgo técnico:** Bajo
  - **Criterio de aceptación:** Reacciones breves al cantar Truco/Envido y ganar/perder mano con audios propios sin saturar ni bloquear turnos.

### V2.4 — Gameplay Feel y Animaciones *(Prioridad: MEDIA)*
- **`LT-052` — Refinamiento de Agarre de Cartas, Dedos, Idle y Transiciones de Baza** *(Estado: `DONE` — `build_don_renzo_v4.py` / `el_zorro_v4.glb` loop 81f `Sitting` + `PlayCard`/`Celebrate`/`LoseReaction`, agarre pinza `hand.L` y capas quaternion aditivas para todos los `CharacterMotionState` en `CharacterAnimationController.ts` + `GLBCharacterLoader.tsx`; verificado con `typecheck`, 78/78 web tests, `build` y captura `after_zorro_v4.webm`)*
  - **Prioridad:** MEDIA | **Dependencias:** `LT-038`, `LT-040` | **Owner:** `dev3d` + `integration3d`
  - **Módulos:** `assets-src/blender/build_don_renzo_v4.py`, `assets-src/blender/el_zorro_v4_final.blend`, `CharacterAnimationController.ts`, `GLBCharacterLoader.tsx`
  - **Complejidad:** Media | **Riesgo técnico:** Bajo
- **`LT-053` — Foley Físico de Naipes/Mesa/Sillas y Pulido Fino de Cámaras/HUD** *(Estado: `DONE` — `AudioManager.ts`, `CameraController.tsx`, `ScoreBoard.tsx` unificados con landing)*
  - **Prioridad:** MEDIA | **Dependencias:** `LT-052` | **Owner:** `integration3d` + `frontend-ui`
  - **Módulos:** `AudioManager.ts`, `CameraController.tsx`, `ScoreBoard.tsx`
  - **Complejidad:** Baja | **Riesgo técnico:** Bajo

### V2.5 — Optimización y QA *(Prioridad: MEDIA)*
- **`LT-054` — Auditoría WebGL (Draw Calls, VRAM, Meshopt) y Purga Física Pop-Culture**
  - **Prioridad:** MEDIA | **Dependencias:** `LT-048` | **Owner:** `integration3d` + `dev3d`
  - **Módulos:** `apps/web/public/models/`, `docs/ASSET_MANIFEST.md`
  - **Complejidad:** Media | **Riesgo técnico:** Medio (compresión glTF sin romper morph targets)
- **`LT-055` — Accesibilidad `@ui-sdk/core`, Benchmark Multi-Equipo y Regresión E2E** *(Estado: `DONE` — `usePulperiaRovingFocus`, `landing-skip-link`, `trailer-focus`, 143/143 tests pasando)*
  - **Prioridad:** MEDIA | **Dependencias:** `LT-054` | **Owner:** `verifier` + `frontend-ui`
  - **Módulos:** `apps/web/src/components/ui/`, suite E2E
  - **Complejidad:** Media | **Riesgo técnico:** Bajo

---

## Sprint 01 — Estado de Ejecución

| Orden | ID | Versión | Objetivo resumido | Estado |
| :--- | :--- | :--- | :--- | :--- |
| 1 | `LT-007` | V2.1 | Tests de privacidad de señas privadas en 2v2 | `DONE` |
| 2 | `LT-008` | V2.1 | Tests de reconexión (`sessionToken`) e idempotencia (`actionId`) | `DONE` |
| 3 | `LT-045` | V2.1 | QA E2E multi-cliente real 1v1 y 2v2 sin bots hasta 15 pts | `DONE` |
| 4 | `LT-046` | V2.2 | Auditoría legal de derechos + sistema visual + manifiesto de 40 cartas meme | `DONE` |
| 5 | `LT-047` | V2.2 | 2 cartas piloto integradas y validadas manteniendo legibilidad | `DONE` |
| 6 | `LT-048` | V2.2 | Producción de las 40 ilustraciones completas en Three.js | `DONE` |
| 7 | `LT-049` | V2.3 | Contrato `PresentationEvent` para emotes públicos + toggle accesibilidad | `DONE` |
| 8 | `LT-050` | V2.3 | Rueda de gestos públicos `[G]` + animaciones aditivas en Don Renzo V3 | `DONE` |
| 9 | `LT-051` | V2.3 | Frases argentinas originales y reacciones breves de Truco | `DONE` |


---

## Milestone Launch — Public Beta Prep (1 Dic 2026) (`LT-056`..`LT-063`)

| ID | Título | Prioridad | Owner | Estado | Dependencias | Aceptación verificable |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **LT-056** | Git `.gitignore` GLB Production Whitelist | P0 | `coordinator` | `DONE` | `v2-polish` | `git check-ignore` permite `el_zorro_v3/v2/prototype.glb`, `pulperia_noir/table.glb` y `spanish_playing_cards_low-poly.glb`, ignorando GLBs pesados heredados. |
| **LT-057** | Prod Multi-Origin CORS, `/health`, `.env.example`, `Dockerfile` & `render.yaml` | P0 | `gameplay` | `DONE` | Ninguna | `apps/server/src/server.ts` acepta múltiples orígenes separados por coma y expone `/health` con versión/uptime/salas. |
| **LT-058** | Next.js SEO Routes (`/jugar`, `/reglas-truco-argentino`, `/jerarquia-cartas-truco`, `/senas-del-truco`, `/calculadora-envido`) | P0 | `frontend-ui` | `DONE` | Ninguna | 5 rutas HTML indexables compilando en `next build` + calculadora interactiva testeada en Vitest. |
| **LT-059** | SEO Technical Signals (`layout.tsx` metadataBase/OG/Twitter, `robots.ts`, `sitemap.ts`, `?room=` noindex) | P0 | `frontend-ui` | `DONE` | `LT-058` | `/robots.txt` y `/sitemap.xml` generados; `/jugar?room=XYZ` emite `noindex,follow`. |
| **LT-060** | Privacy-Safe GA4 Telemetry (9 Events) + WhatsApp / Link Invite Loop | P0 | `frontend-ui` | `DONE` | Ninguna | `analytics.ts` bloquea claves privadas (`myHand`/`cards`/`sessionToken`); Lobby copia `/jugar?room=CODE`, abre WhatsApp y pre-carga `?room=` al entrar. |
| **LT-061** | Ethical Monetization Hooks (`ADS_ENABLED=false`, Zero Real-Money Wagering) | P1 | `frontend-ui` | `DONE` | Ninguna | `monetization.ts` bloquea anuncios con `ADS_ENABLED=false` y prohibe apuestas reales (`ALLOW_REAL_MONEY_WAGERING=false`). |
| **LT-062** | Launch Plan, SEO Strategy, Growth/Marketing Kit, Monetization & Go/No-Go Docs | P0 | `coordinator` | `DONE` | `LT-056`..`LT-061` | 5 documentos creados en `docs/` cubriendo cronograma 16 Nov–1 Dic, guión 15s + 5 Shorts y auditoría de licencias. |
| **LT-063** | Real Cloud Deploy (HTTPS/WSS), Custom Domain, Google Search Console & Private Beta Sign-off | P0 | `coordinator` + Human | `READY` *(Awaiting Approval)* | `LT-057`..`LT-062`, `LT-045` | Requiere aprobación explícita de despliegue/dominio para desplegar staging/producción y verificar WSS + Search Console en vivo. |

---

## Milestone Beta Polish, Demo & Interactive Academy (`LT-064`..`LT-067`)

| ID | Título | Prioridad | Owner | Estado | Dependencias | Aceptación verificable |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **LT-065** | POV Camera, 3D Proportions, Hand Placement & Mobile HUD Overlap Fix | P0 | `integration3d` + `frontend-ui` | `DONE` | `LT-058` | POV 1–3 calibrados (`CameraController.tsx`, `GameScene.tsx`), mano elevada sobre dock inferior (`LocalPlayerHand.tsx`), `PlayZone`/`PlayedCards` centrados, toast de gestos y botones móviles sin solapamiento (`PublicEmoteWheel.tsx`, `ChatSidebar.tsx`, `CharacterSelectorModal.tsx`). Verificado con `typecheck`, `test` (63/63), `build`, `/browser` (Desktop 1366x768, 468x844, 390x844) y `docs/POV_CAMERA_AUDIT.md`. |
| **LT-066** | Free Public Beta Deployment Prep (Vercel Next.js + Render Free Socket.io) | P0 | `gameplay` + `coordinator` | `DONE` | `LT-057`, `LT-065` | `apps/server/package.json` y `Dockerfile` apuntando a `dist/src/index.js` con `node --import tsx`, graceful shutdown en `index.ts`, `render.yaml` actualizado para URLs temporales sin planes pagos ni ads, `docs/DEPLOYMENT.md` completo y `/health` verificado. |
| **LT-064** | "La Mano Perfecta" (`/demo`) — Guided 2v2 Playable Demo vs 3 Bots | P0 | `gameplay` + `frontend-ui` | `DONE` | `LT-065` | Modo `DEMO_GUIDED_MATCH` con mano inicial `1_espada, 7_espada, 6_espada` (33 Envido), sin cartas duplicadas (`demo-perfect-hand.test.ts`), `DemoBotPolicy` aislada, `/demo` con `DemoGuideOverlay` 4 pasos y CTA a `/jugar` + `docs/DEMO_PERFECT_HAND.md`. |
| **LT-067A** | Academia Interactiva MVP (Comparador, Calculadora Visual, Simulador de Cantos y Señas) | P1 | `frontend-ui` + `gameplay` | `DONE` | `LT-064`, `LT-065` | `academy-engine.ts` conectado a `@liars-truco/shared` (`academy-engine.test.ts` 4/4), 4 módulos interactivos en `/valor-de-las-cartas`, `/calcular-envido`, `/reglas-del-truco` y `/senas-del-truco` + docs `ACADEMY_MASTER_PLAN.md`, `TRUCO_RULES_REFERENCE.md`, `SEO_CONTENT_ARCHITECTURE.md`, `INTERACTIVE_LEARNING_MODULES.md`. |
| **LT-067B** | Academia: Desafíos Tácticos y Escenarios de Mentira | P2 | `frontend-ui` | `DONE` | `LT-067A` | `academy-puzzles.ts` (4 escenarios con `game-core`), `TacticalPuzzlesWidget.tsx` con progreso en `localStorage`, integrado en `/reglas-del-truco` y testeado en `academy-puzzles.test.ts`. |
| **LT-067C** | Academia Post-Lanzamiento: Replays 3D de Manos Históricas con Don Renzo | P2 | `integration3d` | `BACKLOG` | `LT-067B` | Documentado en `docs/ACADEMY_MASTER_PLAN.md` (post-lanzamiento). |
| **LT-068** | Bot Difficulty Tiers, Distinct Skills & Random Matchmaking (`Novato` / `Astuto` / `Taimado` / `Leyenda`) | P1 | `gameplay` + `frontend-ui` | `DONE` | `LT-045` | `BOT_SKILL_PROFILES` y `pickRandomBotProfiles` en `packages/shared/src/bot-profiles.ts`, `BotPlayer` + `SocketGateway` con skills diferenciadas y asignación aleatoria (`bot-skill-tiers.test.ts` 2/2), selector `Nivel de Bots` en `LobbyView.tsx`. |
| **LT-069** | Props de Mesa, Cigarrillos, Humo, Vasos y Materiales PBR del Escenario | P1 | `dev3d` + `integration3d` | `DONE` | `LT-041` | `TableProps.tsx`: cenicero con cigarro horizontal + cigarrillo + 7 partículas billboard de humo reubicado al borde NNE (`[0.30, 0.013, -0.685]`) sin colisionar con el plato de monedas de `pulperia_table.glb`, props apoyados a `Y=0.013m` y vidrio con `depthWrite={false}` (verificado en `after_frame_001/021/029` y `typecheck`/`test`/`build`; mejoras adicionales de `.glb` continúan en `LT-106` y `LT-123`). |
| **LT-070** | Alineación Exacta Personaje–Silla–Mesa y Cero Clipping (Piernas, Cola, Brazos) | P1 | `dev3d` + `qa` | `DONE` | `LT-069` | `build_don_renzo_v4.py` (`pelvis` `(0, -0.040, -0.245)`, muslos horizontales y cola barrida a `+X` libre de barrotes) + `GLBCharacterLoader.tsx` (raíz V4 `[0, 0, 0]` a `0.83`); verificado en POV 2/3 (`after_frame_026/028/029`) apoyado al ras del almohadón (`0.43m`) y sin clipping. |
| **LT-071** | Selector de Cámaras Colapsable a la Izquierda y Encuadre para Señas Dinámicas | P1 | `frontend-ui` + `integration3d` | `DONE` | `LT-065` | Panel `PovSwitcher.tsx` colapsable a la izquierda (`[C]`) y `CameraController.tsx` calibrado (`fov: 48` en POV 1) para mantener laterales fuera del encuadre base y habilitar giro lateral futuro. |
| **LT-072** | Don Renzo V4 — Geometría de Cabeza, Sombrero con Orificios y Manos Articuladas | P2 | `dev3d` | `DONE` | `LT-070` | `build_don_renzo_v4.py` -> `el_zorro_v4_final.blend` -> `el_zorro_v4.glb` (`1,679,632` B, 62 huesos, 27,302 tris aprox): cráneo estilizado, chambergo calado sobre orejas, dedos/pulgar alineados y curvados en pinza de naipes (`qa_check` `pass: True` + `after_zorro_v4.webm`). |
| **LT-073** | Don Renzo V4 — Vestimenta Gaucha/Compadrito con Pliegues y Texturas PBR | P2 | `dev3d` + `art-director` | `DONE` | `LT-072` | Chaleco rayado, camisa de lino remangada, pañuelo criollo con rastra, faja/cinturón, botas, escarbadientes y texturas PBR empaquetadas en `build_don_renzo_v4.py` / `el_zorro_v4.glb` (verificado en `after_zorro_v4.webm`, `0` errores). |
| **LT-074** | Listado Público de Mesas Multi-Mesa (`GET /rooms` + `list_public_rooms`) | P1 | `server` + `shared` | `DONE` | `LT-022` | `PublicRoomSummary` en `packages/shared`, `RoomManager.listPublicRooms()`, endpoint `GET /rooms` (`no-store`) y evento Socket.io `list_public_rooms` sin filtrar manos ni tokens (`multi-table-and-rematch.test.ts`). |
| **LT-075** | Navegador de Mesas Abiertas en Vivo en `LobbyView.tsx` | P1 | `frontend-ui` | `DONE` | `LT-074` | Panel colapsable `Mesas Abiertas` en `LobbyView.tsx` con refresco en vivo, cupo (`playerCount/maxPlayers`), modo/puntaje y entrada en 1 clic. |
| **LT-076** | Matchmaking Rápido Online (`quick_match`) | P1 | `server` + `frontend-ui` | `DONE` | `LT-074` | `QuickMatchPayloadSchema` en `shared`, `RoomManager.findQuickMatchRoom`, evento `quick_match` (une a mesa abierta compatible o crea una nueva) y botón `Partida Rápida` en `LobbyView.tsx`. |
| **LT-077** | Revancha Instantánea en la Misma Mesa (`request_rematch`) | P1 | `server` + `frontend-ui` | `DONE` | `LT-022` | `GameRoom.restartRematch()`, evento `request_rematch` en `SocketGateway` y botón `Revancha en esta Mesa` en `RoundOutcomeBanner.tsx` al finalizar la partida. |
| **LT-078** | Motor Determinista de Llaves de Torneo (`game-core/tournament.ts`) | P1 | `gameplay` | `DONE` | `LT-001` | `createTournamentBracket`, `addTournamentParticipant` y `advanceTournamentMatch` para llaves eliminatorias de 4 y 8 jugadores (`tournament.test.ts`). |
| **LT-079** | `TournamentManager` en Servidor y Eventos Socket.io de Torneos | P1 | `server` + `shared` | `DONE` | `LT-078` | `TournamentManager` + eventos `create_tournament`, `join_tournament`, `list_tournaments`, `report_tournament_match` con broadcast `tournaments_updated` (`tournament-flow.test.ts`). |
| **LT-080** | Página `/torneos` con Llaves en Vivo y Creación de Torneos | P1 | `frontend-ui` | `DONE` | `LT-079` | `apps/web/src/app/torneos/page.tsx` + `TorneosClient.tsx`, enlace en `LobbyView.tsx` e indexación en `sitemap.ts`. |
| **LT-081** | Temporizador Anti-AFK Configurable por Mesa (`turnTimeoutMs`) | P1 | `server` + `shared` | `DONE` | `LT-022` | `turnTimeoutMs` opcional en `CreateRoomPayloadSchema`, auto-acción segura en `GameRoom.scheduleTurnTimeoutIfNeeded` y test `turn-timeout.test.ts`. |
| **LT-082** | Modo Espectador Seguro (`join_as_spectator` + `buildSpectatorView`) | P1 | `server` + `gameplay` | `DONE` | `LT-007` | `buildSpectatorView` en `sanitizer.ts` (`myHand: []`, acciones deshabilitadas), `join_as_spectator` en `SocketGateway` sin filtrar señas ni cartas (`spectator-privacy.test.ts`). |
| **LT-083** | Soporte Base Opcional de Regla `withFlor` en `MatchConfig` | P2 | `gameplay` | `DONE` | `LT-001` | Campo opcional `withFlor?: boolean` (default `false` preservado) en `MatchConfig` + `calculateFlor(cards)` en `envido.ts` (`flor.test.ts`). |
| **LT-084** | Niveles de Calidad WebGL (`Alta` / `Media` / `Baja`) | P1 | `integration3d` + `frontend-ui` | `DONE` | `LT-031` | Selector `qualityTier` en `SettingsModal.tsx` y `game-store.ts`, adaptando `dpr` y `shadows` en `GameScene.tsx` sin allocs en `useFrame`. |
| **LT-085** | Props de Mesa Enriquecidos en R3F (Fernet con Hielo + Humo Accesible) | P1 | `integration3d` | `DONE` | `LT-069` | `FernetGlass` con cubos de hielo en `TableProps.tsx` y control de `reduceEffects` en `AshtrayWithSmoke`. |
| **LT-086** | Selector de Estilo de Baraja (`Clásica` vs `Meme`) en `SettingsModal` | P1 | `frontend-ui` + `integration3d` | `DONE` | `LT-031` | `deckStyle` persistido en `localStorage` desde `SettingsModal.tsx` y leído dinámicamente por `CardTexture.ts`. |
| **LT-087** | Estadísticas Personales y Página `/ranking` | P1 | `frontend-ui` | `DONE` | `LT-025` | `player-stats.ts` (partidas, rachas, 33 de Envido), registro automático en `RoundOutcomeBanner.tsx`, `/ranking` y `sitemap.ts` (`player-stats.test.ts`). |
| **LT-088** | Replays Interactivos de Manos Históricas (`/academia/replays`) | P2 | `frontend-ui` | `DONE` | `LT-067B` | `/academia/replays` (`ReplaysClient.tsx`) con manos icónicas paso a paso, comentario táctico de Don Renzo y `sitemap.ts`. |
| **LT-089** | Medidor de Latencia / Ping en Vivo (`ping_check`) | P1 | `server` + `frontend-ui` | `DONE` | `LT-022` | Handler `ping_check` en `SocketGateway`, medición periódica en `SocketClient` y badge en vivo (`ms`) en `LobbyView.tsx`. |
| **LT-090** | Modal Accesible de Atajos de Teclado (`[?]`) en Partida | P2 | `frontend-ui` | `DONE` | `LT-065` | `KeyboardShortcutsModal.tsx` con `bindLayer` (`Esc`), botón `[?]` y atajo de teclado en `JugarClient.tsx`. |
| **LT-091** | Salida Limpia de Sala (`leave_room`) sin Cortar Transporte | P1 | `server` + `frontend-ui` | `DONE` | `LT-022` | Evento `leave_room` en `SocketGateway`, `socketClient.leaveRoom()` y test `leave-room.test.ts`. |
| **LT-092** | QA Integral de Build, Suite Completa y Walkthrough `/browser` | P0 | `qa` + `coordinator` | `DONE` | `LT-088`..`LT-091` | Validación completa `typecheck` + `test` + `build` + inspección `/browser` en `/jugar`, `/torneos`, `/ranking` y `/academia/replays`. |
| **LT-094** | Señas Dinámicas con Giro de Cabeza Lateral (POV 1–2) | P2 | `integration3d` + `gameplay` | `DONE` | `LT-071` | Giro de cabeza lateral en `CameraController.tsx` (`[A]`/`[D]` / `ArrowLeft`/`ArrowRight` / edge-pan) ampliado (`±1.05`) para ver señas dinámicas de rivales/compañero desde POV 1–2. |
| **LT-095** | Filtros de Mesas por Modo (1v1/2v2), Puntaje y Búsqueda por Anfitrión | P2 | `frontend-ui` + `server` | `DONE` | `LT-074` | Filtrar mesas públicas por `1V1`/`2V2`, `15`/`30` pts, estado (`WAITING` o `IN_GAME`) y nombre parcial del anfitrión. Ver cierre del 2026-12-13. |
| **LT-096** | Salas Privadas con Contraseña Opcional o Código Invitado-Only | P2 | `server` + `shared` | `BACKLOG` | `LT-075` | Flag `isPrivate` en `CreateRoomPayload` para excluir mesas privadas de `listPublicRooms` manteniendo acceso por código directo. |
| **LT-097** | Cola de Matchmaking con ELO / MMR y Balanceo de Nivel | P2 | `server` + `gameplay` | `DONE` | `LT-076` | `quick_match` con cola identificada/cancelable y MMR provisional autoritativo de sesión (inicio 1000, K=24, escala 400; promedio por equipo y límites 0–3000). Solo resultados humanos completos, una vez por generación; excluye bots, demo y abandono explícito. No usa estadísticas locales/migradas: reinicia con el proceso, sin ELO persistente ni identidad de cuenta (LT-108 pendiente). Ventana inicial ±100, +100 cada 10 s; espera máxima 120 s. Identidades con TTL/capacidad y protección de jugadores activos; recibos por sala liberados al destruirla. Ver cierre del 2026-12-13. |
| **LT-098** | Votación de Revancha con Confirmación de Todos los Jugadores y Cambio de Lado | P2 | `server` + `frontend-ui` | `DONE` | `LT-077` | Mostrar estado `1/2` o `2/4` listos para revancha antes de reiniciar automáticamente la mesa por unanimidad y alternar quién es mano. Ver cierre del 2026-12-13. |
| **LT-099** | Torneos Suizos y Doble Eliminación en `game-core` | P2 | `gameplay` | `BACKLOG` | `LT-078` | Extender `tournament.ts` con formato suizo de 3 rondas y desempate por Buchholz. |
| **LT-100** | Auto-Lanzamiento de Mesas Sincronizadas para Cada Cruce de Torneo | P2 | `server` | `BACKLOG` | `LT-079` | Al quedar `READY` un cruce de torneo, crear automáticamente una `GameRoom` dedicada y reportar el ganador al llegar a `MATCH_END`. |
| **LT-101** | Notificaciones In-App de Inicio de Cruce y Llave Visual SVG | P2 | `frontend-ui` | `BACKLOG` | `LT-080` | Conectar alertas en tiempo real cuando le toca jugar al usuario en `/torneos` y renderizar líneas de llave en SVG. |
| **LT-102** | Barra Visual de Cuenta Regresiva Anti-AFK en el HUD 3D | P2 | `frontend-ui` | `DONE` | `LT-081` | `TurnCountdownBar.tsx` montado en `JugarClient.tsx` con barra de progreso de turno de 20s y pulso urgente `<5s`. |
| **LT-103** | Lista de Espectadores Activos y Botón "Mirar Mesa" en Mesas Abiertas | P2 | `frontend-ui` + `server` | `DONE` | `LT-082` | Botón `Mirar` en `Mesas Abiertas` de `LobbyView.tsx` cuando la sala está `IN_GAME` y lista de espectadores activos. Ver cierre del 2026-12-13. |
| **LT-104** | Flujo Completo de Cantos de Flor / Contraflor en `TrucoEngine` | P2 | `gameplay` + `server` | `DONE` | `LT-083` | Implementar fases `FLOR`, `CONTRAFLOR` y `CONTRAFLOR_AL_RESTO` cuando `config.withFlor === true`.  Implementación opt-in de la variante documentada al final de este archivo: base Bonaerenses + adaptación de producto explícita para múltiples flores y declaración digital; no se afirma que sea la variante más popular. Motor, validación/ACK, bots/timeout y controles disponibles; desactivada por defecto. Ver cierre del 2026-12-15. |
| **LT-105** | Auto-Downgrade Dinámico de Calidad WebGL por FPS (< 35 FPS) | P2 | `integration3d` | `DONE` | `LT-084` | `WebGLTelemetrySampler` en `GameScene.tsx` baja automáticamente `HIGH -> MEDIUM -> LOW` tras 3 ventanas seguidas `< 35 FPS` sin allocs por frame. |
| **LT-106** | Texturas PBR y Cigarrillo Adicional en `pulperia_table.glb` (Blender) | P2 | `dev3d` | `BACKLOG` | `LT-085` | Refinar materiales PBR de botella, vaso y cenicero en Blender 5.3 sincronizados con `TableProps.tsx`. |
| **LT-108** | Ranking Global Persistente en Base de Datos (PostgreSQL / ELO Real) | P2 | `server` + `frontend-ui` | `BACKLOG` | `LT-087` | Persistir ELO y rachas en servidor con autenticación opcional para reemplazar el tablero local en `/ranking`. |
| **LT-109** | Exportación y Reproducción 3D Completa de Manos Guardadas en `/academia/replays` | P2 | `integration3d` + `gameplay` | `BACKLOG` | `LT-088` | Grabar eventos `GameDomainEvent` reales de una partida y reproducirlos sobre el canvas 3D de la pulpería. |
| **LT-110** | Alerta Visual de Reconexión y Pérdida de Paquetes (`> 250ms`) en HUD | P2 | `frontend-ui` | `DONE` | `LT-089` | Badge de latencia en `ScoreBoard.tsx` (verde `<150ms`, ámbar `<=250ms`, rojo pulsante `>250ms` y `Reconectando...`). |
| **LT-111** | Remapeo Personalizable de Atajos de Teclado en `SettingsModal` | P3 | `frontend-ui` | `DONE` | `LT-090` | `keybindings.ts` (`keybindings.test.ts` 4/4) persistido en `localStorage`, editor en `SettingsModal.tsx` y sincronizado en `RadialActionMenu.tsx` + `KeyboardShortcutsModal.tsx`. |
| **LT-112** | Confirmación Opcional al Abandonar Partida Activa con Penalidad Anti-Ragequit | P2 | `server` + `frontend-ui` | `DONE` | `LT-091` | Mostrar diálogo de confirmación al usar `leaveRoom()` durante `PLAYING_HAND` y registrar abandono. Ver cierre del 2026-12-15. |
| **LT-113** | Suite Playwright E2E Multi-Pestaña Automatizada en CI | P1 | `qa` | `DONE` | `LT-092` | `playwright.config.ts`, `e2e/multi-tab-match.spec.ts` (flujo real 2 pestañas `create_room` + `join_room` + partida 1v1) y job `e2e-multi-tab` en `.github/workflows/monorepo-quality.yml`. |
| **LT-114** | Glassmorphism Oscuro y Jerarquía Única de CTA en `LobbyView.tsx` | P1 | `frontend-ui` | `DONE` | `LT-065` | Glassmorphism `bg-[#0f0d0b]/75 backdrop-blur-md border-[#d4af37]/25` en botones secundarios; `▶ JUGAR` como único CTA esmeralda principal. |
| **LT-115** | Micro-Interacciones de Cámara 3D Vinculadas a Botones del Lobby | P2 | `integration3d` + `frontend-ui` | `DONE` | `LT-114` | Hover en `Mesa 2v2` panea a silla vacía frente al zorro (`CHAIR`) y en `Práctica 1v1` enfoca revólver/cartas (`TABLE_PROPS`) en `CameraController.tsx`. |
| **LT-116** | Showcase 3D "Los Parroquianos" Estilo Expedientes / Naipes Viejos | P2 | `frontend-ui` + `integration3d` | `DONE` | `LT-056` | Selector horizontal `Los Parroquianos` en `LobbyView.tsx` que carga al personaje elegido sentado en `NORTH_SEAT` en `AvatarLayer.tsx`. |
| **LT-117** | Modales Cuaderno de Pulpería en Footer y Banner "Copiar Link de Mesa" | P1 | `frontend-ui` | `DONE` | `LT-067A` | Modales estilo cuaderno de pulpería para los 4 links del footer en `LobbyView.tsx`, botón `Copiar Link de Mesa` junto a `SALÓN EN LÍNEA` y auto-lectura de `?sala=ABCD`. |
| **LT-118** | Espectadores Invitados con 3 Asientos Fijos Detrás de Cada Jugador | P1 | `server` + `integration3d` | `DONE` | `LT-082` | Permitir en partidas en vivo (ej. 2v2) que cada jugador invite hasta 3 espectadores ubicados detrás suyo entre él y su rival, con 3 POVs fijos sin movimiento libre y sin acceso a manos privadas. Invitación autoritativa por jugador, máximo tres reservas; cada asiento asignado corresponde a uno de tres POV fijos detrás del anfitrión, no selección libre de cámara. Invitación de un uso (2 min), reconexión por capacidad independiente (60 s de gracia); invitados activos conservan el asiento en revancha y se invalidan invitaciones pendientes. Cámaras y sillas procedurales de presentación; manos/deck privados y señas sin cambios. Ver cierre del 2026-12-15. |
| **LT-119** | Eliminar Sonido al Pulsar Botones de Envido o Truco | P1 | `frontend-ui` | `DONE` | `LT-031` | Eliminados `playTrucoStinger` y `playEnvidoStinger` en `AudioManager.ts` y clic de canto en `RadialActionMenu`. |
| **LT-120** | Reposicionar Cartel 3D de Cantos Detrás del Rival de Enfrente | P1 | `integration3d` | `DONE` | `LT-065` | Movido el cartel 3D de cantos en `GameEffectsDirector.tsx` al fondo detrás del rival de enfrente (`z: -1.65`, `scale: 0.26`) dentro del POV. |
| **LT-121** | Blender Rig/Malla Zorro: Orejas, Sombrero, Párpados y Asiento Adelantado | P1 | `dev3d` | `DONE` | `LT-072` | Reconstruido `Zorro_Eyelids` + `sk_lid` sin clipping ocular y curva asimétrica de parpadeo en `GLBCharacterLoader.tsx` (`after_frame_001` cerrado vs `005` abierto), `pelvis` adelantado (`>12cm` luz con respaldo) y orejas/sombrero firmes (`qa_check` `pass: True` + `after_zorro_v4.webm`). |
| **LT-122** | Reducir Diámetro de `pulperia_table.glb` para Ver Manos de Rivales en POV 1 | P1 | `dev3d` + `integration3d` | `BACKLOG` | `LT-071` | Achicar el diámetro de la mesa y acercar sillas laterales en Blender/R3F para que desde el primer POV se vean las manos/cartas de los rivales laterales. |
| **LT-123** | Props de Mesa en Blender 5.3 (Cigarrillos, Platos, Copas, Botellas y Revólver) | P2 | `dev3d` + `art-director` | `BACKLOG` | `LT-069` | Mejorar geometría y materiales PBR de cigarrillos, platos, cartas, copas, botellas y revólver en Blender. |
| **LT-124** | Menú Radial SVG Concéntrico en Esquina Inferior Derecha (`RadialActionMenu.tsx`) | P1 | `frontend-ui` | `DONE` | `LT-065` | Reemplazada la barra inferior por menú radial cuarto-de-círculo SVG (`describeArc`/`describeSector`) con núcleo, Anillo 1 (4 categorías + Al Mazo 2-tap), Anillo 2 dinámico, Press-Drag-Release, atajos `[E]/[T]/[M]/[Q]/[G]` y `Bitácora` en `bottom-4 left-4`. |
| **LT-125** | Autenticación Guest-First con Soft Gates y Migración de Sesión (`useAuth.ts`, `AuthModal.tsx`, `UserMenu.tsx`) | P1 | `server` + `frontend-ui` | `DONE` | `LT-091` | Implementado en `useAuth.tsx` (`useAuth.test.tsx` 8/8), `AuthModal.tsx`, `UserMenu.tsx`, Soft Gates en `LobbyView.tsx`, banner post-partida en `RoundOutcomeBanner.tsx` y `POST /auth/migrate` en `apps/server/src/server.ts`. |
| **LT-126** | Rediseño Landing Page "Noir Editorial / Pulpería Clandestina" y Easter Eggs Interactivos | P1 | `frontend-ui` | `DONE` | `LT-114` | Eliminar estética SaaS (navbar, tarjetas 01-03, cajas de contador, botones verdes y marquee). Sistema tipográfico Serif editorial (`Instrument Serif` / `Playfair Display`) + Monospace (`Courier Prime` / `JetBrains Mono`) sobre paleta `#090908` / `#EAE4D7` / `#7A756B` / acento `#C86D3B`. 4 bloques limpios sobre el canvas 3D: (A) Hero 100vh minimalista con wordmark + contador de 1 línea `12D · 23H · 23M · 49S` + título 2 líneas + `[ Pedir asiento → ]` + ocultar telemetría FPS salvo `?debug=1`; (B) "La Evidencia" asimétrica con 3 placas fotográficas desaturadas con doble-clic de lore + `[ ▶ Ver adelanto cinematográfico [00:48] ]`; (C) Cierre *"Reservá tu asiento."* + `[ + Agendar 01.12.2026 (.ics) ]`; (D) Footer hairline de 3 columnas + Easter Eggs (carta boca abajo 1 de Espadas `ESPADA1` y detector de teclado global `truco`/`envido`).  Implementación editorial en cuatro bloques, placas de archivo con controles nativos de lore, tráiler local de 48 segundos bajo demanda, calendario UTC (00:00 Argentina), secretos de presentación y FPS solo con `?debug=1`. Tipografía Instrument Serif (regular/cursiva) y JetBrains Mono cargada desde archivos locales con licencias OFL incluidas y procedencia fijada; sin solicitudes externas en build o ejecución, con respaldo del sistema. Ver cierre del 2026-12-15. |
| **LT-127** | Boca Articulada, Visemas de Habla y Lip-Sync Reactivo por Volumen y Tono (Pitch/RMS) | P1 | `dev3d` + `integration3d` | `DONE` | `LT-121` | **Completado**: Cavidad bucal + hueso `jaw` + 5 visemas (`mouthOpen`, `viseme_AA`, `viseme_OO`, `viseme_EE`, `talk_chatter`) compilados en `el_zorro_v4.glb` y `el_chancho_v4.glb` (QA Blender pass) y conducidos en `GLBCharacterLoader.tsx` vía `voice-telemetry.ts` sin allocs en `useFrame`. |
| **LT-128** | Chat de Voz en Mesa con Micrófono Abierto por Ráfagas y Cooldown Anti-Spam | P1 | `server` + `integration3d` + `frontend-ui` | `DONE` | `LT-127`, `LT-049` | **Completado**: `VoiceChatManager.ts` + `VoiceBurstControl.tsx` (`[V]`, ráfaga `4.5s`, cooldown `6s`, RMS/pitch pre-allocated `AnalyserNode`), rate-limiter autoritativo `VoiceBurstGate` + Zod `voice_burst_chunk` / `voice_burst` en `SocketGateway`, control de volumen y mute en `SettingsModal.tsx`. |
| **LT-129** | Texturizado Estilizado AA (Piel/Pelaje, AO, Sombras) y Sub-Huesos Finos en Manos/Articulaciones | P1 | `dev3d` + `art-director` | `BACKLOG` | `LT-073`, `LT-121` | Elevar acabado sobre look plano/cerámico hacia estilizado AA (*Liar's Bar* / *Buckshot Roulette*): mapas UV horneados 512–1024px (albedo painterly en hocico/mejillas/cola/nudillos, normal map de pelaje y tela, roughness diferenciado — cinta `0.35`, paño chambergo `0.9`, rastra `metalness 0.9 / roughness 0.2`, piel de hocico `0.45` — y Ambient Occlusion horneado en uniones cuello-pañuelo, sombrero-cabeza y chaleco-camisa), más sub-huesos de deformación fina (`forearm_twist.L/R`, arco metacarpiano en palma, 3 falanges completas por dedo y huesos/correctivos labiales). |
| **LT-130** | Pulido Cinemático de Movimientos V4.5 (Saccades Oculares, Robo de Carta `hand.R`←`hand.L`, Dedos Reactivos) y Template de Rig Multi-Personaje | P1 | `dev3d` + `integration3d` | `BACKLOG` | `LT-052`, `LT-121` | (1) Saccades independientes en `eye.L`/`eye.R` (~60ms) seguidas con *lag* por `neck`+`head` (~120ms) y *fleshy eyelids* (micro-seguimiento de párpado al mirar arriba/abajo); (2) Coreografía real de tirar carta donde `hand.R` cruza al abanico de `hand.L`, descuenta carta al agarrarla (~300ms) y `PlayedCards.tsx` nace desde la posición mundial de `hand.R`; (3) Articulación aditiva de falanges (`REORGANIZE_FAN`, índice extendido en `EMOTE_POINT_RIVAL`, tamborileo) y transferencia de peso en `spine.01/02` + `clavicle.L/R`; (4) Extraer módulo reutilizable `shared_character_rig_v4.py` (62 huesos, skinning, morphs y perfiles de personalidad Zorro/Carpincho/Yaguareté/Lechuza) para acelerar un ~75–80% `LT-022`..`LT-024`. |
| **LT-131** | Manos en Primera Persona Riggeadas del Personaje Elegido (`FirstPersonArms.tsx` + Blender) | P1 | `dev3d` + `integration3d` | `BACKLOG` | `LT-130` | Exportar antebrazos, mangas y manos riggeadas (`< 450 KB`) para el asiento Sur que coincidan con el personaje elegido y sujeten las 3 cartas de `LocalPlayerHand.tsx`, eliminando la referencia rota a `psx_first_person_arms.glb`. |
| **LT-132** | Micro-Expresiones de Tensión Psicológica ("Poker Tells" Reactivos a Mentiras y Envido) | P2 | `dev3d` + `gameplay` | `BACKLOG` | `LT-130` | Micro-gestos sutiles en `CharacterAnimationController.ts` y shape keys (entrecerrar ojos, tragar saliva, tensión en orejas, desvío de mirada) al cantar/recibir Envido o Truco alto, modulados por tier de bot (`Novato` se delata más, `Leyenda` cara de piedra). |
| **LT-133** | Física Secundaria Suave (Spring Bones) en Orejas, Pañuelo, Cadena de Reloj y Sombrero | P2 | `integration3d` | `BACKLOG` | `LT-052` | Solver liviano de *damped spring bones* en `GLBCharacterLoader.tsx` (0 allocs en `useFrame`) para que `earL`/`earR`, puntas del pañuelo y cadena del reloj tengan inercia natural al girar la cabeza, reírse o golpear la mesa. |
| **LT-134** | Animación de Barajar, Cortar el Mazo y Repartir en Vivo por el Jugador Mano | P2 | `dev3d` + `integration3d` | `BACKLOG` | `LT-130` | Clip `DealCards` en Blender sincronizado con `ROUND_STARTED` y `TableDeck3D.tsx` para que el avatar que es *mano* tome el mazo, permita el corte y reparta las 3 cartas alternadas con movimiento real de brazos. |
| **LT-135** | Desgaste Visual Progresivo en Partida ("Tensión de Mesa" en Falta Envido y Ruleta) | P3 | `dev3d` + `integration3d` | `BACKLOG` | `LT-129` | Evolucionar el estado visual del personaje y su rincón de mesa al avanzar a *Buenas* o *Ruleta Rusa* (chambergo inclinado hacia atrás, más colillas en el cenicero, vaso de fernet bajando de nivel). |
| **LT-136** | Física de Arrastre con Inercia, Inclinación por Velocidad y Golpe de Naipe ("Matar") en el Paño | P1 | `integration3d` | `DONE` | `LT-052` | En `LocalPlayerHand.tsx` y `PlayedCards.tsx`: *pitch/roll* proporcional a la velocidad del puntero al arrastrar, vuelo parabólico con *spin* en Z al soltar, y gesto de golpe fuerte sobre el paño (con motas de polvo) al matar con cartas bravas. Ver cierre del 2026-12-15. |
| **LT-137** | Contabilización Física con Porotos, Garbanzos o Fósforos 3D Apilables sobre la Mesa | P2 | `dev3d` + `integration3d` | `BACKLOG` | `LT-041` | Modo diegético de fósforos o porotos 3D físicos en el rincón de cada equipo que arman los cajones de 5 puntos (*Malas* y *Buenas*) sobre el paño con animación al sumar tantos. |
| **LT-138** | Clima Exterior Nocturno en la Pulpería (Tormenta Pampeana, Relámpagos y Oscilación de Faroles) | P2 | `integration3d` | `BACKLOG` | `LT-020` | Oscilación pendular suave en faroles colgantes de `pulperia_noir.glb`, sonido de lluvia tras los postigos y relámpagos ocasionales sincronizados con `VALE_CUATRO`, `FALTA_ENVIDO` y `RUSSIAN_ROULETTE_PUNISHMENT`. |
| **LT-139** | Parroquianos de Fondo Vivientes en Mostrador (Siluetas Noir Instanciadas de Bajo Costo GPU) | P3 | `dev3d` + `integration3d` | `DONE` | `LT-034` | `BarPatronsInstanced.tsx`: 7 parroquianos sentados en banquetas libres + 1 cantinero en barra renderizados en 4 `InstancedMesh` (`castShadow=false`, `useFrame` zero-alloc), ocultando la banqueta ocupada por el jugador local en Free-Roam. Verificado en navegador (`>= 90 FPS`, 0 errores). |
| **LT-140** | Interacción Diegética con Props Propios en Espera (Tomar Trago de Fernet, Pitada de Pucho) | P3 | `integration3d` | `BACKLOG` | `LT-069` | Permitir clickear el vaso propio, cenicero o caja de fósforos durante el turno rival para disparar una micro-animación en primera/tercera persona con cooldown y Foley real sin mutar el estado de juego. |
| **LT-141** | Espacialización 3D Binaural Web Audio (`PannerNode` HRTF) Vinculada al Giro de Cámara (`[A]`/`[D]`) | P1 | `audio-director` + `integration3d` | `DONE` | `LT-094`, `LT-128` | **Completado**: `AudioManager.createSpatialVoiceNode` + `syncListenerOrientation` sincronizado desde `CameraController.tsx` (`useFrame`) usando rotación relativa por asiento (`resolveRelativeSeat3DPos`), validado en `voice-burst-math.test.ts`. |
| **LT-142** | Procesamiento DSP "Acústica de Pulpería" y Limiter Anti-Gritos para Chat de Voz (`LT-128`) | P1 | `audio-director` | `BACKLOG` | `LT-128` | Pasar el stream de voz por una cadena Web Audio (`ConvolverNode` de sala de madera + compresor + *brickwall limiter*) para que las voces suenen integradas en la pulpería y nunca saturen aunque alguien grite al micrófono. |
| **LT-143** | Variación Procedural de Foley por Jerarquía de Carta y Fuerza de Jugada | P2 | `audio-director` | `BACKLOG` | `LT-031` | Modular pitch, muestra y resonancia de `playCardHit` y `playTableKnock` según el peso de la jugada (apoyo seco en cartas chicas vs golpe grave de nudillos en caoba y vibración de cristal al matar con el 1 de Espadas). |
| **LT-144** | Música Dinámica Adaptativa por Capas (Guitarra Criolla y Bandoneón Noir según Tensión) | P2 | `audio-director` | `BACKLOG` | `LT-031` | Sistema de 3 stems sincronizados en `AudioManager.ts`: guitarra criolla mínima en ronda base, entrada de bandoneón/contrabajo tenso en `RETRUCO`/`FALTA_ENVIDO` o match-point, y corte a latido/madera en `RUSSIAN_ROULETTE_PUNISHMENT`. |
| **LT-145** | Reconocimiento Local Opcional de "Canto por Voz" ("Truco", "Envido", "Quiero", "Al Mazo") | P3 | `frontend-ui` + `audio-director` | `BACKLOG` | `LT-128` | Opción experimental (off por defecto) que detecta localmente palabras clave del Truco en el micrófono durante el turno propio y pre-selecciona o dispara el canto con confirmación visual en el HUD. |
| **LT-146** | Modo 3v3 "Pica-Pica" (6 Jugadores: Redonda + Duelos 1v1 Cruzados de 5 a 25 Pts) | P2 | `gameplay` + `server` + `integration3d` | `BACKLOG` | `LT-045` | Extender `game-core`, `shared`, `server` y mesa 3D a 6 asientos con alternancia reglamentaria entre manos *Redondas* (6 jugadores) y manos *Pica-Pica* (3 duelos 1v1 simultáneos frente a frente entre los 5 y 25 puntos). |
| **LT-147** | Variante "Supervivencia 2 vs 1" en 2v2 tras Eliminación en Ruleta Rusa ("Truco Gallo") | P2 | `gameplay` + `server` | `BACKLOG` | `LT-011`, `LT-030` | Modo opcional en `game-core` donde, si un jugador de 2v2 cae eliminado por el revólver, su compañero continúa jugando las manos restantes solo contra los 2 rivales en vez de terminar la partida en el primer disparo. |
| **LT-148** | Regla Opcional "Truco con Muestra" (Variante Litoral / Uruguaya con Piezas Dinámicas) | P3 | `gameplay` + `server` | `BACKLOG` | `LT-083` | Flag `withMuestra?: boolean` en `MatchConfig` que voltea una carta de *muestra* al repartir y habilita la jerarquía de *piezas* (2, 4, 5, 11 y 10 del palo de la muestra) y cálculo de Flor/Envido con piezas, preservando el Truco Argentino clásico por defecto. |
| **LT-149** | Regla "El Envido Está Primero" (Interrupción Reglamentaria de Truco con Envido en 1ª Carta) | P1 | `gameplay` + `server` | `DONE` | `LT-001` | Soportar y testear en `packages/game-core` la interrupción donde, si el jugador A canta `TRUCO` en 1ª baza antes de jugarse el Envido, el equipo B puede responder `ENVIDO`/`REAL ENVIDO`/`FALTA ENVIDO`, posponiendo o anulando el Truco hasta cerrar el tanto. Verificado: score original de Envido tras una carta jugada, interrupción por equipo desafiado, suite completa 40/59/78, typecheck y build. |
| **LT-150** | Jugada de "Carta Tapada" (Tirar Naipe Boca Abajo en 2ª o 3ª Baza sin Revelar Palo/Tanto) | P2 | `gameplay` + `server` + `integration3d` | `BACKLOG` | `LT-038` | Permitir en `play_card` el flag opcional `faceDown: true` en 2ª o 3ª baza (la carta pierde la baza automáticamente pero oculta los puntos del Envido/Flor a los rivales) con render boca abajo en `PlayedCards.tsx`. |
| **LT-151** | Memoria Psicológica en `BotPlayer` (Perfilado de Mentiras y Frecuencia de Bluff del Humano) | P1 | `gameplay` + `server` | `DONE` | `LT-068` | Hacer que `BotPlayer` registre en la sala cuántas veces cada rival humano mintió en Envido/Truco en manos previas y ajuste dinámicamente su umbral de call/fold y contra-bluff según ese historial. Verificado: revisión independiente y gates completos aprobados (40 core, 83 server, 103 web), typecheck/build y diff-check; memoria solo de evidencia pública. |
| **LT-152** | Coordinación Táctica 2v2 entre Bot Compañero y Humano mediante Señas Reales (`teammate_signal`) | P1 | `gameplay` + `server` | `DONE` | `LT-007`, `LT-068` | En 2v2 con compañero bot: (1) el bot envía señas privadas reales de sus cartas al humano al inicio de la mano, y (2) interpreta las señas que el humano le envía con `[Q]` para decidir si cantar Truco, dejar pasar ("venga") o matar. Verificado: revisión independiente y gates completos aprobados (40 core, 91 server, 103 web), typecheck/build/diff-check; aislamiento de señas probado por integración de servidor sin cambios de UI. |
| **LT-153** | Pausas Psicológicas Humanizadas y Fintas de Tiempo en Bots `Taimado` y `Leyenda` | P2 | `gameplay` + `server` | `DONE` | `LT-068` | Reemplazar el delay fijo del bot por curvas de vacilación realistas (respuesta rápida con juego obvio vs pausa tensa de 1.5–2.6s antes de clavar un *Retruco* o *Falta Envido* mentiroso). Verificado: revisión independiente y gates completos aprobados (40 core, 78 server, 103 web), typecheck/build; cambio solo de servidor sin UI nueva. |
| **LT-154** | Diálogos Cruzados Reactivos entre Parroquianos del Elenco (Banter de Mesa por Evento) | P2 | `audio-director` + `frontend-ui` | `BACKLOG` | `LT-022`..`LT-024`, `LT-051` | Disparar intercambios cortos de diálogo/bitácora específicos entre personajes (*El Zorro* vs *El Carpincho*, *El Yaguareté* vs *La Lechuza*) cuando uno le mata un 3 con el Ancho o lo descubre mintiendo con 20 de Envido. |
| **LT-155** | Modo Single-Player "Los 4 Parroquianos de la Pulpería" (Escalera de Jefes con IA Especializada) | P2 | `gameplay` + `frontend-ui` | `BACKLOG` | `LT-022`..`LT-024`, `LT-151` | Campaña offline/single-player de 4 mesas consecutivas enfrentando a *El Carpincho*, *La Lechuza*, *El Yaguareté* y *Don Renzo 'El Zorro'* con estilos tácticos únicos y desbloqueo de sello en el prontuario. |
| **LT-156** | Cuaderno Anotador Interactuable en Mesa (Zoom Diegético e Historial Mano por Mano) | P2 | `integration3d` + `frontend-ui` | `BACKLOG` | `LT-041` | Permitir clickear `TableScoreNotebook.tsx` sobre el paño para abrir/acercar las hojas del cuaderno con el desglose mano por mano (quién cantó Envido, puntos cantados, bazas y resultado). |
| **LT-157** | Medallón Físico de "Mano" sobre el Paño (Ficha de Bronce que Rota entre Asientos) | P1 | `integration3d` | `DONE` | `LT-038` | **Completado**: `ManoMedallion.tsx` montado en `GameScene.tsx` deslizándose con *damping* al sector relativo de `manoPlayerId` (`resolveManoSector` cubierto en `mano-medallion.test.ts` y verificado en browser QA). |
| **LT-158** | Sello y Revelación Diegética "Mostrar los Tantos" sobre el Paño al Cobrar Envido | P2 | `integration3d` + `server` | `BACKLOG` | `LT-038` | Cuando el ganador del Envido cobra los puntos al cierre de la mano, apoyar/voltear brevemente las 2 cartas del tanto sobre el paño con indicador diegético (`"32 DE ENVIDO"`) antes de recoger las cartas. |
| **LT-159** | Gestos Táctiles Nativos en Móvil (Swipe para Tirar/Matar, Edge-Swipe para Mirar Rivales y Háptica) | P1 | `frontend-ui` + `integration3d` | `IN PROGRESS` | `LT-065`, `LT-094` | En pantallas táctiles: *swipe* hacia el paño para jugar carta (*flick* rápido = golpear mesa), *swipe* horizontal superior para girar la vista hacia rivales/compañero (`[A]`/`[D]`) y feedback háptico (`navigator.vibrate`) en cantos. Ver avance del 2026-12-15; falta QA en dispositivo físico. |
| **LT-160** | Modo Daltónico y Alto Contraste para Palos Españoles e Indicadores de Señas (`SettingsModal`) | P2 | `frontend-ui` + `integration3d` | `DONE` | `LT-055` | Opción en `SettingsModal.tsx` que refuerza la distinción cromática/geométrica de Oro, Copa, Espada y Basto en `CardTexture.ts`. Indicador de señas sustituido por LT-152BIS. Ver cierre del 2026-12-15. |
| **LT-161** | Personalización Cosmética Ética (Dorsos de Baraja, Modelos de Porotos/Fósforos y Pañuelos/Rastras) | P2 | `frontend-ui` + `dev3d` | `BACKLOG` | `LT-061`, `LT-125` | Desbloqueo por partidas/logros (100% libre de apuestas reales o *pay-to-win*) de variantes de dorso de naipes, estilo de tantos en mesa y color de pañuelo/rastra del personaje. |
| **LT-162** | Exportador de "Jugada de la Partida" (Clip WebM / Link de Replay de 10s para WhatsApp y Redes) | P2 | `frontend-ui` + `integration3d` | `BACKLOG` | `LT-109` | Botón en `RoundOutcomeBanner.tsx` al finalizar una mano épica (ej. ganar *Falta Envido* mintiendo o sobrevivir la Ruleta) para descargar un clip `.webm` corto del canvas o copiar el link directo al replay 3D de esa mano. |
| **LT-163** | Historial de Rivalidades Directas ("Prontuario Head-to-Head" entre Jugadores en Lobby y Revancha) | P2 | `server` + `frontend-ui` | `BACKLOG` | `LT-087`, `LT-125` | Registrar y mostrar en el lobby/mesa el historial directo entre dos jugadores o parejas (`"Historial vs. rival: 8–5 · Último cruce: 15–13"`), reforzando la pica y las revanchas. |
| **LT-164** | Reacciones Diegéticas No-Intrusivas para Espectadores (`LT-118`: Murmullo de Bar Post-Baza) | P3 | `server` + `frontend-ui` | `BACKLOG` | `LT-118` | Permitir a los espectadores sentados detrás (`LT-118`) emitir reacciones de ambiente (aplauso corto, golpe de vaso o murmullo) **únicamente entre manos**, bloqueadas durante la baza activa para impedir que soplen señas. |
| **LT-165** | Ficha Diegética de Jugador ("Libreta de Enrolamiento / Expediente de Pulpería") | P3 | `frontend-ui` | `BACKLOG` | `LT-087`, `LT-116` | Modal estilo expediente antiguo al clickear un jugador en lobby o `/ranking`: apodo, parroquiano preferido, tasa de *bluffs* cantados, récord de 33 de mano y medallas de torneos. |
| **LT-166** | Instancing Unificado (`THREE.InstancedMesh`) para Mazo, Cartas de Rivales y Fósforos | P1 | `integration3d` | `BACKLOG` | `LT-033`, `LT-034` | Agrupar las 40 cartas del mazo (`TableDeck3D`), los abanicos boca abajo de los 3 asientos rivales y los fósforos del anotador en `InstancedMesh`, reduciendo ~25–35 *draw calls* por frame. |
| **LT-167** | Pre-Compilación Asíncrona de Shaders (`gl.compileAsync`) y Warm-Up en Lobby | P1 | `integration3d` | `BACKLOG` | `LT-034` | Ejecutar `gl.compileAsync(scene, camera)` en el lobby antes de iniciar la mano para eliminar cualquier micro-stutter al aparecer por primera vez el humo, los carteles 3D de cantos o el revólver de Ruleta Rusa. |
| **LT-168** | Rate-Limiting Autoritativo y Token-Bucket en Servidor para Ráfagas de Voz (`LT-128`) y Emotes | P1 | `server` + `shared` | `BACKLOG` | `LT-128` | Validar en `SocketGateway` y `GameRoom` la duración máxima de micrófono abierto (~4–5s) y el cooldown obligatorio (~5–8s), descartando en servidor cualquier paquete de voz/telemetría fuera de ventana. |
| **LT-169** | Fuzzing Determinista de `packages/game-core` (10.000 Manos Aleatorias con Invariantes de Privacidad) | P1 | `gameplay` + `qa` | `BACKLOG` | `LT-007`, `LT-008` | Suite de *property-based testing* en `packages/game-core` que corre 10.000 manos con seeds deterministas (`1v1`, `2v2`, Flor, interrupciones de Envido, idas al mazo) verificando invariantes de puntaje, turnos y `buildPlayerView`. |
| **LT-170** | Test Automatizado de Regresión Geométrica y Rigging 3D en CI (Altura de Silla, Agarre `handL`, Blink) | P1 | `qa` + `integration3d` | `BACKLOG` | `LT-070`, `LT-121` | Test automatizado en Vitest que carga `el_zorro_v4.glb`, evalúa `Sitting` frame 1 y verifica que `detectedLeftHand` y los 11 huesos clave existan, la pelvis quede a `±1.5 cm` de `Y = -0.23m`, la cola no toque el AABB del respaldo y `blink` cierre `> 90%`. |
| **LT-171** | Modelado Modular del "Gran Salón de la Pulpería" en Blender 5.2 (Nave Larga para 12–20 Mesas y Zonas) | P1 | `dev3d` + `art-director` | `DONE` | `LT-020`, `LT-033` | `assets-src/blender/build_pulperia_grand_hall.py` -> `pulperia_grand_hall.blend` y `apps/web/public/models/pulperia_grand_hall.glb` (`2.08 MB`, `15.116 tris`, `qa_pass: True`, `0` errores). Nave `32m x 12.4m`, barra `19m` + 10 banquetas, zona Oeste, alcoba VIP `El Reservado` y puertas vaivén verificados visualmente en lookdev y WebGL. |
| **LT-172** | Feed Autoritativo `lobby_hall_snapshot` en Servidor (Espejo en Vivo de 10–20 Partidas Activas Sin Fugas) | P1 | `server` + `shared` | `DONE` | `LT-074`, `LT-125` | Esquemas Zod en `packages/shared/src/socket-events.ts`, `buildLobbyHallSnapshot` en `RoomManager` y eventos `subscribe_hall` / `get_hall_snapshot` / `send_hall_chat` / `table_activity_pulse` en `SocketGateway` con cooldown y 0 exposición de cartas o `sessionToken` (verificado en `hall-feed-privacy.test.ts`). |
| **LT-173** | Renderizado 3D de 10–20 Mesas con Partidas Reales en Simultáneo (`InstancedMesh` + 3 Niveles de LOD) | P1 | `integration3d` | `DONE` | `LT-166`, `LT-171`, `LT-172` | `HallTablesInstanced.tsx` + `hall-layout.ts`: 15 mesas satélite (`slots 1..15`, respetando slot 0 hero en `(0,0)`) vía `InstancedMesh` sin sombras y 3 tiers de LOD (`computeAvatarLodTier`) reactivos a `hallSnapshot`/`hallPulses`; QA en vivo a `90–164 FPS` y 0 errores. |
| **LT-174** | Modo "Caminar la Pulpería" (`Free-Roam` WASD / Click-to-Walk en PC, Sillas In-Situ, Barra y Fallback) | P2 | `integration3d` + `frontend-ui` | `DONE` | `LT-118`, `LT-173` | `FreeRoamController.tsx` + `FreeRoamHud.tsx` + CTA `"Caminar la Pulpería"` en `LobbyView.tsx`: movimiento WASD/flechas, click-to-walk, colisiones 2D (`resolveFreeRoamCollision`), banquetas de barra con chat en vivo, inspector de mesa (`Unirse`/`Espectar`) y atajos 1-clic. Verificado sin regresión sobre POV 1 2v2 (`LT-152BIS`). |
| **LT-175** | Estaciones Diegéticas Interactivas en el Bar (Mostrador, Pizarra de Torneos, Academia y Mesa VIP `El Reservado`) | P2 | `dev3d` + `integration3d` + `frontend-ui` | `DONE` | `LT-080`, `LT-171`, `LT-174` | `HallInteractiveStations.tsx` + modales en `FreeRoamHud.tsx`: las 5 estaciones (`El Mostrador`, `La Pizarra de Tiza`, `La Mesa del Maestro` con mano guiada, `Cuadro de Honor` y `El Reservado` con reglas sin dinero real y modo espectador) verificadas en tests y navegador. |
| **LT-176** | Economía Virtual de Circuito Cerrado ("Fichas de Pulpería"), Mercado Pago, TyC y Compliance Santa Fe | P2 | `server` + `frontend-ui` + `coordinator` | `BACKLOG` | `LT-061`, `LT-108`, `LT-161`, `LT-175` | Implementar economía cerrada sin cash-out ni transferencia P2P (`docs/VIRTUAL_ECONOMY_AND_TYC_ROADMAP.md`): compra de fichas virtuales no canjeables y cosméticos vía Mercado Pago Checkout Pro + webhook firmado/idempotente, ledger inmutable en PostgreSQL, bonus diario gratuito, detección básica de *chip-dumping* y página `/terminos` (+18, bien digital sin valor monetario ni retiro conforme Ley Santa Fe 14.235 / Art. 301 bis CP / TyC Mercado Pago), sujeta a validación legal previa. |

---

## Expansión futura — 30 LTs adicionales (`LT-177`..`LT-206`)

**Estado:** propuestas `BACKLOG`, no autorización de implementación ni de despliegue. Esta ampliación complementa, no reemplaza, los tickets anteriores y conserva sus dependencias y estados (incluido LT-112). No incluye modelado ni edición de assets en Blender, apuestas reales, cash-out ni migración de stack.

**Base de selección:** se inventariaron los Markdown propios del repositorio y se cruzaron los planes `MASTER_PLAN.md`, `ROADMAP.md`, `ACADEMY_MASTER_PLAN.md`, `LAUNCH_PLAN.md` y `LAUNCH_CHECKLIST.md` con los documentos de reconexión, privacidad, capacidad, rendimiento y assets. `README.md`, `CHECKPOINT.md` y `CURRENT_STATE.md` aportan contexto histórico, no prueba de ejecución actual. Las guías de SEO, monetización y producción artística se revisaron para evitar duplicar sus hojas de ruta; no se agregan sus entregables otra vez. Los kits importados, dependencias y cachés no son autoridad del producto. Se contrastaron selectivamente los contratos, listado de salas, cliente de red, ajustes y módulos de academia reales.

**Separación de alcance:** ya existen ping/reconexión, anti-AFK, remapeo, calidad automática, academia y replay básico. Los nuevos tickets agregan capacidades concretas sobre esas bases; no vuelven a declararlas pendientes. Antes de ejecutar cada ticket se debe revalidar su brecha contra el código vigente. Una dependencia `BACKLOG` sigue siendo bloqueante; nada en esta sección la declara completada. Cambios de contratos se implementan secuencialmente `shared → server → web` y cualquier persistencia o configuración operativa nueva requiere aprobación de diseño/entorno.

### A. Claridad y control durante la partida

| ID | Título | Prioridad | Owner | Estado | Dependencias | Aceptación verificable |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **LT-177** | Explicación Contextual de Acciones No Disponibles | P1 | `server` + `frontend-ui` | `BACKLOG` | `LT-149`, `LT-090` | Mostrar motivos tipados para cantos bloqueados (turno, ventana cerrada o respuesta pendiente), derivados del servidor; tests contrastan motivo y acción permitida sin revelar cartas ajenas. |
| **LT-178** | Resumen de Reglas de Mesa Antes de Sentarse | P1 | `frontend-ui` | `BACKLOG` | `LT-095`, `LT-104` | Presentar puntaje, Flor, tiempo de turno y privacidad vigentes en un resumen accesible previo a unirse; comprobar que coincide con la configuración autoritativa y no permite modificarla al invitado. |
| **LT-179** | Confirmación de Carta Seleccionada para Control por Teclado | P1 | `frontend-ui` + `integration3d` | `BACKLOG` | `LT-111` | Modo opcional seleccionar con flechas y confirmar con Enter, con nombre accesible de carta propia; Escape cancela sin emitir comando y un cambio de turno invalida la selección. No reemplaza el arrastre de LT-136. |
| **LT-180** | Bloqueo Visual de Acciones Mientras Esperan ACK | P1 | `frontend-ui` | `BACKLOG` | `LT-008` | Mostrar estado pendiente por acción de juego, impedir doble envío accidental y liberar por ACK/error/timeout sin inventar un resultado local; tests cubren ACK tardío y cambio de partida. |
| **LT-181** | Resumen Accesible del Último Canto y su Respuesta | P2 | `frontend-ui` | `BACKLOG` | `LT-042`, `LT-149` | Mantener una línea consultable de quién cantó, qué respuesta falta y tantos en disputa, también tras reconectar; validarla para Truco suspendido por Envido sin duplicar el historial de LT-156. |
| **LT-182** | Explicación de Pardas al Resolver una Mano | P2 | `gameplay` + `frontend-ui` | `BACKLOG` | `LT-001`, `LT-042` | Proyectar el motivo de desempate calculado por el motor (primera, segunda o mano), con ejemplos de triple parda y sin recalcular el ganador en web; pruebas cubren todas las ramas mostradas. |

### B. Aprendizaje y accesibilidad sin alterar la competencia

| ID | Título | Prioridad | Owner | Estado | Dependencias | Aceptación verificable |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **LT-183** | Laboratorio de Resolución de Pardas en Academia | P2 | `gameplay` + `frontend-ui` | `BACKLOG` | `LT-067A`, `LT-182` | Construir un ejercicio de tres bazas con empate y mano seleccionables usando el resolutor puro; incluir corrección explicada y pruebas de combinaciones, sin conectar a una sala real. |
| **LT-184** | Práctica Dirigida de Ventanas de Envido y Truco | P2 | `gameplay` + `frontend-ui` | `BACKLOG` | `LT-067B`, `LT-149` | Añadir escenarios de primera carta propia, interrupción y restauración de Truco con comandos reales del motor; evaluar decisiones legales, no adivinar manos rivales. |
| **LT-185** | Ayuda de Partida Solo para Práctica Privada | P2 | `server` + `frontend-ui` | `BACKLOG` | `LT-064`, `LT-068` | Permitir consejos solicitados en práctica contra bots con etiqueta visible; servidor impide activarlos en mesas humanas o ranked. Tests prueban que no cambia cartas ni resultados. |
| **LT-186** | Texto y HUD Escalables sin Tapar la Mano | P1 | `frontend-ui` + `integration3d` | `BACKLOG` | `LT-065`, `LT-055` | Ajuste de escala de HUD independiente del canvas; comprobar 200% de texto y viewport de 390 px sin ocultar cartas, confirmaciones ni foco. Mantener estado al recargar. |
| **LT-187** | Ruta de Juego Semántica para Lector de Pantalla | P1 | `frontend-ui` | `BACKLOG` | `LT-179`, `LT-055` | Exponer mano propia, turno, marcador y cantos como controles/estado semánticos equivalentes al canvas; una partida de prueba debe poder jugarse sin inspección visual y sin anunciar manos rivales. |
| **LT-188** | Mezcla de Audio Mono y Alertas No Auditivas | P2 | `audio-director` + `frontend-ui` | `BACKLOG` | `LT-031`, `LT-160` | Preferencia mono y equivalentes visuales para avisos críticos; demostrar que ningún turno/canto requiere estéreo o sonido para reconocerse y que las señas siguen siendo privadas. |

### C. Continuidad multijugador y consentimiento

| ID | Título | Prioridad | Owner | Estado | Dependencias | Aceptación verificable |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **LT-189** | Conflicto de Sesión Abierta en Dos Pestañas | P1 | `server` + `frontend-ui` | `BACKLOG` | `LT-008` | Mostrar una salida explícita a la pestaña desplazada por reconexión, sin bucles automáticos de recuperación entre pestañas; test de dos clientes con el mismo token conserva un único dueño del asiento. |
| **LT-190** | Reconciliación de Estado Perdido Durante Red Inestable | P1 | `server` + `frontend-ui` | `BACKLOG` | `LT-008`, `LT-098` | Detectar saltos o snapshots obsoletos y solicitar resincronización autoritativa con presupuesto acotado; pruebas con eventos perdidos/reordenados conservan turno, versión y generación sin repetir comandos. |
| **LT-191** | Contrato de Compatibilidad de Protocolo Cliente–Servidor | P1 | `shared` + `server` + `frontend-ui` | `BACKLOG` | `LT-057` | Negociar versión compatible al conectar y mostrar actualización requerida si no lo es; impedir entrar en partida incompatible y probar cliente antiguo contra servidor nuevo sin mutación parcial. |
| **LT-192** | Recuperación de Invitación Caducada con Contexto Útil | P2 | `frontend-ui` + `server` | `BACKLOG` | `LT-096`, `LT-117` | Diferenciar sala inexistente, llena, privada o finalizada sin exponer sus datos; ofrecer volver a mesas o crear otra, limpiando códigos inválidos y sin reintentar indefinidamente. |
| **LT-193** | Consentimiento de Asientos y Equipos Antes de Iniciar 2v2 | P1 | `server` + `frontend-ui` | `BACKLOG` | `LT-045` | Mostrar compañero/rivales y exigir preparación de cada humano antes de empezar; cambiar configuración o equipo invalida votos, bots están listos y un invitado no puede mover a terceros. |
| **LT-194** | Cancelación Explícita de Búsqueda de Matchmaking | P1 | `server` + `frontend-ui` | `BACKLOG` | `LT-097` | Cancelar una búsqueda por identificador aun con ACK tardío; pruebas de cancelación/emparejamiento simultáneo dejan al jugador en como máximo una mesa y nunca lo incorporan silenciosamente. |

### D. Seguridad operacional y soporte reproducible

| ID | Título | Prioridad | Owner | Estado | Dependencias | Aceptación verificable |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **LT-195** | Cuotas de Creación y Búsqueda de Salas por Cliente | P1 | `server` | `BACKLOG` | `LT-074`, `LT-076` | Complementar el límite global de salas con cuotas acotadas de creación/listado/quick-match y expiración de claves; probar ráfagas sin bloquear reconexión válida ni confiar en identificadores declarados por cliente. No duplica voz/emotes de LT-168. |
| **LT-196** | Presupuesto de Suscripciones y Espectadores por Sala | P1 | `server` + `shared` | `BACKLOG` | `LT-103`, `LT-118` | Limitar observadores globales y por mesa con rechazo tipado y limpieza al desconectar; prueba de saturación no consume asientos ni interrumpe jugadores existentes. Separar este presupuesto de los tres invitados por jugador. |
| **LT-197** | Drenaje de Instancia Antes de Mantenimiento | P1 | `server` + `frontend-ui` | `BACKLOG` | `LT-066` | Modo operativo autorizado rechaza salas nuevas y comunica mantenimiento sin cortar partidas activas hasta plazo definido; prueba con reloj inyectable y rollback del modo. No promete sobrevivir a un reinicio sin persistencia. |
| **LT-198** | Diagnóstico Exportable Sanitizado desde Ajustes | P2 | `frontend-ui` + `qa` | `BACKLOG` | `LT-089`, `LT-084` | Exportación voluntaria de versión, capacidad gráfica y resumen de errores acotado; tests de esquema excluyen tokens, nombres, cartas, chats y URLs con códigos. Mostrar vista previa antes de descargar. |
| **LT-199** | Métricas Operativas de Colas y ACK sin Datos de Juego | P1 | `server` + `qa` | `BACKLOG` | `LT-008`, `LT-066` | Medir latencia de cola, comandos rechazados por categoría y ACK timeout con agregados; límite de cardinalidad probado y sin IDs de jugador/sala, manos ni cuerpos de payload en métricas. Acceso operativo no público. |
| **LT-200** | Ensayo de Carga Socket.IO con Clientes Deterministas | P1 | `qa` + `server` | `BACKLOG` | `LT-195`, `LT-199` | Harness opt-in con concurrencia/duración tope y seeds reproducibles mide p95 de ACK y memoria, declara máquina y escenario y verifica privacidad; nunca apunta a producción sin aprobación ni fija capacidad por estimación. |

### E. Rendimiento sostenido y calidad de entrega

| ID | Título | Prioridad | Owner | Estado | Dependencias | Aceptación verificable |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **LT-201** | Recuperación de Pérdida de Contexto WebGL | P1 | `integration3d` + `frontend-ui` | `BACKLOG` | `LT-084` | Ante `webglcontextlost`, mostrar estado claro y restaurar recursos sin abandonar la sesión; prueba de pérdida/restauración mantiene mano/turno del servidor y ofrece recarga si no se recupera. |
| **LT-202** | Ahorro de Render en Pestaña Oculta | P2 | `integration3d` + `audio-director` | `BACKLOG` | `LT-034`, `LT-105` | Reducir trabajo de presentación y audio no esencial al ocultarse el documento, manteniendo transporte y autoridad del servidor; al volver resincronizar sin reproducir una ráfaga de efectos viejos. Medir antes/después. |
| **LT-203** | Regresión de Memoria por Ciclos de Entrada y Salida | P1 | `qa` + `integration3d` | `BACKLOG` | `LT-091`, `LT-103` | Ejecutar ciclos acotados lobby/partida/espectador y comparar listeners, timers y recursos GPU tras estabilización; fallar ante crecimiento retenido reproducible, sin usar FPS como sustituto de memoria. |
| **LT-204** | Matriz Visual Automatizada de HUD y Estados Críticos | P1 | `qa` + `frontend-ui` | `BACKLOG` | `LT-113`, `LT-160`, `LT-186` | Capturas deterministas de cantos, reconexión, revancha y modales en desktop/móvil/alto contraste; separar animaciones volátiles y exigir revisión humana de cambios de baseline, sin actualizar snapshots automáticamente. |
| **LT-205** | Catálogo Versionado de Evidencia y Estado de LTs | P2 | `coordinator` + `qa` | `BACKLOG` | `LT-092` | Comprobador de documentación detecta IDs duplicados, dependencias inexistentes y DONE sin referencia a evidencia/revisión; reporta divergencias históricas de README/CHECKPOINT sin reescribirlas ni inventar PASS. |
| **LT-206** | Preflight Local sin Colisión entre Build y Servidor Dev | P1 | `qa` + `coordinator` | `BACKLOG` | `LT-113`, `LT-066` | Detectar Next dev activo antes de build que comparte `.next`, pedir detenerlo o usar salida aislada aprobada y comprobar luego assets/hidratación/Socket.IO; pruebas reproducen el conflicto sin matar procesos ajenos. |

**Cierre futuro por ticket:** tests y typecheck de las capas afectadas, gates completos según las reglas del repositorio, revisión independiente y evidencia real de navegador/consola/red para UI. Una propuesta documentada no prueba que el comportamiento exista ni que los gates hayan pasado.

## Rendimiento medido sin degradación visual

| ID | Título | Prioridad | Owner | Estado | Dependencias | Aceptación verificable |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **LT-207** | Benchmark de Tiempos de Carga y Optimización Integral sin Pérdida de Calidad | P1 | `integration3d` + `frontend-ui` + `qa` | `BACKLOG` | `LT-033`, `LT-034`, `LT-054`, `LT-206` | Establecer baseline reproducible en build de producción (dispositivo, navegador, red y versión declarados), con caché fría/caliente y varias corridas: navegación a UI interactiva, descarga/decodificación de modelos y texturas, compilación de shaders/primera escena estable y tiempo hasta poder jugar. Medir p50/p95, bytes transferidos, tareas largas, frame time p95/p99, draw calls y memoria/VRAM estimada identificando sus límites. Priorizar cuellos de botella medidos y comparar antes/después bajo el mismo preset, resolución/DPR, iluminación, sombras, materiales, texturas, animaciones y postprocesado; no aceptar bajar calidad/FPS objetivo ni ocultar carga tras un indicador como mejora. Verificar equivalencia visual con capturas comparables y revisión humana, conservar rigs/morphs/señas y respuesta de controles, demostrar mejoras cuantificadas sin regresiones en partida, y añadir presupuestos de regresión basados en el baseline. Reutilizar LT-033/034/054 y LT-200/202 sin duplicarlos; sin modelado Blender ni nueva dependencia sin aprobación. |

## Analítica administrativa de producto y operación

| ID | Título | Prioridad | Owner | Estado | Dependencias | Aceptación verificable |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **LT-208** | Panel Administrativo de KPIs End-to-End y Mapas de Calor Agregados | P1 | `coordinator` + `server` + `frontend-ui` + `qa` | `BACKLOG` | `LT-060`, `LT-108`, `LT-125`, `LT-199`, `LT-207` | Épica futura por fases verificables: catálogo de eventos/fuentes y acceso seguro → ingesta reconciliable → embudos/operación → heatmaps y alertas. Cumplir el contrato detallado debajo; no considerar completa con gráficos de datos simulados ni interpretar “todos los KPIs” como captura indiscriminada. |

**Contrato de entrega por fases — LT-208**

1. **Fuentes y permisos antes del panel.** Mapear productores y consumidores reales: `apps/web/src/lib/analytics.ts` (LT-060), autenticación guest-first y `/auth/migrate` (LT-125), resultados autoritativos y abandonos (LT-112), revancha (LT-098), métricas agregadas (LT-199) y rendimiento de carga/gráficos (LT-207). Definir qué está disponible y qué falta: una identidad local o migración en memoria no demuestra registro autenticado persistente. La fuente autoritativa de registro y la autenticación administrativa verificada son prerrequisitos explícitos antes de publicar conversiones o habilitar acceso. Autorizar cada consulta/exportación en servidor con RBAC de mínimo privilegio, denegar por defecto y auditar accesos/cambios sin registrar secretos. Probar usuario anónimo, usuario común y rol administrativo revocado; ocultar la ruta en UI no es autorización.
2. **Diccionario e ingesta confiable.** Versionar esquema, `eventId`, significado, unidad, fuente, denominador y propietario de cada KPI; deduplicar reintentos y distinguir eventos del navegador de hechos del servidor. Definir identidad seudónima, sesiones, consentimiento aplicable, retención/borrado, atribución temporal y límites de cardinalidad. Registrar tiempos en UTC y mostrar zona seleccionada explícita (por defecto `America/Argentina/Buenos_Aires`); documentar eventos tardíos, cambios de día y porcentaje de muestra. Ningún token, email, contraseña, mano, mazo, seña privada o cuerpo de chat entra al pipeline. Validar con esquema allowlist y pruebas negativas; no afirmar cumplimiento legal sin revisión correspondiente.
3. **Embudo y experiencia de juego.** Consultar visitas → CTA → inicio de registro → éxito/fallo de registro validado → activación definida → inicio/final de partida → revancha y retención por cohortes. Mostrar únicos y eventos por separado, abandono/desconexión/reconexión, espera de matchmaking, duración y finalización; separar práctica/demo, bots y humanos, visitantes e identidades verificadas. Declarar ventanas de conversión/retención, sesiones sin consentimiento y cobertura incompleta para no presentarlas como ceros. Filtrar por período, versión, dispositivo/preset, modo 1v1/2v2 y origen de adquisición saneado, suprimiendo segmentos demasiado pequeños.
4. **Operación y rendimiento.** Integrar disponibilidad, errores por categoría, latencia de cola/ACK p50/p95/p99, timeouts y rendimiento frontend/WebGL de LT-199/207 sin duplicar su instrumentación. Diferenciar latencia de red de procesamiento y fallos de carga de fallos del juego. Publicar frescura, fuente, intervalo de agregación y estado sin datos en cada vista; paginar/acotar consultas y exportaciones autorizadas. Alertas con umbrales y presupuestos aprobados a partir del baseline, ventana mínima y deduplicación, no alarmas inventadas sin evidencia.
5. **Mapas de calor seguros.** Medir clic/tap y profundidad de scroll solamente en superficies UI explícitamente permitidas, con consentimiento cuando corresponda, muestreo declarado y agregación por área/componente y tamaño de pantalla. Excluir campos/formularios, coordenadas de cartas/manos, canvas de partida, chat privado y zonas de señas; sin session replay, capturas de pantalla del usuario ni reconstrucción de sesiones individuales. Verificar exclusión y minimización con tests; no mezclar layouts/versiones incompatibles ni exponer muestras pequeñas.
6. **Prueba de exactitud y cierre.** Dataset sintético determinista cubre visitas, registro fallido/exitoso, bots/humanos, partida terminada/abandonada, revancha, duplicados y eventos tardíos. Reconciliar conteos con las fuentes autoritativas y probar filtros, zona horaria, permisos, retención y exclusiones de heatmaps. Medir costo/latencia/frescura y límites con carga acotada; revisión independiente, gates del repositorio y QA real desktop/móvil antes de cerrar. LT-198 conserva su exportación voluntaria de diagnóstico: este panel no la reemplaza.

**Límite de alcance:** planificación, no implementación. Antes de ejecutar se divide la épica en unidades secuenciales `shared` → servidor → web y se valida el mapa de fuentes; nuevas dependencias, proveedores analíticos, almacenamiento o migraciones de arquitectura requieren aprobación. No habilitar accesos administrativos basándose en el estado de autenticación local del cliente.

---

## Salto Visual Noir, Iluminación, Materiales y Game Feel (`LT-209`..`LT-212`)

| ID | Título | Prioridad | Owner | Estado | Dependencias | Aceptación verificable |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **LT-209** | Variantes de Pelaje y Atuendo por Asiento + Mirada Intimidante y Sombrero en Tensión (`GLBCharacterLoader.tsx`) | P1 | `integration3d` + `dev3d` | `BACKLOG` | `LT-052`, `LT-121` | Al clonar `el_zorro_v4.glb` en 2v2 (hasta que lleguen los demás personajes `LT-022`..`LT-024`), variar por código el tono de pelaje (colorado, gris pampeano, albino), pañuelo y chaleco por asiento para evitar clones idénticos; inclinar levemente el chambergo hacia adelante en poses de tensión (`TRUCO`/`ENVIDO`) y sumar `emissiveIntensity: 0.15` sutil + *specular catchlight* en ojos ámbar. |
| **LT-210** | Iluminación Noir Cinematográfica: `Rim Light` Trasera, `fogExp2` y Sombras Concentradas en Mesa | P1 | `integration3d` | `BACKLOG` | `LT-034`, `LT-041` | (1) Agregar `directionalLight`/`spotLight` trasera suave detrás de la barra (sin sombras, 0 costo extra de shadowMap) para recortar la silueta del zorro/sombrero del fondo; (2) `<fogExp2 attach="fog" args={['#0d0a08', 0.08]} />` para fundir botellas y barriles del fondo en penumbra; (3) Concentrar el frustum/ángulo del `spotLight` principal sobre el diámetro de la mesa y añadir planos de *contact/fake shadow* suave debajo de mazo, cartas tiradas, vasos y revólveres. |
| **LT-211** | Paño Verde Desgastado con Viñeta, Manchas de Vasos y Normal Map de Fieltro (`GameTable.tsx`) | P1 | `dev3d` + `integration3d` | `DONE` | `LT-041`, `LT-122` | **Completado**: `felt-texture.ts` (`createWornFeltTextureSet`) conectado a `GameTable.tsx` con viñeta radial, manchas de vasos y `normalMap`/`roughnessMap` de fieltro tejido, verificado en `felt-texture.test.ts` y browser QA. |
| **LT-212** | Micro-Slam de Cámara en Cartas Bravas, "Mirar de Reojo" en `THINKING_CHIN`, Abanico en Arco (`LocalPlayerHand`) y Foco en Anotador | P1 | `integration3d` + `frontend-ui` | `DONE` | `LT-130`, `LT-136` | **Completado**: Micro-shake de cámara (`0.015`, `0.15s`) en `CameraController.tsx` para cartas bravas (`getTrucoRank >= 11`), abanico curvo `-6°/0°/+6°` + tilt especular en `LocalPlayerHand.tsx` y destaque emisivo + click de tiza en `TableScoreNotebook.tsx`. |

---

## Tensión Psicológica, Fisicalidad Extrema, Viralidad 9:16 y Monetización (`LT-213`..`LT-224`)

| ID | Título | Prioridad | Owner | Estado | Dependencias | Aceptación verificable |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **LT-213** | Mirada Libre con Mouse (`±45°` H / `±25°` V) Replicada en Red + Sombra de Sombrero Ocultando Pupilas | P1 | `integration3d` + `server` + `shared` | `DONE` | `LT-094`, `LT-209` | **Completado**: Mouse look libre continuo clampado (`±45°` H / `±25°` V) en `CameraController.tsx` mezclado con `[A]/[D]/[W]/[S]`, replicación continua `yaw`/`pitch` throttleada en `SocketGateway` y avatares (`GLBCharacterLoader.tsx`) + test `voice-and-gaze.test.ts`. |
| **LT-214** | Consumir Fernet/Habano Libre (`[F]`) con Efecto "Entonado" + *Card Fidgeting* (Mezclar/Espiar Cartas) | P2 | `integration3d` + `dev3d` | `BACKLOG` | `LT-131`, `LT-140` | (1) Tecla `[F]` o click derecho en vaso/habano para tomar o pitar en cualquier momento (incluso en turno rival); abuso repetido activa shader sutil de aberración cromática + balanceo leve de cámara ("entonado"); (2) Rueda del mouse o tecla para mezclar/reordenar las 3 cartas en mano con Foley de cartón y gesto visible para rivales de levantar/espiar con cuello inclinado cubriendo con la mano. |
| **LT-215** | Secuencia Física Completa de Ruleta Rusa (Agarrar `.38`, Cargar Bala, Girar Tambor, Micro-Temblor Perlin y Ragdoll/Sombrero Volando) | P1 | `dev3d` + `integration3d` + `audio-director` | `DONE` | `LT-030`, `LT-123` | **Completado**: `RussianRoulettePunishment.tsx` + `CharacterAnimationController.ts` con coreografía de cargar/girar tambor, temblor Perlin escalado por disparos, fogonazo + marca persistente en paño y sombrero volando, sincronizado con `AudioManager.ts`. |
| **LT-216** | Señas Públicas con Riesgo Real (`0.45s`), Blufeo de Señas y Botón "Te Vi la Seña" | P1 | `gameplay` + `server` + `integration3d` | `DONE` | `LT-007`, `LT-213` | **Completado**: Modificadores `Seña Rápida (0.45s)` y `Seña Falsa (Bluff)` en `SignalRadialMenu.tsx` + `GameRoom.handleSignal` + acusación `accuse_signal` / `SignalAccusationControl.tsx` sin decodificar cartas en UI (`public-signal-accusation.test.ts` + browser QA). |
| **LT-217** | Emotes Argentinos Físicos (`[G]`: Nudillos en Mesa, "Montoncito", Dedo Acusador y Aplauso Irónico) + Sombrero Caído al Perder | P2 | `dev3d` + `integration3d` | `BACKLOG` | `LT-050`, `LT-130` | Ampliar la rueda `[G]` con poses dedicadas de cuerpo y dedos (golpear madera con nudillos, gesto italiano/argentino de montoncito *"¿qué hacés?"*, índice extendido acusando al mentiroso, aplauso lento irónico) y hacer que el chambergo salga despedido al piso al perder una ronda clave o en Ruleta Rusa. |
| **LT-218** | Física de Impulso en Props de Mesa, Progresión de Suciedad (`1..30` Pts), Jerga Criolla y *Hit-Stop* (`40ms`) | P2 | `integration3d` + `audio-director` | `BACKLOG` | `LT-135`, `LT-212` | (1) Impulso físico (`velocity`) a vasos, cenicero y fósforos cercanos ante `¡VALE CUATRO!` o `PLAY_CARD_SLAM` con tintineo/desplazamiento de milímetros; (2) Progresión de `1` a `30` pts: más colillas/ceniza, menor líquido en botella/vasos, humo más denso y mayor parpadeo del farol; (3) Frases criollas flotantes por personaje en `GameEffectsDirector.tsx` (*"¡Con qué se come eso!"*, *"¡Afuera!"*, *"¡Queremos ver!"*) + *hit-stop* de cámara de `40ms` en cantos fuertes. |
| **LT-219** | Buffer Circular de Replay WebGL+Audio (`15s`), Auto-Trigger Viral y Exportador Nativo Vertical `9:16` (`1080×1920`) | P1 | `integration3d` + `frontend-ui` | `DONE` | `LT-162` | **Completado**: `viral-clip-recorder.ts` (`ClipRingBuffer` `15s` + exportador `1080×1920` con marca `JUGÁ GRATIS EN TRUCO3D.VERCEL.APP`) conectado a `<Canvas>` en `GameScene.tsx`, cues automáticos a `3s` en `PresentationDirector.tsx`, toast en `JugarClient.tsx` y CTA en `RoundOutcomeBanner.tsx` (`viral-clip-recorder.test.ts`). |
| **LT-220** | Links de Desafío con OpenGraph Dinámico (`og:image` del Personaje) + Recompensa Inicial por Invitar | P1 | `frontend-ui` + `server` | `BACKLOG` | `LT-060`, `LT-176` | Botón *"Copiar link de desafío"* al crear sala generando URL con `og:image` dinámico del personaje elegido y título *"Don Renzo te desafía a un Truco con Ruleta Rusa"* para WhatsApp/Discord, más bono único de `+200` Porotos/Fichas al compartir/invitar por primera vez. |
| **LT-221** | Pipeline Offline de Clips Virales desde Blender (`7–10s`) para Publicación Programada en TikTok/Shorts/Reels | P3 | `dev3d` + `coordinator` | `BACKLOG` | `LT-130` | Script Python sobre `build_don_renzo_v4.py` que renderiza clips cortos verticales (`9:16`, `7–10s`) de personajes/emotes exagerados para programar teasers y *behind the scenes* vía APIs oficiales o scheduler externo (`Postiz`/`n8n`). |
| **LT-222** | Tienda de Cosméticos de Alto Estatus (`LT-161` Expandida: Skins de Revólver `.38`, Bebidas, Mazos y Voces) | P2 | `dev3d` + `frontend-ui` + `server` | `BACKLOG` | `LT-161`, `LT-176` | Ampliar catálogo cosmético comprable con Fichas/Porotos o pago directo (sin *pay-to-win*): `.38` cromado/dorado/oxidado, bebida propia (jarra o mate imperial de plata), dorsos de baraja coleccionables y packs de voces/gritos de cancha. |
| **LT-223** | Publicidad Diegética Remota (Cuadros, Etiquetas y Posavasos) + *Rewarded Video* Opcional (`15s`) | P2 | `integration3d` + `frontend-ui` + `server` | `BACKLOG` | `LT-061`, `LT-176` | Cero *interstitials* entre manos: (1) Cuadros en pared, etiquetas de botellas y posavasos cargando texturas desde JSON remoto (autopromoción inicial → esponsoreo directo futuro); (2) Botón 100% opcional *"Ver video (15s) para manguear 500 Porotos al pulpero"* si el jugador queda en cero (sujeto a flag de `monetization.ts`). |
| **LT-224** | Pase de Temporada y Torneo Semanal *"Los Más Mentirosos de la Pulpería"* (Top 10 → Chambergo de Oro) | P2 | `gameplay` + `server` + `frontend-ui` | `BACKLOG` | `LT-079`, `LT-108`, `LT-176` | Tabla semanal competitiva basada en victorias y *bluffs* exitosos donde el Top 10 desbloquea cosmético exclusivo (Chambergo de Oro) y los usuarios con Pase de Temporada multiplican las Fichas/Porotos ganados por partida. |
| **LT-225** | Auditoría 100% Reglas Oficiales de Truco (Envido Solo Pies en 2v2) e Inteligencia de Bots 1v1/2v2 (No Quemar Cartas del Compañero) | P0 | `gameplay` + `server` + `qa` | `BACKLOG` | `LT-007`, `LT-068` | (1) En `packages/game-core/src/engine.ts` y `sanitizer.ts`: en 2v2 (4 jugadores), restringir el canto de Envido/Real/Falta Envido reglamentariamente a los **últimos 2 jugadores de la ronda (los pies)** en 1ª baza, validar pardas 1ª/2ª/3ª, orden de respuesta y todos los casos borde del reglamento oficial argentino con tests rojos→verdes; (2) En `apps/server/src/domain/bot-player.ts` y `bot-signals.ts`: corregir `chooseCoordinatedCard` y el fallback de `trickCards[0]` para que en 2v2 el bot evalúe siempre si su compañero ya va ganando la baza (sin requerir seña previa) y tire su carta más baja en lugar de quemar un Ancho o 7 bravo arriba de un 3 ganador, más lectura de cartas ya jugadas y cuidado de "primera" / "segunda" en 1v1 y 2v2. |

## Variante de Flor seleccionada para LT-104

**Alcance.** `withFlor` es opcional y está desactivado por defecto. Se adopta una base reglamentaria nombrada y adaptaciones explícitas del producto; no hay evidencia de prevalencia suficiente para llamarla "la más común" ni una regla única nacional.

**Base documentada.** [Juegos Bonaerenses 2026, Truco, apartados 6.13–6.16](https://juegos.gba.gob.ar/wp-content/uploads/2026/reglamentos/especificos/deportes_adultos_mayores/truco.pdf): tres cartas del mismo palo; figuras con valor cero, más 20; Flor simple 3; Contraflor aceptada 6; achico o Contraflor rechazada 4; Contraflor al resto aceptada gana el chico y rechazada paga 4; la Flor elimina el Envido. El torneo fuente utiliza parejas y meta 40; el producto conserva sus modos 1v1/2v2 y metas 15/30, no importa las demás reglas del torneo.

**Adaptación del producto, no atribuida al reglamento fuente.** El documento anterior no resuelve expresamente múltiples flores del mismo equipo. Se fija:

- Un solo equipo con Flor: 3 puntos por cada Flor declarada (una: 3; dos compañeros: 6).
- Flores en ambos equipos: se compara la mayor de cada equipo; a igualdad gana el jugador elegible que aparece primero desde el mano. La apuesta base suma 3 por cada Flor declarada entre ambos equipos.
- Contraflor: `6 + 3 × (N − 2)` con `N` flores declaradas (2: 6; 3: 9; 4: 12). Es igual a la apuesta base enfrentada `3 × N`: cambia la negociación, **no añade puntos** respecto de esa base.
- Rechazo/achico: 4 puntos fijos para el último equipo que propuso, incluso con tres o cuatro flores. Puede ser menor que el pozo pendiente o que dos flores sin oposición: es una decisión deliberada, no un error de suma.
- Contraflor al resto aceptada: el equipo con la Flor ganadora recibe los puntos que le faltan para alcanzar la meta configurada y termina el chico. No se utiliza la variante distinta de "resto del puntero más flores".
- Solo un jugador que declaró Flor del equipo desafiado puede aceptar, rechazar o elevar. No hay Flor mentida ni nuevos desafíos después del resto; quien no tiene Flor no responde por un compañero con Flor.

**Declaración digital y privacidad.** Antes de jugar cartas o cantar Envido/Truco, todos declaran en orden desde el mano: "Flor" si sus tres cartas lo permiten, "Sin Flor" en caso contrario. Es una adaptación de interfaz, no una ronda previa atribuida al reglamento de mesa. Evita exponer una lista oculta de elegibles o pagar un Envido antes de que aparezca una Flor posterior. Se mantiene `PLAYING_HAND` y el subestado de Flor; no se inicia otra fase global del motor. Solo se publican declaraciones realizadas; no se publican manos, mazo ni valores de Flor pendientes. Los valores numéricos se publican al resolver una comparación aceptada, nunca las cartas privadas. Con cero flores se habilita el flujo habitual; si hubo Flor, el Envido permanece bloqueado esa mano. Bots y timeout configurado realizan la declaración legal para no bloquear la mesa; reconexión conserva el estado autoritativo pendiente.

## Persistencia relacional y fuentes confiables

| ID | Título | Prioridad | Owner | Estado | Dependencias | Aceptación verificable |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **LT-226** | PostgreSQL: Identidad Verificada, Resultados Idempotentes y Base de Persistencia | P1 | `server` + `shared` + `frontend-ui` + `qa` | `IN PROGRESS` | `LT-008`, `LT-125` | **Fases 1–4 implementadas** (`apps/server/migrations/001_initial_persistence.sql`, `PostgresPersistenceStore` + `InMemoryPersistenceStore`, `/auth/session`, `/auth/revoke`, `/api/leaderboard`, `/api/profile/history`, `useAuth.tsx` revocable tokens, cierre idempotente + cuarentena de stats locales en `persistence-lt226.test.ts`). **Pendiente Fase 5** contra PostgreSQL real aislado y prueba de carga de 100 jugadores (test de integración real marcado `skipIf(!process.env.TEST_DATABASE_URL)` por falta de Docker/`psql` local). |

**Contrato por fases — LT-226**

1. **Identidad y esquema.** Validar autenticación en servidor antes de enlazar sesiones Socket.IO con un `user_id` estable. Diseñar `users`, `auth_identities`, `sessions` con tokens hasheados y revocables, `matches`, `match_participants`, `match_abandonments`, `player_ratings` y `rating_changes`. Una revancha crea un identificador durable de partida diferente de la sala y de las partidas previas. Claves únicas y restricciones deben impedir participantes o cierres duplicados. No importar estadísticas del cliente como ELO; cualquier historial local rescatado se marca no verificado y queda fuera del ranking competitivo.
2. **Infraestructura y migraciones.** Seleccionar PostgreSQL administrado en la región del backend, separar desarrollo/pruebas/producción, usar TLS, pool acotado y usuario de aplicación con mínimo privilegio separado del ejecutor de migraciones. Versionar migraciones y probar instalación desde cero y actualización sobre datos existentes. Aprobar proveedor, costos y driver/ORM antes de instalar o contratar; no fijar capacidad por estimación. Backups automáticos con retención definida y restauración ensayada.
3. **Resultados autoritativos.** Persistir desde el servidor inicio, participantes, modo, configuración y versión de reglas, fin, ganador, puntajes y abandonos. Un recibo o clave única durable aplica cada cierre una sola vez. Resultado, estadísticas y cambios de rating se confirman en una transacción; definir reintentos acotados y estado visible de cierre pendiente si la BD falla. Probar reintentos y cierres concurrentes sin doble ELO ni actualizaciones perdidas. Outbox transaccional solo si se necesitan efectos externos posteriores.
4. **Integración progresiva.** Acceso a BD únicamente desde `apps/server`, con contratos compartidos y endpoints autorizados; `game-core` sigue puro y determinista y web no recibe credenciales. Preparar datos para LT-108 y perfil/historial paginados, separando humanos competitivos, bots, demo y abandonos. Mantener preferencias visuales locales salvo requisito explícito de sincronización. Sin escrituras por frame ni acceso público a manos, mazo, tokens o señas privadas.
5. **Pruebas y operación.** Tests sobre PostgreSQL real aislado cubren migraciones, vinculación de invitados, revocación, suplantación, autorización, integridad referencial, rollback e idempotencia. Reiniciar conserva cuentas e historial; medir consultas, conexiones, errores y crecimiento. Ejecutar carga reproducible con 100 jugadores y una prueba superior con presupuesto acotado, declarando máquina/escenario y límites p95 acordados. Gates completos y revisión independiente antes del cierre; ninguna prueba estrecha demuestra capacidad total.
6. **Recuperación activa y extensiones, entrega separada.** Las salas y manos siguen en RAM en la primera entrega: documentar expresamente su pérdida ante caída. Para recuperación posterior diseñar snapshots privados y comandos ordenados/idempotentes, y probar reinicio durante una mano con privacidad, versión y turno preservados. LT-176 conserva su ledger/pagos separados; LT-199/208 consumen métricas y agregados sin convertir la base competitiva en almacenamiento indiscriminado de analítica. Redis o múltiples instancias requieren necesidad medida y diseño propio.
## Producción artística dirigida por gameplay y presupuesto

| ID | Título | Prioridad | Owner | Estado | Dependencias | Aceptación verificable |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **LT-227** | Flujo de Mejoras Blender por Impacto Visual, Comparación de Herramientas y Validación en Juego | P2 | `art-director` + `dev3d` + `integration3d` + `qa` | `BACKLOG` | `LT-052`, `LT-054` | Establecer y ejecutar una tanda acotada de mejoras artísticas guiadas por la cámara de gameplay, con referencias, comparación reproducible de herramientas y QA del GLB en el juego según el contrato debajo. Coordinar tickets artísticos existentes, sin duplicar sus entregables ni reconstruir assets completos sin aprobación. |

**Contexto y alcance.** El usuario reporta mejores resultados previos con Antigravity, Gemini Neon e Hydrogen; conservar esos resultados como referencias empíricas, no como prueba de superioridad universal o disponibilidad actual. Esta tarea futura documenta una excepción artística separada del goal de implementación sin Blender; no autoriza comenzar modelado ahora. Mantener la dirección confirmada de primera persona y descubrimiento visual de señas al girar la mirada, sin dar por implementado LT-152BIS.

1. **Prioridad desde el asiento.** Auditar capturas reales y ordenar por impacto visible: manos/agarre de cartas; mesa/paño/naipes; caras y señas durante miradas laterales; iluminación/siluetas; props secundarios al final. Primera tanda propuesta: manos/cartas, legibilidad de señas e iluminación. No invertir en detalle invisible a la cámara; coordinar LT-129/130/131 y demás tickets existentes en vez de repetirlos.
2. **Briefs pequeños y verificables.** Una mejora por entrega (por ejemplo, eliminar clipping de dedos o hacer legible un guiño), con captura del defecto, referencia visual, escala/cámara y criterio de aceptación. Enumerar explícitamente rig, clips, morphs, nombres, materiales y proporciones que deben preservarse. No mezclar cara, ropa, rig y animaciones en una única pasada ni sobrescribir el original: conservar fuente y versión anterior recuperable.
3. **Comparación con presupuesto acotado.** Aplicar el mismo brief pequeño a las herramientas disponibles y autorizadas que rindieron bien al usuario. Comparar calidad, coherencia estilística, tiempo, consumo/costo y esfuerzo de integración; elegir una herramienta principal según evidencia. Definir un límite de iteraciones y detenerse para revisión humana al agotarlo; no comprar planes ni instalar conectores sin aprobación, ni subir assets a servicios externos sin autorización.
4. **Aceptación en Blender y en web.** Usar las skills Blender correspondientes y el gate obligatorio `blender-asset-qa`: revisar geometría, normales, piezas flotantes, UV/materiales, rig/pesos y deformaciones. Probar poses sentado, jugando cartas y haciendo señas; verificar clipping de manos/mesa/silla. Exportar y reimportar el GLB, comparar inventario de clips/morphs/rig y escala; una imagen bonita no demuestra integridad funcional.
5. **Antes/después comparable.** Capturar el asset en el juego bajo la misma cámara, resolución, preset e iluminación; comprobar que las señas se leen en las miradas previstas. Medir bytes, tiempo de carga, draw calls y frame time antes/después, reutilizando LT-207 sin prometer calidad o rendimiento no medidos. Sin regresión visual/deformación ni pérdida de animaciones; cualquier aumento de presupuesto requiere justificación y aprobación.
6. **Cierre.** Entregar fuente editable, export reproducible, informe de QA y evidencia real del GLB integrado, con revisión humana del resultado. Cumplir los gates de integración del repositorio cuando cambie código o assets de producción. El entregable es el asset funcionando en el juego, no solo el archivo `.blend` o un render; esta planificación no implica que las mejoras ya existan.

## Inmersión, Fisicalidad y Atmósfera en Pulpería (`LT-228`..`LT-236`)

| ID | Título | Prioridad | Owner | Estado | Dependencias | Aceptación verificable |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **LT-228** | Mirada Libre en Primera Persona y Replicación en Red | P1 | `integration3d` + `server` | `DONE` | `LT-034` | **Completado**: Cubierto en conjunto con `LT-213` (`CameraController.tsx`, `SocketGateway`, `GLBCharacterLoader.tsx`, `voice-and-gaze.test.ts` y browser QA). |
| **LT-229** | Card Fidgeting y Espiado Táctil de Cartas | P2 | `integration3d` + `audio-director` | `BACKLOG` | `LT-034`, `LT-105` | Reordenar o abanicar las 3 cartas en mano con rueda del mouse (con audio de cartón deslizándose) y levantar levemente las puntas para espiarlas, con animación visible para la mesa. |
| **LT-230** | Clímax Sonoro y Reacciones en Ruleta Rusa | P1 | `integration3d` + `audio-director` | `DONE` | `LT-034`, `LT-105` | **Completado**: `AudioManager.ts` (lowpass ambiente `380Hz->135Hz`, latido acelerado, tinnitus) + poses `WATCHING_ROULETTE` / `ELIMINATED_SLUMP` en `CharacterAnimationController.ts` y `GLBCharacterLoader.tsx`. |
| **LT-231** | Desgaste Progresivo de la Mesa por Mano | P3 | `integration3d` + `dev3d` | `BACKLOG` | `LT-034` | A medida que avanza la partida hacia 30 puntos, acumular colillas en el cenicero, bajar el nivel de líquido en vasos y densificar levemente humo y parpadeo del farol sin afectar FPS. |
| **LT-232** | Variación de Color por Asiento en Clones de Don Renzo | P2 | `integration3d` | `BACKLOG` | `LT-054` | Variar por código al clonar el `.glb` el color de pañuelo, chaleco y pelaje (zorro colorado, gris pampeano, albino) por asiento mientras llegan los demás personajes. |
| **LT-233** | Radio Antigua en la Barra con Estaciones de Tango | P3 | `integration3d` + `audio-director` | `BACKLOG` | `LT-105` | Prop diegético de radio antigua en la barra que permite cambiar de estación (tangos/milongas/estática) con audio posicional 3D y control de volumen independiente. |
| **LT-234** | Cicatrices y Marcas en la Mesa por Disparos de Ruleta | P3 | `integration3d` | `BACKLOG` | `LT-230` | Registrar marcas persistentes durante la partida (astillas, quemaduras o impactos leves en madera/paño) tras cada disparo de ruleta rusa. |
| **LT-235** | Modo Accesibilidad de Contrastes Visuales | P2 | `frontend-ui` + `integration3d` | `BACKLOG` | `LT-061` | Opción en ajustes para adaptar contrastes de HUD, cartas y contornos en escena noir sin romper la estética ni afectar el rendimiento. |
| **LT-236** | Reacciones Climáticas y Lluvia en Ventanas | P3 | `integration3d` + `audio-director` | `BACKLOG` | `LT-210` | Lluvia golpeando las ventanas de la pulpería con sonido ambiental tenue y reflejos sutiles que intensifican la atmósfera en momentos clave (Envido/Truco/Ruleta). |


### LT-152BIS — Public visual signals and seated first-person gameplay

| ID | Priority | Status | Dependencies | Acceptance |
| --- | --- | --- | --- | --- |
| **LT-152BIS** | P1 | DONE | LT-152, LT-118 | Accepted 2v2 signals animate the actor publicly without offscreen human hint HUD/audio/ARIA. Bot tactical hints remain teammate-only; no opponent omniscience. Seated players use first-person with intentional head turns, ordinary spectators a fixed observer pose, invited spectators their LT-118 assigned seat. Strict visual-only packet, bounded lifetime, cooldown/replay and round/lifecycle cleanup; private cards/deck unchanged. |

**Closure — 2026-12-15.** The seated camera starts at its target on room entry and smooths deliberate turns thereafter. The desktop guide clears JUGAR by 16.8 px in the demo and stays hidden on portrait phones. Fixed observer policies are unchanged. This does not force a gaze reset on every rematch.

- Chrome 2v2 at 390×844 and 1920×1080: no faces in early or resting forward views; turning with A revealed the wink (153 clean HTTP responses). A separate 390×844 same-room rematch stayed centered before and after; turning left showed the eye open then winking, with no decoded HUD/ARIA hint in five samples (79 clean HTTP responses). Local screenshots: `2026/12/15/{pov390,pov1920,rematch-fixed}`.
- The human gesture path renders through AvatarLayer, with no audio cue in the inspected source; audio was not recorded. Public packets remain inspectable by modified clients. Only the compatibility packet carries the private teammate channel; visual discoverability is not cryptographic secrecy.
- Independent camera review found no blockers. The helper test covers entry, not same-room rematches; the latter was checked in Chrome. Root tests: 366 passed, one skipped. Recursive typecheck, build (27/27 pages) and diff check passed. LT-118 invitation lifecycle QA remains separate.

**Historical visual checkpoints (superseded for LT-152BIS):**


LT-136 / LT-152BIS visual checkpoint: real desktop 2v2 forward inspection showed the opposite teammate face still visible at rest, although lateral rivals were outside the face framing. This did not meet the requested face discovery through intentional head turns. The camera-only correction lowers normal seated gaze from Y=-0.08 to Y=-0.35 while preserving seat position, FOV, lateral/up/down gaze, ordinary fixed observer pose, invited spectator seats, avatar meshes and card/HUD sources. Automated pose assertions do not prove the resulting composition: forward/lateral desktop and mobile comparison remains pending. Both tickets retain IN PROGRESS.


LT-103 historical ordinary spectator camera checkpoint: the rejected elevated observer pose was outside the actual room; triangle raycasts against the current environment GLB found the ceiling at Y=3.15 blocking all nine played-region sightlines. The replacement ordinary-only fixed pose [0, 1.10, 1.40], FOV 65, remains inside the room and clears those sightlines. Portrait acceptance is the complete played-card region with readable ranks, not the entire decorative outer rail: the closer pose deliberately crops the outer rail to keep cards legible. Seated first-person and LT-118 assigned views are unchanged. The 2026-12-13 closure above records the subsequent browser comparison.
