"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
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

const SEAT_ORIGINS: Record<0 | 1 | 2 | 3, [number, number, number]> = {
  0: [0, 0.16, 0.56],     // South (Local Hand)
  1: [-0.72, 0.13, 0],    // West
  2: [0, 0.13, -0.72],    // North
  3: [0.72, 0.13, 0]      // East
};

const BAZA_PILE_SLOTS: Record<1 | 2 | 3, [number, number, number]> = {
  1: [-0.34, 0.002, -0.22],
  2: [-0.37, 0.002, -0.04],
  3: [-0.34, 0.002, 0.14]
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
  const flightAgeRef = useRef(0);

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

    flightAgeRef.current += delta;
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
      {/* Subtle winner / parda marker beneath resolved card */}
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
  trickNumber,
  localPlayerId,
  players
}) => {
  const localPlayer = players.find((p) => p.id === localPlayerId);
  const localSeat = localPlayer?.seat ?? 0;
  const localTeamId = localPlayer?.teamId ?? "team_a";
  const is2v2 = players.length > 2;

  // Keep resolved tricks in their play sectors briefly (~650ms) before gathering into resolution piles
  const [gatheredTricks, setGatheredTricks] = useState<Record<number, boolean>>({});
  const scheduledTimersRef = useRef<Record<number, ReturnType<typeof setTimeout>>>({});

  useEffect(() => {
    const activeNums = new Set(tricks.map((t) => t.trickNumber));

    // Reset if a new round cleared tricks
    if (tricks.length === 0) {
      Object.values(scheduledTimersRef.current).forEach(clearTimeout);
      scheduledTimersRef.current = {};
      setGatheredTricks((prev) => (Object.keys(prev).length === 0 ? prev : {}));
      return;
    }

    tricks.forEach((trick) => {
      if (!gatheredTricks[trick.trickNumber] && !scheduledTimersRef.current[trick.trickNumber]) {
        scheduledTimersRef.current[trick.trickNumber] = setTimeout(() => {
          setGatheredTricks((prev) => ({ ...prev, [trick.trickNumber]: true }));
          delete scheduledTimersRef.current[trick.trickNumber];
        }, 650);
      }
    });

    // Clean stale timers
    Object.keys(scheduledTimersRef.current).forEach((k) => {
      const num = Number(k);
      if (!activeNums.has(num)) {
        clearTimeout(scheduledTimersRef.current[num]);
        delete scheduledTimersRef.current[num];
      }
    });
  }, [tricks, gatheredTricks]);

  useEffect(() => {
    return () => {
      Object.values(scheduledTimersRef.current).forEach(clearTimeout);
      scheduledTimersRef.current = {};
    };
  }, []);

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

  // Flatten all cards from completed tricks + current active trick with stable keys by card.id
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

    tricks.forEach((completed) => {
      const slot = (completed.trickNumber as 1 | 2 | 3) || 1;
      const isGathered = Boolean(gatheredTricks[slot]);
      const pileAnchor = BAZA_PILE_SLOTS[slot];
      const isTie = completed.winnerTeamId === "TIE";
      const total = completed.cards.length;
      const nonWinnerOrder = completed.cards.filter(
        (c) => c.playerId !== completed.winnerPlayerId
      );

      completed.cards.forEach((tc, idx) => {
        const sectorKey = getSectorForPlayer(tc.playerId, idx);
        const sector = PLAY_SECTOR_TRANSFORMS[sectorKey];
        const origin = SEAT_ORIGINS[sectorKey];

        if (!isGathered) {
          items.push({
            key: tc.card.id,
            trickCard: tc,
            originPos: origin,
            targetPos: [sector.pos[0], 0.003 + idx * 0.0018, sector.pos[2]],
            targetRotZ: sector.rotZ,
            isWinnerHighlight: false,
            isTieHighlight: false
          });
          return;
        }

        if (isTie) {
          // Pardas: display tied cards side-by-side neatly in the baza pile
          const center = (total - 1) / 2;
          const offset = idx - center;
          items.push({
            key: tc.card.id,
            trickCard: tc,
            originPos: origin,
            targetPos: [
              pileAnchor[0] + offset * 0.036,
              0.003 + idx * 0.0018,
              pileAnchor[2] + offset * 0.01
            ],
            targetRotZ: -offset * 0.14,
            isWinnerHighlight: false,
            isTieHighlight: idx === total - 1
          });
        } else {
          const isWinningCard = completed.winnerPlayerId === tc.playerId;
          const stackRank = isWinningCard
            ? total - 1
            : Math.max(0, nonWinnerOrder.indexOf(tc));
          const microJitter = ((idx % 2 === 0 ? 1 : -1) * 0.006);

          items.push({
            key: tc.card.id,
            trickCard: tc,
            originPos: origin,
            targetPos: [
              pileAnchor[0] + (isWinningCard ? 0 : microJitter),
              0.003 + stackRank * 0.0022,
              pileAnchor[2] + (isWinningCard ? 0 : -microJitter * 0.7)
            ],
            targetRotZ: isWinningCard ? 0.04 : ((idx % 2 === 0 ? 1 : -1) * 0.16),
            isWinnerHighlight: isWinningCard,
            isTieHighlight: false
          });
        }
      });
    });

    // Active trick cards flying into their cardinal sectors
    currentTrickCards.forEach((tc, idx) => {
      const sectorKey = getSectorForPlayer(tc.playerId, idx);
      const sector = PLAY_SECTOR_TRANSFORMS[sectorKey];
      const origin = SEAT_ORIGINS[sectorKey];

      items.push({
        key: tc.card.id,
        trickCard: tc,
        originPos: origin,
        targetPos: [sector.pos[0], 0.0035 + idx * 0.0018, sector.pos[2]],
        targetRotZ: sector.rotZ,
        isWinnerHighlight: false,
        isTieHighlight: false
      });
    });

    return items;
  }, [tricks, currentTrickCards, gatheredTricks, getSectorForPlayer]);

  return (
    <group name="PlayedCardsRoot">
      {/* Subtle Resolution Pile Mats & Outcome Tokens for Completed Bazas */}
      {([1, 2, 3] as const).map((slotNum) => {
        const completed = tricks.find((t) => t.trickNumber === slotNum);
        const isActive = !completed && trickNumber === slotNum;
        const pilePos = BAZA_PILE_SLOTS[slotNum];
        const isTie = completed?.winnerTeamId === "TIE";
        const isLocalWin =
          completed && !isTie && completed.winnerTeamId === localTeamId;

        return (
          <group key={`baza_pile_${slotNum}`} position={[pilePos[0], 0.0014, pilePos[2]]}>
            <mesh rotation={[-Math.PI / 2, 0, 0]}>
              <circleGeometry args={[0.068, 28]} />
              <meshBasicMaterial
                color={
                  completed
                    ? isTie
                      ? "#fbbf24"
                      : isLocalWin
                      ? "#10b981"
                      : "#f43f5e"
                    : isActive
                    ? "#c59b4f"
                    : "#0a2a1d"
                }
                transparent
                opacity={completed ? 0.24 : isActive ? 0.16 : 0.1}
                depthWrite={false}
              />
            </mesh>
          </group>
        );
      })}

      {/* Animated Played Cards */}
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
