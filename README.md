# LIAR''S TRUCO 🧉🃏

Videojuego web multijugador en tiempo real que fusiona el **Truco Argentino tradicional** con una **mesa 3D interactiva**, **atmósfera de terror psicológico** y mecánicas sociales inspiradas en juegos de apuestas oscuras.

---

## 🏛️ Arquitectura del Monorepo

```text
liars-truco/
├── apps/
│   ├── server/               # Backend Express + Socket.io (Autoritativo)
│   │   ├── src/domain/       # GameRoom (Command Queue, Idempotencia), RoomManager
│   │   ├── src/network/      # SocketGateway, Zod validation, ACKs
│   │   └── test/             # Tests de integración Socket.io end-to-end
│   └── web/                  # Frontend Next.js App Router + React Three Fiber
│       ├── src/components/3d # GameScene, GameTable, Card3D, LocalPlayerHand, PlayedCards, Avatars
│       ├── src/components/ui # ScoreBoard, ActionPanel, SignalRadialMenu, LobbyView
│       ├── src/audio/        # SoundManager sintetizado vía Web Audio API
│       ├── src/store/        # Zustand client store
│       └── src/network/      # Typed Socket Client
└── packages/
    ├── game-core/            # Motor puro de Truco (Agnóstico, Determinista)
    │   ├── src/              # TrucoEngine, TrucoRank, Envido, RoundResolver, Sanitizer
    │   └── test/             # 23 tests exhaustivos en Vitest (Jerarquía, Pardas, Envido)
    └── shared/               # Tipos DTOs compartidos, contratos de red y esquemas Zod
```

---

## ⚡ Resumen de Fases Completadas

### Fase 1 — Foundation & Pure Game Core
- **14 estratos de jerarquía** del Truco Argentino tradicional (1 Espada > 1 Basto > 7 Espada > 7 Oro > 3 > 2 > 1 Falsos > 12 > 11 > 10 > 7 Falsos > 6 > 5 > 4).
- **Resolución canónica de pardas**: primera parda define la segunda; parda la tercera define la primera; triple parda gana la mano.
- **Cálculo puro de Envido**: Mismo palo (+20 + 2 más altas, figuras valen 0), o carta más alta individual.
- **Autoridad y Sanitización**: `buildPlayerView(state, playerId)` descarta las cartas del mazo y las manos privadas de los rivales, transmitiendo únicamente `cardCount` para oponentes.
- **Determinismo**: Inyección de RNG para tests reproducibles.

### Fase 2 — Backend, Socket.io & Sincronización
- **RoomManager**: Creación y administración de salas con códigos legibles de 6 caracteres (ej: `K7PX2A`) y TTL de cleanup por inactividad.
- **GameRoom**:
  - Cola de comandos serializada (`enqueueCommand`) para erradicar condiciones de carrera en Node.js.
  - Registro de idempotencia con `actionId`.
  - Soporte de reconexión sin pérdida de mano ni asiento mediante `sessionToken`.
- **SocketGateway**:
  - Validación con **Zod** de todos los payloads de red.
  - Confirmación explícita vía **ACKs** (`GameActionResponse`).
  - Emisión personalizada de `PlayerGameView` por socket individual.

### Fase 3 — Frontend 3D (React Three Fiber & Three.js)
- **Escena 3D inmersiva**: Mesa de pulpería octogonal de madera envejecida con paño verde oscuro y mat de cuero.
- **Naipes 3D procedurales**: Geometría física de doble cara con texturas Canvas procedurales de alta resolución para la baraja española y dorso filigranado.
- **Interacción & Animación**: Distribución en abanico ergonómico, elevación en hover, click/drag para jugar y retorno visual en caso de error.
- **HUD 2D (Tailwind CSS)**: Marcador tradicional rústico ("NOSOTROS" vs "ELLOS", rondas, bazas), botones contextuales según `availableActions`.

### Fase 4 — Avatares & Sistema de Señas
- **Avatares estilizados**: Carpincho, Zorro y Yaguareté con rasgos expresivos.
- **Menú Radial de Señas**: Desplegable con hotkey `[Q]` o botón en pantalla (`Guiño`, `Cejas`, `Mueca Der`, `Mueca Izq`, `Beso`).
- **Aislamiento absoluto en 2v2**: El servidor valida cooldown anti-spam (3s) y transmite la seña **única y exclusivamente** al socket del compañero de equipo. Los rivales jamás reciben el evento ni la animación.

### Fase 5 — Atmósfera & Castigo (Ruleta Rusa Ficticia)
- **Iluminación cinemática**: Lámpara colgante oscilante con sombra arrojada dinámica cálida sobre el paño, penumbra y viñeteado.
- **Mecánica ficticia de castigo**: Revólver 3D sobre la mesa con tambor giratorio, martillo amartillado, tensión cardíaca y resolución segura o de eliminación autoritativa por servidor.
- **Audio Procedural (Web Audio API)**: Efectos sonoros sintetizados nativamente sin requerir assets externos (golpe de carta, deslizamiento, latido de tensión, giro de tambor, gatillazo).

### Fase 6 — Hardening & Calidad
- **TypeScript Strict**: 0 errores en compilación estricta de todo el monorepo.
- **Tests unitarios e integración**: 24 tests pasando en Vitest.
- **Build de producción verificado**: Next.js App Router compila limpiamente a producción.

---

## 🚀 Puesta en Marcha Local

### Prerrequisitos
- Node.js >= 18
- pnpm >= 9

### Instalación y Ejecución

```bash
# 1. Clonar e instalar dependencias
pnpm install

# 2. Correr tests de todo el monorepo
pnpm test

# 3. Iniciar servidor y cliente simultáneamente en desarrollo
pnpm dev
```

- **Frontend**: [http://localhost:3000](http://localhost:3000)
- **Servidor Socket.io**: [http://localhost:3001](http://localhost:3001)

### Variables de Entorno

#### Backend (`apps/server`)
- `PORT`: Puerto del servidor HTTP/Socket.io (por defecto `3001`).
- `CLIENT_ORIGIN`: URL permitida para CORS (por defecto `http://localhost:3000`).

#### Frontend (`apps/web`)
- `NEXT_PUBLIC_GAME_SERVER_URL`: URL del servidor backend (por defecto `http://localhost:3001`).
