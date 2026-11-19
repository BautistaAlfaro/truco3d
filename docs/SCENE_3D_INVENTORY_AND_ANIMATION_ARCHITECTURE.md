# Liar's Truco — 3D Scene Inventory & Target Animation Architecture

> Audited directly against `apps/web/src/components/3d/`, `apps/web/src/presentation/`, `apps/web/src/config/character-registry.ts`, `apps/web/public/models/`, and `assets-src/blender/`.
> All metrics, filenames, symbol names, clip names, and morph target names below reflect verified on-disk sources.

---

## 1. Current Runtime 3D Architecture & Boundaries

The active 3D scene is mounted by `GameScene` (`apps/web/src/components/3d/GameScene.tsx`) using React Three Fiber (`@react-three/fiber` + `@react-three/drei` + `@react-three/postprocessing` + `three`) and partitioned into three scene roots plus an external store-diffing director:

```
Zustand GameStore (authoritative server state snapshots)
   │
   ▼ (React effect diffing, non-rendering)
PresentationDirector  ──▶  presentationBus (typed event emitter)
                              │
                              ├──▶ CameraController       (PresentationRoot)
                              ├──▶ LightingController     (PresentationRoot)
                              ├──▶ GameEffectsDirector    (PresentationRoot)
                              ├──▶ GLBCharacterLoader     (GameplayRoot -> AvatarLayer)
                              └──▶ AudioManager           (WebAudio foley & ambience)

R3F <Canvas>
 ├── WebGLTelemetrySampler    (1s rolling FPS / frameTimeMs / drawCalls / triangles -> DOM + auto quality downgrade <35 FPS)
 ├── EnvironmentRoot          ──▶ SaloonEnvironment (pulperia_noir.glb -> saloon.glb -> ProceduralPulperiaFallback) + DustMotes
 ├── GameplayRoot             ──▶ GameTable, TableScoreNotebook, TableDeck3D, TableProps, PlayZone,
 │                                PlayedCards, LocalPlayerHand, AvatarLayer, RussianRoulettePunishment
 └── PresentationRoot         ──▶ CameraController, LightingController, GameEffectsDirector, PostProcessingLayer
```

### Architectural Invariants
1. **Strict Separation of Concerns**: `apps/web` renders presentation only. Official Truco rules, card validation, and outcome resolution live exclusively in `packages/game-core` and `apps/server`.
2. **Event-Driven Presentation**: `PresentationDirector` diffs authoritative store transitions and emits decoupled events on `presentationBus` (`ROUND_STARTED`, `CARD_DEALT`, `TURN_CHANGED`, `CARD_PLAYED`, `TRICK_RESOLVED`, `TRUCO_CALLED`, `ENVIDO_CALLED`, `CALL_RESPONSE`, `SIGNAL_SENT`, `ROUND_OUTCOME`, `MATCH_OUTCOME`, `PUNISHMENT_TRIGGERED`, `PUBLIC_EMOTE`).
3. **Budget & Shadow Discipline**: `LightingController` owns the single `ambientLight` and the sole shadow-casting `spotLight` (2048×2048). `WebGLTelemetrySampler` drops `qualityTier` (`HIGH` DPR `[1, 1.5]` -> `MEDIUM` DPR `[1, 1.2]` -> `LOW` DPR `1`, shadows/bloom/vignette off) if FPS stays under `35` for 3 consecutive 1-second windows.

---

## 2. Complete 3D Element Inventory Matrix

### 2.1 Active & Fallback Runtime Elements

