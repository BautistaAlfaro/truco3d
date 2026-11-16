# LIAR'S TRUCO — Estado Actual del Proyecto (`CURRENT_STATE.md`)

**Última actualización:** 2026-11-16  
**Rama activa:** `main`  
**Último commit estable:** `18c8148` (`feat: polish cards, don renzo v3 pose, table props and noir hud (v2)`)  
**Tags de checkpoint:** `v1-vertical-slice` (`eae177f`), `v2-polish` (`18c8148`)  

---

## 1. Resumen Ejecutivo

**Liar's Truco** cuenta con una **Vertical Slice jugable y pulida (V2)** en `http://localhost:3000` (frontend) y `http://localhost:3001` (backend). El juego combina el motor determinístico de Truco Argentino con una escena 3D en Pulpería Noir modelada en Blender 5.2.1 LTS, instancias animadas e independientes de **Don Renzo V3**, naipes españoles en 4 sectores sobre paño verde, anotador físico sincronizado y HUD Pulpería Noir sobre `@ui-sdk/core`.

---

## 2. Estado por Área (Factual y Verificado)

### A. Arquitectura y Backend
| Componente | Estado | Evidencia / Notas reales |
| :--- | :--- | :--- |
| **Next.js 14 + React 18** | **Implementado y probado** | `apps/web` compila sin errores (`pnpm build`: 6/6 páginas, `tsc`: 0 errores). |
| **React Three Fiber 8 + Three.js** | **Implementado y probado** | Escena 3D completa en `GameScene.tsx` con `SkeletonUtils.clone`, telemetría WebGL (`59–97 FPS` en RX 6700 XT) y `0` errores de consola en navegador. |
| **Express + Socket.io (`apps/server`)** | **Implementado y probado** | `RoomManager`, `GameRoom` (cola serializada + idempotencia `actionId`), `SocketGateway` (Zod + `sessionToken`). 2 suites (`3/3` tests pasando). |
| **GameEngine (`packages/game-core`)** | **Implementado y probado** | Reglas canónicas de Truco, Envido, pardas y sanitización (`buildPlayerView`). 4 suites (`23/23` tests pasando). |
| **Sistema de Bots (`BotPlayer`)** | **Implementado y probado** | Bots funcionales para `1v1` (1 bot) y `2v2` (3 bots), verificados en `bot-flow.test.ts` y en partidas reales en navegador. |
| **Multiplayer 1v1 y 2v2** | **Implementado (parcialmente probado E2E con humanos)** | 1v1 y 2v2 funcionan con bots y creación/unión por código de sala (`create_room`, `join_room`). Falta matriz dedicada E2E multi-navegador sin bots (`LT-045`). |
| **Sistema de Señas Privadas (`2v2`)** | **Implementado (pendiente test dedicado)** | `GameRoom.handleSignal` y `SocketGateway` enrutan `teammate_signal` solo al compañero. Falta test automatizado de aislamiento (`LT-007`). |
| **Reconexión e Idempotencia** | **Implementado (pendiente test dedicado)** | `sessionToken` y `checkAndRegisterActionId` existen en servidor. Falta batería dedicada de reconexión/rechazo fuera de turno (`LT-008`). |

### B. Producción 3D y Escena
| Asset / Módulo | Estado | Evidencia / Notas reales |
| :--- | :--- | :--- |
| **Don Renzo V3 (`el_zorro_v3.glb`)** | **Implementado y probado** | `2,997,724` bytes, 56 huesos (`rig_check.py` `pass: true`), texturas bakeadas, mano izquierda sosteniendo 3 cartas, desfases de fase por asiento. |
| **Armature y Animaciones** | **Implementado y probado** | Clips embebidos `Sitting`, `PlayCard`, `Celebrate`, `LoseReaction` + control procedural desincronizado (`CharacterAnimationController.ts`). |
| **Shape Keys faciales** | **Implementado (en GLB)** | `Zorro_Head`: `browRaise`, `mouthLeft`, `mouthRight`, `smirk`; `Zorro_Eyelids`: `blink`, `winkLeft`. |
| **Escenario Pulpería Noir (`pulperia_noir.glb`)** | **Implementado y probado** | `2,294,096` bytes (`19,036` tris), barra, estantes, botellas, barriles, faroles, ventanas nocturnas, vigas y cuadros (`qa_check.py` 0 errores). |
| **Mesa y Sillas (`pulperia_table.glb`)** | **Implementado y probado** | `1,351,576` bytes (`6,604` tris), 4 sillas desplazadas (`±1.28` / `±1.18`) con respaldo reclinado (`~14°`), 0 intersección con Don Renzo. |
| **Naipes y 4 Sectores de Juego** | **Implementado y probado** | `CardTexture.ts` (512×768), `Card3D.tsx`, `PlayZone.tsx`, `PlayedCards.tsx`: 4 sectores cardinales, vuelo desde mano, pila de baza con ganadora arriba y pardas. |
| **Anotador Físico en Mesa** | **Implementado y probado** | `TableScoreNotebook.tsx` sincronizado en vivo con `gameState.teams` (fósforos/rayitas en `CanvasTexture`). |
| **Cámaras POV 1, 2 y 3** | **Implementado y probado** | POV 1 (Jugador), POV 2 (Cinematográfica), POV 3 (Mesa cenital) verificadas en `1920×1080` y `1280×720` sin recorte de cabezas. |
| **Iluminación y Partículas** | **Implementado y probado** | Luz principal cálida de faroles + luna azul en ventanas + `DustMotes.tsx` circular suave. |
| **Otros personajes / GLBs heredados** | **Pendiente / Legacy en disco** | La UI solo permite Don Renzo V3. Los `.glb` heredados (`goku.glb`, `sonic.glb`, `el_zorro_prototype.glb`, `el_zorro_v2.glb`, etc.) permanecen en `apps/web/public/models/` como fallback/legacy hasta V2.5/V3.0. |

