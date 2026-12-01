"use client";

import React, { useEffect, useState } from "react";
import { Mic, MicOff } from "lucide-react";
import { useGameStore } from "../../store/game-store";
import { voiceChatManager, VoiceHudSnapshot } from "../../presentation/VoiceChatManager";

/**
 * Push-to-talk / 4.5s burst voice control ([V]) with live RMS meter and 6s cooldown indicator.
 */
export const VoiceBurstControl: React.FC = () => {
  const voiceMuted = useGameStore((s) => s.voiceMuted);
  const isChatOpen = useGameStore((s) => s.isChatOpen);
  const isSettingsOpen = useGameStore((s) => s.isSettingsOpen);
  const isCharacterModalOpen = useGameStore((s) => s.isCharacterModalOpen);
  const isSignalMenuOpen = useGameStore((s) => s.isSignalMenuOpen);

  const [snap, setSnap] = useState<VoiceHudSnapshot>({
    isRecording: false,
    cooldownUntil: 0,
    burstStartedAt: 0,
    rms: 0,
    pitchBand: "MID",
    error: null
  });
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    return voiceChatManager.subscribe(setSnap);
  }, []);

  useEffect(() => {
    if (!snap.isRecording && snap.cooldownUntil <= Date.now()) return;
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [snap.isRecording, snap.cooldownUntil]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.key.toLowerCase() !== "v") return;
      if (isChatOpen || isSettingsOpen || isCharacterModalOpen || isSignalMenuOpen) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) {
        return;
      }
      e.preventDefault();
      void voiceChatManager.startBurst();
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== "v") return;
      voiceChatManager.stopBurst();
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      voiceChatManager.stopBurst();
    };
  }, [isChatOpen, isSettingsOpen, isCharacterModalOpen, isSignalMenuOpen]);

  const cooldownSec = snap.cooldownUntil > now ? Math.ceil((snap.cooldownUntil - now) / 1000) : 0;

  return (
    <div className="fixed bottom-[68px] left-4 z-30 flex flex-col items-start gap-1.5 select-none">
      <button
        type="button"
        aria-label={snap.isRecording ? "Soltar micrófono (V)" : "Hablar en mesa (V)"}
        onMouseDown={() => void voiceChatManager.startBurst()}
        onMouseUp={() => voiceChatManager.stopBurst()}
        onTouchStart={() => void voiceChatManager.startBurst()}
        onTouchEnd={() => voiceChatManager.stopBurst()}
        disabled={cooldownSec > 0 && !snap.isRecording}
        className={`flex items-center gap-2 rounded-full px-3 py-1.5 border text-xs font-mono shadow-lg transition cursor-pointer ${
          snap.isRecording
            ? "bg-emerald-900/95 border-emerald-400 text-[#f3e6cc] animate-pulse"
            : cooldownSec > 0
            ? "bg-[#140b07]/90 border-[#c59b4f]/25 text-[#bfa984]/60 cursor-not-allowed"
            : "bg-[#160d09]/92 border-[#c59b4f]/55 text-[#f3e6cc] hover:border-[#e3be74]"
        }`}
      >
        {voiceMuted ? (
          <MicOff className="w-3.5 h-3.5 text-rose-400" />
        ) : (
          <Mic className={`w-3.5 h-3.5 ${snap.isRecording ? "text-emerald-300" : "text-[#c59b4f]"}`} />
        )}
        <span>
          {snap.isRecording
            ? "Hablando..."
            : cooldownSec > 0
            ? `Voz ${cooldownSec}s`
            : "[V] Voz"}
        </span>
        {snap.isRecording && (
          <span className="w-8 h-1.5 bg-[#0d0604] rounded-full overflow-hidden">
            <span
              className="block h-full bg-emerald-400 transition-all duration-75"
              style={{ width: `${Math.min(100, Math.round(snap.rms * 100))}%` }}
            />
          </span>
        )}
      </button>

      {snap.error && (
        <div className="px-2.5 py-1 rounded-lg bg-[#1a0f0a]/95 border border-rose-500/50 text-[10px] font-mono text-rose-200 max-w-[220px]">
          {snap.error}
        </div>
      )}
    </div>
  );
};
