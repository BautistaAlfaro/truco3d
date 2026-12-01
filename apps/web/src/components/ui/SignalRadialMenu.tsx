"use client";

import { shouldIgnoreGameShortcut } from "../../lib/game-shortcuts";

import React, { useEffect, useRef, useState } from "react";
import { bindLayer } from "@ui-sdk/core";
import { SignalType } from "@liars-truco/shared";
import { socketClient } from "../../network/socket-client";
import { useGameStore } from "../../store/game-store";
import { audioManager } from "../../presentation/AudioManager";

interface RadialOption {
  signal: SignalType;
  label: string;
  cardRank: string;
  angle: number;
  renderIcon: () => React.ReactNode;
}

const EyebrowsGlyph = () => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.4"
    strokeLinecap="round"
    className="w-7 h-7"
  >
    <path d="M5 11c3-4 7-4 10-1" />
    <path d="M17 10c3-3 7-3 10 1" />
    <circle cx="10" cy="18" r="2" fill="currentColor" />
    <circle cx="22" cy="18" r="2" fill="currentColor" />
  </svg>
);

const WinkGlyph = () => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.4"
    strokeLinecap="round"
    className="w-7 h-7"
  >
    <path d="M6 11c2.5-1.5 5-1 7 0" />
    <path d="M19 10c2.5-2 6-2 7 0" />
    <path d="M6 18c2-2.5 5-2.5 7 0" />
    <ellipse cx="22" cy="18" rx="4.5" ry="3" />
    <circle cx="22" cy="18" r="1.6" fill="currentColor" />
  </svg>
);

const MouthRightGlyph = () => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.4"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="w-7 h-7"
  >
    <path d="M8 18c4 0 9-1 14-6" />
    <path d="M21 11c1.5 1.5 2 3.5 1 5" />
    <path d="M10 21c4 0 8-1 11-4" />
  </svg>
);

const KissGlyph = () => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.4"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="w-7 h-7"
  >
    <path d="M11 14c2-2 4-1 5 0 1-1 3-2 5 0-1 2-3 2.5-5 2.5s-4-.5-5-2.5Z" />
    <path d="M12 16.5c2 2 4 2.5 4 2.5s2-.5 4-2.5" />
  </svg>
);

const MouthLeftGlyph = () => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.4"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="w-7 h-7"
  >
    <path d="M24 18c-4 0-9-1-14-6" />
    <path d="M11 11c-1.5 1.5-2 3.5-1 5" />
    <path d="M22 21c-4 0-8-1-11-4" />
  </svg>
);

const RADIAL_OPTIONS: RadialOption[] = [
  {
    signal: SignalType.EYEBROWS,
    label: "Cejas",
    cardRank: "3s / 1s Falsos",
    angle: 270,
    renderIcon: () => <EyebrowsGlyph />
  },
  {
    signal: SignalType.WINK,
    label: "Guiño",
    cardRank: "1 Esp / 1 Bas",
    angle: 342,
    renderIcon: () => <WinkGlyph />
  },
  {
    signal: SignalType.MOUTH_RIGHT,
    label: "Mueca Der",
    cardRank: "7 de Espada",
    angle: 54,
    renderIcon: () => <MouthRightGlyph />
  },
  {
    signal: SignalType.KISS,
    label: "Beso",
    cardRank: "Los 2s",
    angle: 126,
    renderIcon: () => <KissGlyph />
  },
  {
    signal: SignalType.MOUTH_LEFT,
    label: "Mueca Izq",
    cardRank: "7 de Oro",
    angle: 198,
    renderIcon: () => <MouthLeftGlyph />
  }
];

const COOLDOWN_DURATION_MS = 2500;
const RADIUS = 125;
const CIRCLE_RADIUS = 38;
const CIRCUMFERENCE = 2 * Math.PI * CIRCLE_RADIUS;

