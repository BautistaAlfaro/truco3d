"use client";

import React, { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useGameStore } from "../../store/game-store";

const SMOKE_PUFF_INDICES = [0, 1, 2, 3, 4, 5, 6] as const;
const EMBER_ORIGIN_X = -0.016;
const EMBER_ORIGIN_Y = 0.052;
const EMBER_ORIGIN_Z = 0.005;

let cachedSmokePuffTexture: THREE.CanvasTexture | null = null;

function getSmokePuffTexture(): THREE.CanvasTexture | null {
  if (cachedSmokePuffTexture) return cachedSmokePuffTexture;
  if (typeof document === "undefined") return null;

  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const gradient = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  gradient.addColorStop(0.0, "rgba(232, 238, 245, 0.92)");
  gradient.addColorStop(0.35, "rgba(208, 218, 230, 0.52)");
  gradient.addColorStop(0.7, "rgba(182, 194, 210, 0.16)");
  gradient.addColorStop(1.0, "rgba(182, 194, 210, 0.0)");

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 64, 64);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  cachedSmokePuffTexture = texture;
  return texture;
}

// A 3D Liar's Bar .38 Heavy Caliber Revolver
export const Revolver3D: React.FC<{
  position: [number, number, number];
  rotation: [number, number, number];
  scale?: number;
}> = ({ position, rotation, scale = 1.0 }) => {
  return (
    <group position={position} rotation={rotation} scale={[scale, scale, scale]}>
      {/* 1. Fluted Revolver Cylinder */}
      <mesh position={[0, 0.08, 0]} rotation={[0, 0, Math.PI / 2]} castShadow receiveShadow>
        <cylinderGeometry args={[0.07, 0.07, 0.18, 16]} />
        <meshStandardMaterial color="#1e2430" metalness={0.95} roughness={0.22} />
      </mesh>

      {/* 2. Heavy Gun Barrel */}
      <mesh position={[0, 0.08, -0.25]} rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.045, 0.045, 0.32, 12]} />
        <meshStandardMaterial color="#0f172a" metalness={0.95} roughness={0.2} />
      </mesh>
      {/* Front Sight Blade */}
      <mesh position={[0, 0.14, -0.38]} castShadow>
        <boxGeometry args={[0.015, 0.04, 0.04]} />
        <meshStandardMaterial color="#0f172a" metalness={0.92} roughness={0.25} />
      </mesh>

      {/* 3. Main Steel Frame */}
      <mesh position={[0, 0.06, -0.02]} castShadow>
        <boxGeometry args={[0.07, 0.14, 0.3]} />
        <meshStandardMaterial color="#18202c" metalness={0.94} roughness={0.24} />
      </mesh>

      {/* 4. Trigger Guard and Trigger */}
      <mesh position={[0, -0.04, -0.02]} rotation={[0, 0, 0]}>
        <torusGeometry args={[0.05, 0.012, 8, 16, Math.PI]} />
        <meshStandardMaterial color="#18202c" metalness={0.92} roughness={0.25} />
      </mesh>
      <mesh position={[0, -0.03, -0.03]} rotation={[-0.3, 0, 0]}>
        <boxGeometry args={[0.012, 0.04, 0.015]} />
        <meshStandardMaterial color="#d1d5db" metalness={0.95} roughness={0.15} />
      </mesh>

      {/* 5. Curved Walnut Wood Grip */}
      <mesh position={[0, -0.08, 0.12]} rotation={[-0.55, 0, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.065, 0.22, 0.09]} />
        <meshStandardMaterial color="#3b1706" roughness={0.62} metalness={0.06} />
      </mesh>
      {/* Brass Grip Screw Medallion */}
      <mesh position={[0.035, -0.08, 0.12]} rotation={[0, Math.PI / 2, 0]}>
        <circleGeometry args={[0.016, 12]} />
        <meshStandardMaterial color="#d97706" metalness={0.85} roughness={0.2} />
      </mesh>

      {/* 6. Hammer Spur */}
      <mesh position={[0, 0.14, 0.1]} rotation={[0.4, 0, 0]}>
        <boxGeometry args={[0.02, 0.05, 0.03]} />
        <meshStandardMaterial color="#0f172a" metalness={0.92} roughness={0.25} />
      </mesh>
    </group>
  );
};

