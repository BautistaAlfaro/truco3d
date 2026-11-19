"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useGameStore } from "../../store/game-store";
import { getCardBackTexture } from "./CardTexture";

const DECK_SLIDE_LAMBDA = 5.5;
const DECK_SNAP_EPSILON_SQ = 1e-7;
const _scratchEuler = new THREE.Euler();

export const TableDeck3D: React.FC = () => {
  const gameState = useGameStore((s) => s.gameState);
  const playerId = useGameStore((s) => s.playerId);

  const groupRef = useRef<THREE.Group>(null);
  const hasInitializedRef = useRef(false);
  const [targetPos] = useState(() => new THREE.Vector3(0.36, 0.012, 0.46));
  const [targetQuat] = useState(() =>
    new THREE.Quaternion().setFromEuler(_scratchEuler.set(-Math.PI / 2, 0, 0.25))
  );

  const backTexture = useMemo(() => getCardBackTexture(), []);

  const players = gameState?.players || [];
  const localPlayer = players.find((p) => p.id === playerId);
  const localSeat = localPlayer?.seat ?? 0;
  const localTeamId = localPlayer?.teamId ?? "team_a";
  const is2v2 = players.length > 2;

  const dealerPlayerId = gameState?.dealerPlayerId;
  const dealerPlayer = players.find((p) => p.id === dealerPlayerId);

  // Compute position to the right of the dealer on the 1.4m table felt
  useEffect(() => {
    if (dealerPlayer) {
      if (!is2v2) {
        // 1v1: South (local) vs North (opponent)
        const isLocalDealer = dealerPlayer.id === playerId;
        if (isLocalDealer) {
          // South's right is East (+X)
          targetPos.set(0.36, 0.012, 0.46);
          _scratchEuler.set(-Math.PI / 2, 0, 0.25);
        } else {
          // North's right is West (-X)
          targetPos.set(-0.36, 0.012, -0.46);
          _scratchEuler.set(-Math.PI / 2, 0, Math.PI + 0.25);
        }
      } else {
        // 2v2: Check relative seat of dealer
        const isLocalDealer = dealerPlayer.id === playerId;
        const isTeammateDealer = dealerPlayer.teamId === localTeamId && !isLocalDealer;

        if (isLocalDealer) {
          // South dealer: deck on his right (East +X)
          targetPos.set(0.36, 0.012, 0.46);
          _scratchEuler.set(-Math.PI / 2, 0, 0.25);
        } else if (isTeammateDealer) {
          // North dealer (Partner in front): deck on his right (West -X)
          targetPos.set(-0.36, 0.012, -0.46);
          _scratchEuler.set(-Math.PI / 2, 0, Math.PI + 0.25);
        } else {
          // Opponent dealer: relSeat 1 is East (right), relSeat 3 is West (left)
          const relSeat = (dealerPlayer.seat - localSeat + 4) % 4;
          if (relSeat === 1) {
            // East opponent dealer: facing West (-X), his right is North (-Z)
            targetPos.set(0.46, 0.012, -0.36);
            _scratchEuler.set(-Math.PI / 2, 0, -Math.PI / 2 + 0.25);
          } else {
            // West opponent dealer: facing East (+X), his right is South (+Z)
            targetPos.set(-0.46, 0.012, 0.36);
            _scratchEuler.set(-Math.PI / 2, 0, Math.PI / 2 + 0.25);
          }
        }
      }
      targetQuat.setFromEuler(_scratchEuler);
    }

    if (!hasInitializedRef.current && groupRef.current) {
      groupRef.current.position.copy(targetPos);
      groupRef.current.quaternion.copy(targetQuat);
      hasInitializedRef.current = true;
    }
  }, [dealerPlayer, is2v2, playerId, localSeat, localTeamId, targetPos, targetQuat]);

  // Frame-rate-independent smooth slide & shortest-arc turn across rounds (zero allocations)
  useFrame((_, delta) => {
    const group = groupRef.current;
    if (!group) return;

    const dt = Math.min(delta, 0.05);
    const alpha = 1 - Math.exp(-DECK_SLIDE_LAMBDA * dt);

    if (group.position.distanceToSquared(targetPos) > DECK_SNAP_EPSILON_SQ) {
      group.position.lerp(targetPos, alpha);
    } else {
      group.position.copy(targetPos);
    }

    if (1 - Math.abs(group.quaternion.dot(targetQuat)) > DECK_SNAP_EPSILON_SQ) {
      group.quaternion.slerp(targetQuat, alpha);
    } else {
      group.quaternion.copy(targetQuat);
    }
  });

  return (
    <group ref={groupRef}>
      {/* 3D Stack of Cards (Deck Body: 8.8cm x 13.8cm x 2.2cm) */}
      <mesh castShadow receiveShadow position={[0, 0, -0.011]}>
        <boxGeometry args={[0.088, 0.138, 0.022]} />
        <meshStandardMaterial color="#f1f5f9" roughness={0.7} />
      </mesh>

      {/* Layer lines simulating card paper edges */}
      <mesh position={[0, 0, -0.011]}>
        <boxGeometry args={[0.089, 0.139, 0.021]} />
        <meshBasicMaterial color="#e2e8f0" wireframe />
      </mesh>

      {/* Top Card Back Texture */}
      <mesh position={[0, 0, 0.001]} receiveShadow>
        <planeGeometry args={[0.088, 0.138]} />
        <meshStandardMaterial map={backTexture} roughness={0.4} />
      </mesh>

      {/* Dealer Marker Band / Foil Tag */}
      <mesh position={[0, -0.05, 0.0015]}>
        <planeGeometry args={[0.08, 0.02]} />
        <meshStandardMaterial color="#b45309" metalness={0.7} roughness={0.3} />
      </mesh>
    </group>
  );
};