export const SignalRadialMenu: React.FC = () => {
  const gameState = useGameStore((s) => s.gameState);
  const isOpen = useGameStore((s) => s.isSignalMenuOpen);
  const setOpen = useGameStore((s) => s.setSignalMenuOpen);
  const signalCooldownUntil = useGameStore((s) => s.signalCooldownUntil);
  const setSignalCooldownUntil = useGameStore((s) => s.setSignalCooldownUntil);
  const isChatOpen = useGameStore((s) => s.isChatOpen);
  const isSettingsOpen = useGameStore((s) => s.isSettingsOpen);
  const isCharacterModalOpen = useGameStore((s) => s.isCharacterModalOpen);

  const [mousePos, setMousePos] = useState<{ x: number; y: number }>({
    x: 0,
    y: 0
  });
  const [cooldownRemaining, setCooldownRemaining] = useState<number>(0);
  const [fastPublic, setFastPublic] = useState<boolean>(false);
  const [isBluff, setIsBluff] = useState<boolean>(false);

  const cursorRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const wheelRef = useRef<HTMLDivElement>(null);

  const is2v2 = gameState?.config.mode === "2V2";

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      cursorRef.current = { x: e.clientX, y: e.clientY };
    };
    window.addEventListener("mousemove", handleMouseMove, { passive: true });
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, []);

  // @ui-sdk/core bindLayer for Escape & outside dismissal
  useEffect(() => {
    if (!isOpen || !wheelRef.current) return;
    return bindLayer(wheelRef.current, {
      modal: true,
      onDismiss: () => setOpen(false)
    });
  }, [isOpen, setOpen]);

  // Hotkey Q toggle (2v2 only)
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

      if (!is2v2 || isChatOpen || isSettingsOpen || isCharacterModalOpen) {
        return;
      }

      if (e.key === "q" || e.key === "Q") {
        e.preventDefault();
        const currentlyOpen = useGameStore.getState().isSignalMenuOpen;
        if (!currentlyOpen) {
          const w = window.innerWidth;
          const h = window.innerHeight;
          const clampedX = Math.max(
            185,
            Math.min(w - 185, cursorRef.current.x || w / 2)
          );
          const clampedY = Math.max(
            180,
            Math.min(h - 235, cursorRef.current.y || h / 2)
          );
          setMousePos({ x: clampedX, y: clampedY });
          audioManager.playSignalWheelOpen();
          setOpen(true);
        } else {
          setOpen(false);
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [is2v2, isChatOpen, isSettingsOpen, isCharacterModalOpen, setOpen]);

  // Clamp or center wheel whenever opened (including via ActionPanel button near bottom edge)
  useEffect(() => {
    if (!isOpen) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    const rawX = cursorRef.current.x || w / 2;
    const rawY = cursorRef.current.y || h / 2;
    const clampedX = Math.max(185, Math.min(w - 185, rawX));
    const clampedY = Math.max(180, Math.min(h - 235, rawY));
    setMousePos({ x: clampedX, y: clampedY });
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    const interval = setInterval(() => {
      const rem = Math.max(0, signalCooldownUntil - Date.now());
      setCooldownRemaining(rem);
    }, 40);

    return () => clearInterval(interval);
  }, [isOpen, signalCooldownUntil]);

  if (!isOpen || !is2v2) return null;

  const isCoolingDown = cooldownRemaining > 0;
  const cooldownFraction = isCoolingDown
    ? cooldownRemaining / COOLDOWN_DURATION_MS
    : 0;
  const strokeOffset = CIRCUMFERENCE * (1 - cooldownFraction);

  const handleSelect = (signal: SignalType) => {
    if (isCoolingDown) return;

    audioManager.playSignalSent();
    socketClient.sendSignal(signal, { isBluff, fastPublic });
    setSignalCooldownUntil(Date.now() + COOLDOWN_DURATION_MS);
    setOpen(false);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Rueda de Señas del Truco"
      className="fixed inset-0 z-50 bg-[#0e0704]/45 backdrop-blur-[2px] select-none"
      onClick={() => setOpen(false)}
    >
      <div
        ref={wheelRef}
        className="absolute w-[330px] h-[330px] -translate-x-1/2 -translate-y-1/2 pointer-events-auto"
        style={{ left: `${mousePos.x}px`, top: `${mousePos.y}px` }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="absolute inset-0 rounded-full border border-[#c59b4f]/45 bg-gradient-to-b from-[#1a0f0a]/95 to-[#0d0604]/95 shadow-[0_0_45px_rgba(0,0,0,0.9)]" />
        <div className="absolute inset-3 rounded-full border border-[#c59b4f]/25 pointer-events-none" />

        {/* Center Hub */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="relative w-24 h-24 rounded-full bg-[#1a0f0a] border border-[#c59b4f]/60 shadow-inner flex flex-col items-center justify-center text-center">
            <svg
              className="absolute inset-0 w-full h-full -rotate-90"
              viewBox="0 0 96 96"
            >
              <circle
                cx="48"
                cy="48"
                r={CIRCLE_RADIUS}
                className="stroke-[#2a1810]"
                strokeWidth="4"
                fill="none"
              />
              {isCoolingDown && (
                <circle
                  cx="48"
                  cy="48"
                  r={CIRCLE_RADIUS}
                  className="stroke-[#c59b4f] transition-all duration-75"
                  strokeWidth="4"
                  strokeDasharray={CIRCUMFERENCE}
                  strokeDashoffset={strokeOffset}
                  strokeLinecap="round"
                  fill="none"
                />
              )}
            </svg>

            {isCoolingDown ? (
              <div className="flex flex-col items-center justify-center">
                <span className="text-sm font-mono font-bold text-[#e3be74]">
                  {(cooldownRemaining / 1000).toFixed(1)}s
                </span>
                <span className="text-[9px] font-mono tracking-widest text-rose-300 uppercase">
                  Espera
                </span>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center">
                <span className="text-[11px] font-serif font-bold uppercase tracking-widest text-[#f3e6cc]">
                  SEÑAS
                </span>
                <span className="text-[8px] font-mono text-[#c59b4f] uppercase tracking-wider mt-0.5">
                  [Q] Compañero
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Radial Options */}
        {RADIAL_OPTIONS.map((opt) => {
          const rad = (opt.angle * Math.PI) / 180;
          const x = Math.cos(rad) * RADIUS;
          const y = Math.sin(rad) * RADIUS;

          return (
            <button
              key={opt.signal}
              type="button"
              disabled={isCoolingDown}
              onClick={() => handleSelect(opt.signal)}
              style={{
                transform: `translate(${x}px, ${y}px)`
              }}
              className={`absolute top-1/2 left-1/2 -mt-9 -ml-9 w-[74px] h-[74px] rounded-2xl border transition-all duration-150 flex flex-col items-center justify-center shadow-xl group ${
                isCoolingDown
                  ? "opacity-35 cursor-not-allowed border-[#c59b4f]/15 bg-[#120a06] text-[#bfa984]/40"
                  : "bg-[#1a0f0a] border-[#c59b4f]/55 hover:border-[#e3be74] hover:bg-[#0f3b28] hover:scale-110 active:scale-95 text-[#f3e6cc] cursor-pointer"
              }`}
            >
              <div className="transition-transform group-hover:scale-110 text-[#c59b4f]">
                {opt.renderIcon()}
              </div>

              <span className="text-[9px] font-bold tracking-tight text-[#f3e6cc] mt-0.5 leading-none">
                {opt.label}
              </span>

              <span className="text-[8px] font-mono tracking-tighter text-[#e3be74] bg-[#0e0704]/90 px-1 rounded border border-[#c59b4f]/30 mt-0.5">
                {opt.cardRank}
              </span>
            </button>
          );
        })}

        {/* Signal Modifiers: Fast Public (0.45s) & Silent Bluff */}
        <div className="absolute -bottom-12 left-1/2 -translate-x-1/2 flex items-center gap-2 whitespace-nowrap bg-[#140b07]/95 border border-[#c59b4f]/45 rounded-full px-3 py-1.5 shadow-xl">
          <button
            type="button"
            aria-pressed={fastPublic}
            onClick={() => setFastPublic((v) => !v)}
            className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono tracking-wide border transition cursor-pointer ${
              fastPublic
                ? "bg-[#c59b4f] text-[#140b07] border-[#f3e6cc] font-bold"
                : "bg-[#1a0f0a] text-[#e3be74]/80 border-[#c59b4f]/35 hover:border-[#c59b4f]"
            }`}
          >
            Seña Rápida (0.45s)
          </button>
          <button
            type="button"
            aria-pressed={isBluff}
            onClick={() => setIsBluff((v) => !v)}
            className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono tracking-wide border transition cursor-pointer ${
              isBluff
                ? "bg-rose-700 text-[#f3e6cc] border-rose-300 font-bold"
                : "bg-[#1a0f0a] text-[#e3be74]/80 border-[#c59b4f]/35 hover:border-rose-400/70"
            }`}
          >
            Seña Falsa (Bluff)
          </button>
        </div>
      </div>
    </div>
  );
};
