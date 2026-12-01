# LIAR'S TRUCO — Visual Production & Master Development Plan

**Version**: 2.0 (Visual Production Master Plan & Preserved Baseline Roadmap)
**Date**: 2026-11-15
**Repository**: `BautistaAlfaro/truco3d`
**Stack**: pnpm Monorepo · TypeScript Strict · Next.js 14 (`^14.2.24`) · React 18 (`^18.3.1`) · Three.js (`^0.173.0`) · React Three Fiber (`^8.17.14`) · Drei (`^9.121.4`) · Postprocessing (`^2.19.1` / `^6.39.4`) · Zustand (`^5.0.3`) · Express · Socket.io (`^4.8.1`) · Zod · Vitest

---

## 1. Game Vision
**Liar's Truco** is a real-time multiplayer 3D web game fusing **traditional Argentine Truco** with the psychological tension, seated bluffing, and nocturnal saloon stakes inspired by *Liar's Bar*.

The player enters a dimly lit, atmospheric Argentine *pulpería* / bar, picks one of four original stylized characters with distinct voices and body language, sits at a worn quebracho-and-baize table holding detailed 3D Spanish cards, exchanges secret *señas* across the table with expressive facial rigs, and escalates rounds (`Envido`, `Real Envido`, `Falta Envido`, `Truco`, `Retruco`, `Vale Cuatro`) through chiaroscuro lighting, spatial audio, and a high-stakes Russian Roulette climax.

**Non-negotiable principles**:
1. **Commercial Indie Craft**: It must feel like an original, handcrafted 3D video game—never a SaaS dashboard over a 3D canvas or a kitbash of copyrighted pop-culture characters.
2. **Preserve Core Architecture**: Never rebuild from scratch or replace `packages/game-core`, `packages/shared` Socket.io contracts, server authority (`GameRoom`, `SocketGateway`), or the `presentationBus` decoupling boundary.

---

> **Nota de estado (2026-11-16):** Para el estado operativo actual al cierre de V1+V2 (`18c8148`, tags `v1-vertical-slice` y `v2-polish`), consultá [CURRENT_STATE.md](./CURRENT_STATE.md), el plan de versiones en [ROADMAP.md](./ROADMAP.md) y la guía de arranque en [NEXT_SESSION.md](./NEXT_SESSION.md).

## 2. Current Project State (Audited Truth vs Historical Docs)

Historical docs (`README.md` and `CHECKPOINT.md`, dated 2026-09-05) claimed all 20 stages were complete with 0 TypeScript errors. Read-only code audits and live browser verification (`2026-11-15`) established the real baseline:

| Area | Historical Claim | Audited & Verified Reality |
| :--- | :--- | :--- |
| **`packages/game-core`** | Pure engine, 23 Vitest tests | **VERIFIED**: 4 test files, 23/23 tests passing, 0 TS errors. Deterministic Truco rules preserved untouched. |
| **`packages/shared`** | DTOs & Zod schemas | **VERIFIED**: 0 TS errors, clean exports. Shared contracts intact. |
| **`apps/server`** | Authoritative Socket.io & bot matches | **VERIFIED**: 2 test files, 3/3 tests passing (1v1/2v2 bots + 1v1 socket flow). Missing dedicated tests for 2v2 signal isolation, duplicate `actionId`, and reconnect (`LT-007`, `LT-008`). |
| **`apps/web` Compilation** | "0 TS errors" | **WAS BROKEN -> FIXED (`LT-001`)**: Resolved `robotScale` redeclaration and invalid POV values. Now 0 TS errors; `pnpm build` passes. |
| **3D Camera & POV** | Seated eye-level POV | **FIXED (`LT-003`) & (`LT-005`)**: Screen sync restored and POV 1 unobstructed framing above bottom HUD verified in browser. |
| **3D Seated Avatars** | Rigged seated avatars at table | **FIXED (`LT-004`, `LT-005`, `LT-006`)**: `seated_player.glb` renders visibly seated, holds face-down cards, spawns directly into seated animation without T-pose flash, and formats Spanish Envido/Truco logs accurately. |
| **Visual Identity & Assets** | "Final Polish Complete" | **NEEDS PRODUCTION OVERHAUL (M6–M11)**: Scene still relies on generic/pop-culture placeholder GLBs (`46.16 MB` total), broken facial *señas* on GLBs, dual shadow-casting lights, dead Stage 8/10 code, blurred SaaS overlays, and 100% synth-oscillator audio + meme scheduler. |
| **Working Tree Hygiene** | Clean | **DIRTY**: Uncommitted iterative changes across `apps/web`, untracked scripts, `agent-kit/`, audio assets, and historical docs. Scheduled for cleanup prior to release. |

**Current Baseline Gate Results (Verified 2026-11-15 after `LT-006` Cycle 1)**:
- `pnpm test`: **PASS** (26/26 tests: `game-core` 23, `server` 3)
- `pnpm -r run typecheck`: **PASS** (0 errors across all 4 packages)
- `pnpm build`: **PASS** (`apps/server` `tsc` + `apps/web` Next.js `14.2.35` build clean)
- Live Browser Check (`http://localhost:3000`): **PASS** (`0` console errors, `0` failed HTTP requests)

---

## 3. Existing Technical Architecture

```text
truco3d/
├── packages/
│   ├── game-core/          # Pure deterministic Truco engine (NO DOM/React/Socket imports)
│   │   ├── src/            # engine.ts, envido.ts, truco-rank.ts, round-resolver.ts, sanitizer.ts, game-event.ts
│   │   └── test/           # 23 unit tests (Vitest)
│   └── shared/             # Shared TypeScript DTOs, Socket event contracts & Zod schemas
├── apps/
│   ├── server/             # Authoritative Node.js backend (Express + Socket.io)
│   │   ├── src/domain/     # room-manager.ts, game-room.ts (serialized enqueueCommand, actionId idempotency), bot-player.ts
│   │   ├── src/network/    # socket-gateway.ts (Zod validation, ACKs, sessionToken reconnect, 2v2 signal routing)
│   │   └── test/           # Integration tests (socket-integration.test.ts, bot-flow.test.ts)
│   └── web/                # Next.js 14 + React 18 + R3F + Three.js + Zustand
│       ├── public/         # models/ (GLBs), cards/, sounds/ -> target clean audio/ & concepts/
│       ├── src/app/        # App Router entry (layout.tsx, page.tsx, globals.css)
│       ├── src/config/     # character-registry.ts
│       ├── src/network/    # socket-client.ts
│       ├── src/store/      # game-store.ts (Zustand state + activePov + graphicsSettings)
│       ├── src/presentation/ # PresentationDirector, presentationBus, CameraController, LightingController, AudioManager
│       └── src/components/   # 3d/ (GameScene, AvatarLayer, GLBCharacterLoader, LocalPlayerHand, etc.) & ui/
├── assets-src/             # [Target M7+] Editable source .blend files, textures, concept sheets & audio masters
├── .agents/                # Native Antigravity skills (.agents/skills/) and 12 specialist role specs (.agents/agents/)
├── agent-kit/              # Original reference kit imported from ZIP (read-only reference)
└── docs/                   # MASTER_PLAN.md, BACKLOG.md, ASSET_MANIFEST.md (to be created in LT-016)
```

**Authoritative Data Flow**:
`User Input (R3F / HUD)` -> `socketClient` -> `socket-gateway.ts (Zod validation)` -> `GameRoom.enqueueCommand (serialized + actionId idempotent)` -> `packages/game-core (pure state transition)` -> `buildPlayerView(state, playerId)` -> `Socket.io per-socket emit` -> `Zustand game-store` -> `presentationBus` + `R3F 3D Scene / AudioManager / HUD`.

