# Liar's Truco — Production Asset Manifest (`LT-016`)

> Verified against `apps/web/public/` and `.gitignore` whitelist (`LT-056`).

## 1. Tracked 3D Production Models (`apps/web/public/models/`)

| Asset | Size (bytes) | Role | Status |
| --- | ---: | --- | --- |
| `el_zorro_v3.glb` | 2,997,724 | Primary character (Don Renzo V3, rigged + shape keys) | Production |
| `el_zorro_v2.glb` | 412,252 | V2 fallback / eval studio | Tracked |
| `el_zorro_prototype.glb` | 546,128 | Historical prototype / eval studio | Tracked |
| `pulperia_noir.glb` | 2,294,096 | Pulpería Noir bar environment | Production |
| `pulperia_table.glb` | 1,351,576 | Central wooden Truco table & props | Production |
| `spanish_playing_cards_low-poly.glb` | 3,516,168 | Card deck geometry reference | Production |

> Legacy heavy / pop-culture `.glb` files (`goku.glb`, `kratos.glb`, `master_chief.glb`, `pikachu.glb`, `sonic.glb`, `spiderman.glb`, `robot.glb`, `seated_player.glb`, `saloon.glb`, `cards_italian_sicilian__-_carte_siciliane.glb`, `hands_and_arms_-_not_rigged_demo_only.glb`) are excluded via `.gitignore` and never referenced in `CHARACTER_REGISTRY`.

## 2. Launch & SEO Media (`apps/web/public/launch/`)

- `hero-pulperia.png` / `scene.svg` — Hero fallback & metadata icon
- `pulperia-hero.mp4` — Cinematic landing loop (controlled by `hero-playback.ts`)
- `og-card` / `opengraph-image.tsx` / `twitter-image.tsx` — Dynamic social preview cards

## 3. Card Art & Audio

- **40 Meme Spanish Cards**: Generated procedurally via Three.js `CanvasTexture` (`CardMemeTextures.ts`), zero external copyrighted image files.
- **Foley & Stingers**: Procedural WebAudio synthesizer in `AudioManager.ts` (zero external MP3/OGG copyright dependencies).
