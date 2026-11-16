# LIAR'S TRUCO — Baraja Meme Argentina: Legal Audit, Visual System & 40-Card Manifest (`LT-046`)

**Status:** Approved Baseline (`LT-046`)  
**Engine Contract:** `packages/game-core/src/truco-rank.ts` (40 valid cards: values `1, 2, 3, 4, 5, 6, 7, 10, 11, 12` × 4 suits; canonical ranks `13` down to `0`, zero gameplay modifications).

---

## 1. Commercial & Intellectual Property Audit (AdSense / H5 / VIP Safe)

Every card in the **Baraja Meme Argentina** deck MUST satisfy all 5 legal gates before production inclusion or monetization (`NEXT_PUBLIC_ADS_ENABLED=true`):

1. **Zero Real-Person Likenesses:** No photographs, caricatures, or recognizable names of living public figures, politicians, athletes, streamers, or private individuals without signed commercial release.
2. **Zero Third-Party Broadcast / Film IP:** No ripped frames from television shows, football broadcasts, movies, anime, or external video games.
3. **Zero Registered Trademarks or Corporate Logos:** No branded packaging (soda cans, yerba brands, football club crests, bank logos); replace with original fictional *Pulpería Noir* emblems (e.g., *Yerba Don Renzo*, *Vino El Matrero*).
4. **100% Original Costumbrista Satire:** All 40 cards depict original Argentine folk/bar/asado archetypes, idioms, and exaggerated everyday situations rendered in-house (procedural canvas vector plates and/or original raster plates baked to WebGL atlases).
5. **Strict Competitive Parity:** Card backs (`Dorso Criollo Pulpería Noir`) and border dimensions remain bit-for-bit identical across all 40 cards. No card may display hints, strength numbers outside authentic Spanish values, or asymmetric backing marks.

---

## 2. Visual Frame & Readability Specification (`CardTexture.ts`)

| Property | Specification | Purpose |
| :--- | :--- | :--- |
| **Texture Dimensions** | `512 × 768` (`2:3` aspect ratio) | Crisp edges in POV 1, 2, 3 while fitting WebGL VRAM budgets |
| **Filtering & Color Space** | `SRGBColorSpace`, `anisotropy = 8`, `LinearMipmapLinearFilter` | Prevents moiré shimmer at oblique tabletop angles |
| **Aged Ivory Parchment Base** | Radial gradient `#fbf7ec` → `#ede1c5` | Non-glare readability under chiaroscuro lantern lighting |
| **Double Frame & *La Pinta*** | Outer `#b8893c` (`6px`), inner `#452710` (`2.5px`) + top/bottom *pinta* breaks (`Oros = 0`, `Copas = 1`, `Espadas = 2`, `Bastos = 3`) | Authentic Argentine baraja corner peek in hand fan |
| **Corner Rank & Suit Indices** | Top-left & inverted bottom-right `66px Georgia 900` (`#0f172a`..`#784c0a`) + `44px` suit icon | Instant identification when overlapped in fan or trick stack |
| **Center Satirical Medallion** | `264 × 390` framed center plate with upper gold/crimson ribbon title, custom illustration, and lower italic micro-caption (`17px–20px`) | Humor and personality never intrude on corner indices |
| **Card Back (`Dorso Criollo`)** | Crimson field `#7c191e` → `#4a0d11`, diamond gold filigree (`#c99b4a`), center Sol de Mayo crest (`#e6be6c`) | Identical across all 40 cards and opponent held fans |

---

## 3. Complete 40-Card Catalog

### A. Espadas (`ESPADA` — 2 *Pinta* Breaks)

