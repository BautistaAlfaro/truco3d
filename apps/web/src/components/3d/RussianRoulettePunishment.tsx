"use client";

import React, { useEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useGameStore } from "../../store/game-store";

interface RussianRoulettePunishmentProps {
  isActive: boolean;
  stage?: "AIMING" | "TRIGGER_PULLED" | "FINISHED";
  result?: "SAFE" | "ELIMINATED";
}

const CYLINDER_TARGET_SPEED = 18.0; // rad/s (matches 0.3 rad/frame at 60 FPS, frame-rate independent)
const CYLINDER_ACCEL_LAMBDA = 8.0;
const CYLINDER_BRAKE_LAMBDA = 10.0;
const POSE_DAMP_LAMBDA = 14.0;
const TWO_PI = Math.PI * 2;

export const RussianRoulettePunishment: React.FC<RussianRoulettePunishmentProps> = ({
  isActive,
  stage = "AIMING",
  result = "SAFE"
}) => {
  const revolverRef = useRef<THREE.Group>(null);
  const cylinderRef = useRef<THREE.Mesh>(null);
  const spinVelocityRef = useRef(0);
  const elapsedRef = useRef(0);
  const reduceEffects = useGameStore((s) => s.accessibilitySettings.reduceEffects);

  useEffect(() => {
    if (!isActive) {
      spinVelocityRef.current = 0;
      elapsedRef.current = 0;
    }
  }, [isActive]);

  useFrame((_, delta) => {
    if (!isActive) return;
    const revolver = revolverRef.current;
    if (!revolver) return;

    const dt = Math.min(delta, 0.05);
    elapsedRef.current += dt;
    const t = elapsedRef.current;

    const poseAlpha = 1 - Math.exp(-POSE_DAMP_LAMBDA * dt);

    let targetY = -0.3;
    let targetZ = -0.8;
    let targetRotZ = 0;

    if (stage === "AIMING") {
      if (!reduceEffects) {
        targetY = -0.3 + Math.sin(t * 30) * 0.005;
        targetRotZ = Math.sin(t * 25) * 0.01;
      }
    } else if (stage === "TRIGGER_PULLED") {
      if (result === "ELIMINATED") {
        targetY = -0.26;
        targetZ = -0.74;
        targetRotZ = reduceEffects ? 0.06 : 0.14;
      } else {
        targetY = -0.305;
        targetZ = -0.8;
        targetRotZ = reduceEffects ? -0.02 : -0.04;
      }
    } else {
      targetY = -0.32;
      targetZ = -0.8;
      targetRotZ = 0;
    }

    revolver.position.y = THREE.MathUtils.lerp(revolver.position.y, targetY, poseAlpha);
    revolver.position.z = THREE.MathUtils.lerp(revolver.position.z, targetZ, poseAlpha);
    revolver.rotation.z = THREE.MathUtils.lerp(revolver.rotation.z, targetRotZ, poseAlpha);

    const cylinder = cylinderRef.current;
    if (cylinder) {
      const targetSpeed = stage === "AIMING" ? CYLINDER_TARGET_SPEED : 0;
      const speedLambda = stage === "AIMING" ? CYLINDER_ACCEL_LAMBDA : CYLINDER_BRAKE_LAMBDA;
      const speedAlpha = 1 - Math.exp(-speedLambda * dt);
      spinVelocityRef.current = THREE.MathUtils.lerp(
        spinVelocityRef.current,
        targetSpeed,
        speedAlpha
      );
      if (spinVelocityRef.current > 0.001) {
        cylinder.rotation.x = (cylinder.rotation.x + spinVelocityRef.current * dt) % TWO_PI;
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
