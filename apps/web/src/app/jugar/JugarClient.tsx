"use client";

import React, { useEffect } from "react";
import dynamic from "next/dynamic";
import { socketClient } from "../../network/socket-client";
import { useGameStore } from "../../store/game-store";
import { ConnectedRadialActionMenu } from "../../components/ui/RadialActionMenu";
import { ChatSidebar } from "../../components/ui/ChatSidebar";
import { FreeRoamHud } from "../../components/ui/FreeRoamHud";
import { LobbyView } from "../../components/ui/LobbyView";
import { RoundOutcomeBanner } from "../../components/ui/RoundOutcomeBanner";
import { RussianRouletteOverlay } from "../../components/ui/RussianRouletteOverlay";
import { ScoreBoard } from "../../components/ui/ScoreBoard";
import { SignalRadialMenu } from "../../components/ui/SignalRadialMenu";
import { PublicEmoteWheel } from "../../components/ui/PublicEmoteWheel";
import { TeammateSignalNotification } from "../../components/ui/TeammateSignalNotification";
import { LeaveConfirmationDialog, LeaveTableControl } from "../../components/ui/LeaveConfirmationDialog";
import { FlorPanel } from "../../components/ui/FlorPanel";
import { TouchLookControls } from "../../components/ui/TouchLookControls";
import { SettingsModal } from "../../components/ui/SettingsModal";
import { PovSwitcher } from "../../components/ui/PovSwitcher";
import { KeyboardShortcutsModal } from "../../components/ui/KeyboardShortcutsModal";
import { CharacterSelectorModal } from "../../components/ui/CharacterSelectorModal";
import { TurnCountdownBar } from "../../components/ui/TurnCountdownBar";

const GameScene = dynamic(
  () => import("../../components/3d/GameScene").then((mod) => mod.GameScene),
  { ssr: false }
);

export function JugarClient() {
  const gameState = useGameStore((s) => s.gameState);
  const roomCode = useGameStore((s) => s.roomCode);
  const freeRoamMode = useGameStore((s) => s.freeRoamMode);
  const setCurrentScreen = useGameStore((s) => s.setCurrentScreen);

  useEffect(() => {
    socketClient.connect();
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const invitation=new URLSearchParams(window.location.hash.slice(1));
      const watch=invitation.get("watch"),capability=invitation.get("invite");
      if(watch && capability){
        window.history.replaceState(null,"",window.location.pathname+window.location.search);
        void socketClient.joinAsSpectator(watch,"Invitado",false,capability).catch(error=>useGameStore.getState().setLastError(error instanceof Error?error.message:"La invitación no está disponible."));
      }
      const char = params.get("char") || params.get("character");
      if (char) {
        useGameStore.getState().setSeatCharacter("partner", char);
        useGameStore.getState().setSeatCharacter("rivalLeft", char);
        useGameStore.getState().setSeatCharacter("rivalRight", char);
      }
    }
  }, []);

  const isPlaying = Boolean(gameState && gameState.phase !== "LOBBY");

  useEffect(() => {
    if (isPlaying) {
      setCurrentScreen("GAME_TABLE");
    } else if (roomCode) {
      setCurrentScreen("MENU");
    } else {
      setCurrentScreen("LANDING");
    }
  }, [isPlaying, roomCode, setCurrentScreen]);

  return (
    <main id="contenido-principal" className="relative w-screen h-screen bg-[#1a0f0a] overflow-hidden select-none">
      {/* 3D WebGL Pulpería Canvas */}
      <GameScene />

      {/* In-Game HUD (GAME_TABLE) */}
      {isPlaying && (
        <>
          <PovSwitcher />
          <TurnCountdownBar />
          <ScoreBoard />
          <RoundOutcomeBanner />
          <ConnectedRadialActionMenu />
          <ChatSidebar hideFloatingToggle={true} />
          <SignalRadialMenu />
          <PublicEmoteWheel />
          <TeammateSignalNotification />
          <RussianRouletteOverlay />
          <KeyboardShortcutsModal />
        </>
      )}

      {/* Global Settings & Character Modals */}
      <LeaveConfirmationDialog />
      {isPlaying && <LeaveTableControl />}
      <FlorPanel />
      <TouchLookControls />
      <SettingsModal />
      <CharacterSelectorModal />

      {/* Start Screen (LANDING), Room Lobby (MENU), or Grand Hall Free-Roam */}
      {(!isPlaying || !roomCode) && !freeRoamMode && <LobbyView />}
      {(!isPlaying || !roomCode) && freeRoamMode && <FreeRoamHud />}
    </main>
  );
}
