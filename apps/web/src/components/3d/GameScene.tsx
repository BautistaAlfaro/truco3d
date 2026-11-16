"use client";

import React, { useEffect } from "react";
import { Canvas } from "@react-three/fiber";
import { useGameStore } from "../../store/game-store";
import { audioManager } from "../../presentation/AudioManager";
import { AvatarLayer } from "./AvatarLayer";
import { GameTable } from "./GameTable";
import { LocalPlayerHand } from "./LocalPlayerHand";
import { PlayedCards } from "./PlayedCards";
import { PlayZone } from "./PlayZone";
import { PostProcessingLayer } from "./PostProcessingLayer";
import { RussianRoulettePunishment } from "./RussianRoulettePunishment";
import { TableDeck3D } from "./TableDeck3D";
import { TableProps } from "./TableProps";
import { TableScoreNotebook } from "./TableScoreNotebook";
import { SaloonEnvironment } from "./environment/SaloonEnvironment";

// Decoupled Presentation Layer
import { PresentationDirector } from "../../presentation/PresentationDirector";
import { CameraController } from "../../presentation/CameraController";
import { LightingController } from "../../presentation/LightingController";
import { GameEffectsDirector } from "../../presentation/GameEffectsDirector";

export const GameScene: React.FC = () => {
  const gameState = useGameStore((s) => s.gameState);
  const playerId = useGameStore((s) => s.playerId);

  const players = gameState?.players || [];
  const currentRound = gameState?.currentRound;
  const myHand = gameState?.myHand || [];
  const availableActions = gameState?.availableActions;
  const isMyTurn = gameState?.currentTurnPlayerId === playerId;
  const isPlayingHand = gameState?.phase === "PLAYING_HAND";
  const isPunishmentActive = gameState?.phase === "RUSSIAN_ROULETTE_PUNISHMENT";

  useEffect(() => {
    const handleStartAudio = () => {
      audioManager.startAmbientTavern();
      window.removeEventListener("click", handleStartAudio);
      window.removeEventListener("keydown", handleStartAudio);
    };
    window.addEventListener("click", handleStartAudio);
    window.addEventListener("keydown", handleStartAudio);

    return () => {
      window.removeEventListener("click", handleStartAudio);
      window.removeEventListener("keydown", handleStartAudio);
      audioManager.stopAmbientTavern();
    };
  }, []);

  return (
    <div className="relative w-full h-full bg-[#090706] select-none">
      {/* Non-rendering Store Diffing & Event Dispatcher */}
      <PresentationDirector />

      <Canvas
        shadows
        camera={{ position: [0, 0.42, 1.06], fov: 54 }}
        className="w-full h-full"
      >
        <color attach="background" args={["#090706"]} />

        {/* ================= Layer 1: Environment Root ================= */}
        <group name="EnvironmentRoot">
          <SaloonEnvironment />
        </group>

        {/* ================= Layer 2: Gameplay Root ================= */}
        <group name="GameplayRoot">
          <GameTable />
          <TableScoreNotebook />
          <TableDeck3D />
          <TableProps />
          <PlayZone isHighlight={isMyTurn && isPlayingHand} />

          {/* Played Cards on Table */}
          {currentRound && (
            <PlayedCards
              tricks={currentRound.tricks}
              currentTrickCards={currentRound.currentTrickCards}
              trickNumber={currentRound.trickNumber}
              localPlayerId={playerId || ""}
              players={players}
            />
          )}

          {/* Local Player's 3D Hand with first-person arms */}
          <LocalPlayerHand
            cards={myHand}
            canPlay={availableActions?.canPlayCard ?? false}
            playableCardIds={availableActions?.playableCardIds ?? []}
          />

          {/* Opponents & Avatars (GLB loader with rigged fallback) */}
          <AvatarLayer
            players={players}
            localPlayerId={playerId}
            currentTurnPlayerId={gameState?.currentTurnPlayerId || null}
          />

          {/* Russian Roulette Punishment Gun */}
          <RussianRoulettePunishment
            isActive={isPunishmentActive}
            stage={gameState?.punishment?.animationStage}
            result={gameState?.punishment?.result}
          />
        </group>

        {/* ================= Layer 3: Presentation Root ================= */}
        <group name="PresentationRoot">
          <CameraController />
          <LightingController />
          <GameEffectsDirector />
          <PostProcessingLayer />
        </group>
      </Canvas>
    </div>
  );
};