| Element & Category | Runtime R3F Component(s) | Asset File (`/models/*.glb` vs Procedural R3F) | `.blend` + Build Script in `assets-src/blender/` | Current Rigging / Animation Mode | Connection & Bottlenecks (Why Motion Feels Fixed / Robotic) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Hero Avatar — Don Renzo "El Zorro" V4** | `AvatarLayer` -> `GLBCharacterLoader` (`GLBMeshRenderer`) + `CharacterAnimationController` + `getHandCardAnchor` | `/models/el_zorro_v4.glb` (1,640 KB / 1,679,632 bytes; 25 meshes, 1 skin, 61 deform joints / 62 bones incl. unweighted `root`) | Yes: `build_don_renzo_v4.py` -> `el_zorro_v4_wip.blend`, `el_zorro_v4_final.blend` (packed procedural textures: `Tex_Vest_Pinstripe`, `Tex_Eye_Amber`, `Tex_Neckerchief_Paisley`) | **Embedded glTF clips**: `Sitting` (81f / 3.375s), `PlayCard` (36f / 1.5s), `Celebrate` (48f / 2.0s), `LoseReaction` (48f / 2.0s)<br>**Morphs**: `browRaise`, `blink`, `winkLeft`, `smirk`, `mouthLeft`, `mouthRight`, `kissPout`<br>**Procedural `useFrame`**: quaternion-additive layering across 11 bones, full `CharacterMotionState` poses, asymmetric blink, `kissPout`, `hand.L` pinch anchor | *(Baseline bottlenecks resolved in current V4 pass; see Section 7)*:<br>• Fixed `GLTFLoader` dot-stripping (`hand.L` -> `handL`) via `normalizeBoneName`.<br>• Replaced Euler `.rotation +=` with zero-alloc quaternion multiplication (`_deltaQuat`) over 81f multi-harmonic `Sitting` + anticipation/follow-through clips.<br>• Implemented all `CharacterMotionState` poses, asymmetric blink (`delta*26`/`16`), `kissPout` mapping, V4 root `[0,0,0]` (`0.83`), and phase-invariant `hand.L` pinch anchor. |
| **Hero Avatar — Legacy V3 / V2 / Prototype** | `DonRenzoEvaluationStudio` (at `/experiments/character-eval`), `PulperiaCharacterSelector` (UI preview) | `el_zorro_v3.glb` (2,917 KB; 56 joints, 4 clips, 6 morphs)<br>`el_zorro_v2.glb` (403 KB; 21 joints, `Sitting`, 6 snake_case morphs)<br>`el_zorro_prototype.glb` (533 KB; 18 joints, `Sitting`, 6 snake_case morphs) | Yes:<br>V3: `build_zorro_v3_base.py`, `refine_zorro_v3_head.py`, `build_don_renzo_v3_body_and_rig.py` -> `el_zorro_v3_*.blend` + 6 PNGs in `textures/don_renzo_v3_*.png`<br>V2: `build_zorro_v2.py` -> `el_zorro_v2.blend`<br>V1: `build_zorro_prototype.py` -> `el_zorro_prototype.blend` | Embedded glTF clips + morph targets (`wink_L`, `brow_raise_both`, `mouth_side_L`, `mouth_side_R`, `mouth_pout`, `smirk` on V1/V2) | **Stale references across UI/docs**: `PulperiaCharacterSelector.tsx` still points to `/models/el_zorro_v2.glb`; `CharacterSelectorModal.tsx` displays `"Don Renzo V3"`; `experiments/character-eval/page.tsx` only offers V1/V2 with legacy snake_case shape keys; `docs/ASSET_MANIFEST.md` still lists `el_zorro_v3.glb` as primary. |
| **Alt / Fallback Avatars** | `HumanoidCharacter` (fallback in `GLBCharacterLoader` when `hasRealGLB === false` or GLB errors) | Procedural R3F primitives (Goku, Mario, Beerus, Frieza palettes) + unreferenced `.glb`s on disk (`goku.glb`, `kratos.glb`, `master_chief.glb`, `pikachu.glb`, `robot.glb`, `sonic.glb`, `spiderman.glb`, `seated_player.glb`) | None | `HumanoidCharacter`: procedural `useFrame` chest bob, head gaze, eyebrow/eye/mouth lerps<br>Generic GLBs: `CharacterAnimationController.update` Euler bone overrides when no `Sitting` clip exists | `HumanoidCharacter` uses **frame-rate-dependent** `lerp(..., 0.12/0.25/0.3)` (no `delta`); arms are static cylinders (`rotation` fixed). Untracked pop-culture GLBs are excluded from `CHARACTER_REGISTRY` and `.gitignore`. |
| **First-Person Local Player Hands & Cards** | `LocalPlayerHand` + `Card3D` + `CardTexture` (`FirstPersonArms` is **unmounted / orphaned**) | `LocalPlayerHand`: Procedural R3F (`Card3D` + `512x768` `CanvasTexture`)<br>`FirstPersonArms`: references missing `/models/psx_first_person_arms.glb` | None (`hands_and_arms_-_not_rigged_demo_only.glb` in `public/models/` is unrigged 42.5 MB demo mesh) | `LocalPlayerHand`: `useFrame` breathing (`Math.sin`), POV lerp (`delta * 8`), card fan lerp (`delta * 14`), raycasted drag plane.<br>`FirstPersonArms`: unused `ArmsRig\|relax` + sine sway. | **Disconnected arms & linear drag**: Local player has no visible 3D hands/arms (`FirstPersonArms` never mounted and target GLB missing). Card dragging teleports `cardGroup.position.set(...)` with a fixed `-Math.PI / 3` pitch and zero velocity tilt, inertia, or spring-damped release. |
| **Pulpería Bar Environment** | `SaloonEnvironment` (`PulperiaNoirModel` -> `LegacySaloonModel` -> `ProceduralPulperiaFallback`) + `DustMotes`<br>*(Orphaned: `TavernEnvironment` + `TavernNPCs`)* | Active: `/models/pulperia_noir.glb` (2,240 KB, 6 meshes)<br>Fallback: `/models/saloon.glb` (10,388 KB, 222 meshes)<br>`DustMotes`: procedural 80-point `BufferGeometry` | Yes: `build_pulperia_noir.py` -> `pulperia_noir.blend` (for `pulperia_noir.glb`; no `.blend` for legacy `saloon.glb` or `poker_room.glb`) | `pulperia_noir.glb`: **Static** (0 animations, 0 skins)<br>`DustMotes`: `useFrame` per-particle position update on CPU `Float32Array`<br>`TavernNPCs` (unused): stochastic `IDLE/DRINKING/TALKING/LAUGHING/LOOKING` | `pulperia_noir.glb` is cleanly static & grounded, though hanging kerosene lanterns in the room are frozen (no subtle draft sway on lantern meshes, unlike unused `TavernEnvironment`). `DustMotes` mutates `BufferAttribute` every frame cleanly with zero allocations. |
| **Table & Chairs** | `GameTable` (`PulperiaTableModel` -> `FallbackPulperiaTable`) | `/models/pulperia_table.glb` (1,320 KB, 5 meshes: `Pulperia_Table_Main` + 4 `Chair_*`, plus baked rim bottle, 2 tumblers, brass coin dish) + procedural emerald baize circle + `shadowMaterial` + baked `ContactShadows` (`frames={1}`) | Yes: `build_pulperia_noir.py` -> `pulperia_noir.blend` | **Static** (0 animations, 0 skins) | Coordinate contract (`felt Y=0`, `floor Y=-0.66`, chairs reclined 14°) is solid. However, `pulperia_table.glb` bakes rim props directly into `Pulperia_Table_Main`, creating placement conflicts with `TableProps`. |
| **Cards & Deck** | `Card3D` (`CardTexture`), `PlayedCards` (`AnimatedTrickCard`), `TableDeck3D` | Procedural R3F (`boxGeometry` core + front/back `planeGeometry` + dynamic `CanvasTexture` for classic & meme Spanish deck)<br>*(Unused ref GLBs: `spanish_playing_cards_low-poly.glb`, `cards_italian_sicilian__-_carte_siciliane.glb`)* | None | `Card3D`: `useFrame` linear `0.24s` `dropOffset` + `delta * 9` lerp.<br>`PlayedCards`: `useFrame` `lerp(..., delta * 6.5)` + `arcLift = min(0.065, dist * 0.16)` from fixed `SEAT_ORIGINS`.<br>`TableDeck3D`: `useFrame` `lerp(..., 0.08)` (no `delta`!). | 1. `Card3D` & `PlayedCards` feel floaty/uniform because exponential `lerp` has no anticipation, spin torque, or spring settle.<br>2. `PlayedCards` spawns cards from hardcoded `SEAT_ORIGINS` rather than the character's hand world position.<br>3. `TableDeck3D` uses `0.08` fixed per-frame lerp (runs 2× faster at 120Hz than 60Hz). |
| **Table Props: Revolvers, Glasses, Matchbox, Ashtray** | `TableProps` (`Revolver3D` ×2, `WhiskeyGlass`, `FernetGlass`, `Matchbox3D`, `AshtrayWithSmoke`) | **100% Procedural R3F** primitive assemblies (`boxGeometry`, `cylinderGeometry`, `sphereGeometry`, `torusGeometry`) | None for these props (note: `pulperia_table.glb` already contains a separate Blender bottle, 2 tumblers & brass coin dish) | Static except `AshtrayWithSmoke` (`useFrame` animates 4 sphere puffs when `!reduceEffects`) | **Overlap & visual mismatch**:<br>1. `AshtrayWithSmoke` at `[0.528, 0.022, -0.518]` collides directly with `pulperia_table.glb`'s baked brass coin dish at `[0.525, 0.011, -0.520]`.<br>2. Rim props float `7–23mm` above the table rim (`Y=0.013`).<br>3. Blocky primitive geometry (`Revolver3D`, `Matchbox3D`, smoke spheres) contrasts sharply with `pulperia_table.glb` & `el_zorro_v4.glb`. |
| **Table Prop: Score Notebook** | `TableScoreNotebook` | **Procedural R3F** (`boxGeometry` cover, 9 `torusGeometry` spiral rings, `planeGeometry` + `512x768` `CanvasTexture` fósforos) | None | Static (`useMemo` regenerates `CanvasTexture` when `scoreNos`, `scoreEllos`, or `target` changes; disposes previous texture) | Works well functionally; must stay procedural for live score tallying, though page transitions have no chalk/pen-stroke micro-animation. |
| **Table Indicators: Turn Highlight & Play Zone** | `SeatTurnHighlight`, `PlayZone` | **Procedural R3F** (`ringGeometry`, `planeGeometry`, additive `meshBasicMaterial`) | None | `SeatTurnHighlight`: `useFrame` `THREE.MathUtils.damp` arc sweep + 16-segment burn-down & color ramp.<br>`PlayZone`: `useFrame` sine opacity pulse on active South sector. | Clean & zero-allocation (`SeatTurnHighlight` is already properly frame-rate independent via `damp`). |
| **Punishment Prop: Russian Roulette Revolver** | `RussianRoulettePunishment` | **Procedural R3F** (4 primitives: barrel, cylinder, frame, walnut grip at `[0, -0.3, -0.8]`) | None | `useFrame`: raw `Math.sin(t * 30)` tremble; `cylinderRef.rotation.x += 0.3` (no `delta`!) | **Major bottlenecks**:<br>1. Frame-rate-dependent spin (`+= 0.3` per tick).<br>2. Ignores `stage === "TRIGGER_PULLED"` / `FINISHED` and `result === "SAFE" / "ELIMINATED"` props (no hammer snap, recoil, or barrel spin-down).<br>3. Low-detail primitive mesh compared to `pulperia_noir` aesthetic. |
| **Presentation Directors & Postprocessing** | `PresentationDirector`, `CameraController`, `LightingController`, `GameEffectsDirector`, `PostProcessingLayer` | N/A (Controllers / `EffectComposer` + `CanvasTexture` 3D banner) | N/A | `CameraController`: `useFrame` zero-alloc lerp (`delta * 5.5`) across 3 POVs + 9 director states + 3×3 gaze.<br>`LightingController`: `useFrame` mood lerp (`delta * 4.5`) + `VALE_CUATRO` flicker.<br>`GameEffectsDirector`: `useFrame` banner scale/float + `setActiveBanner(null)`. | 1. `GameEffectsDirector` calls React `setActiveBanner(null)` from `useFrame` and leaks `bannerTexture` (no `dispose()` on unmount/update).<br>2. `CameraController` uses `Math.random()` camera shake on `VALE_CUATRO` and linear `delta * 5.5` instead of `damp` / smooth trauma decay. |

