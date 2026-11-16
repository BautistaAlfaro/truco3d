# LIAR'S TRUCO — Analíticas, Loop Viral & Marketing Kit (`GROWTH_PLAN.md`)

---

## 1. Analíticas GA4 y Privacidad (`apps/web/src/lib/analytics.ts`)

Todos los eventos filtran estrictamente claves sensibles (`myHand`, `cards`, `cardId`, `sessionToken`, `email`, `password`) antes de enviarse a `gtag` / `dataLayer`.

| Evento GA4 | Cuándo se dispara | Parámetros permitidos | Funnel |
| :--- | :--- | :--- | :--- |
| `landing_view` | Carga de pantalla inicial sin sala | `path` | Visita |
| `click_play` | Click en JUGAR / 1v1 / 2v2 | `mode`, `type` | Activación |
| `room_created` | Sala creada en servidor | `mode`, `target_score`, `with_bots` | Creación |
| `room_joined` | Ingreso o reconexión a sala | `reconnected` | Adquisición |
| `room_shared` | Copia link `/jugar?room=` o abre WhatsApp | `method` (`link`/`whatsapp`), `mode` | Viralidad (K-factor) |
| `match_started` | Servidor emite `game_started` | `mode`, `target_score` | Juego |
| `match_completed` | Al llegar a `MATCH_END` | `mode`, `target_score` | Retención |
| `match_abandoned` | Salida manual desde lobby o ronda | `mode`, `stage` | Fricción |
| `connection_error` | Error de socket o ACK de sala | `reason` | Estabilidad |

**KPIs objetivo de Beta:** Activación (`click_play / landing_view` >= 35%), Tasa de Compartido (`room_shared / room_created` >= 25%), Finalización de partida (`match_completed / match_started` >= 70%).

---

## 2. Loop Viral por WhatsApp y Enlace Directo

- Los hosts en `LobbyView` disponen de **"Copiar Link"** (`https://liarstruco.com/jugar?room=CODIGO`) y **"WhatsApp"** con texto prearmado en español rioplatense.
- Quien abre `/jugar?room=CODIGO` aterriza automáticamente en el formulario de ingreso con el código precargado en mayúsculas para sentarse en 1 click.

---

## 3. Marketing Launch Kit (Material Real de Gameplay V2)

### Activos Visuales Base (Capturas Reales Verificadas)
- Portada Pulpería Noir: `apps/web/public/concepts/pulperia_color_script.jpg`
- Capturas V2 disponibles en artefactos de sesión: POV 1 (`v2_2v2_pov1.png`), POV 2 (`v2_2v2_pov2.png`), POV 3 con anotador físico (`v2_2v2_pov3_notebook.png`) y 1v1 (`v2_1v1_pov1.png`).

### Guion Tráiler Principal (15 segundos)
- **0:00–0:03 (Hook · POV 1):** Primer plano de Don Renzo V3 sosteniendo 3 cartas bajo el farol de la pulpería. Texto: *"¿Te animás a mentirle en la cara?"*
- **0:03–0:07 (Gameplay · POV 2 + Sectores):** Se juegan cartas en los 4 sectores sobre el paño verde; suena canto de "¡TRUCO!" y se ilumina la mesa.
- **0:07–0:11 (Señas 2v2):** Se abre la rueda `[Q]` y Don Renzo guiña el ojo / levanta las cejas. Texto: *"2v2 con señas reales sin bajar nada."*
- **0:11–0:15 (Clímax + CTA):** Ancho de Espada cae ganador sobre la pila; marcador físico anota puntos. Título **LIAR'S TRUCO** + *"Jugá gratis en liarstruco.com"*.

### 5 Guiones para Shorts / Reels / TikTok (15–25s)
1. **"Cuando tu compañero no te entiende la seña en 3D"**: POV 1 tirando `Cejas` y `Guiño` con `[Q]` mientras el rival tira 3 de Basto.
2. **"Mentir el Envido con 24 de mentira"**: Mostrar mano de 4-5 distinto palo -> cantar Envido -> zoom a Don Renzo esperando respuesta.
3. **"El 1 de Espada guardado para la última baza"**: POV 3 cenital mostrando el 7 de Espada rival y remate con 1 de Espada + anotador de fósforos.
4. **"Cómo armar un 2v2 por WhatsApp en 10 segundos"**: Click en `Crear Sala` -> click `WhatsApp` -> apertura del link `/jugar?room=`.
5. **"Construimos un Truco 3D en una pulpería argentina"**: Comparativa rápida V1 → V2 con Don Renzo y mesa iluminada a la luz de la luna.

### Copy Base para Redes
- **Descripción corta:** *"Liar's Truco: Truco Argentino 3D gratis en tu navegador. Sentate en la pulpería, pasale señas a tu compañero y cantá Truco sin descargar nada."*
- **CTA:** *"Armá una mesa 1v1 o 2v2 y mandale el link a tu grupo de WhatsApp: liarstruco.com/jugar"*

### Plan Editorial (1 al 7 de Diciembre de 2026)
- **1 Dic (Lanzamiento):** Publicar Tráiler 15s en X/TikTok/Reels/Reddit `r/Argaming` con link directo a `/jugar`.
- **2 Dic:** Short #1 (Señas 2v2) + hilo técnico breve sobre cómo hicimos la pulpería en Blender + Three.js.
- **3 Dic:** Short #4 (Cómo invitar por WhatsApp) orientado a grupos de amigos.
- **4 Dic (Viernes):** Post de la `/calculadora-envido` + desafío de Envido en X/Instagram.
- **5 Dic (Sábado):** Short #2 (Mentir el Envido) + torneo informal comunitario.
- **6 Dic (Domingo):** Short #3 (Última baza) + recopilación de bugs/feedback de la semana 1.
- **7 Dic:** Short #5 (Evolución V1 -> V2) + resumen de métricas de Beta Pública y roadmap V2.2 (Baraja Meme).
