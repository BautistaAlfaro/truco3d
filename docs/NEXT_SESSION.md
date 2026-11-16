# LIAR'S TRUCO — Guía Rápida para Próxima Sesión (`NEXT_SESSION.md`)

## 1. Estado Actual y Checkpoints
- **Estado:** Vertical Slice V1 + Polish V2 completados y verificados en navegador (`59–97 FPS` en RX 6700 XT, `42/42` tests, `0` errores TS/consola).
- **Rama activa:** `main` (sincronizada con `origin` hasta `18c8148`, antes del commit de cierre documental).
- **Tags estables:** `v1-vertical-slice` (`eae177f`) y `v2-polish` (`18c8148`).

---

## 2. Cómo Iniciar Localhost
Desde la raíz `c:\Users\bauti\Desktop\PROYECTOS\truco3d`:
```powershell
pnpm run dev
```
- **Frontend (Next.js 14):** `http://localhost:3000`
- **Backend (Express + Socket.io):** `http://localhost:3001`

Validación rápida de calidad:
```powershell
pnpm -r run typecheck; pnpm test; pnpm build
```

---

## 3. Próximo Sprint Planificado — **Sprint 01 (NO iniciado)**
Prioridad de ejecución y dependencias:
1. **`LT-007`** *(V2.1)* — Tests de privacidad de señas 2v2 (`teammate_signal`) → `@gameplay` / `@verifier`.
2. **`LT-008`** *(V2.1)* — Tests de reconexión (`sessionToken`), idempotencia (`actionId`) y rechazo fuera de turno → `@gameplay` / `@verifier`.
3. **`LT-046`** *(V2.2)* — Auditoría legal/licencias + sistema visual + dorso + manifiesto de 40 cartas de la Baraja Meme Argentina → `@coordinator` / `@frontend-ui` / `@dev3d`.
4. **`LT-047`** *(V2.2, depende de `LT-046`)* — 2 cartas piloto integradas en `CardTexture.ts` + validación visual en POV 1/2/3 → `@integration3d`.
5. **`LT-049`** *(V2.3, depende de `LT-007`)* — Contrato `PresentationEvent` de emotes públicos separado de `GameEngine` y señas privadas + toggle de reducción de efectos/sonido → `@gameplay` / `@frontend-ui`.

---

## 4. Agentes, Skills y Herramientas
- **Skills instaladas en `.agents/skills/`:** `architecture-guard`, `quality-gates`, `scene-3d`, `socket-contracts`, `task-handoff`, `truco-rules`, `ui-sdk`, más las 9 Blender Skills (`blender-core`, `blender-sculpting`, `blender-retopology-uv`, `blender-character-rigging`, `blender-facial-shapekeys`, `blender-asset-qa`, `blender-workflow-recipes`, `blender-clothing`, `blender-pbr-materials`).
- **Blender:** `C:\Program Files\Blender Foundation\Blender 5.2\blender.exe` (5.2.1 LTS) + Blender MCP (puerto `9876`, Poly Haven habilitado).
- **Reglas clave de repo:**
  - Cambios en `packages/shared` siempre secuenciales (`shared` → `apps/server` → `apps/web`).
  - Nunca modificar reglas canónicas de `packages/game-core` por motivos cosméticos.
  - Si se corre `pnpm build`, limpiar `apps/web/.next` y reiniciar `pnpm run dev` para evitar 404 de chunks en dev.

---

## 5. Riesgos Conocidos
- **Working tree con archivos temporales legacy** (`asdasdads/`, `audios_memes_50/`, `scripts/*.py` sin trackear) — no incluirlos en commits de features.
- **Derechos de imagen en V2.2**: No generar las 40 cartas meme ni publicar con imágenes de personas reales sin completar la auditoría legal de `LT-046`.
- **Cuota de modelos**: Evitar activar múltiples workers en paralelo si no tienen tareas independientes y archivos separados.

---

## 6. Primera Acción Sugerida al Retomar
Leer `docs/NEXT_SESSION.md` + `docs/BACKLOG.md` y lanzar **`LT-007` + `LT-008`** en `apps/server/test/` para cerrar la base de estabilidad multijugador mientras se prepara `LT-046`.
