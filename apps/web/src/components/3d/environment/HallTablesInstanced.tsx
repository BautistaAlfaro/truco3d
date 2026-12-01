"use client";

import React, { useEffect, useMemo, useRef } from "react";
import { ThreeEvent, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import {
  computeAvatarLodTier,
  HALL_FLOOR_Y,
  HALL_TABLE_SLOTS
} from "../../../lib/hall-layout";
import { useGameStore } from "../../../store/game-store";

const BG_SLOTS = HALL_TABLE_SLOTS.slice(1); // 15 background tables (Slot 0 stays Hero)
const MAX_CHAIRS = BG_SLOTS.length * 4;
const CHAIR_OFFSETS: readonly [number, number, number][] = [
  [0, 0.96, Math.PI],
  [-0.96, 0, Math.PI / 2],
  [0, -0.96, 0],
  [0.96, 0, -Math.PI / 2]
];

// Atmospheric baseline occupancy for non-empty pulpería feel when live rooms < 4
const AMBIENT_OCCUPIED_SLOTS = new Set([1, 2, 7, 8]);

const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

export const HallTablesInstanced: React.FC = () => {
  const hallSnapshot = useGameStore((s) => s.hallSnapshot);
  const hallPulses = useGameStore((s) => s.hallPulses);
  const freeRoamMode = useGameStore((s) => s.freeRoamMode);
  const setInspectedTableRoomId = useGameStore((s) => s.setInspectedTableRoomId);
  const reduceEffects = useGameStore((s) => s.accessibilitySettings.reduceEffects);

  const legRef = useRef<THREE.InstancedMesh>(null);
  const topRef = useRef<THREE.InstancedMesh>(null);
  const beaconRef = useRef<THREE.InstancedMesh>(null);
  const chairRef = useRef<THREE.InstancedMesh>(null);
  const avatarTorsoRef = useRef<THREE.InstancedMesh>(null);
  const avatarHeadRef = useRef<THREE.InstancedMesh>(null);

  const geometries = useMemo(
    () => ({
      leg: new THREE.CylinderGeometry(0.08, 0.18, 0.72, 8),
      top: new THREE.CylinderGeometry(0.72, 0.72, 0.06, 14),
      beacon: new THREE.CylinderGeometry(0.13, 0.17, 0.09, 10),
      chair: new THREE.BoxGeometry(0.42, 0.5, 0.42),
      avatarTorso: new THREE.CylinderGeometry(0.15, 0.19, 0.5, 8),
      avatarHead: new THREE.SphereGeometry(0.125, 8, 6)
    }),
    []
  );

  const materials = useMemo(
    () => ({
      wood: new THREE.MeshStandardMaterial({ color: "#3d2618", roughness: 0.88, metalness: 0.05 }),
      top: new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.82, metalness: 0.06 }),
      beacon: new THREE.MeshStandardMaterial({
        color: "#ffffff",
        emissive: "#b4742a",
        emissiveIntensity: 0.45,
        roughness: 0.35,
        metalness: 0.35
      }),
      chair: new THREE.MeshStandardMaterial({ color: "#2d1c12", roughness: 0.9, metalness: 0.04 }),
      avatarTorso: new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.84, metalness: 0.04 }),
      avatarHead: new THREE.MeshStandardMaterial({ color: "#c99d7c", roughness: 0.74, metalness: 0.02 })
    }),
    []
  );

  // Initialize static table legs, tabletops, and chairs once
  useEffect(() => {
    const legMesh = legRef.current;
    const topMesh = topRef.current;
    const chairMesh = chairRef.current;
    const avatarTorsoMesh = avatarTorsoRef.current;
    if (legMesh && topMesh && chairMesh && avatarTorsoMesh) {
      for (let t = 0; t < BG_SLOTS.length; t++) {
        const slot = BG_SLOTS[t];
        _dummy.position.set(slot.x, HALL_FLOOR_Y + 0.36, slot.z);
        _dummy.rotation.set(0, slot.rotationY, 0);
        _dummy.scale.set(1, 1, 1);
        _dummy.updateMatrix();
        legMesh.setMatrixAt(t, _dummy.matrix);

        _dummy.position.set(slot.x, HALL_FLOOR_Y + 0.75, slot.z);
        _dummy.rotation.set(0, slot.rotationY, 0);
        _dummy.scale.set(1, 1, 1);
        _dummy.updateMatrix();
        topMesh.setMatrixAt(t, _dummy.matrix);

        _color.set(slot.zone === "VIP" ? "#6d2922" : "#513321");
        topMesh.setColorAt(t, _color);

        for (let s = 0; s < 4; s++) {
          const [ox, oz, yaw] = CHAIR_OFFSETS[s];
          const cos = Math.cos(slot.rotationY);
          const sin = Math.sin(slot.rotationY);
          const cx = slot.x + ox * cos - oz * sin;
          const cz = slot.z + ox * sin + oz * cos;
          const idx = t * 4 + s;
          _dummy.position.set(cx, HALL_FLOOR_Y + 0.25, cz);
          _dummy.rotation.set(0, slot.rotationY + yaw, 0);
          _dummy.scale.set(1, 1, 1);
          _dummy.updateMatrix();
          chairMesh.setMatrixAt(idx, _dummy.matrix);

          _color.set((idx % 3 === 0) ? "#2d262c" : (idx % 2 === 0 ? "#3c271d" : "#242c28"));
          avatarTorsoMesh.setColorAt(idx, _color);
        }
      }
      legMesh.instanceMatrix.needsUpdate = true;
      topMesh.instanceMatrix.needsUpdate = true;
      chairMesh.instanceMatrix.needsUpdate = true;
      if (topMesh.instanceColor) topMesh.instanceColor.needsUpdate = true;
      if (avatarTorsoMesh.instanceColor) avatarTorsoMesh.instanceColor.needsUpdate = true;
    }

    return () => {
      geometries.leg.dispose();
      geometries.top.dispose();
      geometries.beacon.dispose();
      geometries.chair.dispose();
      geometries.avatarTorso.dispose();
      geometries.avatarHead.dispose();
      materials.wood.dispose();
      materials.top.dispose();
      materials.beacon.dispose();
      materials.chair.dispose();
      materials.avatarTorso.dispose();
      materials.avatarHead.dispose();
    };
  }, [geometries, materials]);

  useFrame((state) => {
    const beaconMesh = beaconRef.current;
    const torsoMesh = avatarTorsoRef.current;
    const headMesh = avatarHeadRef.current;
    if (!beaconMesh || !torsoMesh || !headMesh) return;

    const nowMs = Date.now();
    const t = reduceEffects ? 0 : state.clock.elapsedTime;
    const camX = state.camera.position.x;
    const camZ = state.camera.position.z;
    const liveTables = hallSnapshot?.tables ?? [];

    for (let i = 0; i < BG_SLOTS.length; i++) {
      const slot = BG_SLOTS[i];
      const liveTable = liveTables[i];
      const latestPulse = liveTable
        ? hallPulses.find((p) => p.roomId === liveTable.roomId && nowMs - p.timestamp < 2600)
        : undefined;

      // Distance-based 3-tier LOD
      const dx = camX - slot.x;
      const dz = camZ - slot.z;
      const lod = computeAvatarLodTier(dx * dx + dz * dz);

      // Update pulse beacon lamp on table center
      const pulseBoost = latestPulse && !reduceEffects ? 1 + Math.sin(t * 14) * 0.22 : 1;
      _dummy.position.set(slot.x, HALL_FLOOR_Y + 0.825, slot.z);
      _dummy.rotation.set(0, slot.rotationY, 0);
      _dummy.scale.set(pulseBoost, pulseBoost, pulseBoost);
      _dummy.updateMatrix();
      beaconMesh.setMatrixAt(i, _dummy.matrix);

      if (latestPulse?.type === "ROULETTE_TRIGGERED") {
        _color.set("#ef4444");
      } else if (latestPulse) {
        _color.set("#fbbf24");
      } else if (liveTable?.status === "IN_GAME") {
        _color.set("#d97706");
      } else if (liveTable) {
        _color.set("#f5d08a");
      } else {
        _color.set("#4a3623");
      }
      beaconMesh.setColorAt(i, _color);

      const cos = Math.cos(slot.rotationY);
      const sin = Math.sin(slot.rotationY);

      for (let s = 0; s < 4; s++) {
        const instIdx = i * 4 + s;
        let hasAvatar = false;
        if (liveTable) {
          hasAvatar = s < Math.min(4, liveTable.playerCount);
        } else if (AMBIENT_OCCUPIED_SLOTS.has(slot.slotIndex)) {
          hasAvatar = s === 0 || s === 2;
        }

        if (!hasAvatar || lod === 2) {
          _dummy.position.set(0, -20, 0);
          _dummy.scale.setScalar(0.0001);
          _dummy.updateMatrix();
          torsoMesh.setMatrixAt(instIdx, _dummy.matrix);
          headMesh.setMatrixAt(instIdx, _dummy.matrix);
          continue;
        }

        const [ox, oz, baseYaw] = CHAIR_OFFSETS[s];
        const ax = slot.x + ox * cos - oz * sin;
        const az = slot.z + ox * sin + oz * cos;
        const isActor = latestPulse?.actorSeat === s;
        const nod = lod === 0 && !reduceEffects
          ? Math.sin(t * (isActor ? 8 : 1.15) + instIdx) * (isActor ? 0.14 : 0.04)
          : 0;

        _dummy.position.set(ax, HALL_FLOOR_Y + 0.72, az);
        _dummy.rotation.set(nod, slot.rotationY + baseYaw, 0);
        _dummy.scale.set(1, 1, 1);
        _dummy.updateMatrix();
        torsoMesh.setMatrixAt(instIdx, _dummy.matrix);

        _dummy.position.set(ax, HALL_FLOOR_Y + 1.08, az);
        _dummy.rotation.set(nod * 0.6, slot.rotationY + baseYaw + nod, 0);
        _dummy.scale.set(1, 1, 1);
        _dummy.updateMatrix();
        headMesh.setMatrixAt(instIdx, _dummy.matrix);
      }
    }

    beaconMesh.instanceMatrix.needsUpdate = true;
    if (beaconMesh.instanceColor) beaconMesh.instanceColor.needsUpdate = true;
    torsoMesh.instanceMatrix.needsUpdate = true;
    headMesh.instanceMatrix.needsUpdate = true;
  });

  const handleTableClick = (e: ThreeEvent<MouseEvent>) => {
    if (!freeRoamMode || e.delta > 5 || e.instanceId === undefined) return;
    const liveTable = hallSnapshot?.tables?.[e.instanceId];
    if (!liveTable) return;
    e.stopPropagation();
    setInspectedTableRoomId(liveTable.roomId);
  };

  return (
    <group name="HallTablesInstanced">
      <instancedMesh
        ref={legRef}
        args={[geometries.leg, materials.wood, BG_SLOTS.length]}
        frustumCulled={false}
        castShadow={false}
        receiveShadow={false}
      />
      <instancedMesh
        ref={topRef}
        args={[geometries.top, materials.top, BG_SLOTS.length]}
        frustumCulled={false}
        castShadow={false}
        receiveShadow={false}
        onClick={handleTableClick}
      />
      <instancedMesh
        ref={beaconRef}
        args={[geometries.beacon, materials.beacon, BG_SLOTS.length]}
        frustumCulled={false}
        castShadow={false}
        receiveShadow={false}
      />
      <instancedMesh
        ref={chairRef}
        args={[geometries.chair, materials.chair, MAX_CHAIRS]}
        frustumCulled={false}
        castShadow={false}
        receiveShadow={false}
      />
      <instancedMesh
        ref={avatarTorsoRef}
        args={[geometries.avatarTorso, materials.avatarTorso, MAX_CHAIRS]}
        frustumCulled={false}
        castShadow={false}
        receiveShadow={false}
      />
      <instancedMesh
        ref={avatarHeadRef}
        args={[geometries.avatarHead, materials.avatarHead, MAX_CHAIRS]}
        frustumCulled={false}
        castShadow={false}
        receiveShadow={false}
      />
    </group>
  );
};
