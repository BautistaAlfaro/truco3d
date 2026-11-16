"use client";

import React, { useEffect } from "react";
import { checkedAttrs } from "@ui-sdk/core";
import { Camera, Crosshair, Eye, Film } from "lucide-react";
import { useGameStore } from "../../store/game-store";
import { POV_PRESETS } from "../../presentation/CameraController";

const POV_DISPLAY: Record<1 | 2 | 3, { label: string; icon: React.ReactNode }> = {
  1: { label: "Jugador", icon: <Eye className="w-3.5 h-3.5" /> },
  2: { label: "Cinematográfica", icon: <Film className="w-3.5 h-3.5" /> },
  3: { label: "Mesa", icon: <Crosshair className="w-3.5 h-3.5" /> }
};

export const PovSwitcher: React.FC = () => {
  const activePov = useGameStore((s) => s.activePov);
  const setActivePov = useGameStore((s) => s.setActivePov);
  const isChatOpen = useGameStore((s) => s.isChatOpen);
  const isSettingsOpen = useGameStore((s) => s.isSettingsOpen);
  const isCharacterModalOpen = useGameStore((s) => s.isCharacterModalOpen);
  const isSignalMenuOpen = useGameStore((s) => s.isSignalMenuOpen);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.repeat) return;
      if (
        document.activeElement instanceof HTMLInputElement ||
        document.activeElement instanceof HTMLTextAreaElement ||
        (document.activeElement as HTMLElement | null)?.isContentEditable
      ) {
        return;
      }
      if (isChatOpen || isSettingsOpen || isCharacterModalOpen || isSignalMenuOpen) {
        return;
      }

      if (e.key === "1" || e.code === "Digit1") setActivePov(1);
      else if (e.key === "2" || e.code === "Digit2") setActivePov(2);
      else if (e.key === "3" || e.code === "Digit3") setActivePov(3);
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    setActivePov,
    isChatOpen,
    isSettingsOpen,
    isCharacterModalOpen,
    isSignalMenuOpen
  ]);

  const activePreset = POV_PRESETS[activePov] || POV_PRESETS[1];

  return (
    <aside
      aria-label="Selector de Cámara POV"
      className="fixed left-4 top-1/2 -translate-y-1/2 z-20 flex flex-col items-start select-none pointer-events-auto"
    >
      <div className="pulperia-panel p-2.5 rounded-2xl flex flex-col gap-2 min-w-[182px]">
        <div className="flex items-center justify-between gap-2 px-1 pb-1.5 border-b border-[#c59b4f]/20 text-[10px]">
          <div className="flex items-center gap-1.5 font-mono font-bold tracking-[0.18em] uppercase text-[#c59b4f]">
            <Camera className="w-3.5 h-3.5 text-[#c59b4f]" />
            <span>Cámaras</span>
          </div>
          <span className="text-[9px] text-[#bfa984]/75 font-mono">[1-3]</span>
        </div>

        <div
          role="radiogroup"
          aria-label="Perspectivas de Cámara"
          className="flex flex-col gap-1"
        >
          {([1, 2, 3] as const).map((id) => {
            const isActive = activePov === id;
            const meta = POV_DISPLAY[id];

            return (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={isActive}
                {...checkedAttrs(isActive)}
                onClick={() => setActivePov(id)}
                className={`group flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl text-left text-xs transition-all border ${
                  isActive
                    ? "bg-[#0f3b28] border-[#c59b4f] text-[#f3e6cc] font-bold shadow-md"
                    : "bg-[#120a06]/80 hover:bg-[#23140d] border-[#c59b4f]/20 text-[#bfa984] hover:text-[#f3e6cc]"
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={`flex items-center justify-center w-5 h-5 rounded-md text-[10px] font-mono font-bold shrink-0 ${
                      isActive
                        ? "bg-[#c59b4f] text-[#1a0f0a]"
                        : "bg-[#1a0f0a] text-[#c59b4f] border border-[#c59b4f]/30"
                    }`}
                  >
                    {id}
                  </span>
                  <span className={isActive ? "text-[#e3be74]" : "text-[#c59b4f]/75"}>
                    {meta.icon}
                  </span>
                  <span className="truncate">{meta.label}</span>
                </div>

                {isActive && (
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
                )}
              </button>
            );
          })}
        </div>

        <div className="pt-1.5 border-t border-[#c59b4f]/20 px-1 text-[10px] leading-tight max-w-[175px]">
          <p className="font-serif font-semibold text-[#e3be74]">{activePreset.name}</p>
          <p className="mt-0.5 text-[9px] text-[#bfa984]">{activePreset.description}</p>
        </div>
      </div>
    </aside>
  );
};
