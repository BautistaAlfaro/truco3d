# Saloon Environment & Lighting Architecture Audit: Diagnosing the "Flat Orange" Look & Roadmap for LT-020

> **Document ID**: `DOC-AUDIT-LIGHTING-001`  
> **Target**: `LT-020` (*Atmospheric Saloon Environment & Chiaroscuro Lighting*)  
> **Status**: Completed Audit & Actionable Blueprint  
> **Author**: Technical Artist & Senior Graphics Engineer  
> **Files Audited**:
> - `apps/web/src/presentation/LightingController.tsx`
> - `apps/web/src/components/3d/TavernEnvironment.tsx`
> - `apps/web/src/components/3d/PostProcessingLayer.tsx`
> - `apps/web/src/components/3d/environment/DustMotes.tsx`
> - `apps/web/src/components/3d/environment/TavernNPCs.tsx`

---

## 1. Problem Statement

Current browser QA passes show that the 3D saloon scene presents a **flat, muddy orange wash**. Instead of a moody, smoke-filled 19th-century Argentine *pulpería nocturna* with deep chiaroscuro shadows and glowing amber oil lamps, the scene suffers from low perceptual contrast, lack of depth, and floating assets.

This audit identifies the five core root causes and specifies concrete calibration formulas for `LT-020`.

---

## 2. Root Cause Analysis

### 2.1 Ambient Light Overload (The Primary Culprit)
- **Current Code**:
  ```tsx
  // LightingController.tsx
  <ambientLight ref={ambientLightRef} intensity={1.5} color="#fff1e0" />
  ```
- **Diagnostic**: Ambient light in Three.js is mathematically omnidirectional and non-occluded: `color * intensity` is directly added to every polygon normal regardless of facing angle or shadow maps. At `intensity={1.5}`, it illuminates shadowed under-table regions, floor crevices, and avatar armpits with 150% baseline brightness.
- **Consequence**: The high-contrast chiaroscuro required by *Pulpería Noir* is completely destroyed. Dark tones are lifted into muddy midtones.

### 2.2 Redundant Point Light Accumulation
- **Current Code**:
  ```tsx
  // TavernEnvironment.tsx
  <pointLight position={[0, -0.2, 0]} color="#fef3c7" intensity={3.2} distance={18} decay={1.0} />
  <pointLight position={[0, 2.2, -3.2]} color="#fef3c7" intensity={2.0} distance={7} decay={1.0} />
  <pointLight position={[-3.2, 2.2, 0]} color="#fef3c7" intensity={1.8} distance={7} decay={1.0} />
  <pointLight position={[3.2, 2.2, 0]} color="#fef3c7" intensity={1.8} distance={7} decay={1.0} />
  <pointLight position={[0, 2.0, 2.5]} color="#fef3c7" intensity={2.0} distance={6} decay={1.0} />
  ```
- **Diagnostic**: There are 5 unshadowed point lights firing simultaneously into a 4-meter radius. Point lights without shadow maps illuminate through objects (light bleeding through the table top onto chairs and floor). Furthermore, `decay={1.0}` is physically unrealistic (real PBR falloff follows inverse-square `decay={2.0}`).
- **Consequence**: An oversaturated bath of overlapping light cones with zero directional clarity.

### 2.3 Monochromatic Warmth (Zero Cool Color Counter-Balance)
- **Diagnostic**: Every single light source in the scene is yellow/orange:
  - Ambient: `#fff1e0` (Warm Cream)
  - Spot: `#fef3c7` (Amber Gold)
  - Table Point: `#fef3c7`
  - Seat Points: `#fef3c7`
  - Floor: `#22160f` (Orange-Brown)
- **Consequence**: In cinematic color grading, warmth only pops when contrasted against cool complementaries. Without cool moonlight, slate shadows, or desaturated background haze, the eye adjusts to the warmth as neutral white balance, flattening the entire scene into monochrome sepia.

### 2.4 Lack of Contact Shadows (SSAO / N8AO Absence)
- **Current Code**: `PostProcessingLayer.tsx` includes only `Bloom`, `Vignette`, and `ToneMapping`.
- **Diagnostic**: Three.js shadow maps calculate direct shadows from the single overhead spotlight. However, indirect micro-shadows (where cards touch the felt, where boots meet floor planks, where the neck meets the vest collar) cannot be solved by shadow maps alone.
- **Consequence**: All tabletop props, card decks, and avatar legs appear to "float" above surfaces.

### 2.5 Flat Material Response & High Roughness
- **Current Code**:
  ```tsx
  <meshStandardMaterial color="#22160f" roughness={0.85} metalness={0.05} />
  ```
