# LIAR'S TRUCO — Art Direction & Character Design Specification

**Task**: `LT-013` (Milestone M6 — Art Direction, Concept Art & Technical Foundation)  
**Character**: **Don Renzo "El Zorro" Aguilera** (Hero Character)  
**Setting**: *"La Pulpería del Zorro"* (Buenos Aires / San Telmo Arrabal Tavern, c. 1910)  
**Visual Style**: *"Pulpería Nocturna de Arrabal — Stylized PBR Noir"* (Adult, cinematic, mature caricature, physical PBR materiality, atmospheric chiaroscuro)

---

## 1. Character Dossier: Don Renzo "El Zorro" Aguilera

### 1.1 Archetype & Personality
- **Role**: Compadrito elegante, tahúr de arrabal, duelista psicológico de la baraja.
- **Personality**: Vain, charismatic, razor-witted, and theatrical. He views Truco not merely as a contest of cards, but as a mental duel won through micro-expressions, timed pauses, and provocative bluffs. Even when holding a miserable hand, he radiates relaxed dominance.
- **Physical Demeanor**:
  - Sits with upright yet relaxed posture; one ankle crossed lightly over the opposite knee or leaning forward with forearms anchored on the table rim.
  - Never makes clumsy or panicked movements; his card handling is fluid, precise, and rhythmic.
  - Smiles with one side of his snout pulled up into an ironic half-smirk, tipping his *chambergo* brim with two long fingers.

### 1.2 Proportions & Silhouette
- **Silhouette Signature**: Sharp inverted-triangle torso tapering down from tailored shoulders, framed by the flared collar of his vest and the sweeping diagonal brim of his tilted black *chambergo*.
- **Height & Scale**: `1.78m` standing equivalent; seated eye-line calibrated at `~1.08m` from floor level (`Y = 0.38` relative to the table surface `Y = 0.00`).
- **Anatomical Caricature Ratio**:
  - Head and hands enlarged by `~1.12x` relative to realistic human anatomy.
  - Reason: In first-person seated POV (POV 1), fine facial tells (eyebrow arch, eyelid droop, snout curl) and card-grip finger articulation must be clearly legible at `1280x720` across the 1.2m table baize.
- **Tail Mechanics**: Fluffy, tapered red-fox tail with a cream tip, curled naturally beside the right saloon stool leg rather than clipping straight back through the seat slats.

---

## 2. PBR Materials, Color Palette & Wardrobe Details

### 2.1 Hexadecimal Color Palette
```
[ #9A3412 ]  Fur Primary: Auburn / Rust Red (warm undertone)
[ #FFF7ED ]  Fur Accent: Cream / Warm Ivory (chest ruff, chin, inner ear)
[ #1C1917 ]  Fur Dark: Charcoal / Obsidian (ear tips, muzzle gradient, forearms)
[ #292524 ]  Vest / Hat: Charcoal Pinstripe Wool & Stiff Black Felt
[ #991B1B ]  Lengue: Crimson Silk (saturated accent piece)
[ #F5F5F4 ]  Shirt: Off-White / Natural Raw Linen
[ #D97706 ]  Metals & Eyes: Aged Brass / Gold Pocket Watch & Amber Iris
```

### 2.2 PBR Material Calibration Table
| Sub-Mesh Component | Base Color (RGB / Hex) | Roughness | Metallic | Normal Detail & Sheen Notes |
| :--- | :--- | :--- | :--- | :--- |
| **Fur (Body & Head)** | `#9A3412` / `#FFF7ED` | `0.72` | `0.00` | Fine directional fur grain normal map; subtle warm subsurface scattering simulation on ears and snout rim. |
| **Silk Neckerchief (Lengue)** | `#991B1B` (Crimson) | `0.30` | `0.00` | Anisotropic highlight curve mimicking tightly woven mulberry silk. Soft specular sheen under tungsten lamp. |
| **Vest (Chaleco)** | `#292524` with `#44403C` pinstripes | `0.65` | `0.00` | Heavy twill wool micro-texture normal map; crisp lapel crease; faint fabric edge wear. |
| **Linen Shirt (Camisa)** | `#F5F5F4` (Raw Linen) | `0.80` | `0.00` | Wrinkle normal map around rolled elbows and collar band. |
| **Chambergo Hat** | `#1C1917` (Charcoal Felt) | `0.78` | `0.00` | Stiff brushed felt finish; crimson grosgrain ribbon band (`#7F1D1D`, roughness `0.45`). |
| **Pocket Watch & Chain** | `#D97706` (Aged Brass / Gold) | `0.22` | `0.92` | Reflects warm table spotlight and IBL environment; subtle oxidation in crevices. |
| **Amber Eyes** | `#D97706` with `#78350F` ring | `0.08` | `0.00` | Glass-like corneal reflection; catches bright pin-point specular highlights from the chandelier. |

