"use client";

import React, { useRef, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";
import * as THREE from "three";
import { useGameStore } from "../../store/game-store";

export const TableDeck3D: React.FC = () => {
  const gameState = useGameStore((s) => s.gameState);
  const playerId = useGameStore((s) => s.playerId);

  const groupRef = useRef<THREE.Group>(null);
  const targetPosRef = useRef<THREE.Vector3>(new THREE.Vector3(1.3, -0.34, 1.45));
  const targetRotRef = useRef<THREE.Euler>(new THREE.Euler(0, 0.2, 0));

  const backTexture = useTexture("/cards/back.png");

  const players = gameState?.players || [];
  const localPlayer = players.find((p) => p.id === playerId);
  const localSeat = localPlayer?.seat ?? 0;
  const localTeamId = localPlayer?.teamId ?? "team_a";
  const is2v2 = players.length > 2;

  const dealerPlayerId = gameState?.dealerPlayerId;
  const dealerPlayer = players.find((p) => p.id === dealerPlayerId);

  // Compute position to the right of the dealer
  useMemo(() => {
    if (!dealerPlayer) return;

    if (!is2v2) {
      // 1v1: South (local) vs North (opponent)
      const isLocalDealer = dealerPlayer.id === playerId;
      if (isLocalDealer) {
        // South's right is East (+X)
        targetPosRef.current.set(1.25, -0.33, 1.4);
        targetRotRef.current.set(-Math.PI / 2, 0, 0.25);
      } else {
        // North's right is West (-X)
        targetPosRef.current.set(-1.25, -0.33, -1.4);
        targetRotRef.current.set(-Math.PI / 2, 0, Math.PI + 0.25);
      }
    } else {
      // 2v2: Check relative seat of dealer
      const isLocalDealer = dealerPlayer.id === playerId;
      const isTeammateDealer = dealerPlayer.teamId === localTeamId && !isLocalDealer;

      if (isLocalDealer) {
        // South dealer: deck on his right (East +X)
        targetPosRef.current.set(1.25, -0.33, 1.4);
        targetRotRef.current.set(-Math.PI / 2, 0, 0.25);
      } else if (isTeammateDealer) {
        // North dealer (Partner in front): deck on his right (West -X)
        targetPosRef.current.set(-1.25, -0.33, -1.4);
        targetRotRef.current.set(-Math.PI / 2, 0, Math.PI + 0.25);
      } else {
        // Opponent dealer: West or East
        const relSeat = (dealerPlayer.seat - localSeat + 4) % 4;
        if (relSeat === 1) {
          // West opponent dealer: facing East (+X), his right is South (+Z)
          targetPosRef.current.set(-1.4, -0.33, 1.25);
          targetRotRef.current.set(-Math.PI / 2, 0, Math.PI / 2 + 0.25);
        } else {
          // East opponent dealer: facing West (-X), his right is North (-Z)
          targetPosRef.current.set(1.4, -0.33, -1.25);
          targetRotRef.current.set(-Math.PI / 2, 0, -Math.PI / 2 + 0.25);
        }
      }
    }
  }, [dealerPlayer, is2v2, playerId, localSeat, localTeamId]);

  // Smooth slide animation across rounds
  useFrame(() => {
    if (groupRef.current) {
      groupRef.current.position.lerp(targetPosRef.current, 0.08);
      groupRef.current.rotation.x = THREE.MathUtils.lerp(groupRef.current.rotation.x, targetRotRef.current.x, 0.08);
      groupRef.current.rotation.y = THREE.MathUtils.lerp(groupRef.current.rotation.y, targetRotRef.current.y, 0.08);
      groupRef.current.rotation.z = THREE.MathUtils.lerp(groupRef.current.rotation.z, targetRotRef.current.z, 0.08);
    }
  });

  return (
    <group ref={groupRef} position={[targetPosRef.current.x, targetPosRef.current.y, targetPosRef.current.z]}>
      {/* 3D Stack of Cards (Deck Body) */}
      <mesh castShadow receiveShadow position={[0, 0, -0.045]}>
        <boxGeometry args={[0.62, 0.98, 0.09]} />
        <meshStandardMaterial color="#f1f5f9" roughness={0.7} />
      </mesh>

      {/* Layer lines simulating card paper edges */}
      <mesh position={[0, 0, -0.045]}>
        <boxGeometry args={[0.625, 0.985, 0.085]} />
        <meshBasicMaterial color="#e2e8f0" wireframe />
      </mesh>

      {/* Top Card Back Texture */}
      <mesh position={[0, 0, 0.002]} receiveShadow>
        <planeGeometry args={[0.6, 0.96]} />
        <meshStandardMaterial map={backTexture} roughness={0.4} />
      </mesh>

      {/* Dealer Marker Band / Foil Tag */}
      <mesh position={[0, -0.38, 0.004]}>
        <planeGeometry args={[0.55, 0.12]} />
        <meshStandardMaterial color="#b45309" metalness={0.7} roughness={0.3} />
      </mesh>
    </group>
  );
};
