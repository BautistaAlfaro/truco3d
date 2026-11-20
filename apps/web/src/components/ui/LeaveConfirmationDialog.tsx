"use client";

import React, { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { isLeaveConfirmationOpen, settleLeaveConfirmation, subscribeLeaveConfirmation, getConfirmActiveLeave, setConfirmActiveLeave } from "../../lib/leave-confirmation";
import { socketClient } from "../../network/socket-client";
import { useGameStore } from "../../store/game-store";

export function LeaveConfirmationDialog() {
  const open = useSyncExternalStore(subscribeLeaveConfirmation, isLeaveConfirmationOpen, () => false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open || !dialogRef.current) return;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const dialog = dialogRef.current;
    dialog.showModal();
    cancelRef.current?.focus();
    return () => {
      dialog.close();
      if (previousFocus?.isConnected) previousFocus.focus();
    };
  }, [open]);
  useEffect(() => () => settleLeaveConfirmation(false), []);
  return (
    <dialog ref={dialogRef} aria-labelledby="leave-confirm-title" aria-describedby="leave-confirm-description" onCancel={event => { event.preventDefault(); settleLeaveConfirmation(false); }} className="w-[calc(100%-2rem)] max-w-sm rounded-xl border border-[#C8A96A] bg-[#140e0a] p-5 text-[#f3e6cc] backdrop:bg-black/75">
      <h2 id="leave-confirm-title" className="text-xl font-serif">¿Abandonar la partida?</h2>
      <p id="leave-confirm-description" className="mt-3 text-sm">La mano sigue en juego. Si salís ahora, el servidor registrará un abandono de esta partida.</p>
      <div className="mt-5 flex flex-wrap gap-3">
        <button ref={cancelRef} type="button" onClick={() => settleLeaveConfirmation(false)} className="rounded border border-[#C8A96A] px-3 py-2 focus-visible:outline focus-visible:outline-2">Seguir jugando</button>
        <button type="button" data-agent-confirm="Abandona la partida activa y registra el abandono" onClick={() => settleLeaveConfirmation(true)} className="rounded border border-red-300 bg-red-950 px-3 py-2 text-red-100 focus-visible:outline focus-visible:outline-2">Sí, abandonar</button>
      </div>
    </dialog>
  );
}

export function LeaveTableControl() {
  const roomId = useGameStore(state => state.roomId);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (!roomId) return null;
  const leave = async () => {
    setPending(true); setError(null);
    try { await socketClient.leaveRoom(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "No se pudo salir de la mesa."); }
    finally { setPending(false); }
  };
  return <div className="fixed bottom-28 left-3 z-30 max-w-48 text-xs pointer-events-auto">
    <button type="button" disabled={pending} onClick={() => { void leave(); }} className="rounded border border-[#C8A96A] bg-[#140e0a]/95 px-3 py-2 text-[#f3e6cc] focus-visible:outline focus-visible:outline-2">{pending ? "Saliendo…" : "Salir de la mesa"}</button>
    {error && <p role="alert" className="mt-2 rounded bg-[#140e0a] p-2 text-red-200">{error}</p>}
  </div>;
}

export function LeaveConfirmationPreference() {
  const [enabled, setEnabled] = useState(true);
  useEffect(() => setEnabled(getConfirmActiveLeave()), []);
  return <label className="mt-3 flex items-center justify-between gap-3 text-xs text-[#f3e6cc]">
    Confirmar al abandonar una mano activa
    <input type="checkbox" checked={enabled} onChange={event => { setEnabled(event.target.checked); setConfirmActiveLeave(event.target.checked); }} className="h-4 w-4 accent-[#C8A96A]" />
  </label>;
}
