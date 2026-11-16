# LIAR'S TRUCO — Plan de Monetización Ética y Licencias (`MONETIZATION_PLAN.md`)

**Estado actual:** Hooks arquitectónicos listos en `apps/web/src/lib/monetization.ts` con **`ADS_ENABLED = false`** (cero anuncios activos hasta aprobación explícita).

---

## 1. Principios No Negociables
- **PROHIBIDO** implementar apuestas, depósitos de jugadores, saldos retirables, cash-out ni partidas por dinero real (`ALLOW_REAL_MONEY_WAGERING = false as const`).
- **PROHIBIDO** Pay-to-Win: ningún ítem cosmético ni membresía puede revelar cartas ocultas, alterar el mazo o modificar reglas de `packages/game-core`.
- **No interrumpir una mano:** cualquier formato publicitario en juego (`INTER_MATCH_INTERSTITIAL`) solo puede dispararse entre partidas terminadas o en pantallas informacionales.

---

## 2. Vías Futuras Planificadas

1. **Google AdSense (Guías SEO):** Ubicaciones no intrusivas en `/reglas-truco-argentino`, `/jerarquia-cartas-truco`, `/senas-del-truco` y `/calculadora-envido` (una vez superada la revisión de contenido original y tráfico inicial).
2. **Google H5 Games Ads:** Interstitials breves únicamente entre partidas (`canShowAdPlacement("INTER_MATCH_INTERSTITIAL", false)`), sujeto a aprobación de H5 Beta.
3. **Cosméticos y VIP (Fase post-V2.2):** Dorsos de naipes, paños de mesa alternativos, cintas de chambergo e insignias de apoyo sin ventaja competitiva.

---

## 3. Auditoría Obligatoria de Licencias (BLOQUEANTE antes de monetizar)

| Asset / Carpeta | Origen | Estado Legal | Acción antes de AdSense / Comercialización |
| :--- | :--- | :--- | :--- |
| `el_zorro_v3.glb`, `pulperia_noir.glb`, `pulperia_table.glb` | Modelado original en Blender 5.2.1 (`assets-src/blender/*.py`) | **Limpio (100% propio)** | Mantener como assets oficiales |
| Texturas Poly Haven (si se importan) | Poly Haven CC0 | **Limpio (CC0)** | Registrar en `ASSET_MANIFEST.md` |
| `goku.glb`, `sonic.glb`, `spiderman.glb`, `pikachu.glb`, `kratos.glb`, `master_chief.glb` | IP de terceros | **NO COMERCIAL / BLOQUEADO** | Ya ocultos en UI (`V2`); eliminar físicamente de `public/models/` antes de monetizar (`LT-025` / `V2.5`) |
| `apps/web/public/sounds/andate_fernando/*.mp3` | Clips de audio de meme externo | **REVISIÓN REQUERIDA** | Reemplazar por foley original y voces propias (`V2.3` / `LT-051`) antes de habilitar anuncios |
| Ilustraciones futuras Baraja Meme (V2.2) | Personas reales / memes argentinos | **REVISIÓN REQUERIDA (`LT-046`)** | Usar caricatura/estilo ilustrado original o licencias verificadas para uso comercial |
