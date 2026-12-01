"use client";

import React, { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { useGameStore } from "../../store/game-store";
import { cardReleaseHints, sampleCardThrow } from "./card-kinematics";
import { getTrucoRank, PlayerPublicDto, TrickCard, TrickResult } from "@liars-truco/shared";
import { Card3D } from "./Card3D";
import { localCardThrowState } from "./LocalPlayerHand";
import { playedCardRestX } from "./played-card-layout";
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
  releaseKey?: string;
  trickCard: TrickCard;
  originPos: [number, number, number];
  targetPos: [number, number, number];
  targetRotZ: number;
  isWinnerHighlight: boolean;
  isTieHighlight: boolean;
}

const AnimatedTrickCard: React.FC<AnimatedTrickCardProps> = ({
  trickCard,
  releaseKey,
  originPos,
  targetPos,
  targetRotZ,
  isWinnerHighlight,
  isTieHighlight
}) => {
  const groupRef = useRef<THREE.Group>(null);
  const reduceEffects = useGameStore(state => state.accessibilitySettings.reduceEffects);
  const release = useMemo(() => releaseKey ? cardReleaseHints.get(releaseKey + trickCard.card.id, performance.now()) : null, [releaseKey, trickCard.card.id]);
  const launch = useMemo<readonly number[]>(() => release ? [release.x, release.y, release.z] : originPos, [release, originPos]);
  const age = useRef(0);
  const sample = useRef({ x: 0, y: 0, z: 0, spin: 0, slap: 0, dust: 0 });
  const dustRef = useRef<THREE.Points>(null);
  const dustMaterialRef = useRef<THREE.PointsMaterial>(null);
  const dustPositions = useMemo(() => new Float32Array(8 * 3), []);
  const strong = getTrucoRank(trickCard.card) >= 11 || release?.slap === true;
  const spin = release?.spin || (trickCard.card.value % 2 ? -0.55 : 0.55);

  useFrame((_, delta) => {
    if (!groupRef.current) return;
    if (
      releaseKey &&
      localCardThrowState.active &&
      localCardThrowState.cardId === trickCard.card.id &&
      performance.now() < localCardThrowState.releaseAt
    ) {
      groupRef.current.visible = false;
      return;
    }
    groupRef.current.visible = true;
    age.current += Math.max(0, delta);
    sampleCardThrow(sample.current, age.current, launch, targetPos, spin, strong, reduceEffects);
    const pose = sample.current;
    groupRef.current.position.set(pose.x, pose.y, pose.z);
    groupRef.current.rotation.set(pose.slap, targetRotZ + pose.spin, 0);
    if (dustRef.current && dustMaterialRef.current) {
      dustRef.current.visible = pose.dust > 0;
      if (pose.dust > 0) {
        const progress = 1 - pose.dust;
        for (let index = 0; index < 8; index++) {
          const angle = index * Math.PI / 4;
          dustPositions[index * 3] = Math.cos(angle) * (0.025 + progress * 0.10);
          dustPositions[index * 3 + 1] = 0.004 + Math.sin(progress * Math.PI) * 0.022;
          dustPositions[index * 3 + 2] = Math.sin(angle) * (0.025 + progress * 0.10);
        }
        dustRef.current.geometry.attributes.position.needsUpdate = true;
        dustMaterialRef.current.opacity = pose.dust * 0.32;
      }
    }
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

      {strong && !reduceEffects && <points ref={dustRef} position={targetPos} visible={false} frustumCulled={false}>
        <bufferGeometry><bufferAttribute attach="attributes-position" args={[dustPositions, 3]} /></bufferGeometry>
        <pointsMaterial ref={dustMaterialRef} color="#cbb795" size={0.006} transparent opacity={0} depthWrite={false} />
      </points>}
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
  const { size } = useThree();
  const aspect = size.height > 0 ? size.width / size.height : 16 / 9;
  const roomId = useGameStore(state => state.roomId);
  const roundNumber = useGameStore(state => state.gameState?.roundNumber ?? 0);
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
          playedCardRestX(sectorKey, sector.pos[0], aspect) + slotIndex * dx,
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
  }, [tricks, currentTrickCards, getSectorForPlayer, aspect]);

  return (
    <group name="PlayedCardsRoot">
      {renderedCards.map((item) => (
        <AnimatedTrickCard
          key={`${roundNumber}:${item.key}`}
          releaseKey={item.trickCard.playerId === localPlayerId ? `${roomId}:${roundNumber}:` : undefined}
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
