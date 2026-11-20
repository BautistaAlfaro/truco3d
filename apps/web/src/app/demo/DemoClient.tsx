"use client";

import React, { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { socketClient } from "../../network/socket-client";
import { useGameStore } from "../../store/game-store";
import { ConnectedRadialActionMenu } from "../../components/ui/RadialActionMenu";
import { DemoGuideOverlay } from "../../components/ui/DemoGuideOverlay";
import { PovSwitcher } from "../../components/ui/PovSwitcher";
import { PublicEmoteWheel } from "../../components/ui/PublicEmoteWheel";
import { RoundOutcomeBanner } from "../../components/ui/RoundOutcomeBanner";
import { ScoreBoard } from "../../components/ui/ScoreBoard";
import { LeaveConfirmationDialog, LeaveTableControl } from "../../components/ui/LeaveConfirmationDialog";
import { FlorPanel } from "../../components/ui/FlorPanel";
import { TouchLookControls } from "../../components/ui/TouchLookControls";
import { SettingsModal } from "../../components/ui/SettingsModal";

const GameScene = dynamic(
  () => import("../../components/3d/GameScene").then((mod) => mod.GameScene),
  { ssr: false }
);

export function DemoClient() {
  const gameState = useGameStore((s) => s.gameState);
  const setCurrentScreen = useGameStore((s) => s.setCurrentScreen);
  const [isConnecting, setIsConnecting] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const startDemo = useCallback(async () => {
    setIsConnecting(true);
    setErrorMessage(null);
    useGameStore.getState().resetGame();
    try {
      await socketClient.createDemoRoom("Aprendiz");
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "No pudimos iniciar la demo. Verificá la conexión con el servidor."
      );
    } finally {
      setIsConnecting(false);
    }
  }, []);

  useEffect(() => {
    setCurrentScreen("GAME_TABLE");
    void startDemo();
  }, [setCurrentScreen, startDemo]);

  const isPlaying = Boolean(gameState && gameState.phase !== "LOBBY");

  return (
    <main className="relative w-screen h-screen bg-[#1a0f0a] overflow-hidden select-none">
      <GameScene />

      <DemoGuideOverlay
        onRestart={startDemo}
        isConnecting={isConnecting}
        errorMessage={errorMessage}
      />

      {isPlaying && (
        <>
          <PovSwitcher />
          <ScoreBoard />
          <RoundOutcomeBanner />
          <ConnectedRadialActionMenu />
          <PublicEmoteWheel />
        </>
      )}

      <LeaveConfirmationDialog />
      {isPlaying && <LeaveTableControl />}
      <FlorPanel />
      <TouchLookControls />
      <SettingsModal />
    </main>
  );
}