// Lowball Whiskey Glass with Coaster and Amber Bourbon
export const WhiskeyGlass: React.FC<{
  position: [number, number, number];
}> = ({ position }) => {
  return (
    <group position={position}>
      {/* Brass Coaster Underneath Glass */}
      <mesh position={[0, 0.005, 0]} receiveShadow>
        <cylinderGeometry args={[0.13, 0.13, 0.01, 24]} />
        <meshStandardMaterial color="#b45309" metalness={0.85} roughness={0.25} />
      </mesh>

      {/* Heavy Cut-Crystal Base Glass */}
      <mesh position={[0, 0.09, 0]} castShadow>
        <cylinderGeometry args={[0.1, 0.085, 0.16, 16, 1, true]} />
        <meshStandardMaterial
          color="#f1f5f9"
          roughness={0.08}
          metalness={0.05}
          transparent
          opacity={0.38}
          depthWrite={false}
        />
      </mesh>
      {/* Thick Solid Glass Bottom */}
      <mesh position={[0, 0.025, 0]} castShadow>
        <cylinderGeometry args={[0.085, 0.085, 0.03, 16]} />
        <meshStandardMaterial
          color="#f8fafc"
          roughness={0.08}
          metalness={0.05}
          transparent
          opacity={0.45}
        />
      </mesh>
      {/* Amber Bourbon Liquid */}
      <mesh position={[0, 0.065, 0]}>
        <cylinderGeometry args={[0.088, 0.078, 0.085, 16]} />
        <meshStandardMaterial
          color="#d97706"
          roughness={0.15}
          transparent
          opacity={0.88}
        />
      </mesh>
      {/* Clear Melting Ice Cube */}
      <mesh position={[0.02, 0.075, 0.02]} rotation={[0.3, 0.4, 0.2]}>
        <boxGeometry args={[0.042, 0.042, 0.042]} />
        <meshStandardMaterial
          color="#ffffff"
          roughness={0.08}
          transparent
          opacity={0.55}
        />
      </mesh>
    </group>
  );
};

// Vintage Argentine Cardboard Matchbox ("Fragata / Tres Patitos" style) with Loose Matches
export const Matchbox3D: React.FC<{
  position: [number, number, number];
  rotation: [number, number, number];
}> = ({ position, rotation }) => {
  return (
    <group position={position} rotation={rotation}>
      {/* Matchbox Outer Sleeve (Yellow & Vintage Red) */}
      <mesh position={[0, 0.02, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.14, 0.04, 0.08]} />
        <meshStandardMaterial color="#f59e0b" roughness={0.75} />
      </mesh>
      {/* Top Vintage Red Label */}
      <mesh position={[0, 0.041, 0]}>
        <planeGeometry args={[0.12, 0.065]} />
        <meshStandardMaterial color="#b91c1c" roughness={0.7} />
      </mesh>
      {/* Dark Brown Striking Surface on Side */}
      <mesh position={[0, 0.02, 0.041]}>
        <planeGeometry args={[0.13, 0.03]} />
        <meshStandardMaterial color="#381a0e" roughness={0.95} />
      </mesh>

      {/* Loose Match 1 (Unlit, Wood with Red Sulfur Head) */}
      <group position={[0.08, 0.006, 0.05]} rotation={[0, 0.4, 0]}>
        <mesh castShadow>
          <boxGeometry args={[0.085, 0.008, 0.008]} />
          <meshStandardMaterial color="#fef3c7" roughness={0.8} />
        </mesh>
        <mesh position={[0.045, 0, 0]}>
          <sphereGeometry args={[0.008, 8, 8]} />
          <meshStandardMaterial color="#dc2626" roughness={0.6} />
        </mesh>
      </group>

      {/* Loose Match 2 (Spent/Burnt Match) */}
      <group position={[-0.06, 0.006, 0.07]} rotation={[0, -0.6, 0]}>
        <mesh castShadow>
          <boxGeometry args={[0.08, 0.007, 0.007]} />
          <meshStandardMaterial color="#d4b996" roughness={0.85} />
        </mesh>
        <mesh position={[0.042, 0, 0]}>
          <sphereGeometry args={[0.007, 8, 8]} />
          <meshStandardMaterial color="#171717" roughness={0.95} />
        </mesh>
      </group>
    </group>
  );
};

