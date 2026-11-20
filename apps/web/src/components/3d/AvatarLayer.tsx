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

// Seat transforms aligned with V2 pulperia_table.glb chairs (chairs at ±1.28 / ±1.18 with 14° reclined backrest -> zero clipping)
const NORTH_SEAT = {
  pos: [0, -0.66, -1.21] as [number, number, number],
  rot: [0, 0, 0] as [number, number, number]
};
const WEST_SEAT = {
  pos: [-1.11, -0.66, 0] as [number, number, number],
  rot: [0, Math.PI / 2, 0] as [number, number, number]
};
const EAST_SEAT = {
  pos: [1.11, -0.66, 0] as [number, number, number],
  rot: [0, -Math.PI / 2, 0] as [number, number, number]
};
const SOUTH_SEAT_POS: [number, number, number] = [0, -0.66, 1.21];

const resolveActiveCharacterId = (rawId: string | undefined): string => {
  if (rawId && CHARACTER_REGISTRY.some((c) => c.id === rawId && c.hasRealGLB)) {
    return rawId;
  }
  return CHARACTER_REGISTRY[0]?.id ?? "el_zorro";
};

export const AvatarLayer: React.FC<AvatarLayerProps> = ({
  players,
  localPlayerId,
  currentTurnPlayerId
}) => {
  const activeSignal = useGameStore((s) => s.activeTeammateSignal);
  const playerLooks = useGameStore((s) => s.playerLooks);
  const seatCharacters = useGameStore((s) => s.seatCharacters);
  const previewCharacterId = useGameStore((s) => s.previewCharacterId);
  const lobbyCameraFocus = useGameStore((s) => s.lobbyCameraFocus);

  // Render preview character seated in NORTH_SEAT during Lobby/Showcase (LT-116)
  if (!localPlayerId || players.length === 0) {
    const previewId = resolveActiveCharacterId(previewCharacterId || undefined);
    const previewChar = CHARACTER_REGISTRY.find((c) => c.id === previewId);
    if (!previewChar?.hasRealGLB || lobbyCameraFocus !== "PARROQUIANO") {
      return null;
    }
    return (
      <group>
        <GLBCharacterLoader
          character="EL_ZORRO"
          displayName={previewChar.name}
          isCurrentTurn={false}
          activeSignal={null}
          look={{ row: 1, col: 1 }}
          cardCount={3}
          position={NORTH_SEAT.pos}
          rotation={NORTH_SEAT.rot}
          modelUrl={previewChar.modelUrl}
          seat={2}
        />
      </group>
    );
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
        let selectedCharId = resolveActiveCharacterId(seatCharacters.partner);

        if (!localPlayer) {
          const sector=is2v2 ? opp.seat : (opp.seat===0?0:2);
          transform=sector===0 ? {pos:SOUTH_SEAT_POS,rot:[0,Math.PI,0]} : sector===1 ? EAST_SEAT : sector===3 ? WEST_SEAT : NORTH_SEAT;
        } else if (is2v2) {
          if (isTeammate || relSeat === 2) {
            transform = NORTH_SEAT;
            selectedCharId = resolveActiveCharacterId(seatCharacters.partner);
          } else if (relSeat === 1) {
            // Turn order rotates to the RIGHT (counter-clockwise): seat+1 is East (right)
            transform = EAST_SEAT;
            selectedCharId = resolveActiveCharacterId(seatCharacters.rivalRight);
          } else {
            // seat+3 is West (left)
            transform = WEST_SEAT;
            selectedCharId = resolveActiveCharacterId(seatCharacters.rivalLeft);
          }
        } else {
          transform = NORTH_SEAT;
          selectedCharId = resolveActiveCharacterId(seatCharacters.partner);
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
                cardCount={localPlayer ? opp.cardCount : 0}
                position={transform.pos}
                rotation={transform.rot}
                modelUrl={
                  CHARACTER_REGISTRY.find((c) => c.id === selectedCharId)?.modelUrl ??
                  "/models/el_zorro_v4.glb"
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
