"use client";
import React from "react";
import { useGameStore } from "../../store/game-store";
export const PovSwitcher: React.FC = () => {
  const spectator = useGameStore(state => state.spectatorSession);
  return (
    <aside
      aria-label="Cámara"
      className={`pointer-events-none hidden sm:block fixed bottom-4 rounded border border-white/20 bg-black/80 px-3 py-2 text-xs text-white ${spectator ? "right-4" : "right-24"}`}
    >
      {spectator ? "Vista de espectador fija" : "Primera persona · A / D para mirar a los lados"}
    </aside>
  );
};