// Vintage Cast Iron Ashtray with Smoldering Cigar, Cigarette & Procedural Rising Smoke Trail
export const AshtrayWithSmoke: React.FC<{
  position: [number, number, number];
}> = ({ position }) => {
  const smokeRef = useRef<THREE.Group>(null);
  const cigarEmberMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const smokeTimeRef = useRef(0);
  const reduceEffects = useGameStore((s) => s.accessibilitySettings.reduceEffects);
  const smokeTexture = useMemo(() => getSmokePuffTexture(), []);

  useFrame((_, delta) => {
    if (reduceEffects) return;
    const dt = Math.min(delta, 0.05);
    smokeTimeRef.current += dt;
    const t = smokeTimeRef.current;

    if (cigarEmberMatRef.current) {
      cigarEmberMatRef.current.emissiveIntensity =
        1.45 + Math.sin(t * 2.1) * 0.35 + Math.sin(t * 5.3) * 0.15;
    }

    const smokeGroup = smokeRef.current;
    if (smokeGroup) {
      const children = smokeGroup.children;
      const count = children.length;
      for (let i = 0; i < count; i++) {
        const sprite = children[i] as THREE.Sprite;
        const u = ((t * 0.24 + i / count) % 1 + 1) % 1;
        const spread = u * u * 0.085 + u * 0.025;
        sprite.position.set(
          EMBER_ORIGIN_X + Math.sin(t * 1.15 + i * 1.3) * spread,
          EMBER_ORIGIN_Y + u * 0.44,
          EMBER_ORIGIN_Z + Math.cos(t * 0.95 + i * 1.7) * spread
        );
        const size = 0.045 + u * 0.145;
        sprite.scale.set(size, size, 1);
        const fadeIn = Math.min(1, u * 4.5);
        const fadeOut = (1 - u) * (1 - u * 0.35);
        const mat = sprite.material as THREE.SpriteMaterial;
        mat.opacity = fadeIn * fadeOut * 0.26;
      }
    }
  });

  return (
    <group position={position}>
      {/* Heavy 4-Notch Cast Iron Ashtray Body */}
      <mesh position={[0, 0.018, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.195, 0.175, 0.036, 28]} />
        <meshStandardMaterial color="#232931" roughness={0.58} metalness={0.72} />
      </mesh>
      {/* Rolled Cast-Iron Upper Rim Lip */}
      <mesh position={[0, 0.036, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
        <torusGeometry args={[0.184, 0.013, 10, 28]} />
        <meshStandardMaterial color="#2d3540" roughness={0.5} metalness={0.76} />
      </mesh>
      {/* 4 Brass-Worn Rest Grooves Around Rim */}
      {[0, Math.PI / 2, Math.PI, (Math.PI * 3) / 2].map((ang, idx) => (
        <mesh
          key={idx}
          position={[Math.cos(ang) * 0.184, 0.043, Math.sin(ang) * 0.184]}
          rotation={[0, -ang, 0]}
        >
          <boxGeometry args={[0.032, 0.012, 0.024]} />
          <meshStandardMaterial color="#181c22" roughness={0.78} metalness={0.6} />
        </mesh>
      ))}
      {/* Inner Ash Well */}
      <mesh position={[0, 0.029, 0]} receiveShadow>
        <cylinderGeometry args={[0.168, 0.155, 0.018, 24]} />
        <meshStandardMaterial color="#181c22" roughness={0.85} metalness={0.45} />
      </mesh>
      {/* Gray Ash Residue Bed */}
      <mesh position={[0, 0.0385, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[0.156, 20]} />
        <meshStandardMaterial color="#788291" roughness={0.96} />
      </mesh>
      {/* Soft Central Ash Mound */}
      <mesh position={[-0.015, 0.039, 0.01]} scale={[1.0, 0.24, 0.85]}>
        <sphereGeometry args={[0.065, 12, 8]} />
        <meshStandardMaterial color="#94a3b8" roughness={0.98} />
      </mesh>

      {/* Half-Smoked Cigar Resting Horizontally Across East Notch */}
      <group position={[0.065, 0.052, -0.022]} rotation={[0, 0.32, 0.07]}>
        {/* Dark Tobacco Wrapper */}
        <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.016, 0.017, 0.155, 12]} />
          <meshStandardMaterial color="#4a2008" roughness={0.88} />
        </mesh>
        {/* Embossed Gold Cigar Band */}
        <mesh position={[0.042, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.0174, 0.0174, 0.022, 12]} />
          <meshStandardMaterial color="#d49b24" metalness={0.82} roughness={0.26} />
        </mesh>
        {/* Charred Ash Collar */}
        <mesh position={[-0.076, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.015, 0.016, 0.018, 10]} />
          <meshStandardMaterial color="#64748b" roughness={0.98} />
        </mesh>
        {/* Glowing Orange Ember Tip */}
        <mesh position={[-0.085, 0, 0]}>
          <sphereGeometry args={[0.013, 10, 10]} />
          <meshStandardMaterial
            ref={cigarEmberMatRef}
            color="#ea580c"
            emissive="#ff5a1f"
            emissiveIntensity={1.6}
            roughness={0.7}
          />
        </mesh>
      </group>

      {/* Smoldering Cigarette Resting on Opposite Rim Notch */}
      <group position={[-0.078, 0.05, 0.055]} rotation={[0, -2.55, 0.06]}>
        {/* Cork Filter */}
        <mesh position={[0.05, 0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.0072, 0.0072, 0.036, 10]} />
          <meshStandardMaterial color="#c28246" roughness={0.85} />
        </mesh>
        {/* Paper Shaft */}
        <mesh position={[-0.008, 0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.007, 0.007, 0.082, 10]} />
          <meshStandardMaterial color="#ebe5d8" roughness={0.92} />
        </mesh>
        {/* Burnt Ash Tip */}
        <mesh position={[-0.054, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.0066, 0.0068, 0.012, 8]} />
          <meshStandardMaterial color="#71717a" roughness={0.98} />
        </mesh>
        {/* Subtle Warm Ember */}
        <mesh position={[-0.06, 0, 0]}>
          <sphereGeometry args={[0.0058, 8, 8]} />
          <meshStandardMaterial
            color="#ea580c"
            emissive="#f97316"
            emissiveIntensity={1.15}
            roughness={0.75}
          />
        </mesh>
      </group>

      {/* Animated Soft-Billboard Rising Smoke Wisps (respects reduceEffects) */}
      {!reduceEffects && (
        <group ref={smokeRef}>
          {SMOKE_PUFF_INDICES.map((idx) => (
            <sprite key={idx} position={[EMBER_ORIGIN_X, EMBER_ORIGIN_Y, EMBER_ORIGIN_Z]}>
              <spriteMaterial
                map={smokeTexture ?? undefined}
                color="#d6dde6"
                transparent
                opacity={0.18}
                depthWrite={false}
              />
            </sprite>
          ))}
        </group>
      )}
    </group>
  );
};

// Tall Argentine Fernet & Cola Glass with Ice Cubes (LT-085)
export const FernetGlass: React.FC<{ position: [number, number, number] }> = ({ position }) => {
  return (
    <group position={position}>
      <mesh position={[0, 0.005, 0]} receiveShadow>
        <cylinderGeometry args={[0.12, 0.12, 0.01, 20]} />
        <meshStandardMaterial color="#78350f" roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.14, 0]} castShadow>
        <cylinderGeometry args={[0.095, 0.075, 0.26, 16, 1, true]} />
        <meshStandardMaterial
          color="#e2e8f0"
          roughness={0.08}
          metalness={0.05}
          transparent
          opacity={0.35}
          depthWrite={false}
        />
      </mesh>
      <mesh position={[0, 0.10, 0]}>
        <cylinderGeometry args={[0.086, 0.07, 0.17, 16]} />
        <meshStandardMaterial color="#1e1008" roughness={0.18} />
      </mesh>
      {/* Ice Cubes */}
      <mesh position={[0.02, 0.17, 0.01]} rotation={[0.3, 0.4, 0.2]}>
        <boxGeometry args={[0.045, 0.045, 0.045]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.05} transparent opacity={0.65} />
      </mesh>
      <mesh position={[-0.025, 0.165, -0.02]} rotation={[-0.2, 0.7, 0.1]}>
        <boxGeometry args={[0.04, 0.04, 0.04]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.05} transparent opacity={0.65} />
      </mesh>
    </group>
  );
};

