"use client";

import React from "react";
import { socketClient } from "../../network/socket-client";
import { useGameStore } from "../../store/game-store";

export const ActionPanel: React.FC = () => {
  const gameState = useGameStore((s) => s.gameState);
  const pendingActionId = useGameStore((s) => s.pendingActionId);
  const setSignalMenuOpen = useGameStore((s) => s.setSignalMenuOpen);

  if (!gameState || gameState.phase !== "PLAYING_HAND") return null;

  const actions = gameState.availableActions;
  const isPending = pendingActionId !== null;

  const isResponding = actions.canAcceptCall || actions.canRejectCall;

  return (
    <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center gap-3">
      {/* Response Bar (Quiero / No Quiero) */}
      {isResponding && (
        <div className="flex gap-3 bg-slate-900/95 backdrop-blur-xl p-2.5 rounded-2xl border-2 border-amber-500 shadow-2xl animate-bounce">
          <button
            disabled={isPending}
            onClick={() => socketClient.sendAction("accept_call")}
            className="px-7 py-3 bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white font-extrabold tracking-wider rounded-xl transition shadow-lg text-sm border border-emerald-400"
          >
            ✓ QUIERO
          </button>
          <button
            disabled={isPending}
            onClick={() => socketClient.sendAction("reject_call")}
            className="px-7 py-3 bg-rose-700 hover:bg-rose-600 active:scale-95 text-white font-extrabold tracking-wider rounded-xl transition shadow-lg text-sm border border-rose-500"
          >
            ✕ NO QUIERO
          </button>
        </div>
      )}

      {/* Main Action Bar */}
      <div className="flex items-center gap-2 bg-slate-900/90 backdrop-blur-xl p-2.5 rounded-2xl border border-slate-700 shadow-2xl">
        {/* Truco calls */}
        {actions.canCallTruco && (
          <button
            disabled={isPending}
            onClick={() => socketClient.sendAction("call_truco")}
            className="px-4 py-2.5 bg-amber-600 hover:bg-amber-500 active:scale-95 text-white font-bold rounded-xl transition text-xs tracking-wider border border-amber-400 shadow-md"
          >
            TRUCO
          </button>
        )}
        {actions.canCallRetruco && (
          <button
            disabled={isPending}
            onClick={() => socketClient.sendAction("call_retruco")}
            className="px-4 py-2.5 bg-amber-700 hover:bg-amber-600 active:scale-95 text-amber-50 font-bold rounded-xl transition text-xs tracking-wider border border-amber-500 shadow-md"
          >
            RETRUCO
          </button>
        )}
        {actions.canCallValeCuatro && (
          <button
            disabled={isPending}
            onClick={() => socketClient.sendAction("call_vale_cuatro")}
            className="px-4 py-2.5 bg-rose-700 hover:bg-rose-600 active:scale-95 text-white font-black rounded-xl transition text-xs tracking-wider border border-rose-400 shadow-md"
          >
            VALE CUATRO
          </button>
        )}

        {/* Envido calls */}
        {actions.canCallEnvido && (
          <button
            disabled={isPending}
            onClick={() => socketClient.sendAction("call_envido")}
            className="px-3.5 py-2.5 bg-blue-700/80 hover:bg-blue-600 active:scale-95 text-blue-50 font-semibold rounded-xl transition text-xs tracking-wide border border-blue-500/50"
          >
            ENVIDO
          </button>
        )}
        {actions.canCallRealEnvido && (
          <button
            disabled={isPending}
            onClick={() => socketClient.sendAction("call_real_envido")}
            className="px-3.5 py-2.5 bg-blue-800/80 hover:bg-blue-700 active:scale-95 text-blue-50 font-semibold rounded-xl transition text-xs tracking-wide border border-blue-500/50"
          >
            REAL ENVIDO
          </button>
        )}
        {actions.canCallFaltaEnvido && (
          <button
            disabled={isPending}
            onClick={() => socketClient.sendAction("call_falta_envido")}
            className="px-3.5 py-2.5 bg-indigo-800 hover:bg-indigo-700 active:scale-95 text-indigo-100 font-bold rounded-xl transition text-xs tracking-wide border border-indigo-500"
          >
            FALTA ENVIDO
          </button>
        )}

        {/* Fold */}
        {actions.canFold && (
          <button
            disabled={isPending}
            onClick={() => socketClient.sendAction("fold")}
            className="px-3.5 py-2.5 bg-slate-800 hover:bg-slate-700 active:scale-95 text-slate-300 hover:text-white font-medium rounded-xl transition text-xs tracking-wide border border-slate-600"
          >
            AL MAZO
          </button>
        )}

        {/* Signals Radial Menu Button */}
        {gameState.config.mode === "2V2" && (
          <button
            onClick={() => setSignalMenuOpen(true)}
            className="px-3.5 py-2.5 bg-amber-900/60 hover:bg-amber-800 text-amber-300 font-semibold rounded-xl transition text-xs border border-amber-600/50"
          >
            😉 SEÑAS [Q]
          </button>
        )}
      </div>
    </div>
  );
};
