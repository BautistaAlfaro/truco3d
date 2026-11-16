"use client";

import React, { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

interface PlayZoneProps {
  isHighlight?: boolean;
}

export const PlayZone: React.FC<PlayZoneProps> = ({ isHighlight = false }) => {
  const ringRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (ringRef.current && isHighlight) {
      const t = state.clock.getElapsedTime();
      const pulse = (Math.sin(t * 3.5) + 1) * 0.5; // 0 to 1
      const mat = ringRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = 0.35 + pulse * 0.35;
    }
  });

  return (
    <group position={[0, 0.002, 0]}>
      {/* Center Play Area Ring with subtle felt elevation */}
      <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <ringGeometry args={[0.355, 0.365, 64]} />
        <meshBasicMaterial
          color={isHighlight ? "#fbbf24" : "#ca8a04"}
          transparent
          opacity={isHighlight ? 0.6 : 0.15}
        />
      </mesh>
    </group>
  );
};