export const TableProps: React.FC = () => {
  return (
    <group name="TableRimProps">
      {/*
        All R3F props sit flush on the outer mahogany rim flat (R = 0.695..0.802m, top Y = 0.013m),
        leaving both the emerald felt and all baked pulperia_table.glb rim props completely clear:
        - Baked Bottle (NW):          (-0.525, 0.011, -0.525)
        - Baked Tumbler 1 (NNW):      (-0.445, 0.011, -0.595)
        - Baked Brass Coin Dish (NE): (+0.525, 0.011, -0.520)
        - Baked Tumbler 2 (SE):       (+0.535, 0.011, +0.510)
      */}

      {/* Revolver 1: Local Player (South-East rim) */}
      <Revolver3D
        position={[0.28, 0.035, 0.69]}
        rotation={[-Math.PI / 2, 0, -0.35]}
        scale={0.30}
      />

      {/* Revolver 2: South-West rim */}
      <Revolver3D
        position={[-0.52, 0.035, 0.53]}
        rotation={[-Math.PI / 2, 0, 0.75]}
        scale={0.30}
      />

      {/* Whiskey Glass on Brass Coaster (ENE rim, clear of NE brass coin dish) */}
      <group position={[0.655, 0.013, -0.34]} scale={0.52}>
        <WhiskeyGlass position={[0, 0, 0]} />
      </group>

      {/* Fernet & Cola Tall Glass with Ice (WNW rim, clear of NW bottle, LT-085) */}
      <group position={[-0.655, 0.013, -0.345]} scale={0.48}>
        <FernetGlass position={[0, 0, 0]} />
      </group>

      {/* Argentine Matchbox with Loose Matches (SSW rim) */}
      <group position={[-0.28, 0.013, 0.686]} scale={0.52}>
        <Matchbox3D position={[0, 0, 0]} rotation={[0, 0.35, 0]} />
      </group>

      {/* Cast Iron Ashtray with Cigar, Cigarette & Smoke (NNE rim, 28cm clear of NE coin dish) */}
      <group position={[0.30, 0.013, -0.685]} scale={0.45}>
        <AshtrayWithSmoke position={[0, 0, 0]} />
      </group>
    </group>
  );
};