---

### 2.2 Complete `apps/web/public/models/` Disk Audit

| File on Disk | Size (KB) | Meshes | Skins / Joints | Embedded Animations | Morph Targets | Runtime Status |
| :--- | ---: | ---: | ---: | :--- | :--- | :--- |
| `el_zorro_v4.glb` | 1,640 | 25 | 1 / 61 | `Celebrate`, `LoseReaction`, `PlayCard`, `Sitting` | `browRaise`, `blink`, `winkLeft`, `smirk`, `mouthLeft`, `mouthRight`, `kissPout` | **ACTIVE HERO** (`CHARACTER_REGISTRY`, `AvatarLayer`, `GLBCharacterLoader` preload) |
| `pulperia_noir.glb` | 2,240 | 6 | 0 / 0 | None | None | **ACTIVE ENVIRONMENT** (`SaloonEnvironment`) |
| `pulperia_table.glb` | 1,320 | 5 | 0 / 0 | None | None | **ACTIVE TABLE & CHAIRS** (`GameTable`) |
| `el_zorro_v3.glb` | 2,917 | 17 | 1 / 56 | `Celebrate`, `LoseReaction`, `PlayCard`, `Sitting` | `blink`, `winkLeft`, `browRaise`, `mouthLeft`, `mouthRight`, `smirk` | Superseded by V4 (referenced in `ASSET_MANIFEST.md` only) |
| `el_zorro_v2.glb` | 403 | 7 | 1 / 21 | `Sitting` | `wink_L`, `brow_raise_both`, `mouth_side_L`, `mouth_side_R`, `mouth_pout`, `smirk` | Legacy (referenced in `PulperiaCharacterSelector.tsx` & `character-eval/page.tsx`) |
| `el_zorro_prototype.glb` | 533 | 15 | 1 / 18 | `Sitting` | `wink_L`, `brow_raise_both`, `mouth_side_L`, `mouth_side_R`, `mouth_pout`, `smirk` | Legacy (referenced in `character-eval/page.tsx`) |
| `saloon.glb` | 10,388 | 222 | 0 / 0 | `Take 001` | None | Fallback only (`SaloonEnvironment` -> `LegacySaloonModel`) |
| `spanish_playing_cards_low-poly.glb` | 3,434 | 96 | 0 / 0 | None | None | Unreferenced at runtime (reference deck) |
| `cards_italian_sicilian__-_carte_siciliane.glb` | 53,593 | 2 | 0 / 0 | None | None | Unreferenced at runtime (53.6 MB heavy reference; `.gitignore`d) |
| `hands_and_arms_-_not_rigged_demo_only.glb` | 42,471 | 4 | 0 / 0 | None | None | Unreferenced at runtime (42.5 MB unrigged demo; `.gitignore`d) |
| `poker_room.glb` | 56 | 5 | 0 / 0 | None | None | Unreferenced at runtime |
| `seated_player.glb` | 7,236 | 1 | 1 / 65 | `Person-sitting-` | None | Unreferenced at runtime (`.gitignore`d) |
| `Person sitting in a chair, holding cards very_variant2.glb` | 7,236 | 1 | 1 / 65 | `Person-sitting-` | None | Duplicate byte-size of `seated_player.glb`; unreferenced |
| `goku.glb` | 3,741 | 2 | 1 / 71 | `00-IDLE`, `01-OSSU`, `02-STANCE`, `03-KAMEHAMEHA` | None | Legacy alt avatar (`.gitignore`d, not in `CHARACTER_REGISTRY`) |
| `kratos.glb` | 2,861 | 2 | 1 / 67 | `agree`, `headShake`, `idle`, `run`, `sad_pose`, `sneak_pose`, `walk` | None | Legacy alt avatar (`.gitignore`d) |
| `master_chief.glb` | 2,110 | 2 | 2 / 51 | `Idle`, `Run`, `TPose`, `Walk` | None | Legacy alt avatar (`.gitignore`d) |
| `pikachu.glb` | 587 | 4 | 1 / 48 | `mixamo.com` | None | Legacy alt avatar (`.gitignore`d) |
| `robot.glb` | 453 | 14 | 2 / 86 | 14 clips (`Idle`, `Sitting`, `Wave`, etc.) | `Angry`, `Surprised`, `Sad` | Legacy alt avatar (`.gitignore`d) |
| `sonic.glb` | 3,049 | 38 | 1 / 136 | `jump`, `look`, `pose 1`, `jogging` | None | Legacy alt avatar (`.gitignore`d) |
| `spiderman.glb` | 11,218 | 7 | 1 / 66 | `Spidey` | None | Legacy alt avatar (`.gitignore`d) |

