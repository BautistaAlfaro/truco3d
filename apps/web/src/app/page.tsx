"use client";

import React, { useEffect } from "react";
import dynamic from "next/dynamic";
import { socketClient } from "../network/socket-client";
import { useGameStore } from "../store/game-store";
import { ActionPanel } from "../components/ui/ActionPanel";
import { ChatSidebar } from "../components/ui/ChatSidebar";
import { GazeCompass } from "../components/ui/GazeCompass";
import { LobbyView } from "../components/ui/LobbyView";
import { RoundOutcomeBanner } from "../components/ui/RoundOutcomeBanner";
import { RussianRouletteOverlay } from "../components/ui/RussianRouletteOverlay";
import { ScoreBoard } from "../components/ui/ScoreBoard";
import { SignalRadialMenu } from "../components/ui/SignalRadialMenu";
import { TeammateSignalNotification } from "../components/ui/TeammateSignalNotification";
import { CharacterSelectorModal } from "../components/ui/CharacterSelectorModal";

// Dynamically import 3D Canvas Scene without SSR
const GameScene = dynamic(
  () => import("../components/3d/GameScene").then((mod) => mod.GameScene),
  { ssr: false }
);

export default function HomePage() {
  const gameState = useGameStore((s) => s.gameState);
  const roomCode = useGameStore((s) => s.roomCode);

  useEffect(() => {
    socketClient.connect();
  }, []);

  const isPlaying = gameState && gameState.phase !== "LOBBY";

  return (
    <main className="relative w-screen h-screen bg-slate-900 overflow-hidden select-none">
      {/* 3D WebGL Canvas Layer */}
      <GameScene />

      {/* 2D HUD Overlays */}
      {isPlaying && (
        <>
          <ScoreBoard />
          <RoundOutcomeBanner />
          <ActionPanel />
          <GazeCompass />
          <ChatSidebar />
          <SignalRadialMenu />
          <TeammateSignalNotification />
          <RussianRouletteOverlay />
          <CharacterSelectorModal />
        </>
      )}

      {/* Lobby / Join Screen */}
      {(!isPlaying || !roomCode) && <LobbyView />}
    </main>
  );
}
