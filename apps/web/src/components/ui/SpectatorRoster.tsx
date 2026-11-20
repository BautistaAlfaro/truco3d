"use client";

import React, { useState } from "react";
import { socketClient } from "../../network/socket-client";
import { useGameStore } from "../../store/game-store";

export function SpectatorRoster() {
  const roster = useGameStore(state => state.spectatorRoster);
  const gameState=useGameStore(state=>state.gameState);
  const playerId=useGameStore(state=>state.playerId);
  const spectator=useGameStore(state=>state.spectatorSession);
  const [invitation,setInvitation]=useState("");const [pending,setPending]=useState(false);const [error,setError]=useState("");
  const seated=gameState?.players.some(player=>player.id===playerId) && gameState.phase!=="MATCH_END";
  if (!roster) return null;
  return (
    <details className="fixed bottom-28 right-3 z-30 max-w-48 rounded-lg border border-[#C8A96A]/60 bg-[#140e0a]/95 p-2 text-xs text-[#f3e6cc] pointer-events-auto">
      <summary className="cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#C8A96A]">Espectadores ({roster.spectators.length})</summary>
      {spectator?.seat && <p className="mt-2">Vista fija de invitado · asiento {spectator.seat.slot+1}. Sin acceso a manos.</p>}
      {seated && <div className="mt-2 space-y-2"><button type="button" disabled={pending} className="min-h-11 rounded border border-amber-700 px-2" onClick={async()=>{setPending(true);setError("");try{const result=await socketClient.createSpectatorInvitation();const url=new URL("/jugar",window.location.origin);url.hash=new URLSearchParams({watch:result.roomId,invite:result.invitationToken}).toString();setInvitation(url.toString());}catch(e){setError(e instanceof Error?e.message:"No se pudo invitar.");}finally{setPending(false);}}}>{pending?"Reservando...":"Invitar espectador (máx. 3)"}</button>{invitation && <label className="block">Enlace de invitación (vence en 2 min)<input aria-label="Enlace de invitación" className="mt-1 w-full select-text bg-black p-2" readOnly value={invitation} onFocus={event=>event.currentTarget.select()}/></label>}{error && <p role="alert">{error}</p>}</div>}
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
