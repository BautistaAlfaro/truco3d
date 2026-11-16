# LIAR'S TRUCO — Checklist Go / No-Go Beta Pública (1 Dic 2026)

> **Regla:** Si cualquier ítem `[P0]` falla antes del 1 de diciembre, **NO autorizar el lanzamiento público** — ejecutar plan reducido (beta privada por invitación) o postergar hasta resolverlo.

---

## Gates P0 — Producción y Seguridad
- [x] **`.gitignore` corregido (`LT-056`)**: GLBs esenciales (`el_zorro_v3.glb`, `pulperia_noir.glb`, `pulperia_table.glb`, `spanish_playing_cards_low-poly.glb` y fallbacks) whitelisteados para deploy reproducible.
- [x] **Privacidad de manos y señas 2v2 (`LT-007`)**: Test automatizado en `apps/server/test/security-and-reconnect.test.ts` confirma 0 filtraciones a rivales.
- [x] **Reconexión e idempotencia (`LT-008`, `LT-044`)**: `sessionToken` recupera asiento/mano tras caída, servidor difunde `connected: false`, cliente persiste sesión en `sessionStorage` y re-intenta al reconectar.
- [x] **CORS multi-origen y `/health` (`LT-057`)**: `apps/server/src/server.ts`, `Dockerfile`, `render.yaml` y `.env.example` configurados para HTTPS/WSS.
- [ ] **Despliegue real staging/producción con WSS persistente**: Verificar en URL pública real (pendiente aprobación de deploy del usuario).
- [ ] **Prueba E2E multi-dispositivo en dominio público (`LT-045`)**: Partida completa 1v1 y 2v2 desde navegadores separados fuera de localhost.

## Gates P0 — SEO y Analíticas
- [x] **Rutas SEO en Next.js (`LT-058`, `LT-059`)**: `/`, `/jugar`, `/reglas-truco-argentino`, `/jerarquia-cartas-truco`, `/senas-del-truco`, `/calculadora-envido`, `robots.ts` y `sitemap.ts` compilando en build.
- [x] **Noindex salas privadas**: `/jugar?room=CODIGO` emite `robots: noindex, follow`.
- [x] **GA4 privado y link WhatsApp (`LT-060`)**: 9 eventos implementados sanitizando manos/tokens + botones Copiar Link y WhatsApp en Lobby.
- [ ] **Google Search Console verificado en dominio real**: Pendiente configurar dominio definitivo y enviar `sitemap.xml`.

## Gates P1 — Monetización y Licencias (Antes de activar anuncios)
- [x] **Feature flag seguro**: `NEXT_PUBLIC_ADS_ENABLED=false` y cero apuestas con dinero real (`ALLOW_REAL_MONEY_WAGERING = false`).
- [ ] **Purga física de assets terceros**: Eliminar `.glb` pop-culture heredados y reemplazar clips de audio externos antes de solicitar AdSense/H5.

## Gates Técnicos Locales (Verificables hoy)
- [x] `pnpm -r run typecheck` (0 errores)
- [x] `pnpm test` (`game-core` + `server` + `web` en verde)
- [x] `pnpm build` (Next.js App Router + Server `tsc` limpios)
- [x] QA en navegador sobre `http://localhost:3000` (0 errores consola/HTTP)

## Beta Polish & Academy Gates (`LT-064`..`LT-067A`)

- [x] `LT-065` POV 1–3, hand elevation & mobile HUD overlap fixes verified in `/browser`.
- [x] `LT-066` Render Free (`dist/src/index.js`) + Vercel Free deployment guide (`docs/DEPLOYMENT.md`), zero paid plans, `ADS_ENABLED=false`, `WAITLIST_ENABLED=false`.
- [x] `LT-064` `/demo` ("La Mano Perfecta") tested in Vitest + `/browser`.
- [x] `LT-067A` Interactive Academy MVP modules tested in Vitest + `next build` + `/browser`.
- [ ] **Human Go/No-Go**: Connect Render + Vercel temporary URLs (`CLIENT_ORIGIN`, `NEXT_PUBLIC_GAME_SERVER_URL`) and verify live `wss://`.
