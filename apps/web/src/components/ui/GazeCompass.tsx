"use client";

import React, { useState } from "react";
import { Eye, Compass, Lock } from "lucide-react";
import { useGameStore } from "../../store/game-store";

const CELL_LABELS: Record<string, string> = {
  "0,0": "Bloqueado (Especial)",
  "0,1": "Oponente (Norte)",
  "0,2": "Bloqueado (Especial)",
  "1,0": "Mesa / Compañero Izq",
  "1,1": "Mesa (Centro)",
  "1,2": "Mesa / Compañero Der",
  "2,0": "Bloqueado (Especial)",
  "2,1": "Mis Cartas en Mano",
  "2,2": "Bloqueado (Especial)"
};

const NUMPAD_HINTS: Record<string, string> = {
  "0,0": "7",
  "0,1": "8",
  "0,2": "9",
  "1,0": "4",
  "1,1": "5",
  "1,2": "6",
  "2,0": "1",
  "2,1": "2",
  "2,2": "3"
};

export const GazeCompass: React.FC = () => {
  const currentLook = useGameStore((s) => s.currentLook);
  const setCurrentLook = useGameStore((s) => s.setCurrentLook);
  const [hoveredCell, setHoveredCell] = useState<string | null>(null);

  const activeKey = `${currentLook.row},${currentLook.col}`;
  const currentLabel = CELL_LABELS[hoveredCell || activeKey] || "Mesa (Centro)";

  return (
    <div className="absolute bottom-6 right-6 z-20 flex flex-col items-end select-none pointer-events-auto">
      <div className="bg-slate-900/85 backdrop-blur-xl border border-slate-700/80 p-3 rounded-2xl shadow-2xl text-slate-100 flex flex-col items-center">
        {/* Header */}
        <div className="w-full flex items-center justify-between gap-3 pb-2 mb-2 border-b border-slate-800 text-[11px] text-slate-400">
          <div className="flex items-center gap-1.5 font-medium text-amber-400">
            <Compass className="w-3.5 h-3.5" />
            <span className="font-mono tracking-wider uppercase">MIRADA</span>
          </div>
          <span className="text-[10px] text-slate-400 font-mono">[Espacio] Centrar</span>
        </div>

        {/* 3x3 Interactive Grid */}
        <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-950/60 rounded-xl border border-slate-800">
          {[0, 1, 2].map((row) =>
            [0, 1, 2].map((col) => {
              const key = `${row},${col}`;
              const isLocked = (row === 0 || row === 2) && (col === 0 || col === 2);
              const isActive = !isLocked && row === currentLook.row && col === currentLook.col;
              const hintKey = NUMPAD_HINTS[key];

              if (isLocked) {
                return (
                  <div
                    key={key}
                    className="w-9 h-9 rounded-lg flex items-center justify-center bg-slate-950/40 border border-dashed border-slate-800/60 opacity-35 cursor-not-allowed"
                    title="Bloqueado: Función especial próximamente"
                  >
                    <Lock className="w-3 h-3 text-slate-500" />
                  </div>
                );
              }

              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setCurrentLook({ row, col })}
                  onMouseEnter={() => setHoveredCell(key)}
                  onMouseLeave={() => setHoveredCell(null)}
                  className={`w-9 h-9 rounded-lg flex flex-col items-center justify-center relative transition-all duration-150 active:scale-95 ${
                    isActive
                      ? "bg-amber-500 text-slate-950 font-bold shadow-[0_0_12px_rgba(245,158,11,0.5)] border border-amber-300"
                      : "bg-slate-800/80 hover:bg-slate-700/80 text-slate-300 hover:text-white border border-slate-700/40"
                  }`}
                  title={`${CELL_LABELS[key]} (Tecla ${hintKey})`}
                >
                  {isActive ? (
                    <Eye className="w-4 h-4 text-slate-950 stroke-[2.5]" />
                  ) : (
                    <span className="text-[10px] font-mono font-bold">{hintKey}</span>
                  )}
                </button>
              );
            })
          )}
        </div>

        {/* Current Gaze Target Label */}
        <div className="mt-2 text-center">
          <span className="text-xs font-semibold text-slate-300 block truncate max-w-[130px]">
            {currentLabel}
          </span>
          <span className="text-[9px] text-slate-500">Mueve el ratón a los bordes</span>
        </div>
      </div>
    </div>
  );
};
