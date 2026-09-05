"use client";

import React from "react";
import { PlayerPublicDto, TrickCard, TrickResult } from "@liars-truco/shared";
import { Card3D } from "./Card3D";

interface PlayedCardsProps {
  tricks: readonly TrickResult[];
  currentTrickCards: readonly TrickCard[];
  trickNumber: 1 | 2 | 3;
  localPlayerId: string;
  players: readonly PlayerPublicDto[];
}

interface TrickSlotConfig {
  slotNum: 1 | 2 | 3;
  baseX: number;
  baseZ: number;
}

const TRICK_SLOTS: TrickSlotConfig[] = [
  { slotNum: 1, baseX: -1.35, baseZ: 0.0 },
  { slotNum: 2, baseX: 0.0, baseZ: 0.0 },
  { slotNum: 3, baseX: 1.35, baseZ: 0.0 }
];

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

  return (
    <group>
      {TRICK_SLOTS.map(({ slotNum, baseX, baseZ }) => {
        const completedTrick = tricks.find((t) => t.trickNumber === slotNum);
        const isActiveTrick = !completedTrick && trickNumber === slotNum;
        const cardsToRender = completedTrick
          ? completedTrick.cards
          : isActiveTrick
          ? currentTrickCards
          : [];

        // Winner status for completed tricks
        const isTie = completedTrick?.winnerTeamId === "TIE";
        const isLocalWin = completedTrick && !isTie && completedTrick.winnerTeamId === localTeamId;
        const isOpponentWin = completedTrick && !isTie && completedTrick.winnerTeamId !== localTeamId;

        return (
          <group key={`trick_slot_${slotNum}`}>
            {/* Subtle Felt Zone Mat */}
            <mesh position={[baseX, -0.345, baseZ]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[1.15, 1.45]} />
              <meshStandardMaterial
                color={
                  isActiveTrick
                    ? "#3b82f6"
                    : completedTrick
                    ? isLocalWin
                      ? "#10b981"
                      : isOpponentWin
                      ? "#f43f5e"
                      : "#fbbf24"
                    : "#14532d"
                }
                roughness={0.9}
                transparent
                opacity={isActiveTrick ? 0.28 : completedTrick ? 0.22 : 0.08}
              />
            </mesh>

            {/* Completed Trick Winner Token */}
            {completedTrick && (
              <group position={[baseX, -0.33, baseZ]}>
                <mesh castShadow receiveShadow>
                  <cylinderGeometry args={[0.16, 0.16, 0.02, 24]} />
                  <meshStandardMaterial
                    color={isLocalWin ? "#10b981" : isOpponentWin ? "#f43f5e" : "#fbbf24"}
                    metalness={0.6}
                    roughness={0.3}
                  />
                </mesh>
                {/* Brass Edge Ring */}
                <mesh position={[0, 0.01, 0]}>
                  <ringGeometry args={[0.13, 0.16, 24]} />
                  <meshStandardMaterial color="#fef08a" metalness={0.8} roughness={0.2} />
                </mesh>
              </group>
            )}

            {/* Cards Played in this Trick */}
            {cardsToRender.map((trickCard, idx) => {
              const cardPlayer = players.find((p) => p.id === trickCard.playerId);
              const cardSeat = cardPlayer ? cardPlayer.seat : idx;
              const relSeat = (cardSeat - localSeat + 4) % 4;

              let cardX = baseX;
              let cardZ = baseZ;
              let rotY = 0;

              if (!is2v2) {
                // 1v1: South (local) vs North (opponent)
                const isLocal = trickCard.playerId === localPlayerId;
                cardX = baseX + (isLocal ? 0.12 : -0.12);
                cardZ = baseZ + (isLocal ? 0.32 : -0.32);
                rotY = isLocal ? 0.05 : -0.05;
              } else {
                // 2v2: 4 Cardinal Directions
                switch (relSeat) {
                  case 0: // South (Local)
                    cardX = baseX;
                    cardZ = baseZ + 0.34;
                    rotY = 0.05;
                    break;
                  case 1: // West (Left Flank)
                    cardX = baseX - 0.32;
                    cardZ = baseZ;
                    rotY = Math.PI / 2;
                    break;
                  case 2: // North (Partner Across)
                    cardX = baseX;
                    cardZ = baseZ - 0.34;
                    rotY = Math.PI;
                    break;
                  case 3: // East (Right Flank)
                    cardX = baseX + 0.32;
                    cardZ = baseZ;
                    rotY = -Math.PI / 2;
                    break;
                }
              }

              const cardY = -0.325 + idx * 0.006;
              const isWinningCard = completedTrick?.winnerPlayerId === trickCard.playerId;

              return (
                <group key={`${trickCard.card.id}_trick_${slotNum}_${idx}`}>
                  {/* Glowing Laurel Ring for Winning Card */}
                  {isWinningCard && (
                    <mesh position={[cardX, -0.33, cardZ]} rotation={[-Math.PI / 2, 0, 0]}>
                      <ringGeometry args={[0.34, 0.42, 32]} />
                      <meshBasicMaterial color="#fbbf24" transparent opacity={0.8} />
                    </mesh>
                  )}

                  <Card3D
                    card={trickCard.card}
                    position={[cardX, cardY, cardZ]}
                    rotation={[-Math.PI / 2, 0, rotY]}
                    isPlayable={false}
                  />
                </group>
              );
            })}
          </group>
        );
      })}
    </group>
  );
};