| Card | Truco Rank | Tier | Archetype Title (Upper Ribbon) | Caption (Lower Scroll) | Original Visual Motif | Status |
| :--- | :---: | :--- | :--- | :--- | :--- | :--- |
| **1 de Espadas** | `13` | Brava #1 | **EL REY DEL ASADO** | *No perdona ni el vacío* | Royal steel sword crossed behind gaucho facón, fork & glowing embers | **PILOT (`LT-047`)** |
| **7 de Espadas** | `11` | Brava #3 | **AS DE MANGA LARGA** | *Viene directo del poncho* | Sleight-of-hand sleeve silhouette revealing gleaming blue steel blade | Planned (`LT-048`) |
| **3 de Espadas** | `9` | Tres | **TRES EMPANADAS** | *Miseria con orgullo* | Three golden repulgues circling three crossed daggers | Planned (`LT-048`) |
| **2 de Espadas** | `8` | Dos | **DOBLE FILO** | *Corta por los dos lados* | Dual crossed gaucho knives over dark baize | Planned (`LT-048`) |
| **12 de Espadas** | `6` | Figura | **REY DEL MOSTRADOR** | *Fía hoy, cobra mañana* | Pulpería barkeep gripping pewter jarra & ceremonial sabre | Planned (`LT-048`) |
| **11 de Espadas** | `5` | Figura | **CABALLO AL TROTE** | *Llega tarde pero llega* | Silhouette of criollo steed leaping over fence posts | Planned (`LT-048`) |
| **10 de Espadas** | `4` | Figura | **SOTA DE GUARDIA** | *Ojo que te están midiendo* | Lantern watchman peeking under chambergo brim | Planned (`LT-048`) |
| **6 de Espadas** | `2` | Ligera | **SEIS DE LA MADRUGADA** | *Última ronda del bar* | Half-burnt tavern candle beside six miniature swords | Planned (`LT-048`) |
| **5 de Espadas** | `1` | Ligera | **CINCO MINUTOS MÁS** | *Ya te juego, bancá* | Brass pocket watch with stopped hands | Planned (`LT-048`) |
| **4 de Espadas** | `0` | Cuatro | **CUATRO DE COPAS TRISTE** | *Sirve solo pa' mentir* | Lonely bent foil fencing wire on dusty wood | Planned (`LT-048`) |

### B. Bastos (`BASTO` — 3 *Pinta* Breaks)

| Card | Truco Rank | Tier | Archetype Title (Upper Ribbon) | Caption (Lower Scroll) | Original Visual Motif | Status |
| :--- | :---: | :--- | :--- | :--- | :--- | :--- |
| **1 de Bastos** | `12` | Brava #2 | **GARROTE CRIOLLO** | *Canta primero, pregunta después* | Massive carved algarrobo club with silver ferrule & laurel leaves | Planned (`LT-048`) |
| **3 de Bastos** | `9` | Tres | **TRES MATES AL HILO** | *Calienta hasta la pava* | Trio of rustic wooden bastos leaning beside copper kettle | Planned (`LT-048`) |
| **2 de Bastos** | `8` | Dos | **DOS MANOS EN LA MASA** | *Algo se trae entre cejas* | Twin crossed clubs casting long tavern shadows | Planned (`LT-048`) |
| **12 de Bastos** | `6` | Figura | **CAPATAZ DE ESTANCIA** | *Acá se juega sin miedo* | Wide-brimmed landowner figure with carved cane | Planned (`LT-048`) |
| **11 de Bastos** | `5` | Figura | **DOMADOR NOCTURNO** | *Aguanta cualquier retruco* | Bridled silhouette rearing against amber lantern halo | Planned (`LT-048`) |
| **10 de Bastos** | `4` | Figura | **PEÓN DE CONFIANZA** | *Hace la seña callado* | Winking tavern regular tipping hat brim | Planned (`LT-048`) |
| **7 de Bastos** | `3` | Falsa | **SIETE BRAVO FALSO** | *Parece mucho y pesa poco* | Hollow painted branch disguised with gold ribbon | Planned (`LT-048`) |
| **6 de Bastos** | `2` | Ligera | **PALO DE GALLINERO** | *Sirve si venís sin nada* | Six splintered tavern stool rungs | Planned (`LT-048`) |
| **5 de Bastos** | `1` | Ligera | **RAMITA SECA** | *Mejor guardala para el fuego* | Five small hearth kindling twigs with embers | Planned (`LT-048`) |
| **4 de Bastos** | `0` | Cuatro | **ESCARBADIENTE** | *Ni para el envido alcanza* | Tiny lone toothpick centered inside huge royal frame | Planned (`LT-048`) |

### C. Oros (`ORO` — 0 *Pinta* Breaks)

