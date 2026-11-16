"use client";

import React from "react";
import { AlertTriangle } from "lucide-react";
import { useGameStore } from "../../store/game-store";

export const RussianRouletteOverlay: React.FC = () => {
  const gameState = useGameStore((s) => s.gameState);

  if (gameState?.phase !== "RUSSIAN_ROULETTE_PUNISHMENT") {
    return null;
  }

  const punishment = gameState.punishment;
  const targetPlayer = gameState.players.find(
    (p) => p.id === punishment?.targetPlayerId
  );

  return (
    <div className="fixed inset-0 z-50 pointer-events-none flex flex-col items-center justify-between p-8 bg-radial-vignette select-none">
      {/* Top Warning Banner */}
      <div className="pulperia-panel border-2 border-[#c23b4b] px-6 py-3 rounded-2xl shadow-[0_0_40px_rgba(143,37,50,0.6)]">
        <div className="flex items-center justify-center gap-2">
          <AlertTriangle className="w-5 h-5 text-rose-400" />
          <h2 className="text-[#f3e6cc] font-serif font-black tracking-[0.18em] text-base uppercase text-center">
            Castigo: Ruleta Rusa Clandestina
          </h2>
          <AlertTriangle className="w-5 h-5 text-rose-400" />
        </div>
        <p className="text-xs text-rose-200 font-mono text-center mt-1">
          El revólver apunta a:{" "}
          <span className="font-bold text-[#f3e6cc] underline underline-offset-2">
            {targetPlayer?.displayName || "Jugador"}
          </span>
        </p>
      </div>

      {/* Center Reticle */}
      <div className="relative flex items-center justify-center">
        <div className="w-24 h-24 rounded-full border border-rose-500/45 animate-ping" />
        <svg
          className="w-16 h-16 text-rose-500/75 absolute drop-shadow-[0_0_15px_rgba(194,59,75,0.85)]"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <circle cx="12" cy="12" r="8" strokeWidth={1.5} />
          <path strokeLinecap="round" strokeWidth={2} d="M12 2v4M12 18v4M2 12h4M18 12h4" />
        </svg>
      </div>

      {/* Bottom Status */}
      <div className="text-[11px] font-mono text-[#e3be74] tracking-[0.2em] uppercase bg-[#1a0f0a]/90 px-4 py-1.5 rounded-full border border-[#c59b4f]/45">
        Presión psicológica en curso...
      </div>
    </div>
  );
};
