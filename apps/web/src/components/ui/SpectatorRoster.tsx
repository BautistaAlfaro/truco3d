"use client";

import React from "react";
import { useGameStore } from "../../store/game-store";

export function SpectatorRoster() {
  const roster = useGameStore(state => state.spectatorRoster);
  if (!roster) return null;
  return (
    <details className="fixed bottom-28 right-3 z-30 max-w-48 rounded-lg border border-[#C8A96A]/60 bg-[#140e0a]/95 p-2 text-xs text-[#f3e6cc] pointer-events-auto">
      <summary className="cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#C8A96A]">Espectadores ({roster.spectators.length})</summary>
      <div aria-live="polite">
        {roster.spectators.length === 0 ? <p className="mt-2">Nadie está mirando todavía.</p> : (
          <ul className="mt-2 max-h-32 overflow-y-auto space-y-1" aria-label="Espectadores activos">
            {roster.spectators.map(spectator => <li key={spectator.id} className="break-words">{spectator.displayName}</li>)}
          </ul>
        )}
      </div>
    </details>
  );
}
