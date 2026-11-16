# LIAR'S TRUCO — Public Beta Launch Plan (`LAUNCH_PLAN.md`)

**Objetivo:** Beta Pública Gratuita el **1 de diciembre de 2026** en dominio propio (`https://liarstruco.com` + `https://api.liarstruco.com`) sin apuestas ni dinero real.

---

## 1. Arquitectura de Despliegue

| Capa | Plataforma recomendada (Free / Low-Cost) | Configuración clave |
| :--- | :--- | :--- |
| **Frontend Next.js 14** | Vercel (Hobby/Pro) o Cloudflare | Variables `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_GAME_SERVER_URL`, `NEXT_PUBLIC_GA_MEASUREMENT_ID`, `NEXT_PUBLIC_ADS_ENABLED=false` |
| **Backend Socket.io + GameRoom** | Render (`render.yaml`) / Railway (`apps/server/Dockerfile`) | Proceso Node stateful (WebSockets persistentes, `CLIENT_ORIGIN` multi-origen, healthcheck `GET /health`) |
| **Assets GLB (3D)** | Versionados en Git (`!apps/web/public/models/...` en `.gitignore`) | `el_zorro_v3.glb`, `pulperia_noir.glb`, `pulperia_table.glb`, `spanish_playing_cards_low-poly.glb` + fallbacks V1/V2 |

> **Nota crítica de escalado WebSocket:** Los `GameRoom` viven en memoria del servidor. Mantener **1 instancia stateful** durante la Beta Pública (o sticky sessions si se escala horizontalmente en el futuro).

---

## 2. Cronograma hacia el 1 de Diciembre de 2026

- **16–18 Noviembre — Infraestructura, GLBs, Dominio y Landing:**
  - Whitelist de GLBs en `.gitignore`, `Dockerfile` + `render.yaml`, CORS multi-origen + `/health` (`LT-056`, `LT-057`).
  - Configurar DNS, HTTPS/WSS y entorno de staging.
- **19–21 Noviembre — SEO y Analíticas:**
  - Publicar `/`, `/jugar`, `/reglas-truco-argentino`, `/jerarquia-cartas-truco`, `/senas-del-truco`, `/calculadora-envido`, `robots.txt` y `sitemap.xml` (`LT-058`, `LT-059`).
  - Verificar propiedad en Google Search Console y validar eventos GA4 + invite link WhatsApp (`LT-060`).
- **22–25 Noviembre — Beta Privada y QA:**
  - Correr pruebas automatizadas `LT-007`, `LT-008` y validar recuperación automática de sesión (`LT-044`).
  - Probar partidas reales 1v1 y 2v2 entre amigos en desktop y mobile (Wi-Fi vs 4G).
- **26–28 Noviembre — Marketing Kit y Monetización Preparada:**
  - Grabar gameplay real del tráiler de 15s y 5 Shorts en `localhost` / staging.
  - Verificar auditoría de licencias en `docs/MONETIZATION_PLAN.md` antes de cualquier activación futura de AdSense/H5.
- **29–30 Noviembre — Release Candidate & Rollback Dry-Run:**
  - Congelar tag RC, correr `pnpm test`, `pnpm -r run typecheck`, `pnpm build` y smoke test de rollback.
- **1 Diciembre 2026 — Beta Pública (Condicionada a `LAUNCH_CHECKLIST.md`):**
  - Apertura pública y publicación Día 1 del calendario editorial **solo si todos los gates P0 están en verde**.

---

## 3. Procedimiento de Rollback

1. **Rollback de Código Frontend:** Promover el deployment previo estable en Vercel (1 clic, < 60 segundos).
2. **Rollback de Servidor Socket.io:** Revertir contenedor al tag Git estable (`v2-polish` o RC previo) y verificar `GET /health` (`status: "ok"`, `version`).
3. **Fallback de Personaje 3D:** Si `el_zorro_v3.glb` presentara fallas en GPU móvil, `character-registry.ts` y `GLBErrorBoundary` permiten volver a `el_zorro_v2.glb` o `HumanoidCharacter`.
