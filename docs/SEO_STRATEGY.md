# LIAR'S TRUCO — Estrategia SEO (`SEO_STRATEGY.md`)

**Objetivo:** Captar tráfico orgánico hispanohablante (Argentina / Uruguay / España) interesado en Truco online, reglas y cálculo de Envido sin depender de pauta paga.

---

## 1. Clusters de Keywords y Arquitectura de Rutas

| Ruta | Keyword Principal | Canonicals & Robots | Objetivo |
| :--- | :--- | :--- | :--- |
| `/` | `truco argentino 3d online` | `index, follow` · Canonical `/` | Title Screen jugable + enlaces internos a guías |
| `/jugar` | `jugar truco argentino gratis` | `index, follow` · Canonical `/jugar` | Entrada directa a partida |
| `/jugar?room=CODIGO` | *(Sala privada)* | **`noindex, follow`** (generado dinámicamente) | Evitar indexación de salas efímeras |
| `/reglas-truco-argentino` | `reglas del truco argentino` | `index, follow` · Canonical `/reglas-truco-argentino` | Tráfico informacional + CTA directo al juego |
| `/jerarquia-cartas-truco` | `valor de las cartas del truco` | `index, follow` · Canonical `/jerarquia-cartas-truco` | Tabla rápida de las 14 jerarquías |
| `/senas-del-truco` | `senas del truco argentino` | `index, follow` · Canonical `/senas-del-truco` | Educar modo 2v2 con señas privadas |
| `/calculadora-envido` | `calculadora de envido` | `index, follow` · Canonical `/calculadora-envido` | Herramienta interactiva de alta retención y backlinks |

---

## 2. Implementación Técnica Verificada

- **App Router Metadata (`apps/web/src/app/layout.tsx` y subrutas):** Títulos únicos con template `| Liar's Truco`, descripciones orientadas a CTR, Open Graph (`es_AR`) y Twitter Card `summary_large_image`.
- **Rastreo (`robots.ts` & `sitemap.ts`):**
  - `/robots.txt` permite `/`, bloquea `/experiments/` y `/*?room=*`, y expone el `sitemap.xml`.
  - `/sitemap.xml` incluye las 6 rutas públicas indexables.
- **Enlazado Interno:**
  - `LobbyView.tsx` expone enlaces semánticos en `/` hacia las 4 guías.
  - `PulperiaSeoLayout.tsx` enlaza todas las guías entre sí y provee CTA constante hacia `/jugar`.

---

## 3. Google Search Console (Checklist Pre-Lanzamiento)

1. Configurar `NEXT_PUBLIC_SITE_URL=https://truco3d.vercel.app` en el entorno **Production** de Vercel y volver a desplegar. Usar el origen HTTPS sin ruta ni parámetros; `.env.example` conserva `http://localhost:3000` para desarrollo local. No usar `liarstruco.com` ni `liarsbar.qd.je` como canonical hasta verificar propiedad, DNS y redirecciones.
2. Comprobar en el despliegue de producción que el canonical de una página pública, `/robots.txt` y todas las URLs de `/sitemap.xml` apuntan a `https://truco3d.vercel.app`. En Preview, dejar `NEXT_PUBLIC_SITE_URL` sin configurar para usar `https://<VERCEL_URL>` como origen del despliegue; si se configura, comprobar que los tres emiten ese origen. El preview no actualiza producción.
3. Verificar la propiedad URL-prefix `https://truco3d.vercel.app/` en Google Search Console con un método disponible para el propietario.
4. Enviar `https://truco3d.vercel.app/sitemap.xml` después de validar el despliegue de producción.
5. Usar "Inspección de URLs" sobre `/`, `/reglas-truco-argentino`, `/jerarquia-cartas-truco`, `/calculadora-envido` y confirmar `noindex` en `/jugar?room=TEST12`.
