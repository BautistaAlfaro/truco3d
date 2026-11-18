"use client";

import React, { useEffect, useState } from "react";
import { useGameStore } from "../../store/game-store";

const TURN_DURATION_MS = 20_000;

export const TurnCountdownBar: React.FC = () => {
  const gameState = useGameStore((s) => s.gameState);
  const playerId = useGameStore((s) => s.playerId);

  const isMyTurn = Boolean(
    gameState &&
      playerId &&
      gameState.phase === "PLAYING_HAND" &&
      gameState.currentTurnPlayerId === playerId
  );

  const version = gameState?.version ?? 0;
  const currentTurnPlayerId = gameState?.currentTurnPlayerId ?? null;

  const [remainingMs, setRemainingMs] = useState<number>(TURN_DURATION_MS);

  useEffect(() => {
    if (!isMyTurn) {
      setRemainingMs(TURN_DURATION_MS);
      return;
    }

    const startedAt = Date.now();
    setRemainingMs(TURN_DURATION_MS);

    const interval = window.setInterval(() => {
      const elapsed = Date.now() - startedAt;
      const next = Math.max(0, TURN_DURATION_MS - elapsed);
      setRemainingMs(next);
      if (next === 0) {
        window.clearInterval(interval);
      }
    }, 100);

    return () => window.clearInterval(interval);
  }, [isMyTurn, version, currentTurnPlayerId]);

  if (!isMyTurn) return null;

  const progressPct = Math.max(0, Math.min(100, (remainingMs / TURN_DURATION_MS) * 100));
  const secondsLeft = Math.ceil(remainingMs / 1000);
  const isUrgent = remainingMs <= 5000;

  return (
    <div
      aria-live="polite"
      aria-label={`Tu turno: ${secondsLeft} segundos restantes`}
      className="fixed top-2 left-1/2 -translate-x-1/2 hidden md:block z-30 pointer-events-none select-none w-56"
    >
      <div className="pulperia-panel rounded-full px-3 py-1.5 border border-[#c59b4f]/35 shadow-lg">
        <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-[0.18em] mb-1">
          <span className={isUrgent ? "text-[#fca5a5] animate-pulse font-bold" : "text-[#e3be74]"}>
            Tu Turno
          </span>
          <span className={isUrgent ? "text-[#fca5a5] font-bold" : "text-[#bfa984]"}>
            {secondsLeft}s
          </span>
        </div>
        <div className="h-1.5 w-full rounded-full bg-[#120a06] overflow-hidden border border-[#c59b4f]/20">
          <div
            style={{ width: `${progressPct}%` }}
            className={`h-full rounded-full transition-[width] duration-100 ease-linear ${
              isUrgent
                ? "bg-gradient-to-r from-[#dc2626] to-[#f87171] animate-pulse"
                : "bg-gradient-to-r from-[#b88635] via-[#e3be74] to-[#fcd34d]"
            }`}
          />
        </div>
      </div>
    </div>
  );
};
