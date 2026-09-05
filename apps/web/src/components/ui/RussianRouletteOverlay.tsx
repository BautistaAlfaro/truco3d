"use client";

import React from "react";
import { useGameStore } from "../../store/game-store";

export const RussianRouletteOverlay: React.FC = () => {
  const gameState = useGameStore((s) => s.gameState);

  if (gameState?.phase !== "RUSSIAN_ROULETTE_PUNISHMENT") {
    return null;
  }

  const punishment = gameState.punishment;
  const targetPlayer = gameState.players.find((p) => p.id === punishment?.targetPlayerId);

  return (
    <div className="fixed inset-0 z-50 pointer-events-none flex flex-col items-center justify-between p-8 bg-radial-vignette animate-pulse">
      {/* Top Warning Banner */}
      <div className="bg-rose-950/90 border-2 border-rose-600 px-6 py-2.5 rounded-2xl shadow-2xl backdrop-blur-md">
        <h2 className="text-rose-200 font-serif font-black tracking-widest text-lg uppercase text-center">
          ⚠️ CASTIGO DE RULETA RUSA FICTICIA ⚠️
        </h2>
        <p className="text-xs text-rose-300 font-mono text-center mt-0.5">
          El arma apunta a: <span className="font-bold underline">{targetPlayer?.displayName}</span>
        </p>
      </div>

      {/* Center Cinematic Suspense Vignette */}
      <div className="text-center">
        <div className="text-6xl animate-ping opacity-60">⏳</div>
      </div>

      {/* Bottom Status */}
      <div className="text-xs font-mono text-amber-500/80 tracking-widest uppercase">
        Presión psicológica autoritativa en progreso...
      </div>
    </div>
  );
};