### 2.3 Complete `assets-src/blender/` Audit

| Script / Source File | `.blend` Output(s) | Texture Assets | Exported `.glb` Target(s) | Role |
| :--- | :--- | :--- | :--- | :--- |
| `build_don_renzo_v4.py` (1,799 lines) | `el_zorro_v4_wip.blend`, `el_zorro_v4_final.blend` | Procedural-to-image packed (`Tex_Vest_Pinstripe`, `Tex_Eye_Amber`, `Tex_Neckerchief_Paisley`) | `apps/web/public/models/el_zorro_v4.glb` | **Active Hero Character Generator** |
| `build_pulperia_noir.py` (1,242 lines) | `pulperia_noir.blend` | Procedural NumPy PBR maps (packed in `.blend`/`.glb`) | `pulperia_table.glb`, `pulperia_noir.glb` | **Active Room, Table & Chairs Generator** |
| `build_zorro_v3_base.py`, `refine_zorro_v3_head.py`, `build_don_renzo_v3_body_and_rig.py` | `el_zorro_v3_base.blend`, `el_zorro_v3_rig_blockout.blend`, `el_zorro_v3_head_wip.blend`, `el_zorro_v3_final.blend` | `textures/don_renzo_v3_{ears_fur,eye,fur,head_fur,tail_fur,vest}.png` | `el_zorro_v3.glb` | Superseded V3 pipeline |
| `build_zorro_v2.py` | `el_zorro_v2.blend` | Material colors only | `el_zorro_v2.glb` | Legacy V2 |
| `build_zorro_prototype.py` | `el_zorro_prototype.blend` | Material colors only | `el_zorro_prototype.glb` | Legacy V1 prototype |
| `check_bbox.py`, `render_zorro_views.py`, `test_rig_blockout.py` | — | — | — | Inspection / QA helper scripts |

---

