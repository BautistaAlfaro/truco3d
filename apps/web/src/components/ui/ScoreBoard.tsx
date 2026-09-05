"use client";

import React from "react";
import { useGameStore } from "../../store/game-store";

export const ScoreBoard: React.FC = () => {
  const gameState = useGameStore((s) => s.gameState);
  const roomCode = useGameStore((s) => s.roomCode);

  if (!gameState) return null;

  const teamA = gameState.teams.find((t) => t.id === "team_a");
  const teamB = gameState.teams.find((t) => t.id === "team_b");

  const scoreA = teamA?.score || 0;
  const scoreB = teamB?.score || 0;
  const target = gameState.config.targetScore;

  const currentRound = gameState.currentRound;
  const tricks = currentRound?.tricks || [];

  return (
    <div className="absolute top-4 right-4 z-20 flex flex-col gap-2 pointer-events-none select-none">
      {/* Glassmorphic Scoreboard */}
      <div className="bg-slate-900/85 backdrop-blur-xl border border-slate-700/80 p-4 rounded-xl shadow-2xl text-slate-100 min-w-[250px]">
        <div className="flex items-center justify-between border-b border-slate-800 pb-2 mb-3">
          <span className="text-xs font-mono tracking-widest text-amber-400 font-bold uppercase">
            SALA {roomCode}
          </span>
          <span className="text-xs text-slate-400 font-medium">A {target} PTS</span>
        </div>

        <div className="grid grid-cols-2 gap-4 text-center">
          <div className="flex flex-col border-r border-slate-800 pr-2">
            <span className="text-xs tracking-wider font-semibold text-emerald-400">NOSOTROS</span>
            <span className="text-3xl font-black font-mono text-white mt-1">{scoreA}</span>
          </div>
          <div className="flex flex-col pl-2">
            <span className="text-xs tracking-wider font-semibold text-rose-400">ELLOS</span>
            <span className="text-3xl font-black font-mono text-white mt-1">{scoreB}</span>
          </div>
        </div>

        {/* Trick Indicators */}
        <div className="mt-3 pt-2 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
          <span className="font-medium">Bazas:</span>
          <div className="flex gap-2.5">
            {[1, 2, 3].map((bazaNum) => {
              const trick = tricks.find((t) => t.trickNumber === bazaNum);
              let color = "bg-slate-800 border-slate-700";
              if (trick) {
                if (trick.winnerTeamId === "team_a") color = "bg-emerald-500 border-emerald-300 shadow-[0_0_8px_rgba(16,185,129,0.5)]";
                else if (trick.winnerTeamId === "team_b") color = "bg-rose-500 border-rose-300 shadow-[0_0_8px_rgba(244,63,94,0.5)]";
                else color = "bg-amber-400 border-amber-200 shadow-[0_0_8px_rgba(251,191,36,0.5)]";
              }
              return (
                <div
                  key={bazaNum}
                  className={`w-3.5 h-3.5 rounded-full border transition-all ${color}`}
                  title={`Baza ${bazaNum}`}
                />
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
