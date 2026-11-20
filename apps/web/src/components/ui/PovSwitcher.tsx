"use client";

import { shouldIgnoreGameShortcut } from "../../lib/game-shortcuts";

import React, { useEffect, useState } from "react";
import { checkedAttrs } from "@ui-sdk/core";
import { Camera, ChevronLeft, ChevronRight, Crosshair, Eye, Film } from "lucide-react";
import { useGameStore } from "../../store/game-store";
import { POV_PRESETS } from "../../presentation/CameraController";

const POV_DISPLAY: Record<1 | 2 | 3, { label: string; icon: React.ReactNode }> = {
  1: { label: "Jugador", icon: <Eye className="w-3.5 h-3.5" /> },
  2: { label: "Cinematográfica", icon: <Film className="w-3.5 h-3.5" /> },
  3: { label: "Mesa", icon: <Crosshair className="w-3.5 h-3.5" /> }
};

export const PovSwitcher: React.FC = () => {
  const invitedSeat = useGameStore(state => state.spectatorSession?.seat);
  const activePov = useGameStore((s) => s.activePov);
  const setActivePov = useGameStore((s) => s.setActivePov);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const isChatOpen = useGameStore((s) => s.isChatOpen);
  const isSettingsOpen = useGameStore((s) => s.isSettingsOpen);
  const isCharacterModalOpen = useGameStore((s) => s.isCharacterModalOpen);
  const isSignalMenuOpen = useGameStore((s) => s.isSignalMenuOpen);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (shouldIgnoreGameShortcut(e)) return;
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
      else if (e.key === "c" || e.key === "C") setIsCollapsed((v) => !v);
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

  if (invitedSeat) return <aside className="fixed left-3 bottom-3 z-30 rounded bg-black/90 p-3 text-xs text-amber-100">Vista fija de invitado · asiento {invitedSeat.slot+1}. Sin movimiento libre.</aside>;
  if (isCollapsed) {
    return (
      <>
        <aside
          aria-label="Selector de Cámara POV Móvil"
          className="md:hidden fixed left-3 top-16 z-20 select-none pointer-events-auto"
        >
          <button
            type="button"
            onClick={() => setActivePov(((activePov % 3) + 1) as 1 | 2 | 3)}
            className="bg-[#140e0a]/95 backdrop-blur-md border border-[#C8A96A]/45 rounded-full px-2.5 py-1.5 flex items-center gap-1.5 text-[11px] font-mono text-[#f3e6cc] shadow-lg active:scale-95"
          >
            <Camera className="w-3.5 h-3.5 text-[#C8A96A]" />
            <span>Cám {activePov}</span>
          </button>
        </aside>

        <aside
          aria-label="Selector de Cámara POV"
          className="hidden md:block fixed left-0 top-1/2 -translate-y-1/2 z-20 select-none pointer-events-auto"
        >
          <button
            type="button"
            onClick={() => setIsCollapsed(false)}
            title="Abrir selector de cámaras [C]"
            aria-label="Abrir selector de cámaras"
            className="pulperia-panel border-l-0 rounded-r-xl pl-2.5 pr-3 py-2.5 flex items-center gap-1.5 text-xs text-[#f5e6ca] hover:border-[#ff9b54] transition active:scale-95"
          >
            <Camera className="w-4 h-4 text-[#ff9b54]" />
            <span className="font-display text-sm text-[#ff9b54]">{activePov}</span>
            <ChevronRight className="w-3.5 h-3.5 text-[#c1b7a5]" />
          </button>
        </aside>
      </>
    );
  }

  return (
    <>
      <aside
        aria-label="Selector de Cámara POV Móvil"
        className="md:hidden fixed left-3 top-16 z-20 select-none pointer-events-auto"
      >
        <button
          type="button"
          onClick={() => setActivePov(((activePov % 3) + 1) as 1 | 2 | 3)}
          className="bg-[#140e0a]/95 backdrop-blur-md border border-[#C8A96A]/45 rounded-full px-2.5 py-1.5 flex items-center gap-1.5 text-[11px] font-mono text-[#f3e6cc] shadow-lg active:scale-95"
        >
          <Camera className="w-3.5 h-3.5 text-[#C8A96A]" />
          <span>Cám {activePov}</span>
        </button>
      </aside>

      <aside
        aria-label="Selector de Cámara POV"
        className="hidden md:flex fixed left-4 top-1/2 -translate-y-1/2 z-20 flex-col items-start select-none pointer-events-auto"
      >
      <div className="pulperia-panel p-2.5 rounded-xl flex flex-col gap-2 min-w-[182px]">
        <div className="flex items-center justify-between gap-2 px-1 pb-1.5 border-b border-[#8d603b]/40 text-[10px]">
          <div className="flex items-center gap-1.5 font-bold tracking-[0.18em] uppercase text-[#ff9b54]">
            <Camera className="w-3.5 h-3.5 text-[#ff9b54]" />
            <span>Cámaras</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="text-[9px] text-[#c1b7a5] font-bold">[1-3]</span>
            <button
              type="button"
              onClick={() => setIsCollapsed(true)}
              aria-label="Esconder selector de cámaras"
              title="Esconder cámaras [C]"
              className="p-0.5 rounded text-[#c1b7a5] hover:text-[#f5e6ca] hover:bg-[#312015] transition"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
          </div>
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
                className={`group flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-left text-xs transition-all border ${
                  isActive
                    ? "bg-[#18110d] border-[#ff9b54] text-[#f5e6ca] font-bold shadow-md"
                    : "bg-[#100c0a]/80 hover:bg-[#23140d] border-[#8d603b]/35 text-[#c1b7a5] hover:text-[#f5e6ca]"
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={`flex items-center justify-center w-5 h-5 rounded text-[10px] font-bold shrink-0 ${
                      isActive
                        ? "bg-[#ff9b54] text-[#21130b]"
                        : "bg-[#18110d] text-[#ff9b54] border border-[#8d603b]/50"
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
    </>
  );
};
