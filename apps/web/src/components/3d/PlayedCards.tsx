"use client";

import React, { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { PlayerPublicDto, TrickCard, TrickResult } from "@liars-truco/shared";
import { Card3D } from "./Card3D";
import { PLAY_SECTOR_TRANSFORMS } from "./PlayZone";

interface PlayedCardsProps {
  tricks: readonly TrickResult[];
  currentTrickCards: readonly TrickCard[];
  trickNumber: 1 | 2 | 3;
  localPlayerId: string;
  players: readonly PlayerPublicDto[];
}

// Sector 0 = South (Local), Sector 1 = East (Right), Sector 2 = North (Front), Sector 3 = West (Left)
const SEAT_ORIGINS: Record<0 | 1 | 2 | 3, [number, number, number]> = {
  0: [0, 0.16, 0.56],     // South (Local Hand)
  1: [0.72, 0.13, 0],     // East (Right)
  2: [0, 0.13, -0.72],    // North (Front)
  3: [-0.72, 0.13, 0]     // West (Left)
};

// Crossed stack offsets per card slot (1st base, 2nd crossed slightly above, 3rd crossed above 2nd)
const STACK_ROT_OFFSETS: readonly number[] = [0, 0.30, -0.24];
const STACK_DIR_BY_SECTOR: Record<0 | 1 | 2 | 3, [number, number]> = {
  0: [0.022, -0.024],   // South: fan slightly right and toward center so all 3 are visible from POV
  1: [-0.024, -0.020],  // East: fan slightly inward and up
  2: [-0.022, 0.024],   // North: fan slightly left and toward center
  3: [0.024, 0.020]     // West: fan slightly inward and down
};

interface AnimatedTrickCardProps {
  trickCard: TrickCard;
  originPos: [number, number, number];
  targetPos: [number, number, number];
  targetRotZ: number;
  isWinnerHighlight: boolean;
  isTieHighlight: boolean;
}

const AnimatedTrickCard: React.FC<AnimatedTrickCardProps> = ({
  trickCard,
  originPos,
  targetPos,
  targetRotZ,
  isWinnerHighlight,
  isTieHighlight
}) => {
  const groupRef = useRef<THREE.Group>(null);
  const currentPos = useRef(new THREE.Vector3(...originPos));
  const targetVec = useRef(new THREE.Vector3(...targetPos));
  const initializedRef = useRef(false);

  useEffect(() => {
    targetVec.current.set(targetPos[0], targetPos[1], targetPos[2]);
  }, [targetPos]);

  useFrame((_, delta) => {
    if (!groupRef.current) return;
    if (!initializedRef.current) {
      currentPos.current.set(originPos[0], originPos[1], originPos[2]);
      groupRef.current.position.copy(currentPos.current);
      initializedRef.current = true;
    }

    const alpha = Math.min(1, delta * 6.5);
    currentPos.current.lerp(targetVec.current, alpha);

    // Subtle arc lift while card is mid-flight toward target
    const dist = currentPos.current.distanceTo(targetVec.current);
    const arcLift = Math.min(0.065, dist * 0.16);

    groupRef.current.position.set(
      currentPos.current.x,
      currentPos.current.y + arcLift,
      currentPos.current.z
    );
    groupRef.current.rotation.y = THREE.MathUtils.lerp(
      groupRef.current.rotation.y,
      targetRotZ,
      alpha
    );
  });

  return (
    <group>
      {(isWinnerHighlight || isTieHighlight) && (
        <mesh
          position={[targetPos[0], 0.0018, targetPos[2]]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <ringGeometry args={[0.056, 0.068, 32]} />
          <meshBasicMaterial
            color={isTieHighlight ? "#fbbf24" : "#10b981"}
            transparent
            opacity={0.72}
            depthWrite={false}
          />
        </mesh>
      )}

      <group ref={groupRef} position={originPos}>
        <Card3D
          card={trickCard.card}
          position={[0, 0, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          isPlayable={false}
          disableMountDrop={true}
        />
      </group>
    </group>
  );
};

export const PlayedCards: React.FC<PlayedCardsProps> = ({
  tricks,
  currentTrickCards,
  localPlayerId,
  players
}) => {
  const localPlayer = players.find((p) => p.id === localPlayerId);
  const localSeat = localPlayer?.seat ?? 0;
  const is2v2 = players.length > 2;

  const getSectorForPlayer = useMemo(() => {
    return (pid: string, fallbackIdx: number): 0 | 1 | 2 | 3 => {
      if (!is2v2) {
        return pid === localPlayerId ? 0 : 2;
      }
      const p = players.find((pl) => pl.id === pid);
      const seat = p ? p.seat : fallbackIdx;
      return (((seat - localSeat + 4) % 4) as 0 | 1 | 2 | 3);
    };
  }, [is2v2, localPlayerId, localSeat, players]);

  // Keep every played card in its own throwing sector, crossed-stacked so all 3 remain visible
  const renderedCards = useMemo(() => {
    const items: Array<{
      key: string;
      trickCard: TrickCard;
      originPos: [number, number, number];
      targetPos: [number, number, number];
      targetRotZ: number;
      isWinnerHighlight: boolean;
      isTieHighlight: boolean;
    }> = [];

    const playerCardCounts = new Map<string, number>();

    const pushCard = (
      tc: TrickCard,
      fallbackIdx: number,
      isWinnerHighlight: boolean,
      isTieHighlight: boolean
    ) => {
      const slotIndex = playerCardCounts.get(tc.playerId) ?? 0;
      playerCardCounts.set(tc.playerId, slotIndex + 1);

      const sectorKey = getSectorForPlayer(tc.playerId, fallbackIdx);
      const sector = PLAY_SECTOR_TRANSFORMS[sectorKey];
      const origin = SEAT_ORIGINS[sectorKey];
      const [dx, dz] = STACK_DIR_BY_SECTOR[sectorKey];
      const rotOffset = STACK_ROT_OFFSETS[slotIndex % STACK_ROT_OFFSETS.length] ?? 0;

      items.push({
        key: tc.card.id,
        trickCard: tc,
        originPos: origin,
        targetPos: [
          sector.pos[0] + slotIndex * dx,
          0.003 + slotIndex * 0.0045,
          sector.pos[2] + slotIndex * dz
        ],
        targetRotZ: sector.rotZ + rotOffset,
        isWinnerHighlight,
        isTieHighlight
      });
    };

    tricks.forEach((completed) => {
      const isTie = completed.winnerTeamId === "TIE";
      completed.cards.forEach((tc, idx) => {
        const isWinningCard = !isTie && completed.winnerPlayerId === tc.playerId;
        pushCard(tc, idx, isWinningCard, isTie);
      });
    });

    currentTrickCards.forEach((tc, idx) => {
      pushCard(tc, idx, false, false);
    });

    return items;
  }, [tricks, currentTrickCards, getSectorForPlayer]);

  return (
    <group name="PlayedCardsRoot">
      {renderedCards.map((item) => (
        <AnimatedTrickCard
          key={item.key}
          trickCard={item.trickCard}
          originPos={item.originPos}
          targetPos={item.targetPos}
          targetRotZ={item.targetRotZ}
          isWinnerHighlight={item.isWinnerHighlight}
          isTieHighlight={item.isTieHighlight}
        />
      ))}
    </group>
  );
};
