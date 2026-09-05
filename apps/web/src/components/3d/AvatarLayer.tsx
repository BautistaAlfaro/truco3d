"use client";

import React from "react";
import { PlayerPublicDto } from "@liars-truco/shared";
import { useGameStore } from "../../store/game-store";
import { HumanoidCharacter } from "./characters/HumanoidCharacter";

interface AvatarLayerProps {
  players: readonly PlayerPublicDto[];
  localPlayerId: string | null;
  currentTurnPlayerId: string | null;
}

// 3D Rustic Tavern Stool beneath seated avatars
const TavernStool: React.FC<{ position: [number, number, number]; rotation?: [number, number, number] }> = ({
  position,
  rotation = [0, 0, 0]
}) => {
  return (
    <group position={position} rotation={rotation}>
      {/* Wooden Stool Seat */}
      <mesh position={[0, 0.48, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.38, 0.36, 0.08, 24]} />
        <meshStandardMaterial color="#381b0d" roughness={0.7} />
      </mesh>
      {/* Brass Edge Banding */}
      <mesh position={[0, 0.46, 0]}>
        <cylinderGeometry args={[0.385, 0.385, 0.03, 24]} />
        <meshStandardMaterial color="#854d0e" metalness={0.6} roughness={0.35} />
      </mesh>
      {/* 4 Sturdy Wooden Legs */}
      {[
        [-0.18, 0.24, -0.18],
        [0.18, 0.24, -0.18],
        [-0.18, 0.24, 0.18],
        [0.18, 0.24, 0.18]
      ].map(([lx, ly, lz], idx) => (
        <mesh
          key={idx}
          position={[lx, ly, lz]}
          rotation={[0.08 * (lx > 0 ? -1 : 1), 0, 0.08 * (lz > 0 ? -1 : 1)]}
          castShadow
        >
          <cylinderGeometry args={[0.032, 0.024, 0.48, 12]} />
          <meshStandardMaterial color="#271307" roughness={0.8} />
        </mesh>
      ))}
      {/* Brass Footrest Ring */}
      <mesh position={[0, 0.16, 0]}>
        <torusGeometry args={[0.22, 0.016, 8, 24]} />
        <meshStandardMaterial color="#854d0e" metalness={0.6} roughness={0.4} />
      </mesh>
    </group>
  );
};

export const AvatarLayer: React.FC<AvatarLayerProps> = ({
  players,
  localPlayerId,
  currentTurnPlayerId
}) => {
  const activeSignal = useGameStore((s) => s.activeTeammateSignal);
  const playerLooks = useGameStore((s) => s.playerLooks);
  const seatCharacters = useGameStore((s) => s.seatCharacters);

  const localPlayer = players.find((p) => p.id === localPlayerId);
  const localSeat = localPlayer?.seat ?? 0;
  const localTeamId = localPlayer?.teamId ?? "team_a";
  const is2v2 = players.length > 2;

  const opponents = players.filter((p) => p.id !== localPlayerId);

  return (
    <group>
      {opponents.map((opp) => {
        const isCurrentTurn = currentTurnPlayerId === opp.id;
        const isTeammate = opp.teamId === localTeamId;

        // Position calculation:
        // Teammate is ALWAYS directly across (North, in front of the local player)!
        // Opponents sit on West (Left) and East (Right).
        let transform = {
          pos: [0, -1.35, -3.5] as [number, number, number],
          rot: [0, 0, 0] as [number, number, number]
        };

        let selectedCharId = "goku";

        if (is2v2) {
          if (isTeammate) {
            // Teammate: North (En frente mío)
            transform = { pos: [0, -1.35, -3.5], rot: [0, 0, 0] };
            selectedCharId = seatCharacters.partner;
          } else {
            // Opponents: calculate relative seat to distinguish Left vs Right
            const relSeat = (opp.seat - localSeat + 4) % 4;
            if (relSeat === 1) {
              // West (Left)
              transform = { pos: [-3.5, -1.35, 0], rot: [0, Math.PI / 2, 0] };
              selectedCharId = seatCharacters.rivalLeft;
            } else {
              // East (Right)
              transform = { pos: [3.5, -1.35, 0], rot: [0, -Math.PI / 2, 0] };
              selectedCharId = seatCharacters.rivalRight;
            }
          }
        } else {
          // 1v1: Single opponent directly across (North)
          transform = { pos: [0, -1.35, -3.5], rot: [0, 0, 0] };
          selectedCharId = seatCharacters.partner;
        }


        // Teammate signal only plays on the partner avatar
        const isPartner = activeSignal && activeSignal.senderPlayerId === opp.id;
        const signalToPlay = isPartner ? activeSignal.signal : null;
        const playerLook = playerLooks[opp.id] || null;

        return (
          <React.Fragment key={opp.id}>
            {/* Tavern Stool under the seated character */}
            <TavernStool position={transform.pos} rotation={transform.rot} />

            {/* Seated 3D Procedural Rigged Avatar */}
            <HumanoidCharacter
              character={selectedCharId}
              displayName={opp.displayName}
              isCurrentTurn={isCurrentTurn}
              activeSignal={signalToPlay}
              look={playerLook}
              cardCount={opp.cardCount}
              position={transform.pos}
              rotation={transform.rot}
            />
          </React.Fragment>
        );
      })}
    </group>
  );
};

