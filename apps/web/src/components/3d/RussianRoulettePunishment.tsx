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

const CYLINDER_SPIN_SPEED = 22.0;
const TWO_PI = Math.PI * 2;

function layeredTremor(t: number): number {
  return (
    Math.sin(t * 23.0) * 0.55 +
    Math.sin(t * 37.3 + 1.1) * 0.30 +
    Math.sin(t * 53.7 + 2.4) * 0.15
  );
}

export const RussianRoulettePunishment: React.FC<RussianRoulettePunishmentProps> = ({
  isActive,
  stage = "AIMING",
  result = "SAFE"
}) => {
  const gameState = useGameStore((s) => s.gameState);
  const reduceEffects = useGameStore((s) => s.accessibilitySettings.reduceEffects);

  const revolverRef = useRef<THREE.Group>(null);
  const cylinderRef = useRef<THREE.Mesh>(null);
  const flashRef = useRef<THREE.Mesh>(null);
  const hatTumbleRef = useRef<THREE.Group>(null);
  const scorchRef = useRef<THREE.Mesh>(null);

  const spinVelocityRef = useRef(0);
  const elapsedRef = useRef(0);
  const shotFlashRef = useRef(0);
  const hasScorchRef = useRef(false);
  const hatTimerRef = useRef(0);

  const roundNum = gameState?.roundNumber ?? 1;
  const tremorScale = Math.min(1.9, 0.55 + roundNum * 0.22);

  useEffect(() => {
    if (!isActive) {
      spinVelocityRef.current = 0;
      elapsedRef.current = 0;
      shotFlashRef.current = 0;
      hatTimerRef.current = 0;
    } else if (stage === "TRIGGER_PULLED" && result === "ELIMINATED") {
      shotFlashRef.current = 0.22;
      hasScorchRef.current = true;
      hatTimerRef.current = 0.001;
    }
  }, [isActive, stage, result]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);

    if (scorchRef.current) {
      scorchRef.current.visible = hasScorchRef.current && Boolean(gameState);
    }

    if (hatTumbleRef.current) {
      if (hatTimerRef.current > 0 && !reduceEffects) {
        hatTimerRef.current += dt;
        const p = Math.min(1, hatTimerRef.current / 0.85);
        hatTumbleRef.current.visible = true;
        hatTumbleRef.current.position.set(
          -0.12 + p * 0.42,
          0.32 - p * 0.30 + Math.sin(p * Math.PI) * 0.24,
          -0.46 + p * 0.32
        );
        hatTumbleRef.current.rotation.set(p * 3.8, p * 4.6, p * 2.1);
      } else {
        hatTumbleRef.current.visible = false;
      }
    }

    if (flashRef.current) {
      if (shotFlashRef.current > 0 && !reduceEffects) {
        shotFlashRef.current = Math.max(0, shotFlashRef.current - dt);
        flashRef.current.visible = true;
        const s = 0.6 + (shotFlashRef.current / 0.22) * 1.4;
        flashRef.current.scale.setScalar(s);
      } else {
        flashRef.current.visible = false;
      }
    }

    if (!isActive || !revolverRef.current) return;

    const revolver = revolverRef.current;
    elapsedRef.current += dt;
    const t = elapsedRef.current;
    const damp = 1 - Math.exp(-12.0 * dt);

    let tx = 0.0;
    let ty = -0.26;
    let tz = -0.68;
    let rx = 0.0;
    let ry = Math.PI / 2;
    let rz = 0.0;
    let targetSpin = 0;

    if (stage === "AIMING") {
      if (t < 0.45) {
        // Phase A: Reach & lift cylinder from table rim
        const p = t / 0.45;
        tx = THREE.MathUtils.lerp(0.18, 0.04, p);
        ty = THREE.MathUtils.lerp(-0.36, -0.22, p);
        tz = THREE.MathUtils.lerp(-0.62, -0.74, p);
        rz = THREE.MathUtils.lerp(-0.28, 0.05, p);
      } else if (t < 1.15) {
        // Phase B: Bullet load & palm cylinder spin
        tx = 0.03;
        ty = -0.21;
        tz = -0.74;
        rx = 0.22;
        ry = Math.PI / 2 + 0.35;
        rz = 0.08;
        targetSpin = CYLINDER_SPIN_SPEED;
      } else {
        // Phase C: Raise to temple with layered Perlin-like tremor
        const tremX = reduceEffects ? 0 : layeredTremor(t) * 0.0085 * tremorScale;
        const tremY = reduceEffects ? 0 : layeredTremor(t + 1.9) * 0.0075 * tremorScale;
        const tremRz = reduceEffects ? 0 : layeredTremor(t + 3.7) * 0.024 * tremorScale;
        tx = 0.06 + tremX;
        ty = -0.14 + tremY;
        tz = -0.66;
        rx = 0.06;
        ry = Math.PI / 2;
        rz = tremRz;
        targetSpin = 1.5;
      }
    } else if (stage === "TRIGGER_PULLED") {
      if (result === "ELIMINATED") {
        tx = 0.09;
        ty = -0.10;
        tz = -0.61;
        rz = reduceEffects ? 0.08 : 0.24;
      } else {
        tx = 0.05;
        ty = -0.17;
        tz = -0.67;
        rz = reduceEffects ? -0.02 : -0.055;
      }
    } else {
      tx = 0.14;
      ty = -0.32;
      tz = -0.76;
      rz = 0;
    }

    revolver.position.x = THREE.MathUtils.lerp(revolver.position.x, tx, damp);
    revolver.position.y = THREE.MathUtils.lerp(revolver.position.y, ty, damp);
    revolver.position.z = THREE.MathUtils.lerp(revolver.position.z, tz, damp);
    revolver.rotation.x = THREE.MathUtils.lerp(revolver.rotation.x, rx, damp);
    revolver.rotation.y = THREE.MathUtils.lerp(revolver.rotation.y, ry, damp);
    revolver.rotation.z = THREE.MathUtils.lerp(revolver.rotation.z, rz, damp);

    const cylinder = cylinderRef.current;
    if (cylinder) {
      const sAlpha = 1 - Math.exp(-9.0 * dt);
      spinVelocityRef.current = THREE.MathUtils.lerp(spinVelocityRef.current, targetSpin, sAlpha);
      if (spinVelocityRef.current > 0.001) {
        cylinder.rotation.x = (cylinder.rotation.x + spinVelocityRef.current * dt) % TWO_PI;
      }
    }
  });

  return (
    <group name="RussianRouletteChoreography">
      {isActive && (
        <group
          ref={revolverRef}
          position={[0.18, -0.36, -0.62]}
          rotation={[0, Math.PI / 2, 0]}
          scale={[0.24, 0.24, 0.24]}
        >
          {/* Revolver Barrel */}
          <mesh position={[0.7, 0.1, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.07, 0.07, 1.2, 12]} />
            <meshStandardMaterial color="#1c1917" metalness={0.9} roughness={0.2} />
          </mesh>

          {/* Muzzle Flash on ELIMINATED shot */}
          <mesh ref={flashRef} position={[1.38, 0.1, 0]} visible={false}>
            <sphereGeometry args={[0.28, 10, 10]} />
            <meshBasicMaterial color="#ffb74d" transparent opacity={0.85} />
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

          {/* Walnut Grip */}
          <mesh position={[-0.45, -0.2, 0]} rotation={[0, 0, 0.45]} castShadow>
            <boxGeometry args={[0.25, 0.6, 0.16]} />
            <meshStandardMaterial color="#3e2723" roughness={0.7} />
          </mesh>
        </group>
      )}

      {/* Hat tumbling onto table when eliminated */}
      <group ref={hatTumbleRef} visible={false}>
        <mesh castShadow={false}>
          <cylinderGeometry args={[0.14, 0.16, 0.014, 16]} />
          <meshStandardMaterial color="#1f1b1a" roughness={0.92} />
        </mesh>
        <mesh position={[0, 0.04, 0]} castShadow={false}>
          <cylinderGeometry args={[0.075, 0.085, 0.07, 14]} />
          <meshStandardMaterial color="#1f1b1a" roughness={0.92} />
        </mesh>
      </group>

      {/* Persistent tabletop scorch mark left for the remainder of the match */}
      <mesh
        ref={scorchRef}
        position={[0.06, 0.0022, -0.16]}
        rotation={[-Math.PI / 2, 0, 0]}
        visible={false}
        castShadow={false}
        receiveShadow={false}
      >
        <circleGeometry args={[0.065, 18]} />
        <meshBasicMaterial color="#140905" transparent opacity={0.58} depthWrite={false} />
      </mesh>
    </group>
  );
};
