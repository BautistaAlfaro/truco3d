# Liar's Truco — Production Asset Manifest (`LT-016`)

> Verified against `apps/web/public/` and `.gitignore` whitelist (`LT-056`).

## 1. Tracked 3D Production Models (`apps/web/public/models/`)

| Asset | Size (bytes) | Role | Source (`.blend` / `.py`) | Status |
| --- | ---: | --- | --- | --- |
| `el_zorro_v4.glb` | 1,679,632 | Primary hero character (Don Renzo V4: 61 deform joints, 7 camelCase shape keys, 4 clips) | `assets-src/blender/el_zorro_v4_final.blend` / `build_don_renzo_v4.py` | **Production** |
| `pulperia_noir.glb` | 2,294,096 | Pulpería Noir bar environment (6 meshes, packed PBR textures) | `assets-src/blender/pulperia_noir.blend` / `build_pulperia_noir.py` | **Production** |
| `pulperia_table.glb` | 1,351,576 | Central mahogany Truco table, 4 reclined chairs & rim bottle/glasses/coin dish | `assets-src/blender/pulperia_noir.blend` / `build_pulperia_noir.py` | **Production** |
| `el_zorro_v3.glb` | 2,986,616 | Previous Don Renzo V3 rig + shape keys | `assets-src/blender/el_zorro_v3_final.blend` / `build_don_renzo_v3_body_and_rig.py` | Legacy (Superseded by V4) |
| `el_zorro_v2.glb` | 412,252 | V2 fallback / eval studio (`PulperiaCharacterSelector` & `/experiments/character-eval`) | `assets-src/blender/el_zorro_v2.blend` / `build_zorro_v2.py` | Legacy / Eval |
| `el_zorro_prototype.glb` | 546,128 | Historical V1 prototype / eval studio | `assets-src/blender/el_zorro_prototype.blend` / `build_zorro_prototype.py` | Legacy / Eval |
| `spanish_playing_cards_low-poly.glb` | 3,516,168 | Card deck geometry reference (runtime cards render procedurally via `Card3D` + `CardTexture`) | — | Reference |

> Legacy heavy / pop-culture `.glb` files (`goku.glb`, `kratos.glb`, `master_chief.glb`, `pikachu.glb`, `sonic.glb`, `spiderman.glb`, `robot.glb`, `seated_player.glb`, `Person sitting in a chair, holding cards very_variant2.glb`, `saloon.glb`, `poker_room.glb`, `cards_italian_sicilian__-_carte_siciliane.glb`, `hands_and_arms_-_not_rigged_demo_only.glb`) are excluded via `.gitignore` / unreferenced in `CHARACTER_REGISTRY` (only `saloon.glb` remains as an error-boundary fallback in `SaloonEnvironment.tsx`).

## 2. Launch & SEO Media (`apps/web/public/launch/`)

- `hero-pulperia.png` / `scene.svg` — Hero fallback & metadata icon
- `pulperia-hero.mp4` — Cinematic landing loop (controlled by `hero-playback.ts`)
- `og-card` / `opengraph-image.tsx` / `twitter-image.tsx` — Dynamic social preview cards

## 3. Card Art & Audio

- **40 Meme Spanish Cards**: Generated procedurally via Three.js `CanvasTexture` (`CardMemeTextures.ts`), zero external copyrighted image files.
- **Foley & Stingers**: Procedural WebAudio synthesizer in `AudioManager.ts` (zero external MP3/OGG copyright dependencies).
