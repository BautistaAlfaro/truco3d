"use client";

import React, { useEffect, useState } from "react";
import { Eye } from "lucide-react";
import { useGameStore } from "../../store/game-store";
import { socketClient } from "../../network/socket-client";

/**
 * 2v2 opponent accusation button ("¡Te vi la seña!") + non-decoding accusation toast.
 * Complies with LT-152BIS: human clients never decode private teammate signals.
 */
export const SignalAccusationControl: React.FC = () => {
  const gameState = useGameStore((s) => s.gameState);
  const playerId = useGameStore((s) => s.playerId);
  const spectatorSession = useGameStore((s) => s.spectatorSession);
  const lastSignalAccusation = useGameStore((s) => s.lastSignalAccusation);
  const setLastSignalAccusation = useGameStore((s) => s.setLastSignalAccusation);

  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!lastSignalAccusation) return;
    const timer = setTimeout(() => {
      setLastSignalAccusation(null);
    }, 4500);
    return () => clearTimeout(timer);
  }, [lastSignalAccusation, setLastSignalAccusation]);

  if (!gameState || gameState.config.mode !== "2V2" || spectatorSession) {
    return null;
  }

  const localPlayer = gameState.players.find((p) => p.id === playerId);
  if (!localPlayer) return null;

  const opponents = gameState.players.filter(
    (p) => p.teamId !== localPlayer.teamId
  );

  if (opponents.length === 0) return null;

  const handleAccuse = (suspectId: string) => {
    setMenuOpen(false);
    void socketClient.accuseSignal(suspectId);
  };

  return (
    <>
      <div className="fixed bottom-[158px] left-4 z-30 flex flex-col items-start gap-1.5 select-none">
        {menuOpen && (
          <div className="rounded-xl bg-[#160d09]/95 border border-[#c59b4f]/55 p-2 shadow-2xl flex flex-col gap-1 min-w-[168px]">
            <span className="text-[10px] font-mono uppercase tracking-wider text-[#c59b4f] px-1">
              ¿A quién viste?
            </span>
            {opponents.map((opp) => (
              <button
                key={opp.id}
                type="button"
                onClick={() => handleAccuse(opp.id)}
                className="text-left px-2.5 py-1.5 rounded-lg bg-[#24140d] hover:bg-[#3a1f14] text-xs font-serif text-[#f3e6cc] border border-[#c59b4f]/25 transition cursor-pointer"
              >
                {opp.displayName}
              </button>
            ))}
          </div>
        )}

        <button
          type="button"
          onClick={() => setMenuOpen((v) => !v)}
          className="flex items-center gap-1.5 rounded-full px-3 py-1.5 border border-[#c59b4f]/55 bg-[#160d09]/92 hover:border-[#e3be74] text-xs font-mono text-[#e3be74] shadow-lg transition cursor-pointer"
        >
          <Eye className="w-3.5 h-3.5 text-[#c59b4f]" />
          <span>¡Te vi la seña!</span>
        </button>
      </div>

      {lastSignalAccusation && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-20 left-1/2 -translate-x-1/2 z-40 px-4 py-2 rounded-xl border border-[#c59b4f]/65 bg-[#140b07]/95 shadow-2xl text-center pointer-events-none"
        >
          <p className="text-xs font-serif font-bold text-[#f3e6cc]">
            {lastSignalAccusation.accuserName} señaló a {lastSignalAccusation.suspectName}
          </p>
          <p className="text-[11px] font-mono text-[#e3be74] mt-0.5">
            {lastSignalAccusation.caught
              ? "¡Le cazó una seña reciente en la mesa!"
              : "Sin seña real activa (o fue un amague/bluff)."}
          </p>
        </div>
      )}
    </>
  );
};