- **Diagnostic**: Floor and table materials are set to `roughness={0.85}` without normal or roughness roughness variation maps. Diffuse reflection dominates; there is zero sharp specular bounce or wet varnish gleam.
- **Consequence**: The wooden tavern feels like painted matte clay rather than oiled, beer-stained cedar or polished mahogany.

---

## 3. Concrete Architectural Fixes for LT-020

```mermaid
flowchart TD
    subgraph Lighting Architecture Calibration
        A["Ambient Light Reduction<br/>1.5 -> 0.18 (Deep Void)"] --> B["Dual Color Palette:<br/>Warm Amber (#FEF3C7) Key<br/>Cool Slate (#38BDF8) Moon Bounce"]
        B --> C["Point Light Consolidation:<br/>Decay=2.0 (Physical Inverse Square)<br/>Remove redundant seat lights"]
    end
    subgraph PostProcessing Pipeline
        D["N8AO Contact Shadows<br/>Grounds cards, bottles, boots"] --> E["Cinematic Depth of Field<br/>Bokeh background blur"]
        E --> F["Calibrated ACES Filmic LUT<br/>Contrast Curve S-Shape"]
    end
    subgraph Material Shading
        G["Varnished Specular Highlights<br/>Roughness 0.28 on Table Rim"] --> H["Normal Maps & Planks<br/>Micro-shadows in wood seams"]
    end
```

### 3.1 Step 1: Calibrate Dynamic Lighting Baseline (`LightingController.tsx`)
1. **Reduce Ambient Light by 85%**:
   - `targetAmbientIntensity`: Change from `1.5` down to `0.22` (Normal) and `0.08` (Truco / Vale Cuatro).
   - Change ambient color from warm cream `#fff1e0` to cool atmospheric navy `#1e1b4b` or neutral slate `#334155`. This ensures all shadows fall into cool tones.
2. **Sharpen Overhead Conical Spotlight**:
   - Keep spotlight at `position={[0, 4.3, 0]}` as the sole shadow caster.
   - Adjust `penumbra={0.35}`, `angle={0.95}`, and set `intensity={8.5}` so the pool of light is concentrated on the green baize and player hands.
3. **Add Subtle Cool Rim Light (Moonlight Fill)**:
   - Add a directional light positioned outside the saloon windows: `position={[-12, 6, -8]}`, `color="#60a5fa"`, `intensity={0.65}`, no shadows. This gives razor-sharp blue rim silhouettes to character shoulders and hat brims.

### 3.2 Step 2: Clean Up Environment Emitters (`TavernEnvironment.tsx`)
1. **Remove 4 redundant seat point lights** entirely.
2. **Switch Table Point Light to Physical Falloff**:
   - Set `decay={2.0}`, `distance={6.0}`, `intensity={1.8}`.
3. **Calibrate Table Baize Material**:
   - Green felt: `color="#0f3d24"`, `roughness={0.92}` (ultra-matte cloth absorption).
   - Polished mahogany table rim: `color="#1a0c06"`, `roughness={0.25}`, `metalness={0.12}` (sharp specular glint catching overhead lamp).

### 3.3 Step 3: Upgrade Post-Processing (`PostProcessingLayer.tsx`)
1. **Integrate N8AO (High-Performance Screen Space Ambient Occlusion)**:
   - `aoRadius={0.4}`, `intensity={2.2}`, `distanceFalloff={0.8}`.
   - Instantly grounds playing cards, chip stacks, fingers, and boot soles with rich contact shading.
2. **Integrate Depth of Field (DoF)**:
   - `focusDistance={0.024}` (calibrated to center of card table in POV 1).
   - `focalLength={0.05}`, `bokehScale={3.5}`.
   - Gently softens background patrons and saloon walls, creating immediate cinematic intimacy.
3. **Calibrate Vignette & Bloom**:
   - Bloom `luminanceThreshold={0.85}`, `intensity={0.3}` (glows only on incandescent bulb filament and brass watch chain).
   - Vignette `darkness={0.55}`, `offset={0.35}` (frames the card showdown in chiaroscuro darkness).

---

## 4. Summary of Impact for LT-020

| Dimension | Before (Current State) | After LT-020 Implementation |
| :--- | :--- | :--- |
| **Shadow Contrast** | 1.2:1 (Washed out, muddy) | 8:1 (True chiaroscuro noir) |
| **Dominant Tone** | Flat uniform orange (`#FEF3C7`) | Amber gold key vs. cool slate blue rim |
| **Contact Occlusion** | Non-existent (floating meshes) | Rich contact shadows via N8AO |
| **Camera Focus** | Uniform sharp background | Cinematic optical DoF focusing on cards/hands |
| **Material Depth** | Flat clay-like diffuse | Specular varnish reflections on polished wood & brass |