---

## 3. Rigging & Joint Architecture Specifications

To guarantee seamless integration into the unified humanoid skeleton and `CharacterAnimationController.ts`, the 3D model must adhere to the following topology and bone hierarchy standards:

### 3.1 Armature Hierarchy
```
Hips (Root at stool cushion level)
├── Spine -> Spine1 -> Chest
│   ├── Neck -> Head -> Jaw
│   │   ├── Eye.L / Eye.R (Aim tracking bones)
│   │   ├── Ear.L / Ear.R (Micro-expression twitch bones)
│   │   └── Snout_Tip (Secondary breathing / snarl bone)
│   ├── Shoulder.L -> UpperArm.L -> ForeArm.L -> Hand.L (Card Fan Socket)
│   │   ├── Thumb.L (3 phalanges)
│   │   └── Fingers.L (Index, Middle, Ring, Pinky - 3 phalanges each)
│   └── Shoulder.R -> UpperArm.R -> ForeArm.R -> Hand.R (Action Hand)
│       ├── Thumb.R (3 phalanges)
│       └── Fingers.R (Index, Middle, Ring, Pinky - 3 phalanges each)
├── Thigh.L -> Shin.L -> Foot.L (Seated leg bend at ~90 degrees)
├── Thigh.R -> Shin.R -> Foot.R (Seated leg bend at ~90 degrees)
└── Tail_01 -> Tail_02 -> Tail_03 -> Tail_04 (Gentle curl alongside stool)
```

### 3.2 Deformation & Topology Rules
- **Facial Quad Loops**: Concentric edge loops radiating around the eyes and mouth/snout to ensure smooth interpolation across blendshapes without vertex pinching.
- **Hand Topology**: 4 distinct articulated fingers + opposable thumb with elongated claws (dark obsidian, roughness `0.25`). Sufficient edge loops at knuckles (`3 loops minimum`) for clean card-fanning grip without volume collapse.
- **Rest Pose**: Model authored in an A-pose (`35-degree arm drop`) with elbows slightly pre-bent to facilitate IK/FK retargeting into seated card-holding postures.

---

## 4. Facial Expression & Truco *Señas* System (Audited Authoritative Mapping)

> **Contract Authority**: Mapped strictly to `SignalType` in `packages/shared/src/socket-events.ts` and `apps/web/src/components/ui/SignalRadialMenu.tsx`. Never alter game contracts to suit artwork.

The 2v2 Truco signal system and bluffing mechanics require unmistakable visual facial targets on all production characters:

