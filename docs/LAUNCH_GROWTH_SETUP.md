# Liar's Truco — Launch Growth Pack

**Rama:** `feat/launch-growth-pack`, derivada de `feat/cinematic-launch-landing`. No reemplaza ni modifica el trabajo de Antigravity sobre el motor Truco.

## Cinco mejoras implementadas

1. **Lista de espera con doble confirmación**: formulario consentido, Cloudflare Turnstile, email de confirmación via Resend, tokens HMAC (24 h) y persistencia privada en Supabase. El botón de reserva navega al formulario solo cuando `NEXT_PUBLIC_WAITLIST_ENABLED=true`; si no, sigue abriendo Google Calendar. No se muestra confirmación exitosa si no se recibió el correo.
2. **Tarjeta social Open Graph / X**: imagen 1200×630 generada por Next (`/opengraph-image`, `/twitter-image`) que no depende de assets privados. Al compartir WhatsApp, la plataforma extrae el título, la descripción y la imagen desde el dominio público HTTPS.
3. **SEO y medición**: guías independientes de reglas, señas, jerarquía de cartas y calculadora de Envido con test de casos, sitemap, robots, canonical y navegación interna. GA4 opcional solo con consentimiento del visitante.
4. **Tráiler**: modal accesible que intenta `/launch/trailer.mp4`; si todavía no hay tráiler de gameplay usa el teaser original `/launch/hero-pulperia.mp4`, identificado claramente como teaser, sin inventar gameplay.
5. **Easter egg**: hotspot sobre el neón del hero con frases originales de Don Renzo y eventos anónimos opcionales.

## Activación de la lista real

El formulario permanece **deshabilitado por defecto** y muestra un mensaje honesto hasta configurar todos los servicios.

1. Crear proyecto Supabase. Ejecutar `apps/web/db/waitlist.sql` en SQL Editor; tomar la URL del proyecto y la clave **service role** (nunca incluirla en variables `NEXT_PUBLIC_`).
2. Crear cuenta de Resend, validar el dominio del remitente, generar una API key y confirmar una dirección remitente real. Sin dominio verificado, el servicio de envío puede fallar.
3. Crear widget Cloudflare Turnstile para el dominio público; copiar clave pública y clave secreta en variables correspondientes.
4. Copiar `apps/web/.env.example` a `apps/web/.env.local` **sin versionar este último**. Configurar `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_CONTACT_EMAIL`, y todas las `WAITLIST_*`. Para `WAITLIST_SIGNING_SECRET`, usar una cadena aleatoria de al menos 32 caracteres (p.ej. generada con `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`).
5. Establecer `NEXT_PUBLIC_WAITLIST_ENABLED=true` **al final**, después de confirmar el email de contacto, verificar DNS, políticas y probar recepción y confirmación. Reiniciar Next tras cambiar las variables.
6. En producción el endpoint rechaza solicitudes sin Turnstile secret y challenge válido. Recomendable añadir límites de IP en el CDN/WAF y supervisar tasas de correo para evitar abuso. No enviar mailing masivo hasta implementar y probar enlaces de baja de un solo uso.

**Privacidad:** El token de confirmación NO se envía a GA4. La pantalla `/confirmar` requiere una interacción POST para persistir el correo. Las rutas de API y confirmación están excluidas de robots. Las direcciones se guardan solo tras confirmar.

**Baja:** El endpoint `POST /api/waitlist/unsubscribe` utiliza tokens HMAC de propósito `unsubscribe` generables desde `createWaitlistToken(email, 'unsubscribe', ...)`. El flujo de campañas masivas y plantillas de bajas debe implementarse y auditarse antes de enviar emails comerciales adicionales. Para la fase inicial, el contacto publicado en `/privacidad` permite solicitar eliminación.

## GA4

- Crear propiedad GA4 y configurar `NEXT_PUBLIC_GA4_ID=G-...`.
- Nunca insertar `GA4` ni otras etiquetas antes del consentimiento opcional. Se guarda preferencia en localStorage (`liars_analytics_consent`).
- Eventos de la landing: `landing_view`, `click_calendar`, `click_play`, `share_whatsapp`, `waitlist_submit`, `waitlist_confirmed`, `trailer_open`, `trailer_complete`, `easter_egg`.
- Eventos de gameplay pueden integrarse en fase separada, sin enviar cartas ni códigos privados.

## Video y assets

- El video elegido está **solo en la computadora del usuario**, no en GitHub.
- Ejecutar `powershell.exe -ExecutionPolicy Bypass -File scripts/install-launch-video.ps1` en Windows, desde la rama de la landing, para obtener `/launch/hero-pulperia.mp4`. Este archivo se usa como teaser fallback.
- Colocar un tráiler auténtico de gameplay en `apps/web/public/launch/trailer.mp4` cuando exista, exportado con H264 y `faststart` para carga web.
- El hero y su blur **no fueron modificados** en este paquete.
- Para desplegar en cualquier hosting, incorporar video/poster al pipeline de assets; el `public/` local no viaja automáticamente con una rama de Git que no versiona esos archivos.

## SEO y dominio

Comprar el dominio en cualquier registrador; apuntarlo al hosting con registros DNS según proveedor. Configurar `NEXT_PUBLIC_SITE_URL` con el origen público HTTPS (sin slash final). Verificar dominio en Search Console y enviar `/sitemap.xml`.

## QA antes de abrir la beta

Desde la carpeta raíz: `pnpm install`, `pnpm typecheck`, `pnpm test`, `pnpm build`, `pnpm dev`.

Probar especialmente `/` en 1440px, 1280px y 390px sin alteraciones del hero, `/jugar` con sockets locales, `/reglas-del-truco`, `/valor-de-las-cartas`, `/calcular-envido`, `/senas-del-truco`, `/privacidad`, `/opengraph-image`, y los endpoints deshabilitados antes de configurar servicios.

**Estado de verificación:** El código está versionado en la rama pero no se ejecutó desde este entorno. No marcar gates PASA sin evidencia. No hubo deploy ni merge.