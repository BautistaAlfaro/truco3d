"use client";

import React, { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

export const TavernEnvironment: React.FC = () => {
  const lampRef = useRef<THREE.Group>(null);
  const spotlightRef = useRef<THREE.SpotLight>(null);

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
      {/* Main Conical Overhead Lamp Fixture (Lighting is driven dynamically by LightingController) */}
      <group ref={lampRef} position={[0, 4.4, 0]}>
        {/* Hanging Iron Chain */}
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

        {/* Table Center Omni Light */}
        <pointLight
          position={[0, -0.2, 0]}
          color="#fef3c7"
          intensity={3.5}
          distance={18}
          decay={1.0}
        />
      </group>

      {/* Dedicated Key Lights on each Character Position */}
      {/* North Player (Teammate / Across) */}
      <pointLight position={[0, 2.2, -3.2]} color="#fef3c7" intensity={2.2} distance={7} decay={1.0} />

      {/* West Player (Left Flank) */}
      <pointLight position={[-3.2, 2.2, 0]} color="#fef3c7" intensity={2.0} distance={7} decay={1.0} />

      {/* East Player (Right Flank) */}
      <pointLight position={[3.2, 2.2, 0]} color="#fef3c7" intensity={2.0} distance={7} decay={1.0} />

      {/* South Player (Local Cards & Forearms) */}
      <pointLight position={[0, 2.0, 2.5]} color="#fef3c7" intensity={2.2} distance={6} decay={1.0} />

      {/* Back Bar Atmosphere & Liquor Bottle Glow */}
      <pointLight position={[0, 2.8, -7.0]} color="#f59e0b" intensity={3.2} distance={12} decay={1.0} />
      <directionalLight position={[0, 5, -5]} color="#d97706" intensity={1.2} />

      {/* 2. SPEAKEASY TAVERN ARCHITECTURE */}
      {/* Worn Rustic Dark Wood Floorboards */}
      <mesh position={[0, -3.2, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[40, 40]} />
        <meshStandardMaterial color="#261a12" roughness={0.85} metalness={0.05} />
      </mesh>

      {/* Dark Weathered Wood Plank Lines on Floor */}
      {Array.from({ length: 25 }).map((_, i) => (
        <mesh
          key={`floor_plank_${i}`}
          position={[-12 + i * 1.0, -3.195, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <planeGeometry args={[0.02, 40]} />
          <meshBasicMaterial color="#120c08" />
        </mesh>
      ))}

      {/* Back Wall with Dark Wooden Wainscoting */}
      <group position={[0, 3.5, -9.5]} receiveShadow>
        <mesh receiveShadow>
          <planeGeometry args={[40, 16]} />
          <meshStandardMaterial color="#1c130d" roughness={0.9} />
        </mesh>

        {/* Horizontal Wooden Trim */}
        <mesh position={[0, -1.8, 0.05]}>
          <boxGeometry args={[40, 0.15, 0.1]} />
          <meshStandardMaterial color="#2d1b11" roughness={0.7} />
        </mesh>
      </group>

      {/* 3. BACKGROUND BAR COUNTER & LIQUOR SHELVES */}
      <group position={[0, -0.8, -7.8]}>
        {/* Heavy Oak Bar Counter */}
        <mesh position={[0, 0, 0]} castShadow receiveShadow>
          <boxGeometry args={[14, 2.2, 1.4]} />
          <meshStandardMaterial color="#382114" roughness={0.6} metalness={0.1} />
        </mesh>

        {/* Polished Bar Counter Top */}
        <mesh position={[0, 1.12, 0]} receiveShadow>
          <boxGeometry args={[14.4, 0.1, 1.6]} />
          <meshStandardMaterial color="#4a2c1b" roughness={0.3} metalness={0.15} />
        </mesh>

        {/* Back Shelves with Bottles */}
        <mesh position={[0, 2.4, -1.2]}>
          <boxGeometry args={[12, 0.08, 0.5]} />
          <meshStandardMaterial color="#27180e" roughness={0.7} />
        </mesh>
        <mesh position={[0, 3.4, -1.2]}>
          <boxGeometry args={[12, 0.08, 0.5]} />
          <meshStandardMaterial color="#27180e" roughness={0.7} />
        </mesh>

        {/* Atmospheric Back Bar Ambient Bottles */}
        {Array.from({ length: 18 }).map((_, i) => {
          const colors = ["#047857", "#b45309", "#991b1b", "#0369a1", "#ca8a04"];
          const bottleColor = colors[i % colors.length];
          const x = -4.8 + i * 0.56;
          const y = (i % 2 === 0 ? 2.4 : 3.4) + 0.22;
          return (
            <mesh key={`bar_bottle_${i}`} position={[x, y, -1.2]}>
              <cylinderGeometry args={[0.07, 0.08, 0.38, 10]} />
              <meshStandardMaterial
                color={bottleColor}
                roughness={0.2}
                metalness={0.2}
                transparent
                opacity={0.85}
              />
            </mesh>
          );
        })}

        {/* Bar Stools in Front of Counter */}
        {[-3.6, -1.2, 1.2, 3.6].map((sx, idx) => (
          <group key={`stool_${idx}`} position={[sx, -0.6, 1.8]}>
            {/* Leather Stool Cushion */}
            <mesh position={[0, 0.7, 0]} castShadow>
              <cylinderGeometry args={[0.34, 0.34, 0.12, 16]} />
              <meshStandardMaterial color="#581c10" roughness={0.7} />
            </mesh>
            {/* Cast Iron Stool Leg */}
            <mesh position={[0, 0.35, 0]}>
              <cylinderGeometry args={[0.03, 0.03, 0.7, 8]} />
              <meshStandardMaterial color="#171717" metalness={0.8} />
            </mesh>
            {/* Stool Base */}
            <mesh position={[0, 0.02, 0]}>
              <cylinderGeometry args={[0.26, 0.26, 0.04, 16]} />
              <meshStandardMaterial color="#171717" metalness={0.8} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
};
