"use client";

import React, { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { HALL_BAR_STOOLS, HALL_FLOOR_Y } from "../../../lib/hall-layout";
import { useGameStore } from "../../../store/game-store";

interface BarPatronSpec {
  readonly stoolIndex: number; // -1 for bartender behind bar
  readonly x: number;
  readonly z: number;
  readonly baseYaw: number;
  readonly phaseOffset: number;
  readonly coatColor: string;
  readonly accentColor: string;
}

const BAR_NPC_SPECS: readonly BarPatronSpec[] = [
  { stoolIndex: 0, x: HALL_BAR_STOOLS[0].x, z: HALL_BAR_STOOLS[0].z, baseYaw: 0.12, phaseOffset: 0.4, coatColor: "#3a241b", accentColor: "#1d1410" },
  { stoolIndex: 1, x: HALL_BAR_STOOLS[1].x, z: HALL_BAR_STOOLS[1].z, baseYaw: -0.18, phaseOffset: 1.3, coatColor: "#262c34", accentColor: "#2d2520" },
  { stoolIndex: 3, x: HALL_BAR_STOOLS[3].x, z: HALL_BAR_STOOLS[3].z, baseYaw: 0.08, phaseOffset: 2.1, coatColor: "#422720", accentColor: "#1f1815" },
  { stoolIndex: 5, x: HALL_BAR_STOOLS[5].x, z: HALL_BAR_STOOLS[5].z, baseYaw: -0.09, phaseOffset: 3.0, coatColor: "#2d312a", accentColor: "#2b211a" },
  { stoolIndex: 6, x: HALL_BAR_STOOLS[6].x, z: HALL_BAR_STOOLS[6].z, baseYaw: 0.2, phaseOffset: 4.1, coatColor: "#3b2c25", accentColor: "#181412" },
  { stoolIndex: 8, x: HALL_BAR_STOOLS[8].x, z: HALL_BAR_STOOLS[8].z, baseYaw: -0.14, phaseOffset: 5.0, coatColor: "#28232c", accentColor: "#261d17" },
  { stoolIndex: 9, x: HALL_BAR_STOOLS[9].x, z: HALL_BAR_STOOLS[9].z, baseYaw: 0.05, phaseOffset: 5.8, coatColor: "#463022", accentColor: "#211914" },
  // Bartender standing behind the bar counter facing South (+Z -> yaw = Math.PI)
  { stoolIndex: -1, x: 0.35, z: -4.85, baseYaw: Math.PI, phaseOffset: 0.9, coatColor: "#1f1c1a", accentColor: "#ddd2be" }
];

const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

export const BarPatronsInstanced: React.FC = () => {
  const activeBarSeat = useGameStore((s) => s.activeBarSeat);
  const freeRoamMode = useGameStore((s) => s.freeRoamMode);
  const reduceEffects = useGameStore((s) => s.accessibilitySettings.reduceEffects);

  const torsoRef = useRef<THREE.InstancedMesh>(null);
  const headRef = useRef<THREE.InstancedMesh>(null);
  const hatRef = useRef<THREE.InstancedMesh>(null);
  const glassRef = useRef<THREE.InstancedMesh>(null);

  const geometries = useMemo(
    () => ({
      torso: new THREE.CylinderGeometry(0.16, 0.21, 0.56, 8),
      head: new THREE.SphereGeometry(0.135, 10, 8),
      hat: new THREE.CylinderGeometry(0.165, 0.175, 0.075, 10),
      glass: new THREE.CylinderGeometry(0.036, 0.028, 0.11, 8)
    }),
    []
  );

  const materials = useMemo(
    () => ({
      torso: new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.85, metalness: 0.05 }),
      head: new THREE.MeshStandardMaterial({ color: "#cfa382", roughness: 0.72, metalness: 0.02 }),
      hat: new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.82, metalness: 0.08 }),
      glass: new THREE.MeshStandardMaterial({
        color: "#d49b3b",
        emissive: "#4d2c08",
        emissiveIntensity: 0.28,
        roughness: 0.25,
        metalness: 0.2
      })
    }),
    []
  );

  useEffect(() => {
    const torsoMesh = torsoRef.current;
    const hatMesh = hatRef.current;
    if (torsoMesh && hatMesh) {
      for (let i = 0; i < BAR_NPC_SPECS.length; i++) {
        const npc = BAR_NPC_SPECS[i];
        _color.set(npc.coatColor);
        torsoMesh.setColorAt(i, _color);
        _color.set(npc.accentColor);
        hatMesh.setColorAt(i, _color);
      }
      if (torsoMesh.instanceColor) torsoMesh.instanceColor.needsUpdate = true;
      if (hatMesh.instanceColor) hatMesh.instanceColor.needsUpdate = true;
    }
    return () => {
      geometries.torso.dispose();
      geometries.head.dispose();
      geometries.hat.dispose();
      geometries.glass.dispose();
      materials.torso.dispose();
      materials.head.dispose();
      materials.hat.dispose();
      materials.glass.dispose();
    };
  }, [geometries, materials]);

  useFrame((state) => {
    const torsoMesh = torsoRef.current;
    const headMesh = headRef.current;
    const hatMesh = hatRef.current;
    const glassMesh = glassRef.current;
    if (!torsoMesh || !headMesh || !hatMesh || !glassMesh) return;

    const t = reduceEffects ? 0 : state.clock.elapsedTime;
    const patronSeatY = HALL_FLOOR_Y + 0.96;
    const bartenderY = HALL_FLOOR_Y + 1.15;

    for (let i = 0; i < BAR_NPC_SPECS.length; i++) {
      const npc = BAR_NPC_SPECS[i];
      const isHiddenForLocalPlayer = freeRoamMode && activeBarSeat !== null && npc.stoolIndex === activeBarSeat;

      if (isHiddenForLocalPlayer) {
        _dummy.position.set(0, -20, 0);
        _dummy.scale.setScalar(0.0001);
        _dummy.updateMatrix();
        torsoMesh.setMatrixAt(i, _dummy.matrix);
        headMesh.setMatrixAt(i, _dummy.matrix);
        hatMesh.setMatrixAt(i, _dummy.matrix);
        glassMesh.setMatrixAt(i, _dummy.matrix);
        continue;
      }

      const isBartender = npc.stoolIndex === -1;
      const sway = isBartender
        ? Math.sin(t * 0.65 + npc.phaseOffset) * 0.25
        : Math.sin(t * 0.9 + npc.phaseOffset) * 0.035;
      const posX = isBartender ? npc.x + sway : npc.x;
      const baseY = isBartender ? bartenderY : patronSeatY;
      const lean = Math.sin(t * 1.1 + npc.phaseOffset) * 0.04;

      // Torso
      _dummy.position.set(posX, baseY, npc.z);
      _dummy.rotation.set(lean, npc.baseYaw, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      torsoMesh.setMatrixAt(i, _dummy.matrix);

      // Head with subtle conversational turn
      const headTurn = npc.baseYaw + Math.sin(t * 0.75 + npc.phaseOffset * 1.4) * 0.22;
      _dummy.position.set(posX, baseY + 0.39, npc.z);
      _dummy.rotation.set(lean * 0.5, headTurn, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      headMesh.setMatrixAt(i, _dummy.matrix);

      // Fedora brim / Bartender apron chest band
      if (isBartender) {
        _dummy.position.set(posX, baseY - 0.02, npc.z + 0.14);
        _dummy.rotation.set(0, npc.baseYaw, 0);
        _dummy.scale.set(0.92, 3.2, 0.28);
      } else {
        _dummy.position.set(posX, baseY + 0.51, npc.z);
        _dummy.rotation.set(lean * 0.5, headTurn, 0);
        _dummy.scale.set(1.28, 1.0, 1.28);
      }
      _dummy.updateMatrix();
      hatMesh.setMatrixAt(i, _dummy.matrix);

      // Drink glass resting on the 19m bar counter top
      if (isBartender) {
        _dummy.position.set(posX + 0.18, HALL_FLOOR_Y + 1.09, -4.45);
      } else {
        _dummy.position.set(npc.x + 0.11, HALL_FLOOR_Y + 1.09, -3.96);
      }
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      glassMesh.setMatrixAt(i, _dummy.matrix);
    }

    torsoMesh.instanceMatrix.needsUpdate = true;
    headMesh.instanceMatrix.needsUpdate = true;
    hatMesh.instanceMatrix.needsUpdate = true;
    glassMesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <group name="BarPatronsInstanced">
      <instancedMesh
        ref={torsoRef}
        args={[geometries.torso, materials.torso, BAR_NPC_SPECS.length]}
        frustumCulled={false}
        castShadow={false}
        receiveShadow={false}
      />
      <instancedMesh
        ref={headRef}
        args={[geometries.head, materials.head, BAR_NPC_SPECS.length]}
        frustumCulled={false}
        castShadow={false}
        receiveShadow={false}
      />
      <instancedMesh
        ref={hatRef}
        args={[geometries.hat, materials.hat, BAR_NPC_SPECS.length]}
        frustumCulled={false}
        castShadow={false}
        receiveShadow={false}
      />
      <instancedMesh
        ref={glassRef}
        args={[geometries.glass, materials.glass, BAR_NPC_SPECS.length]}
        frustumCulled={false}
        castShadow={false}
        receiveShadow={false}
      />
    </group>
  );
};
