"use client";

import React, { useEffect, useState, useRef } from "react";
import { SignalType } from "@liars-truco/shared";
import { socketClient } from "../../network/socket-client";
import { useGameStore } from "../../store/game-store";
import { audioManager } from "../../presentation/AudioManager";

interface RadialOption {
  signal: SignalType;
  label: string;
  cardRank: string;
  angle: number; // degrees
  renderIcon: () => React.ReactNode;
}

const EyebrowsGlyph = () => (
  <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" className="w-7 h-7">
    <path d="M5 11c3-4 7-4 10-1" />
    <path d="M17 10c3-3 7-3 10 1" />
    <circle cx="10" cy="18" r="2" fill="currentColor" />
    <circle cx="22" cy="18" r="2" fill="currentColor" />
  </svg>
);

const WinkGlyph = () => (
  <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" className="w-7 h-7">
    <path d="M6 11c2.5-1.5 5-1 7 0" />
    <path d="M19 10c2.5-2 6-2 7 0" />
    <path d="M6 18c2-2.5 5-2.5 7 0" />
    <ellipse cx="22" cy="18" rx="4.5" ry="3" />
    <circle cx="22" cy="18" r="1.6" fill="currentColor" />
  </svg>
);

const MouthRightGlyph = () => (
  <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="w-7 h-7">
    <path d="M8 18c4 0 9-1 14-6" />
    <path d="M21 11c1.5 1.5 2 3.5 1 5" />
    <path d="M10 21c4 0 8-1 11-4" />
  </svg>
);

const KissGlyph = () => (
  <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="w-7 h-7">
    <path d="M11 14c2-2 4-1 5 0 1-1 3-2 5 0-1 2-3 2.5-5 2.5s-4-.5-5-2.5Z" />
    <path d="M12 16.5c2 2 4 2.5 4 2.5s2-.5 4-2.5" />
  </svg>
);

const MouthLeftGlyph = () => (
  <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="w-7 h-7">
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
    angle: 270, // Top
    renderIcon: () => <EyebrowsGlyph />
  },
  {
    signal: SignalType.WINK,
    label: "Guiño",
    cardRank: "1 Esp / 1 Bas",
    angle: 342, // Top-Right
    renderIcon: () => <WinkGlyph />
  },
  {
    signal: SignalType.MOUTH_RIGHT,
    label: "Mueca Der",
    cardRank: "7 de Espada",
    angle: 54, // Bottom-Right
    renderIcon: () => <MouthRightGlyph />
  },
  {
    signal: SignalType.KISS,
    label: "Beso",
    cardRank: "Los 2s",
    angle: 126, // Bottom
    renderIcon: () => <KissGlyph />
  },
  {
    signal: SignalType.MOUTH_LEFT,
    label: "Mueca Izq",
    cardRank: "7 de Oro",
    angle: 198, // Bottom-Left
    renderIcon: () => <MouthLeftGlyph />
  }
];

const COOLDOWN_DURATION_MS = 2500;
const RADIUS = 125;
const CIRCLE_RADIUS = 38;
const CIRCUMFERENCE = 2 * Math.PI * CIRCLE_RADIUS;

