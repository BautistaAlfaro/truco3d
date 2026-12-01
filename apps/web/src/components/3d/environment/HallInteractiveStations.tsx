"use client";

import React, { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { HALL_FLOOR_Y, HALL_STATIONS } from "../../../lib/hall-layout";
import { useGameStore } from "../../../store/game-store";

export const HallInteractiveStations: React.FC = () => {
  const freeRoamMode = useGameStore((s) => s.freeRoamMode);
  const gameState = useGameStore((s) => s.gameState);
  const spectatorSession = useGameStore((s) => s.spectatorSession);
  const activeStation = useGameStore((s) => s.activeStation);
  const freeRoamTarget = useGameStore((s) => s.freeRoamTarget);
  const setActiveStation = useGameStore((s) => s.setActiveStation);
  const targetRingRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    const ring = targetRingRef.current;
    if (!ring || !freeRoamTarget) return;
    const pulse = 1 + Math.sin(state.clock.elapsedTime * 5.2) * 0.12;
    ring.scale.set(pulse, pulse, 1);
  });

  if (!freeRoamMode || gameState || spectatorSession) {
    return null;
  }

  return (
    <group name="HallInteractiveStations">
      {HALL_STATIONS.map((station) => {
        const isSelected = activeStation === station.id;
        return (
          <mesh
            key={station.id}
            position={[station.x, HALL_FLOOR_Y + 0.025, station.z]}
            rotation={[-Math.PI / 2, 0, 0]}
            onClick={(e) => {
              if (e.delta > 5) return;
              e.stopPropagation();
              setActiveStation(station.id);
            }}
            castShadow={false}
            receiveShadow={false}
          >
            <ringGeometry args={[0.32, 0.44, 24]} />
            <meshBasicMaterial
              color={isSelected ? "#fde68a" : "#d99b3d"}
              transparent
              opacity={isSelected ? 0.85 : 0.48}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
        );
      })}

      {freeRoamTarget && (
        <mesh
          ref={targetRingRef}
          position={[freeRoamTarget.x, HALL_FLOOR_Y + 0.03, freeRoamTarget.z]}
          rotation={[-Math.PI / 2, 0, 0]}
          castShadow={false}
          receiveShadow={false}
        >
          <ringGeometry args={[0.24, 0.34, 24]} />
          <meshBasicMaterial
            color="#f59e0b"
            transparent
            opacity={0.78}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      )}
    </group>
  );
};
