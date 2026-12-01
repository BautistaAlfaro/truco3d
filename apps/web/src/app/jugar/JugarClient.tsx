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
import { VoiceBurstControl } from "../../components/ui/VoiceBurstControl";
import { SignalAccusationControl } from "../../components/ui/SignalAccusationControl";
import { voiceChatManager } from "../../presentation/VoiceChatManager";
import { viralClipRecorder } from "../../lib/viral-clip-recorder";

const GameScene = dynamic(
  () => import("../../components/3d/GameScene").then((mod) => mod.GameScene),
  { ssr: false }
);

export function JugarClient() {
  const gameState = useGameStore((s) => s.gameState);
  const roomCode = useGameStore((s) => s.roomCode);
  const freeRoamMode = useGameStore((s) => s.freeRoamMode);
  const setCurrentScreen = useGameStore((s) => s.setCurrentScreen);
  const viralClipCue = useGameStore((s) => s.viralClipCue);
  const setViralClipCue = useGameStore((s) => s.setViralClipCue);

  useEffect(() => {
    socketClient.connect();
    socketClient.setVoiceBurstHandler((ev) => voiceChatManager.receiveRemoteBurst(ev));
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
    return () => {
      socketClient.setVoiceBurstHandler(null);
    };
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
          <VoiceBurstControl />
          <SignalAccusationControl />
          <RussianRouletteOverlay />
          <KeyboardShortcutsModal />
        </>
      )}

      {viralClipCue && (
        <div
          role="status"
          className="fixed top-20 right-4 z-40 flex items-center gap-2 rounded-xl border border-[#c59b4f]/65 bg-[#140b07]/95 px-3 py-2 shadow-2xl"
        >
          <span className="text-[11px] font-serif text-[#f3e6cc] max-w-[160px] truncate">
            {viralClipCue.caption}
          </span>
          <button
            type="button"
            onClick={() => {
              const caption = viralClipCue.caption;
              setViralClipCue(null);
              void viralClipRecorder.exportVerticalClip(caption);
            }}
            className="px-2 py-1 rounded-lg bg-[#c59b4f] hover:bg-[#e3be74] text-[#140b07] text-[10px] font-mono font-bold cursor-pointer transition"
          >
            Guardar Clip 9:16
          </button>
          <button
            type="button"
            aria-label="Cerrar aviso de clip"
            onClick={() => setViralClipCue(null)}
            className="text-xs font-mono text-[#bfa984] hover:text-[#f3e6cc] px-1 cursor-pointer"
          >
            ×
          </button>
        </div>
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