---

## 4. Completed Features & Remaining Technical Hardening (`LT-001`..`LT-012`)

### Completed Baseline (`LT-001`..`LT-006`)
- **`LT-001`**: Fixed TypeScript compilation errors in `GLBCharacterLoader.tsx` and `PovSwitcher.tsx`.
- **`LT-002`**: Implemented `SeatTurnHighlight.tsx` (table rim arc + floor light ring) driven by `currentTurnPlayerId`.
- **`LT-003`**: Fixed `CameraController.tsx` and `page.tsx` screen sync across POV 1 ("Ojo de Jugador"), POV 2 ("Saloon"), and POV 3 ("Mesa").
- **`LT-004`**: Fixed `seated_player.glb` rendering visibility (removed `HEAD` pre-flight blocker, disabled `frustumCulled` on skinned meshes, calibrated `0.74` scale, removed `useFrame` priority hijack).
- **`LT-005`**: Unobstructed POV 1 card framing above bottom `ActionPanel`, non-colliding keyboard hotkeys (`[T]/[E]/[M]/[N]`), and seated opponent card fans aligned cleanly in front of chest.
- **`LT-006`**: Eliminated spawn T-pose flash via synchronous `useLayoutEffect` + `mixer.update(0)` + frame-0 leg crouch preservation; aligned `socket-client.ts` with `GameDomainEvent` Spanish Envido/Truco formatting, typed ACKs, and `emitGameCommand` lock cleanup.

### Preserved Technical Hardening Backlog (`LT-007`..`LT-012`)
- **`LT-007`**: 2v2 Private Signal (`teammate_signal`) Socket.io isolation, cooldown, and Zod validation integration tests (`apps/server/test/`).
- **`LT-008`**: `sessionToken` reconnection, duplicate `actionId` idempotency, and out-of-turn rejection integration matrix (`apps/server/test/`).
- **`LT-009`..`LT-012`**: Bar zone & lighting verification, audio path verification, Russian Roulette climax E2E, and dual-client playable verification.

---

## 5. Gameplay & Security Objectives (Unchanged Invariants)
- **Canonical Argentine Truco**: Preserve exact 14-tier card hierarchy, *pardas* resolution, Envido/Real/Falta scoring, and deterministic server RNG.
- **Zero Information Leakage**: `buildPlayerView` never leaks opponent hands or deck cards; 2v2 *señas* reach only the authorized partner socket.
- **Command Integrity**: Serialized `GameRoom` queue, Zod validation, `actionId` idempotency, and seamless `sessionToken` recovery.

---

## 6. Comprehensive Visual, 3D, UI/UX & Audio Audit (Current State)

A full repository audit (`scout`, `2026-11-15`) revealed concrete visual, technical, and stylistic gaps separating the current prototype from a cohesive commercial indie game:

### 6.1 3D Scene, Lighting & Rendering Deficits
- **Dead Unmounted Scene Modules**: `TavernEnvironment.tsx`, `DustMotes.tsx`, and `TavernNPCs.tsx` exist in the repo but are **not mounted** in `GameScene.tsx` or `SaloonEnvironment.tsx`.
- **Two Simultaneous Shadow-Casting Lights (Performance & Style Issue)**:
  - `SaloonEnvironment.tsx:48-58`: omnidirectional `<pointLight castShadow shadow-mapSize={1024} />` (renders 6 cubemap shadow faces every frame).
  - `LightingController.tsx:160-174`: `<spotLight castShadow shadow-mapSize={2048} />`.
  - Plus two stacked `<ambientLight>` sources (`0.75` in `SaloonEnvironment.tsx:45` + `1.5` dynamic base in `LightingController.tsx:157` = `2.25` combined ambient light), flattening chiaroscuro depth.
- **Excessive Shadow Mesh Overhead**: `SaloonEnvironment.tsx:22-23` forces `castShadow = true` and `receiveShadow = true` onto **every mesh** inside the 10.64 MB `saloon.glb`.
- **Missing IBL (`<Environment />`)**: No environment map exists for specular reflection, causing high-metalness materials (`0.85–0.95` brass rings, revolver steel) to reflect black void.
- **Missing AO & Film Texture**: `PostProcessingLayer.tsx` enables `Bloom`, `Vignette`, and `ACES_FILMIC` tonemapping, but lacks ambient occlusion (`N8AO`) to ground table props and lacks subtle film grain.
- **Table Props Scaling & Placement Bugs**:
  - `TableProps.tsx:283-299` wraps `WhiskeyGlass`, `Matchbox3D`, and `AshtrayWithSmoke` in `<group scale={[0.55..]}>` / `0.50`, scaling their local positions inward onto the green play felt.
  - All 4 primitive revolvers always render regardless of 1v1 vs 2v2 mode.
- **Russian Roulette Placement & Event Mismatch**: `RussianRoulettePunishment.tsx:38` places its primitive revolver at `Y = -0.3` (30 cm underneath the table top `Y = 0`), while `CameraController.tsx:467-471` aims at `[0, 0.01, 0.15]`; props also expect `"TRIGGER_PULLED"` while `AudioManager.ts:970-976` expects `"TRIGGER_PULL" | "BLANK" | "BOOM"`.
- **Clashing 3D Call Banner & Card Mesh Mismatch**:
  - `GameEffectsDirector.tsx:68-156` renders a `3.2m x 0.8m` flat neon-slate box (`#0b0f19`, `Impact` font) floating above the table—breaking period immersion.
  - Face-up cards use `spanish_playing_cards_low-poly.glb` (`3.52 MB`), whereas face-down cards render thin 2D `planeGeometry` (`FallbackCardMesh`).
- **Per-Frame GC Allocations**: `CameraController.tsx:347-348` allocates two `new THREE.Vector3()` instances inside `useFrame`.

### 6.2 Character & Animation Deficits
- **46.16 MB of Unoptimized / Pop-Culture Placeholder GLBs**: `apps/web/public/models/` contains 10 files (`spiderman.glb` 11.49 MB, `saloon.glb` 10.64 MB, `seated_player.glb` 7.41 MB, `goku.glb` 3.83 MB, `spanish_playing_cards_low-poly.glb` 3.52 MB, `sonic.glb` 3.12 MB, `kratos.glb` 2.93 MB, `master_chief.glb` 2.16 MB, `pikachu.glb` 0.60 MB, `robot.glb` 0.46 MB).
- **Missing Registry Models & Character Selection**: `character-registry.ts` defines 21 pop-culture characters (13 non-existent on disk) plus missing `psx_first_person_arms.glb`; `isCharacterModalOpen` has no UI component and no Socket.io synchronization.
- **Disconnected Cards & Non-Functional Facial *Señas***: Because `seated_player.glb` uses an embedded resting pose with crossed arms, opponent cards float unconnected at `[0, 0.88, 0.46]`. More critically, `CharacterAnimationController.update()` has **no implementation for `SEÑA_WINK`, `SEÑA_EYEBROWS`, `SEÑA_MOUTH_SIDE`, or `SEÑA_KISS_POUT`** and zero morph targets on GLB avatars.

