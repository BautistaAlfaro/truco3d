"use client";

import React, { useEffect, useRef } from "react";
import { ThreeEvent, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import {
  findNearestInteractable,
  HALL_BAR_STOOLS,
  HALL_FLOOR_Y,
  PLAYER_BAR_EYE_HEIGHT,
  PLAYER_EYE_HEIGHT,
  resolveFreeRoamCollision
} from "../../lib/hall-layout";
import { useGameStore } from "../../store/game-store";

const SPAWN_X = 0.0;
const SPAWN_Z = 4.25;
const SPAWN_YAW = 0.0;
const SPAWN_PITCH = -0.04;
const WALK_SPEED = 4.2;
const SPRINT_SPEED = 6.2;

const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _euler = new THREE.Euler(0, 0, 0, "YXZ");

function normalizeAngleDiff(target: number, current: number): number {
  let diff = target - current;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

export const FreeRoamController: React.FC = () => {
  const { camera, gl } = useThree();
  const freeRoamMode = useGameStore((s) => s.freeRoamMode);
  const gameState = useGameStore((s) => s.gameState);
  const spectatorSession = useGameStore((s) => s.spectatorSession);
  const activeBarSeat = useGameStore((s) => s.activeBarSeat);
  const freeRoamTarget = useGameStore((s) => s.freeRoamTarget);

  const isActive = freeRoamMode && !gameState && !spectatorSession;

  const posRef = useRef({ x: SPAWN_X, z: SPAWN_Z });
  const lookRef = useRef({ yaw: SPAWN_YAW, pitch: SPAWN_PITCH });
  const keysRef = useRef({
    w: false,
    s: false,
    a: false,
    d: false,
    shift: false
  });
  const dragRef = useRef({ active: false, lastX: 0, lastY: 0 });
  const wasActiveRef = useRef(false);

  // Reset spawn pose cleanly each time player enters Free-Roam
  useEffect(() => {
    if (isActive && !wasActiveRef.current) {
      posRef.current = { x: SPAWN_X, z: SPAWN_Z };
      lookRef.current = { yaw: SPAWN_YAW, pitch: SPAWN_PITCH };
      camera.position.set(SPAWN_X, HALL_FLOOR_Y + PLAYER_EYE_HEIGHT, SPAWN_Z);
      _euler.set(SPAWN_PITCH, SPAWN_YAW, 0, "YXZ");
      camera.quaternion.setFromEuler(_euler);
      const perspective = camera as THREE.PerspectiveCamera;
      if (perspective.fov !== 60) {
        perspective.fov = 60;
        perspective.updateProjectionMatrix();
      }
    }
    wasActiveRef.current = isActive;
  }, [isActive, camera]);

  // Move to stool if seated
  useEffect(() => {
    if (!isActive || activeBarSeat === null) return;
    const stool = HALL_BAR_STOOLS[activeBarSeat];
    if (!stool) return;
    posRef.current = { x: stool.x, z: stool.z + 0.32 };
    lookRef.current = { yaw: 0, pitch: -0.02 };
  }, [isActive, activeBarSeat]);

  // Keyboard movement + [E] interact + [Escape] stand/close
  useEffect(() => {
    if (!isActive) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (
        document.activeElement?.tagName === "INPUT" ||
        document.activeElement?.tagName === "TEXTAREA"
      ) {
        return;
      }

      switch (e.code) {
        case "KeyW":
        case "ArrowUp":
          keysRef.current.w = true;
          break;
        case "KeyS":
        case "ArrowDown":
          keysRef.current.s = true;
          break;
        case "KeyA":
        case "ArrowLeft":
          keysRef.current.a = true;
          break;
        case "KeyD":
        case "ArrowRight":
          keysRef.current.d = true;
          break;
        case "ShiftLeft":
        case "ShiftRight":
          keysRef.current.shift = true;
          break;
        case "KeyE": {
          const store = useGameStore.getState();
          const prompt = store.nearestHallPrompt;
          if (!prompt) return;
          e.preventDefault();
          if (prompt.kind === "BAR_STOOL" && prompt.seatIndex !== undefined) {
            store.setActiveBarSeat(prompt.seatIndex);
          } else if (prompt.kind === "STATION" && prompt.stationId) {
            store.setActiveStation(prompt.stationId);
          } else if (prompt.kind === "TABLE" && prompt.tableRoomId) {
            store.setInspectedTableRoomId(prompt.tableRoomId);
          }
          break;
        }
        case "Escape": {
          const store = useGameStore.getState();
          if (store.activeStation) store.setActiveStation(null);
          else if (store.inspectedTableRoomId) store.setInspectedTableRoomId(null);
          else if (store.activeBarSeat !== null) store.setActiveBarSeat(null);
          break;
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      switch (e.code) {
        case "KeyW":
        case "ArrowUp":
          keysRef.current.w = false;
          break;
        case "KeyS":
        case "ArrowDown":
          keysRef.current.s = false;
          break;
        case "KeyA":
        case "ArrowLeft":
          keysRef.current.a = false;
          break;
        case "KeyD":
        case "ArrowRight":
          keysRef.current.d = false;
          break;
        case "ShiftLeft":
        case "ShiftRight":
          keysRef.current.shift = false;
          break;
      }
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      keysRef.current = { w: false, s: false, a: false, d: false, shift: false };
    };
  }, [isActive]);

  // Pointer drag look on canvas
  useEffect(() => {
    if (!isActive) return;
    const dom = gl.domElement;

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0 && e.button !== 2) return;
      dragRef.current = { active: true, lastX: e.clientX, lastY: e.clientY };
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!dragRef.current.active) return;
      const dx = e.clientX - dragRef.current.lastX;
      const dy = e.clientY - dragRef.current.lastY;
      dragRef.current.lastX = e.clientX;
      dragRef.current.lastY = e.clientY;
      lookRef.current.yaw -= dx * 0.0042;
      lookRef.current.pitch = Math.max(
        -0.55,
        Math.min(0.55, lookRef.current.pitch - dy * 0.0036)
      );
    };

    const onPointerUp = () => {
      dragRef.current.active = false;
    };

    dom.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    return () => {
      dom.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      dragRef.current.active = false;
    };
  }, [isActive, gl]);

  useFrame((_, delta) => {
    if (!isActive) return;

    const dt = Math.min(delta, 0.05);
    const store = useGameStore.getState();

    // Ensure FOV stays wide for walking the 32m nave
    const perspective = camera as THREE.PerspectiveCamera;
    if (perspective.fov !== 60) {
      perspective.fov = 60;
      perspective.updateProjectionMatrix();
    }

    const keys = keysRef.current;
    const inputF = (keys.w ? 1 : 0) - (keys.s ? 1 : 0);
    const inputS = (keys.d ? 1 : 0) - (keys.a ? 1 : 0);

    if (inputF !== 0 || inputS !== 0) {
      if (store.activeBarSeat !== null) store.setActiveBarSeat(null);
      if (store.freeRoamTarget !== null) store.setFreeRoamTarget(null);

      _forward.set(-Math.sin(lookRef.current.yaw), 0, -Math.cos(lookRef.current.yaw));
      _right.set(Math.cos(lookRef.current.yaw), 0, -Math.sin(lookRef.current.yaw));

      const moveLen = Math.hypot(inputF, inputS);
      const speed = keys.shift ? SPRINT_SPEED : WALK_SPEED;
      const vx = ((_forward.x * inputF + _right.x * inputS) / moveLen) * speed * dt;
      const vz = ((_forward.z * inputF + _right.z * inputS) / moveLen) * speed * dt;

      const resolved = resolveFreeRoamCollision(
        posRef.current.x + vx,
        posRef.current.z + vz
      );
      posRef.current.x = resolved.x;
      posRef.current.z = resolved.z;
    } else if (freeRoamTarget) {
      const dx = freeRoamTarget.x - posRef.current.x;
      const dz = freeRoamTarget.z - posRef.current.z;
      const dist = Math.hypot(dx, dz);

      if (freeRoamTarget.yaw !== undefined && !dragRef.current.active) {
        lookRef.current.yaw += normalizeAngleDiff(freeRoamTarget.yaw, lookRef.current.yaw) * Math.min(1, dt * 8);
      }

      if (dist <= 0.16) {
        const arrived = resolveFreeRoamCollision(freeRoamTarget.x, freeRoamTarget.z);
        posRef.current.x = arrived.x;
        posRef.current.z = arrived.z;
        if (freeRoamTarget.yaw !== undefined) {
          lookRef.current.yaw = freeRoamTarget.yaw;
        }
        const targetBarSeat = freeRoamTarget.barSeatIndex;
        const targetStation = freeRoamTarget.stationId;
        const targetTable = freeRoamTarget.tableRoomId;
        store.setFreeRoamTarget(null);
        if (targetBarSeat !== undefined) store.setActiveBarSeat(targetBarSeat);
        else if (targetStation) store.setActiveStation(targetStation);
        else if (targetTable) store.setInspectedTableRoomId(targetTable);
      } else {
        // Long quick-jumps glide swiftly; click-to-walk walks naturally
        const moveSpeed = dist > 6.5 ? 16.0 : 5.6;
        const step = Math.min(dist, moveSpeed * dt);
        const resolved = resolveFreeRoamCollision(
          posRef.current.x + (dx / dist) * step,
          posRef.current.z + (dz / dist) * step
        );
        posRef.current.x = resolved.x;
        posRef.current.z = resolved.z;
      }
    }

    // Apply camera pose (barstool seated or standing walk)
    if (store.activeBarSeat !== null) {
      const stool = HALL_BAR_STOOLS[store.activeBarSeat];
      if (stool) {
        camera.position.set(stool.x, HALL_FLOOR_Y + PLAYER_BAR_EYE_HEIGHT, stool.z);
      }
    } else {
      camera.position.set(
        posRef.current.x,
        HALL_FLOOR_Y + PLAYER_EYE_HEIGHT,
        posRef.current.z
      );
    }
    _euler.set(lookRef.current.pitch, lookRef.current.yaw, 0, "YXZ");
    camera.quaternion.setFromEuler(_euler);

    // Sync nearest interactable prompt only on key change
    const tables = store.hallSnapshot?.tables ?? [];
    const nearest = findNearestInteractable(posRef.current.x, posRef.current.z, tables);
    if (!nearest) {
      store.setNearestHallPrompt(null);
    } else if (nearest.kind === "BAR_STOOL") {
      store.setNearestHallPrompt({
        key: `stool:${nearest.seatIndex}`,
        kind: "BAR_STOOL",
        label: nearest.label,
        seatIndex: nearest.seatIndex
      });
    } else if (nearest.kind === "STATION") {
      store.setNearestHallPrompt({
        key: `station:${nearest.station.id}`,
        kind: "STATION",
        label: nearest.label,
        stationId: nearest.station.id
      });
    } else {
      store.setNearestHallPrompt({
        key: `table:${nearest.table.roomId}`,
        kind: "TABLE",
        label: nearest.label,
        tableRoomId: nearest.table.roomId
      });
    }
  });

  if (!isActive) {
    return null;
  }

  const handleFloorClick = (e: ThreeEvent<MouseEvent>) => {
    if (e.delta > 5) return;
    e.stopPropagation();
    const resolved = resolveFreeRoamCollision(e.point.x, e.point.z);
    useGameStore.getState().setActiveBarSeat(null);
    useGameStore.getState().setFreeRoamTarget({ x: resolved.x, z: resolved.z });
  };

  return (
    <mesh
      name="FreeRoamWalkPlane"
      position={[0, HALL_FLOOR_Y + 0.015, 0]}
      rotation={[-Math.PI / 2, 0, 0]}
      onClick={handleFloorClick}
      castShadow={false}
      receiveShadow={false}
    >
      <planeGeometry args={[32, 12.4]} />
      <meshBasicMaterial transparent opacity={0} depthWrite={false} />
    </mesh>
  );
};
