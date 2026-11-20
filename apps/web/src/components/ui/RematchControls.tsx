"use client";

import React, { useState } from "react";
import { socketClient } from "../../network/socket-client";
import { useGameStore } from "../../store/game-store";
import { getRematchReadiness } from "../../lib/rematch-readiness";

export function RematchControls() {
  const snapshot = useGameStore(state => state.rematchVote);
  const playerId = useGameStore(state => state.playerId);
  const connected = useGameStore(state => state.connected);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const readiness = getRematchReadiness(snapshot, playerId);
  const vote = async () => {
    setPending(true);
    setError(null);
    try { await socketClient.requestRematch(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "No se pudo votar la revancha."); }
    finally { setPending(false); }
  };
  if (!readiness.eligible) return null;
  return (
    <div className="space-y-2">
      <p aria-live="polite" className="text-center text-xs text-[#f3e6cc]">{readiness.readyCount}/{readiness.total} listos para la revancha</p>
      <button type="button" disabled={!connected || pending || readiness.ready} onClick={() => { void vote(); }} className="w-full rounded-xl border border-[#fcd34d]/60 bg-[#92400e] px-4 py-2.5 text-xs font-bold uppercase text-[#fff8ea] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#fcd34d] disabled:opacity-60">
        {pending ? "Confirmando…" : readiness.ready ? "Listo: esperando al resto" : "Quiero revancha"}
      </button>
      {!connected && <p className="text-xs text-[#f3e6cc]">Reconectando: conservamos tu lugar en la mesa.</p>}
      {error && <p role="alert" className="text-xs text-[#fecaca]">{error}</p>}
    </div>
  );
}
