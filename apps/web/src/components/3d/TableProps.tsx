"use client";

import React, { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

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

// Vintage Cast Iron Ashtray with Smoldering Cigar and Procedural Rising Smoke Trail
export const AshtrayWithSmoke: React.FC<{
  position: [number, number, number];
}> = ({ position }) => {
  const smokeRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    if (smokeRef.current) {
      smokeRef.current.children.forEach((child, i) => {
        // Individual puff rising and fading
        const mesh = child as THREE.Mesh;
        const phase = (t * 0.6 + i * 0.45) % 2.0;
        mesh.position.y = 0.04 + phase * 0.16;
        mesh.position.x = 0.11 + Math.sin(t * 1.5 + i) * 0.02 * phase;
        mesh.position.z = 0.02 + Math.cos(t * 1.2 + i) * 0.02 * phase;
        const mat = mesh.material as THREE.MeshBasicMaterial;
        mat.opacity = Math.max(0, (1 - phase / 2.0) * 0.22);
        mesh.scale.setScalar(0.015 + phase * 0.035);
      });
    }
  });

  return (
    <group position={position}>
      {/* Heavy 4-Notch Cast Iron Ashtray */}
      <mesh position={[0, 0.02, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.22, 0.20, 0.04, 24]} />
        <meshStandardMaterial color="#2d3748" roughness={0.5} metalness={0.65} />
      </mesh>
      {/* Inner Ash Well */}
      <mesh position={[0, 0.035, 0]}>
        <cylinderGeometry args={[0.18, 0.18, 0.015, 24]} />
        <meshStandardMaterial color="#1a202c" roughness={0.8} metalness={0.4} />
      </mesh>
      {/* Gray Ash Residue */}
      <mesh position={[0, 0.043, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.16, 16]} />
        <meshStandardMaterial color="#94a3b8" roughness={0.95} />
      </mesh>

      {/* Half-Smoked Cigar resting on notch */}
      <mesh position={[0.05, 0.046, 0]} rotation={[0, 0.35, 0.08]} castShadow>
        <cylinderGeometry args={[0.02, 0.02, 0.16, 10]} />
        <meshStandardMaterial color="#451a03" roughness={0.85} />
      </mesh>
      {/* Gold Cigar Band */}
      <mesh position={[0.01, 0.048, -0.01]} rotation={[0, 0.35, 0.08]}>
        <cylinderGeometry args={[0.021, 0.021, 0.025, 10]} />
        <meshStandardMaterial color="#d97706" metalness={0.85} roughness={0.2} />
      </mesh>

      {/* Glowing Orange Ember Tip */}
      <mesh position={[0.11, 0.054, 0.02]}>
        <sphereGeometry args={[0.014, 8, 8]} />
        <meshStandardMaterial
          color="#ea580c"
          emissive="#f97316"
          emissiveIntensity={1.8}
        />
      </mesh>

      {/* Animated Rising Smoke Wisps */}
      <group ref={smokeRef}>
        {[0, 1, 2, 3].map((idx) => (
          <mesh key={idx} position={[0.11, 0.06, 0.02]}>
            <sphereGeometry args={[1, 8, 8]} />
            <meshBasicMaterial color="#cbd5e1" transparent opacity={0.2} />
          </mesh>
        ))}
      </group>
    </group>
  );
};

export const TableProps: React.FC = () => {
  return (
    <group>
      {/* Revolver 1: Local Player (South) resting right on the table edge */}
      <Revolver3D
        position={[0.38, 0.002, 0.50]}
        rotation={[-Math.PI / 2, 0, -0.65]}
        scale={0.32}
      />

      {/* Revolver 2: West Player (Left Flank) */}
      <Revolver3D
        position={[-0.50, 0.002, -0.15]}
        rotation={[-Math.PI / 2, 0, Math.PI / 2 + 0.4]}
        scale={0.32}
      />

      {/* Revolver 3: North Player (Across) */}
      <Revolver3D
        position={[-0.38, 0.002, -0.50]}
        rotation={[-Math.PI / 2, 0, Math.PI - 0.5]}
        scale={0.32}
      />

      {/* Revolver 4: East Player (Right Flank) */}
      <Revolver3D
        position={[0.50, 0.002, 0.15]}
        rotation={[-Math.PI / 2, 0, -Math.PI / 2 + 0.4]}
        scale={0.32}
      />

      {/* Whiskey Glasses on Brass Coasters */}
      <group scale={[0.55, 0.55, 0.55]}>
        <WhiskeyGlass position={[-0.72, 0.004, 0.58]} />
        <WhiskeyGlass position={[0.72, 0.004, -0.58]} />
      </group>

      {/* Argentine Matchbox with Loose Matches near Local Seat */}
      <group scale={[0.55, 0.55, 0.55]}>
        <Matchbox3D
          position={[-0.60, 0.004, 0.72]}
          rotation={[0, 0.25, 0]}
        />
      </group>

      {/* Cast Iron Ashtray with Smoldering Cigar & Animated Smoke */}
      <group scale={[0.50, 0.50, 0.50]}>
        <AshtrayWithSmoke position={[-0.62, 0.004, -0.52]} />
      </group>
    </group>
  );
};