## 3. Root-Cause Diagnosis: Why Elements Feel Fixed or Robotic

1. **Euler-vs-Quaternion Overwrite Conflict (`GLBCharacterLoader.tsx`)**:
   `THREE.AnimationMixer` updates `bone.quaternion` every frame. `GLBCharacterLoader` then executes `bone.rotation.y += ...` / `bone.rotation.x += ...`, forcing Three.js to recompute `quaternion` from mutated Euler angles and mixing coordinate orders with Rigify bone rolls. Worse, `ear.L`, `ear.R`, and `tail.02`/`tail.03` accumulate `+=` offsets without clean quaternion composition.
2. **Flat Keyframes in `build_don_renzo_v4.py`**:
   `Sitting` only keys 3 frames (`1`, `31`, `61`) with a single `breath` scalar, leaving `upper_arm.L/R`, `forearm.L/R`, `hand.L/R`, and all fingers completely immobile. `PlayCard`, `Celebrate`, and `LoseReaction` lack anticipation wind-up and follow-through settle, making transitions look linear and mechanical.
3. **Gameplay State Blind Spot in `CharacterAnimationController.ts`**:
   `populateEmbeddedAdditivePose()` only handles the 6 `EMOTE_*` states. When an avatar has an embedded `Sitting` clip (`hasEmbeddedSitting === true`), calls (`CALL_TRUCO_CHALLENGE`, `CALL_RETRUCO_INTENSE`, `CALL_ENVIDO_CASUAL`, `CALL_NO_QUIERO`), thinking (`THINKING_CHIN`), card plays (`PLAY_CARD_FORWARD`, `PLAY_CARD_SLAM`), and round outcomes (`WIN_CELEBRATE`, `LOSE_DISAPPOINT`) produce **zero** additive upper-body pose offsets.
