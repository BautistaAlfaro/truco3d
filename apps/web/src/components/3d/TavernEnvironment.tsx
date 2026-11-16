"use client";

import React, { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { DustMotes } from "./environment/DustMotes";
import { TavernNPCs } from "./environment/TavernNPCs";

export const TavernEnvironment: React.FC = () => {
  const lampRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    if (lampRef.current) {
      // Subtle natural breeze sway on hanging tavern lamp
      lampRef.current.rotation.z = Math.sin(t * 0.7) * 0.015;
      lampRef.current.rotation.x = Math.cos(t * 0.5) * 0.01;
    }
  });

  return (
    <group>
      {/* ========================================================================= */}
      {/* ZONE A: IMMEDIATE TABLE PERIMETER & STRUCTURAL TIMBERS (0 - 4.5m)        */}
      {/* ========================================================================= */}
      <group name="ZoneA_ImmediatePerimeter">
        {/* Overhead Hanging Conical Lamp (Lighting driven by LightingController) */}
        <group ref={lampRef} position={[0, 4.4, 0]}>
          {/* Iron Chain Link */}
          <mesh position={[0, 1.2, 0]}>
            <cylinderGeometry args={[0.015, 0.015, 2.4, 8]} />
            <meshStandardMaterial color="#1c1917" metalness={0.9} roughness={0.4} />
          </mesh>

          {/* Vintage Dark Enamel Conical Shade */}
          <mesh position={[0, -0.05, 0]}>
            <coneGeometry args={[0.7, 0.45, 24, 1, true]} />
            <meshStandardMaterial color="#171717" roughness={0.6} side={THREE.DoubleSide} />
          </mesh>

          {/* Inner Brass Reflector Ring */}
          <mesh position={[0, -0.22, 0]}>
            <torusGeometry args={[0.68, 0.025, 12, 32]} />
            <meshStandardMaterial color="#d97706" metalness={0.8} roughness={0.2} />
          </mesh>

          {/* Glowing Incandescent Filament Bulb */}
          <mesh position={[0, -0.08, 0]}>
            <sphereGeometry args={[0.12, 16, 16]} />
            <meshBasicMaterial color="#fef08a" />
          </mesh>

          {/* Table Center Ambient Fill Point */}
          <pointLight
            position={[0, -0.2, 0]}
            color="#fef3c7"
            intensity={3.2}
            distance={18}
            decay={1.0}
          />
        </group>

        {/* Airborne Dust Motes floating under lamp cone */}
        <DustMotes />

        {/* Dedicated Soft Key Lights on Each Player Seat (Fill without shadow casting) */}
        <pointLight position={[0, 2.2, -3.2]} color="#fef3c7" intensity={2.0} distance={7} decay={1.0} />
        <pointLight position={[-3.2, 2.2, 0]} color="#fef3c7" intensity={1.8} distance={7} decay={1.0} />
        <pointLight position={[3.2, 2.2, 0]} color="#fef3c7" intensity={1.8} distance={7} decay={1.0} />
        <pointLight position={[0, 2.0, 2.5]} color="#fef3c7" intensity={2.0} distance={6} decay={1.0} />

        {/* Worn Rustic Dark Wood Floorboards */}
        <mesh position={[0, -3.2, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[44, 44]} />
          <meshStandardMaterial color="#22160f" roughness={0.85} metalness={0.05} />
        </mesh>

        {/* Staggered Dark Weathered Wood Plank Lines & Seams */}
        {Array.from({ length: 28 }).map((_, i) => (
          <mesh
            key={`plank_seam_${i}`}
            position={[-13.5 + i * 1.0, -3.195, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
          >
            <planeGeometry args={[0.02, 44]} />
            <meshBasicMaterial color="#0e0805" />
          </mesh>
        ))}

        {/* 4 Massive Heavy Timber Structural Support Pillars */}
        {[
          [-4.6, 0.6, 1.2],
          [4.6, 0.6, 1.2],
          [-4.6, 0.6, -4.2],
          [4.6, 0.6, -4.2]
        ].map(([px, py, pz], idx) => (
          <group key={`timber_pillar_${idx}`} position={[px, py, pz]}>
            {/* Squared Rough Timber Shaft */}
            <mesh castShadow receiveShadow>
              <boxGeometry args={[0.55, 7.6, 0.55]} />
              <meshStandardMaterial color="#2a1a10" roughness={0.88} />
            </mesh>
            {/* Wrought Iron Corner Strapping Bands */}
            {[-2.2, 0.0, 2.4].map((by, bIdx) => (
              <mesh key={`iron_band_${bIdx}`} position={[0, by, 0]}>
                <boxGeometry args={[0.58, 0.08, 0.58]} />
                <meshStandardMaterial color="#171717" metalness={0.8} roughness={0.4} />
              </mesh>
            ))}
            {/* Diagonal Timber Strut to Ceiling Beam */}
            <mesh
              position={[px > 0 ? -0.45 : 0.45, 3.2, 0]}
              rotation={[0, 0, px > 0 ? 0.785 : -0.785]}
            >
              <boxGeometry args={[0.22, 1.2, 0.22]} />
              <meshStandardMaterial color="#2a1a10" roughness={0.85} />
            </mesh>
          </group>
        ))}

        {/* Transverse Overhead Ceiling Beams */}
        {[-4.2, -1.5, 1.2].map((bz, bIdx) => (
          <mesh key={`ceiling_beam_${bIdx}`} position={[0, 4.8, bz]}>
            <boxGeometry args={[14, 0.45, 0.45]} />
            <meshStandardMaterial color="#24160e" roughness={0.85} />
          </mesh>
        ))}
      </group>

      {/* ========================================================================= */}
      {/* ZONE B: MIDGROUND CANTINA BAR, SHELVES & BISTRO TABLES (4.5 - 9m)         */}
      {/* ========================================================================= */}
      <group name="ZoneB_MidgroundBar" position={[0, -0.8, -7.8]}>
        {/* Heavy Oak Bar Counter Front */}
        <mesh position={[0, 0, 0]} castShadow receiveShadow>
          <boxGeometry args={[16, 2.3, 1.4]} />
          <meshStandardMaterial color="#341e12" roughness={0.65} metalness={0.1} />
        </mesh>

        {/* Polished Mahogany Bar Top with Rounded Edge */}
        <mesh position={[0, 1.18, 0]} receiveShadow>
          <boxGeometry args={[16.5, 0.12, 1.7]} />
          <meshStandardMaterial color="#452415" roughness={0.28} metalness={0.15} />
        </mesh>

        {/* Solid Brass Footrail with Stanchions */}
        <mesh position={[0, -0.85, 0.85]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.035, 0.035, 15.5, 16]} />
          <meshStandardMaterial color="#d97706" metalness={0.85} roughness={0.25} />
        </mesh>
        {[-6, -3, 0, 3, 6].map((stX, sIdx) => (
          <mesh key={`rail_stanchion_${sIdx}`} position={[stX, -0.98, 0.85]}>
            <cylinderGeometry args={[0.03, 0.03, 0.28, 8]} />
            <meshStandardMaterial color="#b45309" metalness={0.8} roughness={0.3} />
          </mesh>
        ))}

        {/* Draft Beer / Cider Dispenser Font (Chopera) */}
        <group position={[3.2, 1.45, 0]}>
          <mesh>
            <cylinderGeometry args={[0.08, 0.11, 0.48, 16]} />
            <meshStandardMaterial color="#d97706" metalness={0.9} roughness={0.2} />
          </mesh>
          {[-0.08, 0, 0.08].map((tx, tIdx) => (
            <group key={`tap_${tIdx}`} position={[tx, 0.18, 0.09]}>
              <mesh rotation={[0.4, 0, 0]}>
                <cylinderGeometry args={[0.015, 0.015, 0.14, 8]} />
                <meshStandardMaterial color="#1c1917" roughness={0.4} />
              </mesh>
            </group>
          ))}
        </group>

        {/* Back Bar Warm Glow Point Light */}
        <pointLight position={[0, 2.8, -0.6]} color="#f59e0b" intensity={3.0} distance={12} decay={1.0} />

        {/* Multi-tier Back Bar Liquor Shelves */}
        {[-1.0, 0.0, 1.0, 2.0].map((sy, sIdx) => (
          <mesh key={`shelf_${sIdx}`} position={[0, 2.0 + sy, -1.2]}>
            <boxGeometry args={[14, 0.08, 0.55]} />
            <meshStandardMaterial color="#22140c" roughness={0.7} />
          </mesh>
        ))}

        {/* Mirrored Backing Behind Liquor Shelves */}
        <mesh position={[0, 2.6, -1.48]}>
          <planeGeometry args={[14, 3.4]} />
          <meshStandardMaterial color="#57534e" metalness={0.88} roughness={0.12} />
        </mesh>

        {/* 36 Instanced Translucent Liquor & Beverage Bottles */}
        {Array.from({ length: 36 }).map((_, i) => {
          const bottleColors = [
            "#b45309", // Amber Bourbon
            "#047857", // Emerald Ginebra
            "#881337", // Ruby Port
            "#1c1917", // Midnight Fernet
            "#ca8a04", // Golden Caña
            "#0284c7"  // Blue Curaçao
          ];
          const color = bottleColors[i % bottleColors.length];
          const shelfIdx = i % 3;
          const shelfY = 2.0 + (shelfIdx - 1.0) * 1.0 + 0.22;
          const slotX = -5.8 + (Math.floor(i / 3) * 0.95) + (i % 2) * 0.12;

          return (
            <mesh key={`liquor_bottle_${i}`} position={[slotX, shelfY, -1.2]}>
              <cylinderGeometry args={[0.065, 0.075, 0.36, 12]} />
              <meshStandardMaterial
                color={color}
                roughness={0.15}
                metalness={0.15}
                transparent
                opacity={0.88}
              />
            </mesh>
          );
        })}

        {/* Wicker Wrapped Demijohn (Damajuana de Vino) */}
        <group position={[-5.8, 1.35, -1.1]}>
          <mesh>
            <sphereGeometry args={[0.26, 16, 16]} />
            <meshStandardMaterial color="#78350f" roughness={0.9} />
          </mesh>
          <mesh position={[0, 0.26, 0]}>
            <cylinderGeometry args={[0.06, 0.08, 0.16, 12]} />
            <meshStandardMaterial color="#451a03" roughness={0.8} />
          </mesh>
        </group>

        {/* 4 Leather Bar Stools */}
        {[-4.2, -1.4, 1.4, 4.2].map((sx, idx) => (
          <group key={`bar_stool_${idx}`} position={[sx, -0.6, 1.6]}>
            {/* Deep Tufted Leather Cushion */}
            <mesh position={[0, 0.72, 0]} castShadow>
              <cylinderGeometry args={[0.34, 0.34, 0.12, 20]} />
              <meshStandardMaterial color="#451a03" roughness={0.65} />
            </mesh>
            {/* Cast Iron Stool Column & Base */}
            <mesh position={[0, 0.35, 0]}>
              <cylinderGeometry args={[0.032, 0.032, 0.72, 8]} />
              <meshStandardMaterial color="#171717" metalness={0.85} roughness={0.3} />
            </mesh>
            <mesh position={[0, 0.02, 0]}>
              <cylinderGeometry args={[0.26, 0.26, 0.04, 16]} />
              <meshStandardMaterial color="#171717" metalness={0.85} roughness={0.3} />
            </mesh>
          </group>
        ))}

        {/* Vintage Framed Chalkboard Sign on Wall */}
        <group position={[-4.5, 3.8, -1.4]}>
          <mesh>
            <boxGeometry args={[3.2, 1.8, 0.06]} />
            <meshStandardMaterial color="#382114" roughness={0.8} />
          </mesh>
          <mesh position={[0, 0, 0.035]}>
            <planeGeometry args={[3.0, 1.6]} />
            <meshStandardMaterial color="#1c1917" roughness={0.95} />
          </mesh>
        </group>
      </group>

      {/* Secondary Bistro Tables & Patron Nooks (Flanks) */}
      {/* Left Nook Bistro Table */}
      <group position={[-6.8, -1.8, -2.5]}>
        <mesh receiveShadow>
          <cylinderGeometry args={[0.75, 0.75, 0.06, 24]} />
          <meshStandardMaterial color="#341e12" roughness={0.6} />
        </mesh>
        <mesh position={[0, -0.65, 0]}>
          <cylinderGeometry args={[0.04, 0.04, 1.3, 8]} />
          <meshStandardMaterial color="#171717" metalness={0.8} />
        </mesh>
        <mesh position={[0, -1.3, 0]}>
          <cylinderGeometry args={[0.38, 0.38, 0.05, 16]} />
          <meshStandardMaterial color="#171717" metalness={0.8} />
        </mesh>
        {/* Empty Lowball Glass */}
        <mesh position={[0.2, 0.12, 0.15]}>
          <cylinderGeometry args={[0.05, 0.04, 0.12, 12]} />
          <meshStandardMaterial color="#e7e5e4" transparent opacity={0.5} roughness={0.1} />
        </mesh>
      </group>

      {/* Right Nook Bistro Table */}
      <group position={[6.8, -1.8, -2.5]}>
        <mesh receiveShadow>
          <cylinderGeometry args={[0.75, 0.75, 0.06, 24]} />
          <meshStandardMaterial color="#341e12" roughness={0.6} />
        </mesh>
        <mesh position={[0, -0.65, 0]}>
          <cylinderGeometry args={[0.04, 0.04, 1.3, 8]} />
          <meshStandardMaterial color="#171717" metalness={0.8} />
        </mesh>
        <mesh position={[0, -1.3, 0]}>
          <cylinderGeometry args={[0.38, 0.38, 0.05, 16]} />
          <meshStandardMaterial color="#171717" metalness={0.8} />
        </mesh>
        {/* Empty Bottle */}
        <mesh position={[-0.15, 0.22, -0.1]}>
          <cylinderGeometry args={[0.05, 0.06, 0.32, 10]} />
          <meshStandardMaterial color="#047857" transparent opacity={0.8} roughness={0.15} />
        </mesh>
      </group>

      {/* ========================================================================= */}
      {/* ZONE C: DEEP BACKGROUND (ARCHED BRICK, WINDOWS, MOONLIGHT) (9 - 18m)      */}
      {/* ========================================================================= */}
      <group name="ZoneC_DeepBackground" position={[0, 0, -9.6]}>
        {/* Back Wall with Dark Rustic Masonry */}
        <mesh position={[0, 4.0, 0]} receiveShadow>
          <planeGeometry args={[44, 16]} />
          <meshStandardMaterial color="#1a110a" roughness={0.92} />
        </mesh>

        {/* Decorative Wainscoting Molding Rail */}
        <mesh position={[0, 1.2, 0.04]}>
          <boxGeometry args={[44, 0.16, 0.08]} />
          <meshStandardMaterial color="#2d1b11" roughness={0.7} />
        </mesh>

        {/* Left Double Entrance Doors with Antique Iron Studs */}
        <group position={[-7.2, 0.2, 0.05]}>
          <mesh>
            <boxGeometry args={[2.8, 3.8, 0.1]} />
            <meshStandardMaterial color="#22140d" roughness={0.75} />
          </mesh>
          {/* Iron Door Frame Arch */}
          <mesh position={[0, 2.0, 0.02]}>
            <boxGeometry args={[3.0, 0.2, 0.12]} />
            <meshStandardMaterial color="#171717" metalness={0.8} />
          </mesh>
          {/* Iron Ring Pull Handles */}
          {[-0.2, 0.2].map((hx, hIdx) => (
            <mesh key={`ring_pull_${hIdx}`} position={[hx, 0.0, 0.1]}>
              <torusGeometry args={[0.08, 0.016, 8, 16]} />
              <meshStandardMaterial color="#171717" metalness={0.85} roughness={0.3} />
            </mesh>
          ))}
          {/* Warm Amber Light Leak from Beneath Door */}
          <pointLight position={[0, -1.85, 0.3]} color="#f59e0b" intensity={0.9} distance={3.5} decay={1.0} />
        </group>

        {/* 2 High Arched Stained-Glass Leaded Windows */}
        {[-4.2, 4.2].map((wx, wIdx) => (
          <group key={`arched_window_${wIdx}`} position={[wx, 4.6, 0.05]}>
            {/* Wooden Window Frame */}
            <mesh>
              <boxGeometry args={[2.4, 3.2, 0.12]} />
              <meshStandardMaterial color="#22140c" roughness={0.8} />
            </mesh>
            {/* Nocturnal Stained Leaded Glass */}
            <mesh position={[0, 0, 0.05]}>
              <planeGeometry args={[2.1, 2.9]} />
              <meshStandardMaterial
                color="#0369a1"
                emissive="#0284c7"
                emissiveIntensity={0.25}
                roughness={0.1}
                transparent
                opacity={0.82}
              />
            </mesh>
            {/* Leaded Window Mullions / Cross Grille */}
            <mesh position={[0, 0, 0.07]}>
              <boxGeometry args={[0.05, 2.9, 0.04]} />
              <meshStandardMaterial color="#171717" metalness={0.9} />
            </mesh>
            <mesh position={[0, 0, 0.07]}>
              <boxGeometry args={[2.1, 0.05, 0.04]} />
              <meshStandardMaterial color="#171717" metalness={0.9} />
            </mesh>

            {/* Subtle Volumetric Moonlight Shaft Plane Cutting Through Dust */}
            <mesh position={[0, -1.6, 1.8]} rotation={[0.45, 0, 0]}>
              <planeGeometry args={[2.0, 4.2]} />
              <meshBasicMaterial
                color="#38bdf8"
                transparent
                opacity={0.06}
                blending={THREE.AdditiveBlending}
                side={THREE.DoubleSide}
                depthWrite={false}
              />
            </mesh>
          </group>
        ))}

        {/* Soft Cool Nocturnal Exterior Moonlight Directional Fill */}
        <directionalLight position={[0, 8, -4]} color="#38bdf8" intensity={1.4} />

        {/* Vintage Framed Tango / Club Portraits on Wall */}
        {[-1.8, 1.8].map((fx, fIdx) => (
          <group key={`framed_portrait_${fIdx}`} position={[fx, 4.8, 0.05]}>
            <mesh>
              <boxGeometry args={[1.2, 1.5, 0.05]} />
              <meshStandardMaterial color="#2d1b11" roughness={0.7} />
            </mesh>
            <mesh position={[0, 0, 0.035]}>
              <planeGeometry args={[1.05, 1.35]} />
              <meshStandardMaterial color="#a8a29e" roughness={0.9} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Living Tavern Patrons & Ambient NPCs */}
      <TavernNPCs />
    </group>
  );
};

