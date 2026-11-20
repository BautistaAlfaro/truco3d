"use client";

import React, { useEffect } from "react";
import { SignalType } from "@liars-truco/shared";
import { useGameStore } from "../../store/game-store";
import { canShowPrivateSignal } from "../../lib/card-accessibility";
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
      <svg
        viewBox="0 0 32 32"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        className="w-5 h-5 text-[#e3be74]"
      >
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
      <svg
        viewBox="0 0 32 32"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        className="w-5 h-5 text-[#e3be74]"
      >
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
      <svg
        viewBox="0 0 32 32"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="w-5 h-5 text-[#e3be74]"
      >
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
      <svg
        viewBox="0 0 32 32"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="w-5 h-5 text-[#e3be74]"
      >
        <path d="M11 14c2-2 4-1 5 0 1-1 3-2 5 0-1 2-3 2.5-5 2.5s-4-.5-5-2.5Z" />
        <path d="M12 16.5c2 2 4 2.5 4 2.5s2-.5 4-2.5" />
      </svg>
    )
  },
  [SignalType.MOUTH_LEFT]: {
    label: "Mueca Izquierda",
    cardMeaning: "7 de Oro",
    renderIcon: () => (
      <svg
        viewBox="0 0 32 32"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="w-5 h-5 text-[#e3be74]"
      >
        <path d="M24 18c-4 0-9-1-14-6" />
        <path d="M11 11c-1.5 1.5-2 3.5-1 5" />
        <path d="M22 21c-4 0-8-1-11-4" />
      </svg>
    )
  }
};

export const TeammateSignalNotification: React.FC = () => {
  const signal = useGameStore((s) => s.activeTeammateSignal);
  const gameState = useGameStore(state => state.gameState);
  const playerId = useGameStore(state => state.playerId);
  const settings = useGameStore(state => state.accessibilitySettings);
  const eligible = canShowPrivateSignal(gameState, playerId, signal);

  useEffect(() => {
    if (signal && eligible) {
      audioManager.playSignalReceived();
    }
  }, [signal, eligible]);

  if (!signal || !eligible) return null;

  const meta = SIGNAL_META[signal.signal];

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed top-16 right-3 md:top-4 md:right-[308px] z-40 max-w-[calc(100vw-1.5rem)] pointer-events-none ${settings.reduceEffects ? "" : "transition-opacity duration-300"}`}
    >
      <div className={settings.highContrastCards ? "rounded-xl border-2 border-white bg-black px-3 py-2 text-white" : "pulperia-baize-surface rounded-xl px-4 py-3 flex items-center gap-3 text-[#f3e6cc]"}>
        {settings.highContrastCards ? <div className="text-sm leading-snug">
          <p className="font-bold">Seña privada · {signal.senderDisplayName}</p>
          <p>{meta?.cardMeaning ?? signal.signal}</p>
        </div> : <>
        <div className="w-10 h-10 rounded-lg bg-[#1a0f0a] border border-[#c59b4f]/60 flex items-center justify-center shrink-0 shadow-inner">
          {meta ? meta.renderIcon() : null}
        </div>

        <div>
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] font-mono tracking-widest text-[#e3be74] font-bold uppercase">
              Seña Privada
            </span>
            <span className="text-[9px] font-mono text-[#bfa984]">
              · {signal.senderDisplayName}
            </span>
          </div>

          <div className="flex items-center gap-2 mt-0.5">
            <span className="text-xs font-serif font-bold text-[#f3e6cc]">
              {meta?.label || signal.signal}
            </span>
            {meta?.cardMeaning && (
              <span className="text-[9px] font-mono font-bold text-[#e3be74] bg-[#1a0f0a]/90 border border-[#c59b4f]/50 px-1.5 py-0.5 rounded">
                {meta.cardMeaning}
              </span>
            )}
          </div>
        </div>
        </>}
      </div>
    </div>
  );
};
