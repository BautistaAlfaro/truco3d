# LIAR'S TRUCO — Roadmap por Versiones (`ROADMAP.md`)

**Última actualización:** 2026-11-16  
**Base actual:** `v2-polish` (`18c8148`)

---

## V2.1 — Estabilidad Multijugador *(Prioridad: ALTA)*
**Objetivo:** blindar partidas reales 1v1 y 2v2 contra desconexiones, reintentos y fugas de privacidad antes de sumar contenido.

- **Alcance:** `LT-007` (privacidad señas 2v2), `LT-008` (reconexión `sessionToken` + idempotencia `actionId`), `LT-044` (grace period y UI de desconexión), `LT-045` (QA E2E multi-cliente real 1v1 y 2v2 hasta fin de partida).
- **Criterio de cierre:** tests de integración verdes para señas/reconexión/desconexión + 1 partida 1v1 y 1 partida 2v2 completas con sesiones separadas reales sin desincronización de turno ni puntaje.

---

## V2.2 — Baraja Meme Argentina *(Prioridad: ALTA)*
**Objetivo:** reemplazar visualmente los naipes genéricos por una baraja criolla de 40 cartas con humor argentino (Espadas, Bastos, Oros, Copas; valores 1–7, 10, 11, 12), conservando 100% las reglas y jerarquías del Truco.

- **Regla de diseño:** ninguna ilustración puede dar ventajas ni revelar información oculta. Revisión obligatoria de derechos de imagen/licencias antes de uso comercial.
- **Flujo obligatorio por etapas (sin generar las 40 de golpe):**
  1. `LT-046`: Auditoría legal de derechos/licencias, marco visual compartido, dorso original y manifiesto completo de las 40 cartas.
  2. `LT-047`: Diseño e integración de **2 cartas piloto** en `CardTexture.ts` + validación de legibilidad en POV 1/2/3.
  3. `LT-048`: Producción e integración de las 40 ilustraciones finales optimizadas para WebGL.
- **Criterio de cierre:** aprobación visual de las 2 cartas piloto previa al lote completo; 40 cartas legibles en 3D sin caída de FPS ni alteración de `game-core`.

---

## V2.3 — Social & Comedy Update *(Prioridad: ALTA / MEDIA)*
**Objetivo:** dar personalidad de party game y humor argentino mediante gestos públicos expresivos, frases y reacciones breves.

- **Regla absoluta:** **NINGÚN gesto o animación pública puede revelar cartas ocultas, alterar resultados ni otorgar ventaja competitiva.** Separación estricta entre `PresentationEvent` (público) y `SignalType` (señas privadas 2v2) / `GameEngine`.
- **Alcance:** `LT-049` (contrato `PresentationEvent` + toggle de reducción de efectos/sonido/cámara), `LT-050` (rueda de gestos públicos y animaciones: risa, golpear mesa, aplauso irónico, levantar vaso, acomodarse sombrero, señalar rival), `LT-051` (frases argentinas originales, ambiente de pulpería y reacciones breves al cantar Truco/ganar/perder).
- **Criterio de cierre:** gestos públicos sincronizados entre sockets sin afectar `PlayerGameView`, respetando modo reducido de accesibilidad.

---

## V2.4 — Gameplay Feel y Animaciones *(Prioridad: MEDIA)*
**Objetivo:** elevar la sensación táctil y sonora de cada baza y transición.

- **Alcance:** `LT-052` (agarre fino de cartas, dedos, expresiones faciales, variaciones de idle y transiciones entre bazas), `LT-053` (foley físico de naipes/madera/sillas, pulido de cámaras y ajustes finales de HUD, incorporando `LT-009`..`LT-012`).
- **Criterio de cierre:** cobertura sonora de acciones principales y transiciones fluidas verificadas en navegador.

---

## V2.5 — Optimización y QA *(Prioridad: MEDIA)*
**Objetivo:** preparar la build para distribución estable en distintos equipos.

- **Alcance:** `LT-054` (auditoría de draw calls, memoria GPU, compresión WebP/Meshopt de `LT-033`/`LT-034`, purga física de `.glb` pop-culture heredados de `LT-025` y manifiesto formal `LT-016`), `LT-055` (accesibilidad `@ui-sdk/core`, benchmark multi-equipo y E2E de regresión `LT-035`/`LT-036`).
- **Criterio de cierre:** `pnpm test`, `typecheck`, `build` y E2E en verde; sin assets pop-culture en producción; presupuesto WebGL controlado.

---

## V3.0 — Expansión Futura *(Prioridad: POSTERGADA)*
**Objetivo:** escalar el elenco y el mundo **solo después** de estabilizar V2.1–V2.5.

- **Alcance:** `LT-014` + `LT-022`..`LT-024` (**El Carpincho**, **El Yaguareté**, **La Lechuza**), `LT-019` / `LT-032` (bancos de voz y lip-sync), `LT-026`..`LT-028` (exterior de pulpería, selector diegético en alcoba), `LT-030`..`LT-031` (expansión de ambientación y cosméticos).

## Beta Launch Polish & Academy Update (Nov 2026)

- **LT-065 (`DONE`)**: POV 1–3 calibration, elevated player hand above bottom HUD dock, centered play zones, and zero-overlap mobile emote toast / side toggles.
- **LT-066 (`DONE`)**: Free Beta deployment prep (Vercel Next.js + Render Free Docker Socket.io with `dist/src/index.js` + `tsx`, graceful shutdown, `docs/DEPLOYMENT.md`).
- **LT-064 (`DONE`)**: "La Mano Perfecta" (`/demo`) — 2v2 guided playable demo (`1, 7, 6 de Espadas` = 33 Envido) with `DemoBotPolicy` & `DemoGuideOverlay`.
- **LT-067A (`DONE`)**: Interactive Academy MVP embedded in `/valor-de-las-cartas`, `/calcular-envido`, `/reglas-del-truco`, and `/senas-del-truco` using `@liars-truco/shared`.
- **LT-067B / LT-067C (`BACKLOG`)**: Post-launch tactical puzzles and 3D historical hand replays (`docs/ACADEMY_MASTER_PLAN.md`).