4. **Damped Morphs & V4 Name Mismatch (`GLBCharacterLoader.tsx`)**:
   - `naturalBlink` lasts `0.26s` (`sin` pulse peaking at `0.78`), but `morphLerp = delta * 6` acts as a slow low-pass filter, preventing eyelids from closing cleanly (`~0.35–0.45` peak).
   - `SignalType.KISS` writes `setTarget("mouth_pout", 1.0)` (V1/V2 name) instead of `"kissPout"` (V4's actual morph name), leaving V4's pout morph permanently at `0.0`.
5. **Frame-Rate-Dependent Lerps & Unsynced Local Hand Physics**:
   - `TableDeck3D` (`lerp(..., 0.08)`), `HumanoidCharacter` (`lerp(..., 0.12/0.25/0.3)`), and `RussianRoulettePunishment` (`rotation.x += 0.3`) do not scale by `delta` (or `THREE.MathUtils.damp`), producing inconsistent speeds across 60Hz/120Hz/144Hz monitors.
   - `LocalPlayerHand` snaps dragged cards instantaneously (`position.set(...)`) with no velocity banking or spring release, and `FirstPersonArms` is dead code pointing to a non-existent GLB.
6. **Table Prop Collisions & Primitive Contrast (`TableProps.tsx`)**:
   `AshtrayWithSmoke` (`[0.528, 0.022, -0.518]`) overlaps `pulperia_table.glb`'s baked brass coin dish (`[0.525, 0.011, -0.520]`), and procedural primitives float above the `Y=0.013` mahogany rim.

---

## 4. Recommended Target Hybrid Architecture

To make every moving 3D element feel fluid, grounded, and reactive while keeping **zero per-frame allocations**, **≤60 FPS WebGL budget**, and **strict `presentationBus` decoupling**:

### 4.1 Pipeline Overview

```
presentationBus event (CARD_PLAYED, TRUCO_CALLED, TURN_CHANGED, SIGNAL_SENT, PUBLIC_EMOTE, PUNISHMENT_TRIGGERED)
   │
   ├──▶ Layer 1: Blender-Authored Multi-Harmonic Clips & Morphs (RIG_DonRenzo_V4)
   │       • 81-frame seamless Sitting loop (offset harmonics across spine, clavicles, arms, hands, fingers, ears, tail)
   │       • Bezier anticipation -> snap -> follow-through on PlayCard, Celebrate, LoseReaction
   │       • Unified camelCase morphs (blink, winkLeft, browRaise, smirk, mouthLeft, mouthRight, kissPout)
   │
   ├──▶ Layer 2: Quaternion-Additive R3F Kinematics (CharacterAnimationController -> GLBCharacterLoader)
   │       • Pre-allocated _deltaEuler / _deltaQuat applied via bone.quaternion.multiply(_deltaQuat)
   │       • Smoothstep + anticipation/follow-through AdditiveEmotePose across ALL 26 CharacterMotionState values
   │       • Left-arm/wrist breathing sway + V4-specific hand.L card-fan pinch anchor
   │       • Asymmetric blink curve (close delta*26, open delta*16) + occasional double-blink
   │
   └──▶ Layer 3: Spring-Damped Local Hand & Card Throw Physics (FirstPersonArms, LocalPlayerHand, Card3D, PlayedCards)
           • Critically/under-damped spring refs (pos, vel) with zero GC allocations in useFrame
           • Velocity-driven drag banking (roll/pitch proportional to pointer delta) + arc/spin throw
           • Lightweight rigged FirstPersonArms synced to LocalPlayerHand drag/throw state
```

### 4.2 Layer 1 — Blender Authoring (`assets-src/blender/build_don_renzo_v4.py`)
1. **Multi-Harmonic `Sitting` Loop (81 frames, seamless wrap)**:
   - Use offset frequencies (`1x`, `2x`, `3x` harmonics) and phase delays (`spine` leads -> `chest` -> `clavicle.L/R` -> `upper_arm.L/R` -> `forearm.L/R` -> `hand.L/R` -> fingers, plus S-wave propagation across `tail.01..05` and asymmetric `ear.L/R` flicks) so hands never freeze.
2. **Principled One-Shots (`PlayCard`, `Celebrate`, `LoseReaction`)**:
   - Structure each clip with **anticipation** (15–20% lean/pullback), **action peak** (wrist flick / fist raise / slump), and **follow-through settle** using smooth Bezier F-curves.
3. **Canonical Morph Contract**:
   - Standardize exclusively on V4 camelCase shape keys (`blink`, `winkLeft`, `browRaise`, `smirk`, `mouthLeft`, `mouthRight`, `kissPout`) and update `experiments/character-eval/page.tsx` + `DonRenzoEvaluationStudio.tsx` to match.

### 4.3 Layer 2 — Runtime Quaternion Layering (`CharacterAnimationController.ts` + `GLBCharacterLoader.tsx`)
1. **Zero-Allocation Quaternion Composition**:
   - Allocate module/ref scratch objects once: `const _deltaEuler = new THREE.Euler(0, 0, 0, "XYZ"); const _deltaQuat = new THREE.Quaternion();`.
   - After `AnimationMixer` evaluates the frame, apply additive layers strictly via `_deltaQuat.setFromEuler(_deltaEuler); bone.quaternion.multiply(_deltaQuat);` — **never** mutate `bone.rotation.*` directly on mixed bones.
2. **Full `AdditiveEmotePose` Coverage**:
   - Extend `AdditiveEmotePose` with `leftArmX`, `leftForearmY`, `leftHandPitch`, `rightHandPitch` (alongside `headPitch`, `headYaw`, `chestPitch`, `rightArmX`, `rightArmZ`, `rightForearmX`).
   - Implement smoothstep + anticipation/overshoot envelopes for every gameplay state (`THINKING_CHIN`, `CALL_TRUCO_CHALLENGE`, `CALL_RETRUCO_INTENSE`, `CALL_ENVIDO_CASUAL`, `CALL_NO_QUIERO`, `PLAY_CARD_FORWARD`, `PLAY_CARD_SLAM`, `REORGANIZE_FAN`, `LOOK_OWN_CARDS`, `WIN_CELEBRATE`, `LOSE_DISAPPOINT`, plus all 6 `EMOTE_*` states).
   - Add continuous micro-motion on `leftUpperArm`, `leftForearm`, `hand.L`, `rightUpperArm`, `rightForearm`, `hand.R`, `earL`, `earR`, and `tailTip` (`tail.02..05`) over `Sitting`.
3. **Responsive Morphs & V4 Card Anchor**:
   - Drive `blink` with asymmetric speed (`delta * 26` closing, `delta * 16` opening) and natural double-blinks; map `SignalType.KISS` to `"kissPout"` (with legacy fallback `"mouth_pout"`).
   - Separate `isZorroV4` from `isZorroV3` for `hand.L` pinch coordinates (`getHandCardAnchor`) so V4 cards sit flush between thumb and fingers without regressing V3.

### 4.4 Layer 3 — Spring-Damped Local Hand, Cards & Table Dynamics
1. **Frame-Rate-Independent Springs (Zero Allocations)**:
   - Replace raw `lerp(..., const)` and `+= const` across `TableDeck3D`, `RussianRoulettePunishment`, `HumanoidCharacter`, `LocalPlayerHand`, and `Card3D` with `THREE.MathUtils.damp` or a tiny pre-allocated semi-implicit Euler spring helper (`updateSpring(state, target, stiffness, damping, dt)`).
2. **`LocalPlayerHand` + `Card3D` + `PlayedCards`**:
   - Track drag velocity `(vx, vz)` in `useRef` to tilt the dragged card smoothly in pitch/roll instead of locking `rotation.set(-Math.PI / 3, 0, 0)`.
   - On `CARD_PLAYED`, launch `AnimatedTrickCard` along a quadratic/cubic Bezier arc with subtle Z-spin settle (`damp`) and soft landing bounce.
   - Mount `FirstPersonArms` only once a lightweight (<500 KB), properly rigged first-person forearms GLB (e.g., matching Don Renzo's sleeves/hands or neutral gaucho cuffs) replaces the missing `/models/psx_first_person_arms.glb` and dead `42.5 MB` unrigged demo file.
3. **`RussianRoulettePunishment` & `GameEffectsDirector`**:
   - Drive `RussianRoulettePunishment` via `stage` (`AIMING` spin with `delta`, `TRIGGER_PULLED` hammer snap + recoil impulse, `FINISHED` safe/eliminated settle) using a Blender-authored `.38` revolver asset shared with `TableProps`.
   - Fix `GameEffectsDirector` to toggle visibility via `mesh/group.visible` ref in `useFrame` instead of calling `setActiveBanner(null)` inside `useFrame`, and dispose `CanvasTexture` cleanly in `useEffect`.

---

## 5. Procedural R3F vs. Blender-Authored `.glb` Guidance

Keep an element **procedural R3F** when its geometry or texture changes dynamically at runtime or relies on additive shader/particle transparency; author it in **Blender `.glb`** when it is a hero silhouette, rigged character, or static multi-part physical prop.

| Element | Recommended Pipeline | Rationale |
| :--- | :--- | :--- |
| **`Card3D` + `CardTexture` + `PlayedCards`** | **Keep Procedural R3F** | Renders 40 Spanish/Meme cards dynamically via cached `512×768` `CanvasTexture` without loading 40 card GLBs; thin bevel/box core + polygon-offset planes keep draw calls minimal. |
| **`TableScoreNotebook`** | **Keep Procedural R3F** | Live `512×768` `CanvasTexture` dynamically draws `NOS` / `ELLOS` fósforo tallies and `MALAS / BUENAS` divider for 15-pt and 30-pt matches. |
| **`SeatTurnHighlight` & `PlayZone`** | **Keep Procedural R3F** | Additive-blended segmented rings & felt markers driven per-frame by turn burn progress (`20s`) and turn state; zero texture overhead. |
| **`DustMotes`** | **Keep Procedural R3F** | 80 additive billboarded points with procedural radial gradient sprite; negligible GPU cost. |
| **Hero Avatars (`el_zorro_v4.glb`, future roster)** | **Blender `.glb` + R3F Quaternion Layer** | Requires sculpted anatomy, clean quad topology, ≤4 bone skinning, packed PBR textures, facial shape keys, and multi-harmonic base actions. |
| **First-Person Arms (`FirstPersonArms`)** | **Blender `.glb` + R3F Spring Sync** | Needs rigged forearms/wrists/fingers matching the seated camera POV (<500 KB); remove missing `psx_first_person_arms.glb` path & 42.5 MB unrigged demo file. |
| **Room, Table & Chairs (`pulperia_noir.glb`, `pulperia_table.glb`)** | **Keep Blender `.glb`** | Already validated via `qa_check.py`, grounded (`felt Y=0`, `floor Y=-0.66`), and packed with PBR normal/roughness maps. |
| **Table Rim Props & Punishment Revolver (`Revolver3D`, `WhiskeyGlass`, `FernetGlass`, `Matchbox3D`, `AshtrayWithSmoke`)** | **Migrate static meshes to Blender `.glb` (keep procedural smoke particles only)** | Replaces primitive boxes/cylinders with detailed sculpted silhouettes, eliminates `AshtrayWithSmoke` vs `pulperia_table.glb` coin-dish overlap, and lets `Revolver3D` share one high-craft `.38` mesh (with separate `Cylinder` node for Russian Roulette spin) across `TableProps` and `RussianRoulettePunishment`. |

---

## 6. Recommended Cleanup & Implementation Sequence

1. **Sync Stale UI/Doc Model References**: Point `PulperiaCharacterSelector.tsx` (`el_zorro_v2.glb` -> `el_zorro_v4.glb`), `CharacterSelectorModal.tsx` (`"Don Renzo V3"` -> `"Don Renzo V4"`), `experiments/character-eval/page.tsx` (add V4 + camelCase morphs), and `docs/ASSET_MANIFEST.md` (`el_zorro_v4.glb` primary) to the active V4 pipeline; archive/delete orphaned `TavernEnvironment.tsx` / `TavernNPCs.tsx` and unreferenced multi-MB demo GLBs when ready.
2. **Hero Rig & Motion Upgrade (Active Track)**: Multi-harmonic `Sitting` + anticipation/follow-through one-shots in `build_don_renzo_v4.py` -> quaternion additive layering, full `CharacterMotionState` poses, asymmetric blink, `kissPout`, and V4 `hand.L` card anchor in `CharacterAnimationController.ts` & `GLBCharacterLoader.tsx`.
3. **Table & First-Person Polish**: Convert `TableDeck3D` / `RussianRoulettePunishment` / `HumanoidCharacter` to `delta`-independent `damp`, spring-damp `LocalPlayerHand` drag/throw, resolve `TableProps` rim placement (`AshtrayWithSmoke` vs baked coin dish), and build a shared Blender `.38` revolver + rim props pack.

---

## 7. Pending & Active Blender / 3D Graphics `LT-xxx` Roadmap Matrix

> Cross-referenced with `docs/BACKLOG.md`. Baseline QA (`baseline_zorro_v4.webm` + `baseline_frame_001..022.png`) and Phase 2 post-fix QA (`after_zorro_v4.webm` + `after_frame_001..030.png`, 0 console/network errors, `typecheck` 4/4, `web test` 78/78, `web build` 27/27) establish the verified status below.

| Ticket | Scope & Summary | Target Files / Assets | Verified Status | Notes & Dependencies |
| :--- | :--- | :--- | :--- | :--- |
| **`LT-052`** | Card grip, finger curl, organic `Sitting` idle & trick/emote transitions | `build_don_renzo_v4.py`, `el_zorro_v4.glb`, `CharacterAnimationController.ts`, `GLBCharacterLoader.tsx` | **`DONE`** (Verified Phase 2) | 81f multi-harmonic `Sitting`, Bezier anticipation/follow-through one-shots, full `AdditiveEmotePose` states, `GLTFLoader` dot-stripped bone fix, and `hand.L` pinch anchor verified in `after_zorro_v4.webm`. |
| **`LT-070`** | Exact character–chair–table alignment & zero leg, tail, or arm clipping | `build_don_renzo_v4.py`, `el_zorro_v4.glb`, `GLBCharacterLoader.tsx` | **`DONE`** (Verified Phase 2) | V4 `pelvis` `(0, -0.040, -0.245)`, horizontal thighs, lateral `+X` tail sweep, and V4 root `[0, 0, 0]` (`0.83`); verified flush on `0.43m` cushion in POV 2/3 (`after_frame_026/028/029`). |
| **`LT-072`** | Don Renzo V4 head geometry, hat ear cutouts, articulated hands & elbow/shoulder smoothing | `build_don_renzo_v4.py`, `el_zorro_v4_final.blend`, `el_zorro_v4.glb` | **`DONE`** (Verified Phase 2) | 62-bone rig, 27,302 approx tris, `qa_check(profile="game")` -> `pass: True, errors: []`, verified in `after_zorro_v4.webm`. |
| **`LT-073`** | Don Renzo V4 gaucho outfit (vest, rolled shirt, pañuelo + rastra, chambergo, toothpick) & PBR textures | `build_don_renzo_v4.py`, `el_zorro_v4_final.blend`, `el_zorro_v4.glb` | **`DONE`** (Verified Phase 2) | Packed procedural PBR textures (`Tex_Vest_Pinstripe`, `Tex_Eye_Amber`, `Tex_Neckerchief_Paisley`) verified in `after_zorro_v4.webm` (`0` errors). |
| **`LT-121`** | Blender Rig/Mesh Zorro: ear & hat seating, closed-eyelid blink morph coverage, forward seat clearance | `build_don_renzo_v4.py`, `el_zorro_v4.glb`, `GLBCharacterLoader.tsx` | **`DONE`** (Verified Phase 2) | Rebuilt `Zorro_Eyelids` + `sk_lid` clip-free blink + asymmetric blink (`delta * 26` / `16`) verified in `after_frame_001` (closed) vs `005` (open), plus `>12cm` backrest gap. |
| **`LT-069`** | Table props, cigarettes, smoke, glasses & PBR materials; resolve NE `AshtrayWithSmoke` vs baked brass coin dish collision | `TableProps.tsx`, `pulperia_table.glb` | **`DONE`** (R3F Verified Phase 2) | `AshtrayWithSmoke` relocated to NNE `[0.30, 0.013, -0.685]` clear of coin dish `[0.525, 0.011, -0.520]`, rim props grounded at `Y=0.013m`, horizontal cigar + cigarette + 7 sprite puffs verified in `after_frame_001/021/029`. |
| **`LT-106` / `LT-123`** | Blender 5.3 sculpted table props (revolver, bottles, glasses, dishes, cigarettes) | `build_pulperia_noir.py`, `pulperia_table.glb`, `RussianRoulettePunishment.tsx` | **`BACKLOG`** | Queued for dedicated Blender prop pass. |
| **`LT-122`** | Shrink `pulperia_table.glb` diameter & bring side chairs closer so rival hands are visible in POV 1 | `build_pulperia_noir.py`, `pulperia_table.glb`, `GameTable.tsx`, `AvatarLayer.tsx`, `PlayZone.tsx` | **`BACKLOG`** | Intentionally deferred from this swarm to preserve current table/chair coordinates during V4 calibration. |
| **`LT-034`** | Zero-allocation `useFrame` audit, frame-rate-independent damping, quality preset toggle & 60 FPS benchmark | `CameraController.tsx`, `TableDeck3D.tsx`, `RussianRoulettePunishment.tsx`, `GLBCharacterLoader.tsx`, `PostProcessingLayer.tsx` | **`IN_PROGRESS`** | Zero-alloc `useFrame` + `1 - exp(-lambda * dt)` damping landed in `CameraController`, `TableDeck3D`, `RussianRoulettePunishment`, `GLBCharacterLoader`. Remaining: live Low/High preset toggle check, 60 FPS telemetry printout, and `TavernEnvironment`/`TavernNPCs` cleanup. |
| **`LT-033` / `LT-054`** | WebGL payload (`<= 18 MB`), draw-call pruning (`<= 85`), Meshopt/WebP compression, pop-culture GLB purge & `ASSET_MANIFEST.md` sync | `docs/ASSET_MANIFEST.md`, `apps/web/public/models/`, `SaloonEnvironment.tsx` | **`ASSET_MANIFEST.md` Synced** / **`BACKLOG`–`READY`** | `ASSET_MANIFEST.md` updated for `el_zorro_v4.glb` (`1,679,632` bytes); Meshopt compression & physical deletion of unused `.glb`s remain queued. |
| **`LT-127`** | Articulated mouth cavity, jaw/speech visemes (`mouthOpen`, `viseme_AA/OO/EE`) & pitch/volume-reactive lip-sync | `build_don_renzo_v4.py`, `el_zorro_v4.glb`, `GLBCharacterLoader.tsx` | **`BACKLOG`** | Sculpts inner mouth/teeth/tongue, jaw articulation and distinct loud/low vs soft/high speech visemes driven by Web Audio RMS/pitch features. |
| **`LT-128`** | Burst open-mic voice chat with anti-spam cooldown & real-time Web Audio FFT analyzer | `apps/web` voice/audio, `apps/server`, `SettingsModal.tsx`, `GLBCharacterLoader.tsx` | **`BACKLOG`** | Open-mic bursts (~4–5s) followed by anti-spam lockout (~5–8s), zero-alloc `AnalyserNode` RMS + pitch extraction driving `LT-127` visemes live. |
| **`LT-129`** | Modern AA stylized PBR textures (fur/skin variation, normals, AO/contact shadows) & extra deformation sub-bones | `build_don_renzo_v4.py`, `el_zorro_v4_final.blend`, `el_zorro_v4.glb` | **`BACKLOG`** | Baked UV albedo/normal/roughness/AO maps (removing flat PS2 shading) plus `forearm_twist.L/R`, palm metacarpal arc, full 3-phalanx finger/knuckle finishes, and lip/mouth helper bones. |
| **`LT-130`** | V4.5 cinematic motion polish (eye saccades + fleshy eyelids, `hand.R`←`hand.L` card draw, reactive fingers/spine) & reusable multi-character rig template | `shared_character_rig_v4.py`, `build_don_renzo_v4.py`, `CharacterAnimationController.ts`, `GLBCharacterLoader.tsx`, `PlayedCards.tsx` | **`BACKLOG`** | Adds ~60ms `eye.L/R` saccade lead + eyelid pitch coupling, true `hand.R`-from-`hand.L` card pickup synced to `PlayedCards` spawn, phalanx/clavicle additive tracks, and extracted 62-bone personality rig template to accelerate `LT-022`..`LT-024` by ~75–80%. |

