"use client";
import { SpectatorChairs } from "./SpectatorChairs";

import React, { Suspense, useEffect, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { useGameStore } from "../../store/game-store";
import { audioManager } from "../../presentation/AudioManager";
import { AvatarLayer } from "./AvatarLayer";
import { FirstPersonArms } from "./FirstPersonArms";
import { GameTable } from "./GameTable";
import { LocalPlayerHand } from "./LocalPlayerHand";
import { PlayedCards } from "./PlayedCards";
import { PlayZone } from "./PlayZone";
import { PostProcessingLayer } from "./PostProcessingLayer";
import { RussianRoulettePunishment } from "./RussianRoulettePunishment";
import { TableDeck3D } from "./TableDeck3D";
import { TableProps } from "./TableProps";
import { TableScoreNotebook } from "./TableScoreNotebook";
import { ManoMedallion } from "./ManoMedallion";
import { SaloonEnvironment } from "./environment/SaloonEnvironment";
import { BarPatronsInstanced } from "./environment/BarPatronsInstanced";
import { HallTablesInstanced } from "./environment/HallTablesInstanced";
import { HallInteractiveStations } from "./environment/HallInteractiveStations";
import { FreeRoamController } from "./FreeRoamController";

// Decoupled Presentation Layer
import { PresentationDirector } from "../../presentation/PresentationDirector";
import { CameraController } from "../../presentation/CameraController";
import { LightingController } from "../../presentation/LightingController";
import { GameEffectsDirector } from "../../presentation/GameEffectsDirector";
import { viralClipRecorder } from "../../lib/viral-clip-recorder";

declare global {
  interface Window {
    __TRUCO_PERF__?: {
      fps: number;
      frameTimeMs: number;
      drawCalls: number;
      triangles: number;
      updatedAt: number;
    };
  }
}

/**
 * Lightweight 1-second rolling WebGL telemetry sampler.
 * Writes directly to DOM ref + window.__TRUCO_PERF__ with zero React re-renders.
 */
const WebGLTelemetrySampler: React.FC<{
  badgeRef: React.RefObject<HTMLDivElement | null>;
}> = ({ badgeRef }) => {
  const frameCountRef = useRef(0);
  const windowStartRef = useRef(0);
  const lowFpsStreakRef = useRef(0);

  useEffect(() => {
    windowStartRef.current = performance.now();
  }, []);

  useFrame(({ gl }) => {
    frameCountRef.current += 1;
    const now = performance.now();
    const elapsed = now - windowStartRef.current;

    if (elapsed >= 1000) {
      const fps = Math.round((frameCountRef.current * 1000) / elapsed);
      const frameTimeMs = Number((elapsed / frameCountRef.current).toFixed(1));
      const drawCalls = gl.info.render.calls;
      const triangles = gl.info.render.triangles;

      frameCountRef.current = 0;
      windowStartRef.current = now;

      if (fps > 0 && fps < 35) {
        lowFpsStreakRef.current += 1;
        if (lowFpsStreakRef.current >= 3) {
          const { graphicsSettings, setGraphicsSettings } =
            useGameStore.getState();
          if (graphicsSettings.qualityTier === "HIGH") {
            setGraphicsSettings({ qualityTier: "MEDIUM", highQuality: false });
            lowFpsStreakRef.current = 0;
          } else if (graphicsSettings.qualityTier === "MEDIUM") {
            setGraphicsSettings({
              qualityTier: "LOW",
              highQuality: false,
              bloom: false,
              vignette: false
            });
            lowFpsStreakRef.current = 0;
          }
        }
      } else {
        lowFpsStreakRef.current = 0;
      }

      if (typeof window !== "undefined") {
        window.__TRUCO_PERF__ = {
          fps,
          frameTimeMs,
          drawCalls,
          triangles,
          updatedAt: now
        };
      }

      const el = badgeRef.current;
      if (el) {
        el.dataset.fps = String(fps);
        el.dataset.draws = String(drawCalls);
        el.dataset.frametime = String(frameTimeMs);
        el.textContent = `${fps} FPS · ${frameTimeMs}ms · ${drawCalls} draws`;
      }
    }
  });

  return null;
};

export const GameScene: React.FC<{ showTelemetry?: boolean }> = ({ showTelemetry = true }) => {
  const gameState = useGameStore((s) => s.gameState);
  const playerId = useGameStore((s) => s.playerId);
  const spectatorSession = useGameStore((s) => s.spectatorSession);
  const freeRoamMode = useGameStore((s) => s.freeRoamMode);
  const telemetryBadgeRef = useRef<HTMLDivElement | null>(null);

  const players = gameState?.players || [];
  const localSeatedPlayer = Boolean(playerId && players.some((p) => p.id === playerId));
  const currentRound = gameState?.currentRound;
  const myHand = gameState?.myHand || [];
  const availableActions = gameState?.availableActions;
  const qualityTier = useGameStore((s) => s.graphicsSettings.qualityTier);
  const isMyTurn = gameState?.currentTurnPlayerId === playerId;
  const isPlayingHand = gameState?.phase === "PLAYING_HAND";
  const isPunishmentActive = gameState?.phase === "RUSSIAN_ROULETTE_PUNISHMENT";
  const is2v2 = players.length > 2 || gameState?.config?.mode === "2V2";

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
      viralClipRecorder.detach();
    };
  }, []);

  return (
    <div className="relative w-full h-full bg-[#090706] select-none">
      {/* Non-rendering Store Diffing & Event Dispatcher */}
      <PresentationDirector />

      <Canvas
        shadows={qualityTier !== "LOW"}
        dpr={qualityTier === "HIGH" ? [1, 1.5] : qualityTier === "MEDIUM" ? [1, 1.2] : 1}
        camera={{ position: [0, 0.50, 0.98], fov: 52, near: 0.05, far: 45 }}
        onCreated={({ gl }) => {
          viralClipRecorder.attachCanvas(gl.domElement, audioManager.getMasterMediaStream());
        }}
        className="w-full h-full"
        style={{ touchAction: "none" }}
      >
        <color attach="background" args={["#090706"]} />
        <fogExp2
          attach="fog"
          args={["#0d0a08", freeRoamMode && !gameState && !spectatorSession ? 0.042 : 0.062]}
        />

        <WebGLTelemetrySampler badgeRef={telemetryBadgeRef} />

        {/* ================= Layer 1: Environment Root ================= */}
        <group name="EnvironmentRoot">
          <SaloonEnvironment />
          <BarPatronsInstanced />
          <HallTablesInstanced />
          <HallInteractiveStations />
        </group>

        {/* ================= Layer 2: Gameplay Root ================= */}
        <group name="GameplayRoot">
          <GameTable />
          <SpectatorChairs />
          <TableScoreNotebook />
          <ManoMedallion />
          <TableDeck3D />
          <TableProps />
          <PlayZone isHighlight={isMyTurn && isPlayingHand} is2v2={is2v2} />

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

          {/* Local Player's 3D Hand & First-Person Fox Arms */}
          <LocalPlayerHand
            cards={myHand}
            canPlay={availableActions?.canPlayCard ?? false}
            playableCardIds={availableActions?.playableCardIds ?? []}
          />
          {gameState && localSeatedPlayer && !spectatorSession && (
            <Suspense fallback={null}>
              <FirstPersonArms
                cardCount={myHand.length}
                localPlayerId={playerId}
                isMyTurn={isMyTurn}
              />
            </Suspense>
          )}

          {/* Opponents & Partner Avatars */}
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
          <FreeRoamController />
          <LightingController />
          <GameEffectsDirector />
          <PostProcessingLayer />
        </group>
      </Canvas>

      {/* Unobtrusive WebGL Performance Telemetry Pill (zero React per-frame state) */}
      {showTelemetry && <div
        ref={telemetryBadgeRef}
        data-testid="webgl-telemetry"
        data-fps="--"
        data-draws="--"
        data-frametime="--"
        className="pointer-events-none fixed bottom-2 left-3 z-20 rounded bg-black/45 border border-amber-900/35 px-2 py-0.5 font-mono text-[10px] tracking-wider text-amber-200/70 backdrop-blur-sm"
      >
        -- FPS · --ms · -- draws
      </div>}
    </div>
  );
};