### 6.3 UI/UX & Player Journey Deficits
- **No Custom Typography**: `layout.tsx` and `tailwind.config.js` load zero Google or local fonts (falling back to `Georgia` / system sans).
- **Dashboard Styling Split**: `globals.css`, `page.tsx`, and `ChatSidebar.tsx` use cold SaaS Tailwind Slate (`#0f172a` / `bg-slate-950/95`), while unused `pulperia.*` tokens sit idle in `tailwind.config.js`.
- **Full-Screen Blur Kills 3D Presence**: `LobbyView.tsx` covers the entrance and waiting room with `bg-black/55 backdrop-blur-sm` and `bg-black/60 backdrop-blur-md` modals instead of framing the live bar.
- **Logic/UI Glitches**:
  - `LobbyView.tsx:93` checks `p.teamId === "A"` instead of `"team_a"`, labeling everyone `"Equipo 2"`.
  - `ScoreBoard.tsx:13-17` hardcodes `team_a` as `NOSOTROS`, inverting scores for players assigned to `team_b`.
  - `PovSwitcher.tsx` renders over the Landing screen (`page.tsx:51`), allowing clicks behind the modal.
  - `RoundOutcomeBanner.tsx` only offers "VOLVER AL LOBBY PRINCIPAL" (socket disconnect), lacking an in-place rematch loop.

### 6.4 Voice & Audio Deficits
- **100% Raw Oscillator Synth**: Every gameplay SFX and tavern ambient loop in `AudioManager.ts:298-898` uses raw `OscillatorNode` waveforms (sine/triangle/sawtooth ramps), lacking real card friction, wood knocks, chip clinks, or acoustic impulse warmth.
- **Uncontrolled Meme Audio Scheduler**: `/sounds/andate_fernando/` (12 `.mp3` clips) plays through raw `new Audio(...)` outside Web Audio gain buses (`MASTER`/`VOICE`), fires automatically every 20–55s even in the main menu after any click, and lacks voice sliders in `SettingsModal.tsx`.
- **Missing Defeat Audio & Spatialization**: `MATCH_OUTCOME` calls `playVictoryFanfare()` unconditionally (`playDefeatTone()` is dead code); zero stereo panning or 3D seat positioning exists.

---

## 7. Art Direction Bible: *"Pulpería Nocturna de Arrabal — Stylized PBR Noir"*

### Aesthetic Vision
Imagine an early-20th-century Buenos Aires/Rioplatense neighborhood bar after midnight—tobacco haze catching warm amber kerosene light above a scarred oak-and-baize card table, surrounded by carved shelves of glass *damajuanas* and cold midnight moonlight seeping through frosted street panes—inhabited by stylized anthropomorphic card sharps with rich, handcrafted PBR materiality.

### Four Visual Pillars
1. **Claroscuro de Pulpería (Mood & Contrast)**:
   - Anchor deep mahogany and charcoal shadows (`#0B0705`–`#160E09`) instead of washed-out ambient light (`ambient <= 0.35`).
   - Drive drama from a single overhead shaded tungsten/kerosene table lamp casting crisp-yet-soft shadows (`#FEF3C7` / `#F59E0B`), balanced by cool slate-blue rim fill (`#38BDF8` at low intensity) from exterior night windows so silhouettes separate cleanly from the background.
