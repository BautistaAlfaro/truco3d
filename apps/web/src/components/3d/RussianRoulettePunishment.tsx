"use client";

import React, { useEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

interface RussianRoulettePunishmentProps {
  isActive: boolean;
  stage?: "AIMING" | "TRIGGER_PULLED" | "FINISHED";
  result?: "SAFE" | "ELIMINATED";
}

export const RussianRoulettePunishment: React.FC<RussianRoulettePunishmentProps> = ({
  isActive,
  stage = "AIMING",
  result = "SAFE"
}) => {
  const revolverRef = useRef<THREE.Group>(null);
  const cylinderRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();

    if (isActive && revolverRef.current) {
      // Slight trembling tension in the gun
      revolverRef.current.position.y = -0.3 + Math.sin(t * 30) * 0.005;
      revolverRef.current.rotation.z = Math.sin(t * 25) * 0.01;

      if (cylinderRef.current && stage === "AIMING") {
        cylinderRef.current.rotation.x += 0.3;
      }
    }
  });

  if (!isActive) return null;

  return (
    <group ref={revolverRef} position={[0, -0.3, -0.8]} rotation={[0, Math.PI / 2, 0]}>
      {/* Revolver Barrel */}
      <mesh position={[0.7, 0.1, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.07, 0.07, 1.2, 12]} />
        <meshStandardMaterial color="#1c1917" metalness={0.9} roughness={0.2} />
      </mesh>

      {/* Revolver Cylinder */}
      <mesh ref={cylinderRef} position={[0, 0.1, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.18, 0.18, 0.45, 12]} />
        <meshStandardMaterial color="#292524" metalness={0.85} roughness={0.25} />
      </mesh>

      {/* Revolver Frame */}
      <mesh position={[-0.2, 0.05, 0]} castShadow>
        <boxGeometry args={[0.5, 0.3, 0.18]} />
        <meshStandardMaterial color="#1c1917" metalness={0.9} roughness={0.2} />
      </mesh>

      {/* Grip / Handle (Walnut wood) */}
      <mesh position={[-0.45, -0.2, 0]} rotation={[0, 0, 0.45]} castShadow>
        <boxGeometry args={[0.25, 0.6, 0.16]} />
        <meshStandardMaterial color="#3e2723" roughness={0.7} />
      </mesh>
    </group>
  );
};