| Card | Truco Rank | Tier | Archetype Title (Upper Ribbon) | Caption (Lower Scroll) | Original Visual Motif | Status |
| :--- | :---: | :--- | :--- | :--- | :--- | :--- |
| **7 de Oro** | `10` | Brava #4 | **YERBA DE PRIMERA** | *Nunca se lava* | Gleaming golden calabaza mate & silver bombilla ringed by 7 Sol de Mayo coins | **PILOT (`LT-047`)** |
| **3 de Oro** | `9` | Tres | **TRES POROTITOS** | *Todo suma en la tabla* | Three gleaming beans stacked beside brass tally notebook | Planned (`LT-048`) |
| **2 de Oro** | `8` | Dos | **CARA O CECA** | *El que arriesga no gana* | Two spinning doblones suspended in candlelight | Planned (`LT-048`) |
| **1 de Oro** | `7` | Ancho Falso | **MONEDA DE BRONCE** | *Brilla lindo, pierde en primera* | Tarnished false sun medallion looking nervously sideways | Planned (`LT-048`) |
| **12 de Oro** | `6` | Figura | **DUEÑO DE LA PULPERÍA** | *La casa siempre cobra* | Brass cashbox key & velvet coin pouch | Planned (`LT-048`) |
| **11 de Oro** | `5` | Figura | **VIAJANTE CON PLATA** | *Paga la vuelta entera* | Bridled mount carrying saddlebags embossed with gold suns | Planned (`LT-048`) |
| **10 de Oro** | `4` | Figura | **MOZO VIVO** | *Trae el pingüino lleno* | Ceramic penguin wine pitcher gleaming on brass tray | Planned (`LT-048`) |
| **6 de Oro** | `2` | Ligera | **CAMBIO CHICO** | *Vuelto en caramelos* | Six tiny brass tokens scattered beside chalk slate | Planned (`LT-048`) |
| **5 de Oro** | `1` | Ligera | **CINCO PESOS VIEJOS** | *Valía más el papel* | Five faded tavern credit chits | Planned (`LT-048`) |
| **4 de Oro** | `0` | Cuatro | **FICHA DE PLÁSTICO** | *Puro humo dorado* | Hollow brass button impersonating a doblón | Planned (`LT-048`) |

### D. Copas (`COPA` — 1 *Pinta* Break)

| Card | Truco Rank | Tier | Archetype Title (Upper Ribbon) | Caption (Lower Scroll) | Original Visual Motif | Status |
| :--- | :---: | :--- | :--- | :--- | :--- | :--- |
| **3 de Copas** | `9` | Tres | **FERNET BIEN FRÍO** | *70/30 de manual* | Tall amber-and-dark soda glass crest flanked by ruby chalices | Planned (`LT-048`) |
| **2 de Copas** | `8` | Dos | **BRINDIS DE DESEMPATE** | *Parda la primera, se define* | Two clinking chalices splashing crimson drops | Planned (`LT-048`) |
| **1 de Copas** | `7` | Ancho Falso | **EL ÚLTIMO FONDO** | *Parece bravo y se pincha* | Oversized ornate pewter chalice half-empty | Planned (`LT-048`) |
| **12 de Copas** | `6` | Figura | **SOMMELIER DE DAMAJUANA** | *Cosecha del mostrador* | Straw-wrapped glass *damajuana* crowned with gold laurel | Planned (`LT-048`) |
| **11 de Copas** | `5` | Figura | **EL QUE NO TOMA Y CANTA** | *Se hace el serio y tiene 20* | Horseman raising soda siphon in salute | Planned (`LT-048`) |
| **10 de Copas** | `4` | Figura | **PARROQUIANO FIEL** | *De acá no me sacan* | Worn wooden barstool with reserved brass plaque | Planned (`LT-048`) |
| **7 de Copas** | `3` | Falsa | **SIETE MENTIROSO** | *Un buen treinta y tres fingido* | Tilted chalice spilling confetti pips | Planned (`LT-048`) |
| **6 de Copas** | `2` | Ligera | **SIFÓN VACÍO** | *Hace ruido nomás* | Six rising seltzer bubbles over vintage mesh siphon | Planned (`LT-048`) |
| **5 de Copas** | `1` | Ligera | **COPITA DE LICOR** | *Para bajar la derrota* | Five tiny digestif glasses lined along mahogany bar | Planned (`LT-048`) |
| **4 de Copas** | `0` | Cuatro | **VASO DE AGUA TIBIA** | *El famoso cuatro de copas* | Lonely chipped water tumbler carrying the classic Argentine idiom | Planned (`LT-048`) |
