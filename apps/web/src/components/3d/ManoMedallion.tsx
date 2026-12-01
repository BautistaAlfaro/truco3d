"use client";

import React, { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useGameStore } from "../../store/game-store";

export type ManoSector = 0 | 1 | 2 | 3;

export function resolveManoSector(
  manoPlayerId: string | null | undefined,
  localPlayerId: string | null | undefined,
  players: readonly { id: string; seat: number }[],
  mode: "1V1" | "2V2" | undefined
): ManoSector {
  if (!manoPlayerId || players.length === 0) return 0;
  const manoPlayer = players.find((p) => p.id === manoPlayerId);
  if (!manoPlayer) return 0;

  const localPlayer = localPlayerId ? players.find((p) => p.id === localPlayerId) : null;
  const localSeat = localPlayer ? localPlayer.seat : 0;

  if (mode === "1V1" || players.length <= 2) {
    return manoPlayer.seat === localSeat ? 0 : 2;
  }

  const diff = (manoPlayer.seat - localSeat + 4) % 4;
  return diff as ManoSector;
}

// Clear of PlayZone (R<=0.322), TableScoreNotebook ([0.31, 0.24]), and rim props
const SECTOR_COORDS: Record<ManoSector, readonly [number, number]> = {
  0: [-0.24, 0.42], // South-left (in front of local player, clear of notebook on right)
  1: [-0.44, 0.04], // West (left opponent)
  2: [0.06, -0.43], // North (partner / rival)
  3: [0.43, -0.04] // East (right opponent)
};

export const ManoMedallion: React.FC = () => {
  const gameState = useGameStore((s) => s.gameState);
  const playerId = useGameStore((s) => s.playerId);
  const reduceEffects = useGameStore((s) => s.accessibilitySettings.reduceEffects);

  const meshRef = useRef<THREE.Group>(null);
  const posRef = useRef({ x: SECTOR_COORDS[0][0], z: SECTOR_COORDS[0][1] });

  const sector = useMemo(
    () =>
      resolveManoSector(
        gameState?.manoPlayerId,
        playerId,
        gameState?.players ?? [],
        gameState?.config?.mode
      ),
    [gameState?.manoPlayerId, playerId, gameState?.players, gameState?.config?.mode]
  );

  useFrame((_, delta) => {
    const grp = meshRef.current;
    if (!grp) return;
    const [tx, tz] = SECTOR_COORDS[sector];
    if (reduceEffects) {
      posRef.current.x = tx;
      posRef.current.z = tz;
    } else {
      const k = 1 - Math.exp(-8.5 * Math.min(delta, 0.05));
      posRef.current.x += (tx - posRef.current.x) * k;
      posRef.current.z += (tz - posRef.current.z) * k;
    }
    grp.position.set(posRef.current.x, 0.0085, posRef.current.z);
  });

  if (!gameState) return null;

  return (
    <group
      ref={meshRef}
      name="ManoMedallion"
      position={[SECTOR_COORDS[0][0], 0.0085, SECTOR_COORDS[0][1]]}
    >
      {/* Bronze engraved Mano coin */}
      <mesh castShadow={false} receiveShadow>
        <cylinderGeometry args={[0.036, 0.038, 0.007, 24]} />
        <meshStandardMaterial
          color="#b88435"
          emissive="#4a2c08"
          emissiveIntensity={0.22}
          roughness={0.28}
          metalness={0.88}
        />
      </mesh>
      {/* Raised inner seal rim */}
      <mesh position={[0, 0.004, 0]} rotation={[-Math.PI / 2, 0, 0]} castShadow={false} receiveShadow={false}>
        <ringGeometry args={[0.022, 0.030, 24]} />
        <meshStandardMaterial
          color="#e4be73"
          roughness={0.22}
          metalness={0.92}
        />
      </mesh>
    </group>
  );
};