2. **Caricatura Expresiva Rioplatense (Character Appeal & Readability)**:
   - Stylized semi-realistic proportions inspired by modern indie stylized noir (*Liar's Bar* silhouette clarity meets classic Argentine *historieta* caricature).
   - **Rule #1 of Truco Readability**: Faces, eyes, brows, and snouts/beaks must be slightly stylized/enlarged so a subtly raised eyebrow, wink, or side-lip *seña* reads clearly across the table from POV 1 without floating UI arrows.
3. **Tactilidad Material PBR (Believable Surfaces)**:
   - Consistent calibrated PBR response across all assets: woven green wool baize (`roughness: 0.90`, fabric normal map), worn quebracho wood (`roughness: 0.55–0.75`), aged brass plaques and watch chains (`metalness: 0.90`, `roughness: 0.22–0.32`), leather vests/holsters (`roughness: 0.45–0.65`), and subtle studio/bar `<Environment />` cubemap IBL so metallics and eyes catch warm highlights.
4. **Inmersión Diegética Total (World + UI Unity)**:
   - Every visual layer shares one material vocabulary: carved wood, stitched saddle leather, antique brass rivets, tea-stained parchment, and *fileteado porteño* ornamental flourishes. Cards, scoreboards, call banners, and menus feel physically present inside the bar.

---

## 8. Original Four-Character Specifications (12-Point Art Direction Specs)

> All four characters are **100% original creations** grounded in Rioplatense folklore, fauna, and *pulpería* archetypes. No copyrighted characters or third-party templates.

### 8.1 Character 1 — **El Zorro** (*Don Renzo "El Zorro" Aguilera*) — **Vertical Slice Hero**
1. **Visual Description**: A cunning, sharply tailored red-and-amber fox sitting tall with one ankle relaxed over the knee, leaning subtly forward under a tilted dark felt *chambergo* hat whose brim casts half his face in shadow while one golden-amber eye glints playfully.
2. **Backstory & Personality**: Former neighborhood *guapo* and undefeated cards sharp from San Telmo who treats every hand of Truco like a theatrical duel. Vain, witty, theatrical, and unapologetically provocative—he bluffs with a crooked grin just to watch rivals sweat.
3. **Silhouette**: Sharp inverted wedge torso, flared tailored lapels, crisp diagonal brim of the tilted *chambergo*, elongated triangular snout framed by pointed dark-tipped ears, nimble long fingers holding cards cleanly.
4. **Proportions**: Stylized athletic lean build (`1.78m` equivalent standing, `~1.08m` seated eye-line from floor), slightly enlarged expressive head/hands (`1.12x` anatomical caricature ratio) for unmistakable card poses and *señas*.
5. **Wardrobe**: Charcoal wool pinstriped vest (*chaleco de compadrito*), off-white rolled-sleeve linen shirt (`camisa criolla`), knotted crimson silk neck scarf (*lengue*), dark gabardine trousers.
6. **PBR Materials**: Short stylized auburn-rust fur (`roughness: 0.72`, fine directional normal map, creamy chest ruff `#FFF7ED`), matte wool pinstripe weave (`roughness: 0.68`), anisotropic crimson silk sheen (`roughness: 0.30`), brushed antique silver & brass watch (`metalness: 0.92`, `roughness: 0.20`).
7. **Accessories**: Tilted charcoal *chambergo* with crimson hatband, silver pocket watch draped from vest pocket, thin bone toothpick (props mesh optional in idle) and engraved silver pinky ring.
8. **Facial Expressions & *Señas* Rig**: Full blendshape set for wry crooked smirk (`smirk`), raised confident brow (`brow_raise_both`), theatrical wink (`wink_L`/`wink_R`), ear-twitch micro-motion, side-snout pull (`mouth_side_L`/`R`), nervous ear-flatten (`sweat_nervous`), and articulated jaw/tongue/visemes for speech.
9. **Individual Color Palette (HEX)**:
   - Fur Primary: `#9A3412` (Auburn Rust) | Fur Accent: `#FFF7ED` (Cream Ruff/Muzzle) | Fur Dark Tips: `#1C1917`
   - Wardrobe: `#292524` (Charcoal Vest) | `#991B1B` (Crimson *Lengue*) | `#D97706` (Gold Eye / Brass Watch)
10. **Movement Style**: Quick, flamboyant, wrist-driven flourishes; flips wrist playfully when dropping an Ace, taps the table rhythmically with fingertips during *Envido* tension, tips *chambergo* brim slightly on victory.
11. **Voice Identity**: Agile, sly, melodic Rioplatense *porteño* baritone-tenor (35–42 age register); crisp consonants, mocking downward inflection on *Quiero*, charismatic cadence.
12. **Orthographic Turnaround Reference Sheet**: 3-view neutral T/A-pose + seated silhouette callout (`Front`, `Left Profile`, `Back`) showing tilted *chambergo* clearance, tail curl tucked beside saloon chair seat, shirt-sleeve roll symmetry, pocket-watch chain drape, and close-up facial *seña* expression insets.

### 8.2 Character 2 — **El Carpincho** (*Bautista "El Carpincho" Sosa*)
1. **Visual Description**: A broad-shouldered, calm-eyed capybara with a weathered warm-brown coat, heavy calm paws, a wool *boina vasca* pushed comfortably back on his brow, and a striped woven poncho draped over one shoulder.
2. **Backstory & Personality**: Old-school riverland card veteran from Entre Ríos who has played Truco at campfire and *pulpería* alike for thirty years. Unflappable, laconic, warm yet impossible to read—whether holding a *4 de copas* or the *Ancho de Espadas*, his expression barely flickers.
3. **Silhouette**: Grounded, rounded trapezoid torso; thick neck melting into broad shoulders; rounded blunt snout with tranquil half-lidded eyes; soft scalloped drape of the shoulder poncho.
4. **Proportions**: Stocky, heavyweight build (`1.85m` broad chest, compact thick forearms, wide flat-fingered paws cleanly gripping standard Spanish cards).
5. **Wardrobe**: Cream-and-terracotta striped woven wool poncho folded over left shoulder, coarse cotton work shirt beneath, wide dark rawhide *tirador* belt with antique coin *rastra*, tilted warm-gray wool *boina*.
6. **PBR Materials**: Coarse bristled capybara fur (`roughness: 0.82`, subtle hair-strand bump), heavy loomed wool poncho (`roughness: 0.88`), oiled saddle leather belt (`roughness: 0.48`), patinated silver *rastra* coins (`metalness: 0.85`, `roughness: 0.30`).
7. **Accessories**: Tilted *boina vasca*, hand-stamped leather *tirador* & silver *rastra*, carved brass mate-spoon lapel pin (subtle detail on vest/shirt).
8. **Facial Expressions & *Señas* Rig**: Heavy upper eyelids for deadpan squint and deliberate blink/wink (`wink_L`), subtle cheek puff and lip pout (`mouth_pout` for *Ancho de Espadas* / 7s), subtle nose twitch (`nose_scrunch`), rare stoic frown when bluff-called.
9. **Individual Color Palette (HEX)**:
   - Fur Primary: `#78350F` (Warm Riverland Umber) | Snout Shade: `#451A03` | Fur Highlights: `#B45309`
   - Wardrobe: `#7C2D12` & `#E7E5E4` (Terracotta & Natural Wool Poncho) | `#D6D3D1` (*Boina*) | `#EAB308` (Aged Coin Brass)
10. **Movement Style**: Minimalist, weighty, unhurried; slow breathing chest rise, calm two-beat card placement, solid single-knuckle knock on wood for *Quiero*, slow exhale before turning cards.
11. **Voice Identity**: Deep, gravelly, unhurried *litoraleño*/rural bass-baritone (50+ register); warm chuckle under pressure, calm pauses before delivering a fatal *Vale Cuatro*.
12. **Orthographic Turnaround Reference Sheet**: 3-view sheet highlighting poncho fold clearance above the left forearm (to prevent clipping when holding cards), *boina* crown angle, rear tail/coat tuck over chair back, and subtle facial squint/*pout* insets.

### 8.3 Character 3 — **El Yaguareté** (*Lucio "El Yaguareté" Quiroga*)
1. **Visual Description**: An imposing, muscular jaguar patron with golden ochre fur dotted by crisp charcoal rosettes, a scarred left eyebrow, piercing pale-amber eyes, and a dark oiled-leather *estanciero* coat worn over a deep burgundy brocade waistcoat.
2. **Backstory & Personality**: Feared rural landowner and underground table backer from northern Argentina who treats the *pulpería* back room as his personal domain. Plays aggressively, raises stakes early with *Truco* and *Falta Envido*, and radiates physical threat whenever someone challenges him.
3. **Silhouette**: Dominant inverted triangle; high turned-up leather collar framing broad jaws and upright rounded ears; heavy forearms resting prominently on the table rim.
4. **Proportions**: Powerful top-heavy brawler build (`1.92m` scale, wide ribcage, thick squared jaw, heavy clawed knuckles balanced cleanly around card edges).
5. **Wardrobe**: Long oiled dark-brown/black leather *sobretodo* coat with brass buttons, deep burgundy jacquard waistcoat, open-collar dark linen shirt, reinforced leather cuffs.
6. **PBR Materials**: Dense velvety spotted pelt (`roughness: 0.68`, painted rosette albedo + scar normal detail), semi-gloss oiled leather (`roughness: 0.42`, subtle edge wear), rich burgundy brocade (`roughness: 0.56`), polished gold jewelry (`metalness: 0.95`, `roughness: 0.14`).
7. **Accessories**: Heavy gold signet ring on right hand, tarnished brass pocket chain, subtle ivory fang glint on snarling *Vale Cuatro* call, scarred left brow ridge.
8. **Facial Expressions & *Señas* Rig**: Predatory narrowed-eye glare, bared-fang confident sneer (`smirk`), ferocious open-jaw roar/shout (`mouth_open` for *Truco/Vale Cuatro*), furrowed heavy brow raise (`brow_raise_both`), fierce side-snarl (`mouth_side_L`), stiff-eared tension when caught bluffing.
9. **Individual Color Palette (HEX)**:
   - Fur Primary: `#CA8A04` (Ochre Gold Pelt) | Rosettes & Coat: `#171717` (Obsidian) | Muzzle/Chin: `#FEF3C7`
   - Wardrobe & Eyes: `#7F1D1D` (Burgundy Brocade) | `#FACC15` (Amber Eyes & Gold Signet) | `#F5F5F4` (Ivory Scar/Fang)
10. **Movement Style**: Predatory stillness punctuated by explosive power; leans heavily forward over the baize, slams knuckles/card decisively on table during *Truco* escalations, crosses heavy arms with contempt on *No Quiero*.
11. **Voice Identity**: Low, commanding, gravel-rich bass (45 register) with measured intimidation—speaks softly until raising *Retruco* or *Vale Cuatro* with thunderous chest authority.
12. **Orthographic Turnaround Reference Sheet**: 3-view sheet specifying coat tail split/drape cleanly below chair cushion without intersecting legs, upright collar gap around neck rotation, rosette pattern symmetry guide, and snarl/glare expression sheet.

### 8.4 Character 4 — **La Lechuza** (*Doña Clara "La Lechuza" Robledo*)
1. **Visual Description**: An enigmatic, poised barn-owl card sharps with a luminous silver-ash heart-shaped facial disc, huge amber-gold eyes ringed by dark kohl feathers, draped in a midnight-indigo velvet gown and a lacy black shawl (*mantilla*) pinned by an antique silver cameo.
2. **Backstory & Personality**: Rumored fortune-teller and high-stakes nocturnal gambler from Córdoba who only sits at tables after midnight. Rarely blinks, reads tells better than anyone in the bar, and breaks silence with razor-sharp psychological taunts.
3. **Silhouette**: Graceful hourglass figure expanded at the shoulders by the draped lace *mantilla* mimicking folded owl wings, topped by a smooth rounded owl crown and upright feather tufts framing her heart-shaped face.
4. **Proportions**: Slender, poised silhouette (`1.72m` scale), long graceful forearms and slender dark-feathered hands, prominent expressive eyes occupying upper facial third for chilling direct eye contact.
5. **Wardrobe**: Deep midnight-indigo velvet bodice & sleeves (`roughness: 0.78`), scalloped black Chantilly-lace *mantilla* shawl over shoulders, high Victorian lace choker, dark obsidian velvet skirt.
6. **PBR Materials**: Layered soft plumage (`roughness: 0.70`, directional feather normal & sheen), rich velvet fabric (`roughness: 0.78`, rim grazing sheen), crisp lace shawl cutout (`alphaTest: 0.5` clean transparency without sorting artifacts), glossy amber eyes (`roughness: 0.08`, corneal reflection catchlights), antique silver (`metalness: 0.88`, `roughness: 0.24`).
7. **Accessories**: Antique silver cameo brooch fastening the *mantilla*, black onyx ring, tiny brass spectacle chain hanging near collar.
8. **Facial Expressions & *Señas* Rig**: Independent beak/lip-disc articulation for whispers, extra-expressive feather-tuft brow arches (`brow_raise_both`), deliberate slow wink (`wink_L`/`wink_R`), eerie 45-degree owl head tilt during `Scan_Opponents`, subtle beak click/side-tilt (`mouth_side_L`), and dilated-eye focus on high-stakes calls.
9. **Individual Color Palette (HEX)**:
   - Plumage Primary: `#E7E5E4` (Silver-Ash Face Disc) | Dorsal Feathers: `#57534E` (Warm Sepia Gray)
   - Wardrobe & Eyes: `#1E1B4B` (Midnight Indigo Velvet) | `#090D16` (Black Lace) | `#F59E0B` (Luminous Amber Eyes) | `#A8A29E` (Silver Cameo)
10. **Movement Style**: Fluid, eerily quiet, rhythmic; smooth horizontal head turns followed by sudden owl head tilts, delicate two-finger pinch to float cards onto the baize, unblinking stare while opponents decide.
11. **Voice Identity**: Smoky, hushed, razor-sharp Rioplatense contralto (40–50 register); hypnotic cadence, soft sarcastic laughs, icy precision on *Falta Envido*.
12. **Orthographic Turnaround Reference Sheet**: 3-view sheet detailing lace *mantilla* silhouette without clipping elbow joints, feather-disc depth for side profile, high-back chair fit, and enlarged amber eye + feather-brow rig diagram.

---

## 9. 3D Production Pipeline Comparison & 12-Stage Workflow

### 9.1 Pipeline Strategy Comparison

| Approach | Speed | Visual Identity & Originality | Mesh / UV / Rig Quality | WebGL Budget Fit | Verdict |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **A. Pure Manual Sculpting in Blender** | Very Slow (weeks/char) | 100% Original | Excellent | Excellent | Too slow for solo/multi-agent cadence before first Vertical Slice. |
| **B. Raw AI-to-Game (Meshy / Tripo direct `.glb`)** | Very Fast | Generic / inconsistent | **Unusable**: dense irregular triangles (50k–150k+), tangled auto-UVs, no facial shape keys, broken weights | Fails (`10–30 MB`, high draw calls) | **REJECTED** as direct output; useful ONLY for rough volumetric blockout. |
| **C. Stock Mixamo Base + Clothes** | Fast | Generic human silhouette; fails animal/caricature silhouettes (snout/beak/poncho) | Good biped skeleton, **zero facial blendshapes** | Moderate | **REJECTED** for final characters (okay only as temp humanoid retarget reference). |
| **D. Recommended Hybrid Pipeline (Turnaround -> AI/Sculpt Blockout -> Blender MCP Retopo/PBR/Rig -> `gltf-transform`)** | Balanced (days/char) | **100% Original** (anchored to approved Front/Side/Back sheets) | **Production Grade**: clean edge loops, baked 1k/2k PBR, custom facial rig + *señas* | **Optimal** (`<= 18k` tris, `<= 4 MB` `.glb`) | **ADOPTED STANDARD** for M7–M8. |

### 9.2 Mandatory 12-Stage Asset Pipeline

1. **Approved Concept Art & Orthographic Turnaround**: `art-director` generates and validates `Front / Side / Back` turnaround sheets + HEX palette in `apps/web/public/concepts/<id>_sheet.png`.
2. **Base Geometry Blockout (Blender MCP / AI Sculpt)**: `character-artist` blocks proportions in Blender directly or imports a reference volume via `generate_3d` / Meshy/Tripo purely as a sculptural under-mesh (never shipped directly).
3. **Clean Retopology & Manifold Cleanup**: Rebuild clean quad-dominant edge loops (`<= 18,000` tris hero, concentrated around eyes, snout/mouth, brow ridges, elbows, fingers, and poncho/coat folds) inside Blender; enforce proper scale (`meters`), origin at chair contact, and forward `-Z`/`+Z` convention.
4. **Non-Overlapping UVs**: Unwrap onto packed UDIM/single-atlas UV islands (`head + hands` weighted higher texel density for close-up POV 1 legibility).
5. **PBR Texture Authoring & Baking**: Bake `BaseColor`, `Normal` (OpenGL), `Roughness`, `Metallic`, and `AO` packed into ORM (`Occlusion=R, Roughness=G, Metallic=B`) atlases (`2048x2048` body/face hero, `1024x1024` props).
6. **Compatible Humanoid Skeleton Rigging**: Unified bone hierarchy (`Hips`, `Spine`, `Chest`, `Neck`, `Head`, `Shoulder.L/R`, `UpperArm.L/R`, `ForeArm.L/R`, `Hand.L/R` + thumb/card-grip fingers, `Thigh.L/R`, `Shin.L/R`, `Foot.L/R`, plus `Eye.L/R`, `Jaw`) so every animation clip retargets cleanly across all 4 characters.
7. **Facial Rig & Morph Targets (Shape Keys)**: Mandatory uniform shape keys on head mesh: `blink_L`, `blink_R`, `brow_raise_both`, `brow_furrow`, `wink_L`, `wink_R`, `smirk`, `mouth_open`, `mouth_pout`, `mouth_side_L`, `mouth_side_R`, `nose_scrunch`, `viseme_O`, `viseme_E`, `sweat_nervous`.
8. **NLA Corporate Seated Animation Suite**: Author clean non-intersecting seated NLA tracks in Blender (verified with chair proxy & card-fan grip bone socket).
9. **Source Preservation & Export**: Save full editable `.blend` (`assets-src/blender/<id>.blend`) with packed/linked source textures; export clean glTF Binary (`--export-tangents`, `+Y Up`, apply modifiers).
10. **glTF Optimization (`gltf-transform`)**: Run mesh quantization/Meshopt compression, prune unused nodes, convert textures to WebP (`<= 2048px`), target `<= 4.0 MB` `.glb` saved to `apps/web/public/models/<id>.glb`.
11. **R3F Integration (`apps/web`)**: Register in `character-registry.ts`, bind `GLBCharacterLoader.tsx` + `CharacterAnimationController.ts` + card-grip hand socket (`Hand.L` attachment) + `<Suspense>`.
12. **Visual, Performance & Provenance Verification**: Verify frame-0 seated spawn, facial *señas*, zero console errors, draw calls/tris via `/browser` + Blender MCP `look`, and record origin/author/license in `docs/ASSET_MANIFEST.md`.

---

## 10. Event-Driven Animation System Architecture

All character animations react strictly to authoritative server events (`presentationBus` + Zustand state)—never mutating `packages/game-core`.

### 3-Layer Real-Time Mixer Stack
| Layer | Weight / Mode | Clips & Controls | Authoritative Triggers |
| :--- | :--- | :--- | :--- |
| **Layer 0: Base Posture** | `1.0` Replace (`0.25s` crossfade; `0.0s` immediate on mount via `useLayoutEffect`) | `Idle_Seated_Breathing` (loop), `Win_Celebrate`, `Lose_Slump` | Spawn -> `Idle_Seated_Breathing`; `ROUND_COMPLETED` / `MATCH_OUTCOME` -> Win/Lose reaction |
| **Layer 1: Upper-Body Gestures** | `0.0 -> 1.0` Masked / Override (`0.18s` blend in/out) | `Look_Cards`, `Scan_Opponents`, `Play_Card_RightHand`, `Call_Truco_TableSlam`, `Call_Envido_Gesture`, `React_Challenge_Lean`, `Fold_TossCards` | `ROUND_STARTED`, turn focus (`currentTurnPlayerId`), `CARD_PLAYED`, `TRUCO_CALLED`, `ENVIDO_CALLED`, `TRUCO_ACCEPTED`/`REJECTED`, `PLAYER_FOLDED` |
| **Layer 2: Facial Morphs & Micro-Motion** | Additive Morph Targets + Additive Eye/Head Bones | **Idle**: randomized blink (`3.2–6.5s`), subtle breathing micro-sway, eye gaze tracking toward active speaker/cards.<br>**Emotional**: `smirk` (high card / Envido win), `sweat_nervous` (high Truco escalation / low hand / Roulette turn).<br>**Speech Lip-Sync**: `mouth_open`, `viseme_O`, `viseme_E` driven by `AudioManager` RMS envelope.<br>**Truco Señas**: `wink_L`, `brow_raise_both`, `mouth_pout`, `mouth_side_L`, `nose_scrunch`. | `TURN_CHANGED`, `AUDIO_VOICE_AMPLITUDE`, `TEAMMATE_SIGNAL` (visible ONLY to teammate / local camera!), `PUNISHMENT_STAGE` |

---

## 11. Original Voices, Spatial Audio & Initial Phrase Catalog

### 11.1 Voice & Audio Production Strategy
- **Zero Live External API Dependency**: Generate/record all voice clips offline before bundling, loudness-normalize to `-16 LUFS` (`true-peak <= -1.5 dBTP`), encode as compact `.ogg` + `.mp3` fallback under `apps/web/public/audio/voices/<character>/`, `sfx/`, and `ambient/`.
- **Ethical Sourcing**: Voice acting by contributors and/or licensed royalty-free/AI character synthesis **with zero cloning of real human voices**. Document every voice tool/actor license in `docs/ASSET_MANIFEST.md`.
- **Lip-Sync & Spatialization**:
  - `AudioManager.ts` routes every `AudioBufferSourceNode` through its character seat's `StereoPannerNode` (`West: -0.65`, `North: 0.0`, `East: +0.65`, `South: 0.0`) into `VOICE` -> `MASTER` gain buses.
  - A lightweight `AnalyserNode` computes per-frame RMS amplitude `[0..1]`, exposing `getVoiceAmplitude(playerId)` for real-time jaw & viseme modulation in `GLBCharacterLoader.tsx`.
- **Context-Aware Rules**: Remove `startRandomMemeScheduler()`, remove `/sounds/andate_fernando/` auto-playback from menus, fix `MATCH_OUTCOME` to play defeat stingers on loss, and expose `MASTER`, `MUSIC`, `AMBIENT`, `SFX`, `VOICE`, and `UI` sliders in `SettingsModal.tsx`.

### 11.2 Initial Argentine Spanish Phrase Catalog (4 Characters x 9 Categories)

| Category | **El Zorro** (Compadrito Sly) | **El Carpincho** (Litoraleño Calm) | **El Yaguareté** (Patrón Fierce) | **La Lechuza** (Tahúra Smoky) |
| :--- | :--- | :--- | :--- | :--- |
| **Truco** | *"¡Truco, campeón! Vamos a ver de qué estás hecho."* | *"Truco... sin apuro."* | *"¡Truco! Poné las cartas sobre el paño."* | *"Truco... ¿te animás a sostener la mirada?"* |
| **Retruco** | *"¡Quiero retruco! No me corrás con la vaina."* | *"Retruco, paisano. Sigo firme."* | *"¡Quiero Retruco! Acá mando yo."* | *"¡Quiero Retruco! La noche recién empieza."* |
| **Vale cuatro** | *"¡Quiero Vale Cuatro! Hoy te vas zapatero."* | *"Vale cuatro... que sea lo que Dios quiera."* | *"¡Vale Cuatro! A todo o nada, cobarde."* | *"Vale Cuatro. Ya leí tu destino en esos ojos."* |
| **Envido** | *"¡Envido! Cantame los tantos si no te tiembla la voz."* | *"Envido... tengo con qué conversar."* | *"¡Envido! A ver si tenés espalda."* | *"Envido... decime qué escondés en la mano."* |
| **Quiero** | *"¡Quiero, papá! Traeme esa copa."* | *"Quiero. Echale nomás."* | *"¡Quiero! Mostrá lo que traés."* | *"Quiero... me encanta cuando dudás."* |
| **No quiero** | *"No quiero... guardate el susto para después."* | *"No quiero. Paso ésta y sigo."* | *"¡No quiero! No pierdo tiempo con migajas."* | *"No quiero... esa trampa es demasiado obvia."* |
| **Victoria** | *"¡Puro arte, hermano! A llorar al campito."* | *"Despacito se llega lejos. Buena partida."* | *"¡Así se juega en mi mesa! Otra vuelta."* | *"Las cartas nunca mienten... los jugadores sí."* |
| **Derrota** | *"Tuviste más suerte que talento... ¡dame revancha!"* | *"Bien jugado, amigo. Me ganaste en buena ley."* | *"¡Maldita baraja! Esto no queda así."* | *"Interesante... no vi venir esa sombra."* |
| **Burlas / Social** | *"¿Pensás mucho o estás contando con los dedos?"* | *"Tranquilo, che, que el mate no se enfría."* | *"Tic-tac... se te acaba la suerte."* | *"Ese temblor en la mano ya me dijo todo."* |

---

## 12. End-to-End 5-Act Player Experience & *"Pulpería Noir"* UI/UX Design System

### 12.1 5-Act Player Journey
1. **Act A — Entrada al Bar (Landing)**:
   - Full-viewport 3D exterior night scene of *"La Pulpería del Zorro"*: dark cobbled sidewalk, flickering amber carriage lantern, swinging carved-wood & tarnished-brass sign, soft distant guitar murmur & night crickets.
   - Diegetic floating title plaque + primary *"ENTRAR AL BAR"* brass/leather button. Clicking enters via a smooth 2.2s camera dolly pushing through the swinging saloon doors into the warm smoky interior (**always skippable** via `[Space]` / `[Esc]` or `"Saltar intro"` preference).
2. **Act B — Selección de Personaje**:
   - Camera orbits cleanly to a semi-lit wooden alcove beside the bar counter showcasing the **4 playable characters** in living idle poses.
   - Hovering/clicking highlights the character with a warm rim spot, plays a signature posture flourish + Rioplatense voice preview line, and shows a stitched leather & parchment dossier (archetype, voice/personality bio, palette badge). Chosen character ID syncs over Socket.io room state (`MatchLobby` / player profile).
3. **Act C — Lobby en la Mesa**:
   - **Zero full-screen blur overlay**: Camera frames the active 4-seat *pulpería* table at comfortable elevated 3/4 eye level.
   - Minimal left-side parchment ledger ("Mesa de Juego" — Room Code copy, 1v1 / 2v2 switch, 15 / 30 pts toggle, Bot Quick-Fill, *"ESTOY LISTO"* brass toggle). As humans or bots join Seats 0–3, their chosen 3D character physically takes their seat across the baize, fixing `team_a`/`team_b` badges cleanly.
4. **Act D — Partida Inmersiva**:
   - Seamless transition to seated POV 1 (`CameraController` unobstructed card framing), tactile 3D Spanish card mesh for **both** face-up and face-down cards, characters physically gripping fan cards in `Hand.L` and playing with `Hand.R`.
   - Compact wood-and-parchment HUD: top-right score tally plaque (`NOSOTROS` always mapped cleanly to `localPlayer.teamId`), top-left compact camera pills (`[1]`, `[2]`, `[3]`), bottom-center carved-wood & brass `ActionPanel`, collapsible leather-bound `ChatSidebar`, radial *señas* wheel on `[Q]`, and carved-wood + gold call plaques replacing the cyber neon box.
5. **Act E — Resultado, Ruleta Rusa y Revancha**:
   - Roulette round frames the revolver cleanly on the felt (`Y = 0.02`), playing metallic cylinder spins, breath audio, and camera tension zoom.
   - Match end presents an embossed parchment & brass tally overlay while the 3D characters behind react with Victory/Defeat animations and voice lines, offering instant **"REVANCHA EN LA MESA"** or **"SALIR AL SALÓN"**.

### 12.2 *"Pulpería Noir"* Exclusive Design System
- **Brand Identity**: Embroidered/engraved emblem featuring the crossed *Ancho de Espadas* and *Basto* framed by subtle silver *fileteado porteño* scrollwork under serif display lettering **"LIAR'S TRUCO"**.
- **Interactive Component Engine (`@ui-sdk/core`)**:
  - Adopted `@ui-sdk/core` (0 dependencies, framework-agnostic) as the authoritative behavioral engine for HUD interaction, roving focus loops, WAI-ARIA radio/dialog state management, and typeahead search.
  - `@ui-sdk/react` remains deferred until a future major migration because it mandates React 19+, preserving full stability for React 18.3.1, Next.js 14, R3F v8, and `@react-three/postprocessing` v2.
  - Headless architecture keeps visual presentation completely decoupled from DOM state via custom hooks (`usePulperiaRovingFocus`).
- **Color Palette Tokens** (`tailwind.config.js` + CSS vars):
  - Backgrounds / Surfaces: `pulperia-void #090604`, `pulperia-mahogany #160D08`, `pulperia-leather #2A1910`, `pulperia-baize #0F3D24`
  - Accents & Metals: `pulperia-brass #B45309`, `pulperia-gold #F59E0B`, `pulperia-amber #FEF3C7`, `pulperia-crimson #991B1B`
  - Readability / Parchment: `pulperia-parchment #F3E5C8`, `pulperia-ink #1C120C`, `pulperia-muted #A89683`, `pulperia-emerald #10B981`
- **Typography (`next/font/google`)**:
  - **Display (`font-display`)**: `Cinzel` (`600, 700, 800`) — titles, Truco/Envido call banners, character names.
  - **UI & Body (`font-sans`)**: `Plus Jakarta Sans` (`400, 500, 600, 700`) — legibility-first action buttons, chat logs, tooltips, settings.
  - **Numbers & Room Codes (`font-mono`)**: `JetBrains Mono` (`500, 700`) — scores, room codes, `[T]/[E]/[M]` keycap badges.
- **Scale & Interaction States**: Display `32–48px`, Section `18–22px`, Action Label `13–15px uppercase tracking-wider`, Micro/Keycap `11–12px`. Buttons feature etched brass `1px` borders, subtle top bevel highlight, warm amber hover glow, `97%` active press scale, clear `:focus-visible` `2px` gold ring, and muted locked state when `pendingActionId` is active.
- **Accessibility & Motion**: Minimum `4.5:1` WCAG AA contrast on all parchment/leather buttons; full keyboard navigation (`Tab`, `[Esc]` closes modals/skips intro, `[1-3]`, `[T]`, `[E]`, `[M]`, `[Q]`, `[Space]`, `[N]`); `prefers-reduced-motion` bypasses dolly animations cleanly; responsive HUD scaling from `1280x720` laptop screens down to tablet/mobile viewports without occluding POV 1 cards.

---

## 13. Measurable Graphics & Performance Budgets

| Metric | Current Audited Baseline | Target Production Budget (Hard Gate) | Verification Method |
| :--- | :--- | :--- | :--- |
| **Triangles in Active View** | Unaudited raw meshes (`saloon.glb` + FBX + 4 primitive revolvers) | `<= 120,000` tris total (`<= 18k`/character x4, `<= 35k` saloon/table, `<= 13k` cards/props) | `renderer.info.render.triangles` in browser QA & Blender stats |
| **Draw Calls / Frame** | Unbounded multi-material scene meshes | `<= 85` draw calls (`High`) / `<= 50` (`Low/Medium`) | `renderer.info.render.calls` telemetry hook |
| **Shadow-Casting Lights** | **2 shadow casters** (`pointLight` 6-face cubemap + `spotLight` 2048px) | **Strictly 1** directional/spot shadow caster (`2048px` High / `1024px` Low); static walls `castShadow=false` | Static code check + `THREE.Scene` traversal assertion |
| **Texture Memory (VRAM)** | Mixed uncompressed baked maps | `<= 128 MB` GPU texture footprint; max `2048px` hero/bar atlas, `1024px` props (WebP/KTX2) | `gltf-transform inspect` + Chrome Memory/WebGL inspector |
| **Model Asset Payload** | **`46.16 MB`** in `public/models/` (`10` `.glb` files) | `<= 4.0 MB` per hero `.glb`; `<= 5.0 MB` saloon `.glb`; **`<= 18 MB` total match 3D+audio payload** | Disk byte check & `docs/ASSET_MANIFEST.md` |
| **Per-Frame Allocations** | `new THREE.Vector3()` x2 in `CameraController` `useFrame` | **0 heap allocations inside any `useFrame` loop** | `reviewer` static diff check + Chrome Allocation timeline |
| **Frame Rate & Load Time** | Untracked | `>= 60 FPS` (`<= 16.6ms` frame) desktop discrete/Apple Silicon; `>= 30 FPS` integrated laptop; TTI `< 2.5s` | Browser DevTools Performance recording |

---

## 14. Concrete First Goal: Visual Vertical Slice (Milestone M7 Gate)

No production of Characters 2–4 or full-bar multi-act rollout begins until the **Visual Vertical Slice (`LT-021`)** passes both technical gates and human Art Direction review:
1. **1 Finished Original Hero Character**: **El Zorro** authored from approved orthographic sheet (`LT-013`), `.blend` source preserved, optimized `.glb` (`<= 18k` tris, `<= 4 MB`), gripping 3D cards physically in `Hand.L`.
2. **1 Seated Gameplay Loop**: Mounted in Seat North across the table (`Idle_Seated_Breathing` on frame 0 without T-pose).
3. **1 Card Play & 1 Truco Reaction**: `Play_Card_RightHand` + `Call_Truco_TableSlam` + facial *seña* blendshapes driven by `presentationBus`.
4. **1 Spoken Rioplatense Voice Clip + Lip-Sync**: Pre-recorded line routed through `AudioManager` `VOICE` bus + stereo panner driving jaw/viseme RMS envelope.
5. **1 Final-Lit Bar Sector**: Single-shadow chiaroscuro spotlight + warm/cool fill + `<Environment />` IBL + cleaned tabletop props + calibrated PostProcessing (`N8AO` + subtle `Bloom` + `Vignette` + `ACES`).
6. **1 Representative *"Pulpería Noir"* HUD**: Loaded custom fonts (`Cinzel` / `Plus Jakarta Sans`), wood/leather/brass/parchment `ScoreBoard` (team-aware) + `ActionPanel` + carved call banner in live browser QA (`1280x720` & `1920x1080`).

---

## 15. Expanded Multi-Agent Team Roster & Milestones M1–M11 Dependency Roadmap

### 15.1 Active 12-Agent Roster (`.agents/agents/`)
Only spawn the exact specialists needed for the active ticket; **never activate all 12 simultaneously**. Use `/swarm` with `workspace: "share"` when running concurrent writers on disjoint directories. Reserve **`gemini-4-argon-*`** strictly for complex architectural decisions or blockers that default models cannot resolve.

| Role | Profile | Model Strategy | MCP / Tools | Primary Write Ownership |
| :--- | :--- | :--- | :--- | :--- |
| **Coordinator** | `coordinator.md` | `gemini-3.8-flash-high` *(escalate to `gemini-4-argon-high` only on complex architectural blockers)* | `/swarm`, `manage_subagents`, QA | `docs/MASTER_PLAN.md`, `docs/BACKLOG.md` |
| **Scout** | `scout.md` | `gemini-3.8-flash-medium` *(Swarm worker)* / `"flash"` *(`invoke_subagent`)* | Read-only grep/inspect | *Read-only* |
| **Art Director** | `art-director.md` *(NEW)* | `gemini-4-hydrogen-high` *(`gemini-4-argon-high` on blocker)* | `image-generator`, `/browser` inspect | `docs/**`, `apps/web/public/concepts/**` |
| **Character Artist** | `character-artist.md` *(NEW)* | `claude-sonnet-5-5-medium` *(`gemini-4-argon-high` on blocker)* | `blender` MCP (`execute_blender_code`, `look`, `generate_3d`, `import_asset`) | `assets-src/blender/**`, `apps/web/public/models/**`, `docs/ASSET_MANIFEST.md` |
| **Technical Animator** | `technical-animator.md` *(NEW)* | `claude-sonnet-5-5-medium` *(`gemini-4-argon-high` on blocker)* | `blender` MCP, `context7` | `assets-src/blender/**`, `apps/web/public/models/**`, `apps/web/src/components/3d/characters/**` |
| **UI/UX Designer** | `ui-ux-designer.md` *(NEW)* | `gemini-4-hydrogen-high` *(`claude-sonnet-5-5-medium` for complex R3F HUD)* | `StitchMCP`, `context7` | `apps/web/src/app/**`, `apps/web/src/components/ui/**`, `apps/web/tailwind.config.js` |
| **Audio Director** | `audio-director.md` *(NEW)* | `gemini-4-hydrogen-high` *(`gemini-4-argon-high` on blocker)* | Web Audio inspect, offline audio pipeline | `apps/web/src/presentation/AudioManager.ts`, `apps/web/public/audio/**` |
| **Dev-3D** | `dev-3d.md` | `claude-sonnet-5-5-medium` *(`gemini-4-argon-high` on blocker)* | `context7` | `apps/web/src/**` |
| **Dev-Gameplay** | `dev-gameplay.md` | `gemini-4-hydrogen-high` *(`gemini-4-argon-high` on blocker)* | Vitest | `packages/game-core/**` |
| **Dev-Backend** | `dev-backend.md` | `gemini-4-hydrogen-high` *(`gemini-4-argon-high` on blocker)* | Vitest | `apps/server/**` |
| **QA / Verifier** | `qa.md` | `gemini-4-hydrogen-high` | `pnpm test/typecheck/build`, `/browser` | *Read-only* |
| **Reviewer** | `reviewer.md` | `gemini-4-hydrogen-high` *(Swarm worker)* / `"flash"` *(`invoke_subagent`; `gemini-4-argon-medium` on blocker)* | Read-only security/perf diff review | *Read-only* |

### 15.2 Milestone & Dependency Graph (`M1`–`M11`)

```text
M1 (Foundation & Visual Baseline: LT-001..LT-004)  [DONE]
  │
  ├──► M2 (Tabletop Ergonomics & Visual Fixes: LT-005..LT-006)  [DONE]
  │       │
  │       ├──► M4 (Legacy Scene/Audio QA Baseline: LT-009..LT-010) [Absorbed/Verified before M9/M10]
  │       │
  │       └──► M6 (Art Direction, Turnarounds & Design System: LT-013..LT-016) [READY - HUMAN GATE]
  │               │
  │               ▼
  │            M7 (Visual Vertical Slice — El Zorro + Lit Sector + HUD: LT-017..LT-021) [Depends on M6]
  │               │
  │               ├──► M8 (Full 4-Character Roster: LT-022..LT-025) [Depends on M7 Gate]
  │               │
  │               ├──► M9 (5-Act Bar Experience & Pulpería Noir UI/UX: LT-026..LT-030) [Depends on M7 & M8]
  │               │
  │               └──► M10 (Audio Overhaul & WebGL 60 FPS Optimization: LT-031..LT-034) [Depends on M7..M9]
  │
  └──► M3 (Multiplayer Security & Test Hardening: LT-007..LT-008)  [READY - parallelizable anytime]
          │
          ▼
       M5 + M11 (Final 5-Act 1v1/2v2 E2E Visual QA, License Audit & Launch Sign-Off: LT-011..LT-012, LT-035..LT-036)
```

---

## 16. Standard Quality & Art Gates (All Tasks `LT-007`–`LT-036`)
Every implemented code/asset task requires:
1. Strict adherence to path/role boundaries (preserving `packages/game-core`, `packages/shared`, and server authority).
2. `pnpm test` passing 100%.
3. `pnpm -r run typecheck` passing with 0 errors.
4. `pnpm build` passing cleanly for all web/shared/server changes.
5. Real `/browser` QA screenshots on `http://localhost:3000` with `0` console errors and `0` failed network requests (`>= 400`) for all UI/3D/audio changes.
6. Performance & shadow/allocation audit confirming compliance with Section 13 budgets.
7. Independent `reviewer` diff audit (max 2 correction cycles).
8. **Art Direction Sign-Off** (User + `art-director`) on Milestone `M6` (`LT-013`–`LT-015`) and Milestone `M7` Vertical Slice (`LT-021`) before scaling production across `M8`–`M11`.


## LT-152BIS — confirmed visual-signal and camera supersession

The user-confirmed LT-152BIS supersedes the earlier human-only-private signal presentation and alternate gameplay POV rules: seated gameplay uses first-person only, with deliberate head turns rather than automatic director framing. Ordinary spectators use a fixed observer pose; LT-118 invited spectators retain their assigned fixed seats.

Accepted 2v2 gestures are public avatar animations visible to anyone whose camera can see the actor. Human clients must not decode signals into offscreen HUD text, audio, or ARIA announcements. The compatibility teammate packet remains restricted to the authorized teammate; only teammate bots consume its tactical interpretation. Opponent bots do not receive tactical knowledge from public gestures. Hidden hands and deck remain private. Public visual packets are inspectable by modified clients: this is visual discoverability, not cryptographic secrecy.