export const SignalRadialMenu: React.FC = () => {
  const isOpen = useGameStore((s) => s.isSignalMenuOpen);
  const setOpen = useGameStore((s) => s.setSignalMenuOpen);
  const signalCooldownUntil = useGameStore((s) => s.signalCooldownUntil);
  const setSignalCooldownUntil = useGameStore((s) => s.setSignalCooldownUntil);

  const [mousePos, setMousePos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [cooldownRemaining, setCooldownRemaining] = useState<number>(0);

  const cursorRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  // Track global cursor coordinates for instant wheel anchoring on Q press
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      cursorRef.current = { x: e.clientX, y: e.clientY };
    };
    window.addEventListener("mousemove", handleMouseMove, { passive: true });
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, []);

  // Hotkey Q toggle & Escape close
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        document.activeElement?.tagName === "INPUT" ||
        document.activeElement?.tagName === "TEXTAREA"
      ) {
        return;
      }

      if (e.key === "q" || e.key === "Q") {
        const currentlyOpen = useGameStore.getState().isSignalMenuOpen;
        if (!currentlyOpen) {
          // Clamp spawn anchor inside viewport so radial wheel is always fully visible
          const w = window.innerWidth;
          const h = window.innerHeight;
          const clampedX = Math.max(165, Math.min(w - 165, cursorRef.current.x || w / 2));
          const clampedY = Math.max(165, Math.min(h - 165, cursorRef.current.y || h / 2));
          setMousePos({ x: clampedX, y: clampedY });
          audioManager.playSignalWheelOpen();
          setOpen(true);
        } else {
          setOpen(false);
        }
      } else if (e.key === "Escape") {
        setOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [setOpen]);

  // Tick cooldown countdown
  useEffect(() => {
    if (!isOpen) return;

    const interval = setInterval(() => {
      const now = Date.now();
      const rem = Math.max(0, signalCooldownUntil - now);
      setCooldownRemaining(rem);
    }, 40);

    return () => clearInterval(interval);
  }, [isOpen, signalCooldownUntil]);

  if (!isOpen) return null;

  const isCoolingDown = cooldownRemaining > 0;
  const cooldownFraction = isCoolingDown ? cooldownRemaining / COOLDOWN_DURATION_MS : 0;
  const strokeOffset = CIRCUMFERENCE * (1 - cooldownFraction);

  const handleSelect = (signal: SignalType) => {
    if (isCoolingDown) return;

    audioManager.playSignalSent();
    socketClient.sendSignal(signal);
    setSignalCooldownUntil(Date.now() + COOLDOWN_DURATION_MS);
    setOpen(false);
  };

  return (
    <div
      role="dialog"
      aria-label="Rueda de Señas del Truco"
      className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm select-none"
      onClick={() => setOpen(false)}
    >
      {/* Radial Wheel Container anchored to clamped cursor position */}
      <div
        className="absolute w-[330px] h-[330px] -translate-x-1/2 -translate-y-1/2 pointer-events-auto"
        style={{ left: `${mousePos.x}px`, top: `${mousePos.y}px` }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Decorative Outer Dial Ring */}
        <div className="absolute inset-0 rounded-full border border-amber-800/40 bg-gradient-to-b from-[#180e09]/95 to-[#0b0604]/95 shadow-[0_0_35px_rgba(0,0,0,0.85)]" />

        {/* Inner Brass Rim Inlay */}
        <div className="absolute inset-3 rounded-full border border-amber-600/30 pointer-events-none" />

        {/* Center Hub & Circular Cooldown Progress */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="relative w-24 h-24 rounded-full bg-[#1e120b] border border-amber-700/60 shadow-inner flex flex-col items-center justify-center text-center">
            {/* SVG Circular Progress Ring */}
            <svg className="absolute inset-0 w-full h-full -rotate-90" viewBox="0 0 96 96">
              <circle
                cx="48"
                cy="48"
                r={CIRCLE_RADIUS}
                className="stroke-amber-950/60"
                strokeWidth="4"
                fill="none"
              />
              {isCoolingDown && (
                <circle
                  cx="48"
                  cy="48"
                  r={CIRCLE_RADIUS}
                  className="stroke-amber-500 transition-all duration-75"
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
                <span className="text-sm font-mono font-bold text-amber-400">
                  {(cooldownRemaining / 1000).toFixed(1)}s
                </span>
                <span className="text-[9px] font-mono tracking-widest text-red-400/90 uppercase">
                  Espera
                </span>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center">
                <span className="text-[11px] font-serif font-bold uppercase tracking-widest text-amber-300">
                  SEÑAS
                </span>
                <span className="text-[8px] font-mono text-amber-600 uppercase tracking-wider mt-0.5">
                  [Q] Compañero
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Radial Signal Slices */}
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
              className={`absolute top-1/2 left-1/2 -mt-9 -ml-9 w-[72px] h-[72px] rounded-2xl border transition-all duration-150 flex flex-col items-center justify-center shadow-xl group ${
                isCoolingDown
                  ? "opacity-35 cursor-not-allowed border-stone-800 bg-[#140c08] text-stone-600"
                  : "bg-[#25150e] border-amber-700/60 hover:border-amber-400 hover:bg-[#3d2013] hover:scale-110 active:scale-95 text-amber-200 cursor-pointer"
              }`}
            >
              {/* Stylized SVG Glyph */}
              <div className="transition-transform group-hover:scale-110 text-amber-300">
                {opt.renderIcon()}
              </div>

              {/* Label */}
              <span className="text-[9px] font-bold tracking-tight text-amber-100 mt-0.5 leading-none">
                {opt.label}
              </span>

              {/* Traditional Card Association Badge */}
              <span className="text-[8px] font-mono tracking-tighter text-amber-400/80 bg-amber-950/80 px-1 py-0.2 rounded border border-amber-800/40 mt-0.5">
                {opt.cardRank}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
