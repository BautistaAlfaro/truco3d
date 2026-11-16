"use client";

import React, { Suspense } from "react";
import { PlayerPublicDto } from "@liars-truco/shared";
import { useGameStore } from "../../store/game-store";
import { GLBCharacterLoader } from "./characters/GLBCharacterLoader";
import { CHARACTER_REGISTRY } from "../../config/character-registry";

import { SeatTurnHighlight } from "./SeatTurnHighlight";

/** Unit (x, z) direction from table center toward a seat position. */
const seatDirection = (pos: [number, number, number]): [number, number] => {
  const len = Math.hypot(pos[0], pos[2]) || 1;
  return [pos[0] / len, pos[2] / len];
};

interface AvatarLayerProps {
  players: readonly PlayerPublicDto[];
  localPlayerId: string | null;
  currentTurnPlayerId: string | null;
}

// Seat transforms matching pulperia_table.glb chairs (Floor Y = -0.66m, Seat Y = -0.23m)
const NORTH_SEAT = {
  pos: [0, -0.66, -1.20] as [number, number, number],
  rot: [0, 0, 0] as [number, number, number]
};
const WEST_SEAT = {
  pos: [-1.10, -0.66, 0] as [number, number, number],
  rot: [0, Math.PI / 2, 0] as [number, number, number]
};
const EAST_SEAT = {
  pos: [1.10, -0.66, 0] as [number, number, number],
  rot: [0, -Math.PI / 2, 0] as [number, number, number]
};
const SOUTH_SEAT_POS: [number, number, number] = [0, -0.66, 1.20];

export const AvatarLayer: React.FC<AvatarLayerProps> = ({
  players,
  localPlayerId,
  currentTurnPlayerId
}) => {
  const activeSignal = useGameStore((s) => s.activeTeammateSignal);
  const playerLooks = useGameStore((s) => s.playerLooks);
  const seatCharacters = useGameStore((s) => s.seatCharacters);

  // Render ONLY real participants in an active match
  if (!localPlayerId || players.length === 0) {
    return null;
  }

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
        const relSeat = (opp.seat - localSeat + 4) % 4;

        let transform = NORTH_SEAT;
        let selectedCharId = "seated_player";

        if (is2v2) {
          if (isTeammate || relSeat === 2) {
            // Partner seated directly across at North
            transform = NORTH_SEAT;
            selectedCharId = seatCharacters.partner || "el_zorro";
          } else if (relSeat === 1) {
            // Left rival seated at West
            transform = WEST_SEAT;
            selectedCharId = seatCharacters.rivalLeft || "el_zorro";
          } else {
            // Right rival seated at East
            transform = EAST_SEAT;
            selectedCharId = seatCharacters.rivalRight || "el_zorro";
          }
        } else {
          // 1v1: single opponent seated at North opposite the local player
          transform = NORTH_SEAT;
          selectedCharId =
            seatCharacters.partner !== "el_zorro"
              ? seatCharacters.partner
              : seatCharacters.rivalLeft !== "el_zorro"
              ? seatCharacters.rivalLeft
              : seatCharacters.partner || "el_zorro";
        }

        const isSignalingPlayer = activeSignal && activeSignal.senderPlayerId === opp.id;
        const signalToPlay = isSignalingPlayer ? activeSignal.signal : null;
        const playerLook = playerLooks[opp.id] || null;

        return (
          <React.Fragment key={opp.id}>
            <Suspense fallback={null}>
              <GLBCharacterLoader
                character={selectedCharId}
                displayName={opp.displayName}
                isCurrentTurn={isCurrentTurn}
                activeSignal={signalToPlay}
                look={playerLook}
                cardCount={opp.cardCount}
                position={transform.pos}
                rotation={transform.rot}
                modelUrl={
                  CHARACTER_REGISTRY.find((c) => c.id === selectedCharId)?.modelUrl ??
                  `/models/${selectedCharId}.glb`
                }
                playerId={opp.id}
                seat={opp.seat}
                teamId={opp.teamId}
              />
            </Suspense>
            <SeatTurnHighlight
              direction={seatDirection(transform.pos)}
              seatPosition={transform.pos}
              isActive={isCurrentTurn}
              color={isTeammate ? "#fcd34d" : "#fbbf24"}
            />
          </React.Fragment>
        );
      })}

      {/* Local player's own seat (South) */}
      <SeatTurnHighlight
        direction={[0, 1]}
        seatPosition={SOUTH_SEAT_POS}
        isActive={currentTurnPlayerId === localPlayerId}
        color="#fde68a"
      />
    </group>
  );
};