| ID | Contract Signal | In-Game Label | Canonical Card Value (Game Rule) | 3D Blendshape Targets & Rigging Notes |
| :--- | :--- | :--- | :--- | :--- |
| **SIG-01** | `SignalType.WINK` | **Guiño** | **1 de Espada / 1 de Basto** (*Anchos Bravos*) | `wink_L: 1.0`, `brow_raise_R: 0.35`, `smirk: 0.5`. Wry left-eye wink with clean eyelid fold deformation; right eye remains piercingly focused on table. |
| **SIG-02** | `SignalType.EYEBROWS` | **Cejas** | **Los 3s / 1s Falsos** (*3 de Espada/Basto/Oro/Copa y 1s de Oro/Copa*) | `brow_raise_both: 1.0`, `eyes_wide: 0.3`, `ears_perked: 0.8`. Both brow ridges arch upward simultaneously, pulling forehead fur slightly upward; ears perk alertly. |
| **SIG-03** | `SignalType.MOUTH_RIGHT` | **Mueca Der** | **7 de Espada** | `mouth_side_R: 0.90`, `snout_curl_R: 0.5`, `ear_twitch_R: 0.3`. Right corner of the dark muzzle pulls laterally toward the right shoulder with subtle whisker pad flex. |
| **SIG-04** | `SignalType.MOUTH_LEFT` | **Mueca Izq** | **7 de Oro** | `mouth_side_L: 0.90`, `snout_curl_L: 0.5`, `ear_twitch_L: 0.3`. Left corner of the dark muzzle pulls laterally toward the left shoulder while eyes maintain straight gaze. |
| **SIG-05** | `SignalType.KISS` | **Beso** (*Trompa*) | **Los 2s** (*2 de Espada/Basto/Oro/Copa*) | `mouth_pout: 1.0`, `viseme_O: 0.4`, `eyes_squint: 0.25`. Forward projection of the snout and lips in a subtle deadpan pout/kiss gesture. |
| **EMO-01** | *Gameplay State* | **Canto de Truco** | Grito de *Truco*, *Retruco* o *Vale Cuatro* | `mouth_open: 0.75`, `smirk: 0.85`, `teeth_bare: 0.70`, `brow_furrow: 0.45`. Theatrical bared-teeth challenge grin exposing canines; chest expands. |
| **EMO-02** | *Gameplay State* | **Tensión / Clímax** | Ruleta Rusa / Mano decisiva en contra | `sweat_nervous: 1.0`, `pupils_dilated: 0.8`, `ears_flat: 0.85`, `mouth_tight: 0.8`. Stiff poker face, ears pulled back/flat against skull, subtle ear tremor. |

---

## 5. Voice & Acoustic Direction

- **Language / Dialect**: Natural Rioplatense Spanish (*español porteño tradicional con lunfardo de época*).
- **Pitch & Register**: Warm, melodic baritone-tenor (35–42 age register); clear diction with musical cadence reminiscent of tango-poet narrators.
- **Acoustic Characteristics**:
  - Close-mic proximity effect with warm chest resonance (`120–250 Hz`).
  - Crisp sibilance and subtle vocal-fry on ironic endings.
  - No synthetic robot modulation, no generic American cartoon voice.
- **Key Signature Delivery**:
  - *Truco*: *"¡Truco, campeón! Vamos a ver de qué madera estás hecho."* (Fast, sharp, confident).
  - *Quiero*: *"¡Quiero, papá! Traeme esa copa."* (Warm, decisive, arrogant).
  - *No quiero*: *"No quiero... guardate el susto para después."* (Dismissive chuckle).
  - *Victoria*: *"¡Puro arte, hermano! A llorar al campito."* (Theatrical laugh).

---

## 6. Saloon Environment Color Script & Chiaroscuro Lighting Key

To achieve the *"Pulpería Nocturna de Arrabal"* aesthetic with an anthropomorphic cast:
- **World Coherence**: The bar is scaled and proportioned naturally for anthropomorphic patrons (stool height, card scale, counter proportions). The patrons and environment share the same grounded, slightly worn period reality.
- **Lighting Atmosphere**: Nocturnal warmth with moderate, calibrated cool contrast:
  - **Dominant Ambient / Key**: Warm golden kerosene table pool (`#FEF3C7` / `#F59E0B`, `4.5–5.5 lux`) creating a bright focus on the green felt table, cards, and character paws.
  - **Controlled Contrast**: Dark mahogany and distressed quebracho wood shadows (`#0B0705` / `#160E09`), preventing flat, washed-out rendering.
  - **Moderate Cool Rim / Kick**: Subtle, desaturated moonlit azure (`#38BDF8`, `0.35–0.45 lux`) cutting from high barred windows, creating a crisp silhouette edge along shoulders, ears, and hat brim without overpowering the warm interior hearth.
