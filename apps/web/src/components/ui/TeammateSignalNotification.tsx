"use client";

import React, { useEffect } from "react";
import { SignalType } from "@liars-truco/shared";
import { useGameStore } from "../../store/game-store";
import { audioManager } from "../../presentation/AudioManager";

interface SignalMeta {
  label: string;
  cardMeaning: string;
  renderIcon: () => React.ReactNode;
}

const SIGNAL_META: Record<SignalType, SignalMeta> = {
  [SignalType.EYEBROWS]: {
    label: "Cejas Levantadas",
    cardMeaning: "3s / 1s Falsos",
    renderIcon: () => (
      <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" className="w-5 h-5 text-amber-400">
        <path d="M5 11c3-4 7-4 10-1" />
        <path d="M17 10c3-3 7-3 10 1" />
        <circle cx="10" cy="18" r="2" fill="currentColor" />
        <circle cx="22" cy="18" r="2" fill="currentColor" />
      </svg>
    )
  },
  [SignalType.WINK]: {
    label: "Guiño de Ojo",
    cardMeaning: "1 de Espada / Basto",
    renderIcon: () => (
      <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" className="w-5 h-5 text-amber-400">
        <path d="M6 11c2.5-1.5 5-1 7 0" />
        <path d="M19 10c2.5-2 6-2 7 0" />
        <path d="M6 18c2-2.5 5-2.5 7 0" />
        <ellipse cx="22" cy="18" rx="4.5" ry="3" />
        <circle cx="22" cy="18" r="1.6" fill="currentColor" />
      </svg>
    )
  },
  [SignalType.MOUTH_RIGHT]: {
    label: "Mueca Derecha",
    cardMeaning: "7 de Espada",
    renderIcon: () => (
      <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5 text-amber-400">
        <path d="M8 18c4 0 9-1 14-6" />
        <path d="M21 11c1.5 1.5 2 3.5 1 5" />
        <path d="M10 21c4 0 8-1 11-4" />
      </svg>
    )
  },
  [SignalType.KISS]: {
    label: "Beso (Trompita)",
    cardMeaning: "Los 2s",
    renderIcon: () => (
      <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5 text-amber-400">
        <path d="M11 14c2-2 4-1 5 0 1-1 3-2 5 0-1 2-3 2.5-5 2.5s-4-.5-5-2.5Z" />
        <path d="M12 16.5c2 2 4 2.5 4 2.5s2-.5 4-2.5" />
      </svg>
    )
  },
  [SignalType.MOUTH_LEFT]: {
    label: "Mueca Izquierda",
    cardMeaning: "7 de Oro",
    renderIcon: () => (
      <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5 text-amber-400">
        <path d="M24 18c-4 0-9-1-14-6" />
        <path d="M11 11c-1.5 1.5-2 3.5-1 5" />
        <path d="M22 21c-4 0-8-1-11-4" />
      </svg>
    )
  }
};

export const TeammateSignalNotification: React.FC = () => {
  const signal = useGameStore((s) => s.activeTeammateSignal);

  useEffect(() => {
    if (signal) {
      audioManager.playSignalReceived();
    }
  }, [signal]);

  if (!signal) return null;

  const meta = SIGNAL_META[signal.signal];

  return (
    <div className="fixed top-20 right-6 z-40 pointer-events-none transition-all duration-300">
      <div className="bg-[#140c08]/95 border border-amber-600/70 rounded-xl px-4 py-3 shadow-[0_8px_30px_rgba(0,0,0,0.85)] backdrop-blur-md flex items-center gap-3 text-amber-100">
        {/* Signal Icon Container */}
        <div className="w-10 h-10 rounded-lg bg-[#27150c] border border-amber-800/80 flex items-center justify-center shrink-0 shadow-inner">
          {meta ? meta.renderIcon() : null}
        </div>

        {/* Signal Details */}
        <div>
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] font-mono tracking-widest text-amber-500 font-bold uppercase">
              SEÑA PRIVADA
            </span>
            <span className="text-[9px] text-stone-400">· {signal.senderDisplayName}</span>
          </div>

          <div className="flex items-center gap-2 mt-0.5">
            <span className="text-xs font-semibold text-stone-100">
              {meta?.label || signal.signal}
            </span>
            {meta?.cardMeaning && (
              <span className="text-[9px] font-mono font-bold text-amber-400 bg-amber-950/90 border border-amber-800/60 px-1.5 py-0.5 rounded">
                {meta.cardMeaning}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

