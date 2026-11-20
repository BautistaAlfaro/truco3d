"use client";

import { shouldIgnoreGameShortcut } from "../../lib/game-shortcuts";

import React, { useEffect, useCallback, useRef, useState } from "react";
import { Check, Eye, Flag, Smile, X } from "lucide-react";
import {
  formatEnvidoCall,
  formatTrucoCall,
  socketClient
} from "../../network/socket-client";
import { useGameStore } from "../../store/game-store";
import { audioManager } from "../../presentation/AudioManager";

type ActionType =
  | "call_envido"
  | "call_real_envido"
  | "call_falta_envido"
  | "call_truco"
  | "call_retruco"
  | "call_vale_cuatro"
  | "accept_call"
  | "reject_call"
  | "fold";

export const ActionPanel: React.FC = () => {
  const gameState = useGameStore((s) => s.gameState);
  const pendingActionId = useGameStore((s) => s.pendingActionId);
  const setSignalMenuOpen = useGameStore((s) => s.setSignalMenuOpen);
  const isSignalMenuOpen = useGameStore((s) => s.isSignalMenuOpen);
  const setEmoteWheelOpen = useGameStore((s) => s.setEmoteWheelOpen);
  const isEmoteWheelOpen = useGameStore((s) => s.isEmoteWheelOpen);
  const isChatOpen = useGameStore((s) => s.isChatOpen);
  const isSettingsOpen = useGameStore((s) => s.isSettingsOpen);
  const isCharacterModalOpen = useGameStore((s) => s.isCharacterModalOpen);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const isSubmittingRef = useRef(false);

  const actions = gameState?.availableActions;
  const isPending = pendingActionId !== null || isSubmitting;
  const isResponding = Boolean(
    actions && (actions.canAcceptCall || actions.canRejectCall)
  );

  const handleAction = useCallback(
    (actionType: ActionType) => {
      if (pendingActionId !== null || isSubmittingRef.current) return;
      isSubmittingRef.current = true;
      setIsSubmitting(true);
      audioManager.playUiClick();
      socketClient
        .sendAction(actionType)
        .catch((err) => {
          console.error("Action failed:", err);
        })
        .finally(() => {
          isSubmittingRef.current = false;
          setIsSubmitting(false);
        });
    },
    [pendingActionId]
  );

  // Ergonomic keyboard hotkeys (Space/Y/N/T/E/M; Q handled by SignalRadialMenu)
  useEffect(() => {
    if (!gameState || gameState.phase !== "PLAYING_HAND" || !actions || isPending) {
      return;
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (shouldIgnoreGameShortcut(e)) return;

      if (
        document.activeElement instanceof HTMLInputElement ||
        document.activeElement instanceof HTMLTextAreaElement ||
        (document.activeElement as HTMLElement | null)?.isContentEditable
      ) {
        return;
      }

      if (isSignalMenuOpen || isEmoteWheelOpen || isChatOpen || isSettingsOpen || isCharacterModalOpen) {
        return;
      }

      const key = e.key.toLowerCase();

      if (isResponding) {
        if ((e.code === "Space" || key === "y") && actions.canAcceptCall) {
          e.preventDefault();
          handleAction("accept_call");
        } else if (key === "n" && actions.canRejectCall) {
          e.preventDefault();
          handleAction("reject_call");
        }
      } else {
        if (key === "t") {
          if (actions.canCallTruco) {
            e.preventDefault();
            handleAction("call_truco");
          } else if (actions.canCallRetruco) {
            e.preventDefault();
            handleAction("call_retruco");
          } else if (actions.canCallValeCuatro) {
            e.preventDefault();
            handleAction("call_vale_cuatro");
          }
        } else if (key === "e") {
          if (actions.canCallEnvido) {
            e.preventDefault();
            handleAction("call_envido");
          } else if (actions.canCallRealEnvido) {
            e.preventDefault();
            handleAction("call_real_envido");
          } else if (actions.canCallFaltaEnvido) {
            e.preventDefault();
            handleAction("call_falta_envido");
          }
        } else if (key === "m" && actions.canFold) {
          e.preventDefault();
          handleAction("fold");
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    gameState,
    actions,
    isPending,
    isResponding,
    isSignalMenuOpen,
    isEmoteWheelOpen,
    isChatOpen,
    isSettingsOpen,
    isCharacterModalOpen,
    handleAction
  ]);

  if (!gameState || gameState.phase !== "PLAYING_HAND" || !actions) return null;

  const is2v2 = gameState.config.mode === "2V2";
  const hasMainBarActions =
    actions.canCallTruco ||
    actions.canCallRetruco ||
    actions.canCallValeCuatro ||
    actions.canCallEnvido ||
    actions.canCallRealEnvido ||
    actions.canCallFaltaEnvido ||
    actions.canFold ||
    is2v2 ||
    gameState.phase === "PLAYING_HAND";

  if (!isResponding && !hasMainBarActions) return null;

  const pendingCall = gameState.pendingCall;
  const pendingCallLabel = pendingCall
    ? pendingCall.type === "ENVIDO"
      ? formatEnvidoCall(pendingCall.call)
      : formatTrucoCall(pendingCall.call)
    : null;

  const pendingCallerId =
    pendingCall?.type === "ENVIDO"
      ? gameState.envido.callerPlayerId
      : pendingCall?.type === "TRUCO"
      ? gameState.truco.calledByPlayerId
      : null;

  const pendingCallerName = pendingCallerId
    ? gameState.players.find((p) => p.id === pendingCallerId)?.displayName
    : null;

  const pendingPointsAtStake =
    pendingCall?.type === "ENVIDO"
      ? gameState.envido.pointsAtStake
      : pendingCall?.type === "TRUCO"
      ? gameState.truco.pointsAtStake
      : null;

  const awaitingOpponentResponse =
    !isResponding &&
    (gameState.truco.status === "PENDING_RESPONSE" ||
      gameState.envido.status === "PENDING_RESPONSE");

  return (
    <div
      role="region"
      aria-label="Acciones de Juego"
      className="fixed bottom-2.5 inset-x-2 mx-auto w-fit z-30 flex flex-col items-center gap-1.5 select-none pointer-events-auto max-w-[96vw] sm:bottom-3 sm:max-w-[92vw]"
    >
      {/* Subtle Pending/Response Status Pill */}
      {(isPending || awaitingOpponentResponse) && (
        <div className="px-3 py-1 rounded-lg bg-[#130d09]/95 border border-[#8d603b] text-[10px] font-bold uppercase tracking-[0.16em] text-[#ff9b54] shadow-lg">
          {isPending
            ? "Enviando jugada..."
            : "Esperando respuesta al canto..."}
        </div>
      )}

      {/* Response Bar (Quiero / No Quiero) */}
      {isResponding && (
        <div className="pulperia-panel rounded-xl px-4 py-2.5 flex flex-col items-center gap-2 border-[#ff9b54]/70 shadow-[0_0_30px_rgba(255,155,84,0.18)]">
          {pendingCallLabel && (
            <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.16em]">
              <span className="text-[#ff9b54] font-bold">
                {pendingCallerName
                  ? `${pendingCallerName} cantó ${pendingCallLabel}`
                  : `Canto pendiente: ${pendingCallLabel}`}
              </span>
              {pendingPointsAtStake ? (
                <span className="px-1.5 py-0.5 rounded bg-[#18110d] border border-[#8d603b] text-[#f5e6ca] font-bold">
                  {pendingPointsAtStake} pts
                </span>
              ) : null}
            </div>
          )}

          <div className="flex items-center gap-2.5">
            {actions.canAcceptCall && (
              <button
                type="button"
                disabled={isPending}
                onClick={() => handleAction("accept_call")}
                className="flex items-center gap-2 px-5 py-2 rounded-lg fl-btn-primary active:scale-95 disabled:opacity-40 font-display tracking-wider text-sm transition"
              >
                <Check className="w-4 h-4 text-[#21130b] stroke-[2.75]" />
                <span>QUIERO</span>
                <kbd className="ml-0.5 text-[10px] px-1.5 py-0.5 rounded bg-black/20 text-[#21130b] font-sans font-bold">
                  ESPACIO / Y
                </kbd>
              </button>
            )}

            {actions.canRejectCall && (
              <button
                type="button"
                disabled={isPending}
                onClick={() => handleAction("reject_call")}
                className="flex items-center gap-2 px-5 py-2 rounded-lg bg-gradient-to-b from-[#8f2532] to-[#5e141e] hover:brightness-115 active:scale-95 disabled:opacity-40 text-[#f5e6ca] font-display tracking-wider text-sm border border-[#a37a4f]/60 shadow-lg transition"
              >
                <X className="w-4 h-4 text-rose-200 stroke-[2.5]" />
                <span>NO QUIERO</span>
                <kbd className="ml-0.5 text-[10px] px-1.5 py-0.5 rounded bg-black/40 border border-[#8d603b]/50 text-[#f5e6ca]/90 font-sans font-bold">
                  [N]
                </kbd>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Main Action Bar */}
      {hasMainBarActions && (
        <div className="pulperia-panel rounded-xl px-2.5 py-1.5 sm:px-3 sm:py-2 flex flex-wrap items-center justify-center gap-1.5 sm:gap-2">
          {actions.canCallTruco && (
            <button
              type="button"
              disabled={isPending}
              onClick={() => handleAction("call_truco")}
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg fl-btn-primary active:scale-95 disabled:opacity-40 font-display text-sm tracking-wider shadow-md transition"
            >
              <span>TRUCO</span>
              <kbd className="text-[9px] px-1 py-0.5 rounded bg-[#1a0f0a]/20 font-mono">
                [T]
              </kbd>
            </button>
          )}
          {actions.canCallRetruco && (
            <button
              type="button"
              disabled={isPending}
              onClick={() => handleAction("call_retruco")}
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg fl-btn-primary active:scale-95 disabled:opacity-40 font-display text-sm tracking-wider shadow-md transition"
            >
              <span>RETRUCO</span>
              <kbd className="text-[9px] px-1 py-0.5 rounded bg-black/20 font-sans font-bold">
                [T]
              </kbd>
            </button>
          )}
          {actions.canCallValeCuatro && (
            <button
              type="button"
              disabled={isPending}
              onClick={() => handleAction("call_vale_cuatro")}
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-gradient-to-b from-[#8f2532] to-[#5e141e] hover:brightness-110 active:scale-95 disabled:opacity-40 text-[#f5e6ca] font-display text-sm tracking-wider border border-[#ff9b54] shadow-lg transition"
            >
              <span>VALE CUATRO</span>
              <kbd className="text-[9px] px-1 py-0.5 rounded bg-black/35 font-sans font-bold">
                [T]
              </kbd>
            </button>
          )}

          {actions.canCallEnvido && (
            <button
              type="button"
              disabled={isPending}
              onClick={() => handleAction("call_envido")}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#193225] hover:bg-[#224734] active:scale-95 disabled:opacity-40 text-[#f5e6ca] font-display text-sm tracking-wider border border-[#8d603b] transition"
            >
              <span>ENVIDO</span>
              <kbd className="text-[9px] px-1 py-0.5 rounded bg-black/35 text-[#ff9b54] font-sans font-bold">
                [E]
              </kbd>
            </button>
          )}
          {actions.canCallRealEnvido && (
            <button
              type="button"
              disabled={isPending}
              onClick={() => handleAction("call_real_envido")}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#193225] hover:bg-[#224734] active:scale-95 disabled:opacity-40 text-[#f5e6ca] font-display text-sm tracking-wider border border-[#ff9b54]/70 transition"
            >
              <span>REAL ENVIDO</span>
              <kbd className="text-[9px] px-1 py-0.5 rounded bg-black/35 text-[#ff9b54] font-sans font-bold">
                [E]
              </kbd>
            </button>
          )}
          {actions.canCallFaltaEnvido && (
            <button
              type="button"
              disabled={isPending}
              onClick={() => handleAction("call_falta_envido")}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-gradient-to-b from-[#214734] to-[#13291e] hover:brightness-110 active:scale-95 disabled:opacity-40 text-[#f5e6ca] font-display text-sm tracking-wider border border-[#ff9b54] transition"
            >
              <span>FALTA ENVIDO</span>
              <kbd className="text-[9px] px-1 py-0.5 rounded bg-black/35 text-[#ff9b54] font-sans font-bold">
                [E]
              </kbd>
            </button>
          )}

          {actions.canFold && (
            <button
              type="button"
              disabled={isPending}
              onClick={() => handleAction("fold")}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg fl-btn-secondary active:scale-95 disabled:opacity-40 font-bold text-xs tracking-wider transition"
            >
              <Flag className="w-3.5 h-3.5 text-[#c1b7a5]" />
              <span>AL MAZO</span>
              <kbd className="text-[9px] px-1 py-0.5 rounded bg-black/35 text-[#c1b7a5] font-sans font-bold">
                [M]
              </kbd>
            </button>
          )}

          {is2v2 && (
            <button
              type="button"
              onClick={() => {
                audioManager.playUiClick();
                setSignalMenuOpen(!isSignalMenuOpen);
              }}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg fl-btn-secondary active:scale-95 text-[#ff9b54] font-bold text-xs tracking-wider transition"
            >
              <Eye className="w-3.5 h-3.5 text-[#ff9b54]" />
              <span>SEÑAS</span>
              <kbd className="text-[9px] px-1 py-0.5 rounded bg-black/40 font-sans font-bold text-[#ff9b54]">
                [Q]
              </kbd>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              audioManager.playUiClick();
              setEmoteWheelOpen(!isEmoteWheelOpen);
            }}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg fl-btn-secondary active:scale-95 text-[#ff9b54] font-bold text-xs tracking-wider transition"
          >
            <Smile className="w-3.5 h-3.5 text-[#ff9b54]" />
            <span>GESTOS</span>
            <kbd className="text-[9px] px-1 py-0.5 rounded bg-black/40 font-sans font-bold text-[#ff9b54]">
              [G]
            </kbd>
          </button>
        </div>
      )}
    </div>
  );
};