### C. Interfaz (`apps/web/src/components/ui/`)
| Módulo | Estado | Evidencia / Notas reales |
| :--- | :--- | :--- |
| **Pantalla de Inicio (`LANDING`)** | **Implementado y probado** | Título Pulpería Noir sobre canvas 3D en vivo, `JUGAR`, `Práctica 1v1`, `Mesa 2v2`, `Crear Sala`, `Unirse`, `Configuración`. |
| **Lobby (`MENU`)** | **Implementado y probado** | Selector `1v1`/`2v2`, meta `15`/`30` pts, código copiable, estado de asientos, `Listo / Iniciar Partida`. |
| **HUD de Partida (`GAME_TABLE`)** | **Implementado y probado** | `ScoreBoard` (turno activo + ganador de 1ª/2ª/3ª baza), `ActionPanel` (solo acciones legales + hotkeys), `PovSwitcher`, `RoundOutcomeBanner`, `ChatSidebar`, `SignalRadialMenu`. |
| **`@ui-sdk/core`** | **Implementado y probado** | Integrado en controles de lobby/selector/overlays; `apps/web` pasa `16/16` tests en Vitest. |

---

## 3. Baseline de Validación Verificada (al cierre de V2)

- `pnpm -r run typecheck`: **PASA** (0 errores en `game-core`, `shared`, `server`, `web`).
- `pnpm test`: **PASA** (**42/42** tests: `game-core` 23, `server` 3, `web` 16).
- `pnpm build`: **PASA** (`apps/server` `tsc` + `apps/web` `next build`, 6/6 rutas).
- **Navegador (`http://localhost:3000`) en RX 6700 XT**:
  - `1920×1080` 1v1 POV 1: **59 FPS** (`17 ms`)
  - `1920×1080` 2v2 POV 1/2/3: **60–97 FPS** (`10.3–16.6 ms`)
  - `1280×720` 2v2 POV 1: **80 FPS** (`12.5 ms`), **0** colisiones de HUD, **0** errores de consola/HTTP.

---

## 4. Limitaciones y Pendientes Conocidos

1. **Cobertura de tests multijugador**: Faltan tests automatizados dedicados para aislamiento de señas 2v2 (`LT-007`), reconexión por `sessionToken` e idempotencia (`LT-008`) y desconexiones en partida (`LT-044`).
2. **Working tree con archivos temporales no versionados**: Existen scripts de inspección heredados (`scripts/*.py`), carpeta `agent-kit/`, `audios_memes_50/` y `asdasdads/` sin trackear en el repo; deben limpiarse/revisarse antes de un release público.
3. **Baraja estándar**: Actualmente usa naipes españoles procedurales clásicos; la **Baraja Meme Argentina** aún no está diseñada ni integrada (planificada para **V2.2**).
4. **Expresividad social**: Faltan gestos públicos/comedia separados de las señas privadas (planificado para **V2.3**).
5. **Personajes secundarios**: Solo Don Renzo V3 está activo; Carpincho, Yaguareté y Lechuza están postergados a **V3.0**.

## Latest Verified Snapshot (`feat/lt064-066-067a`)

- **3D & HUD (`LT-065`)**: Calibrated POV 1–3 and player hand elevation above the bottom action dock; verified at 86–149 FPS with 0 console/HTTP errors.
- **Free Beta Deploy (`LT-066`)**: `apps/server` `start` and `Dockerfile` fixed to run `node --import tsx dist/src/index.js` with `pnpm-lock.yaml` synced and `/health` verified `200 OK`.
- **Playable Demo (`LT-064`)**: `/demo` ("La Mano Perfecta") deals `1_espada`, `7_espada`, `6_espada` (33 Envido) in an isolated 2v2 `DEMO_GUIDED_MATCH` room.
- **Interactive Academy MVP (`LT-067A`)**: 4 engine-backed interactive widgets live on `/valor-de-las-cartas`, `/calcular-envido`, `/reglas-del-truco`, and `/senas-del-truco`.
