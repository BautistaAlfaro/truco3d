"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { BookOpen, ChevronDown, ChevronUp, Play, RotateCcw, Sparkles } from "lucide-react";
import { trackEvent } from "../../lib/analytics";
import { useGameStore } from "../../store/game-store";

interface DemoGuideOverlayProps {
  readonly onRestart: () => void;
  readonly isConnecting: boolean;
  readonly errorMessage: string | null;
}

export const DemoGuideOverlay: React.FC<DemoGuideOverlayProps> = ({
  onRestart,
  isConnecting,
  errorMessage
}) => {
  const gameState = useGameStore((s) => s.gameState);
  const playerId = useGameStore((s) => s.playerId);
  const [collapsed, setCollapsed] = useState(false);
  const completedStepRef = useRef<Set<number>>(new Set());

  const envidoStatus = gameState?.envido.status ?? "IDLE";
  const trucoLevel = gameState?.truco.level ?? "NONE";
  const roundEnded =
    gameState?.phase === "ROUND_END" ||
    gameState?.phase === "MATCH_END" ||
    (gameState?.roundNumber ?? 1) > 1;
  const isMyTurn = gameState?.currentTurnPlayerId === playerId;

  let stepNumber = 1;
  let stepTitle = "Tenés 33 de Envido";
  let stepBody =
    "Recibiste 1, 7 y 6 de Espadas: el puntaje máximo del Envido (7 + 6 + 20 = 33). Cuando sea tu turno, tocá ENVIDO o FALTA ENVIDO.";

  if (roundEnded) {
    stepNumber = 4;
    stepTitle = "¡Mano Perfecta Completada!";
    stepBody =
      "Ya viste cómo se combinan 33 de Envido con el Ancho de Espadas y el 7 de Espadas en una mesa 2v2 real.";
  } else if (trucoLevel !== "NONE") {
    stepNumber = 3;
    stepTitle = "Jugá tus Cartas en las Bazas";
    stepBody =
      "El 1 de Espadas (Ancho) y el 7 de Espadas dominan la mesa. Tocá una carta para tirarla al paño y ganar 2 de 3 bazas.";
  } else if (envidoStatus !== "IDLE") {
    stepNumber = 2;
    stepTitle = "¡Ahora Cantá Truco!";
    stepBody =
      "Con el 1 y el 7 de Espadas tenés dos de las tres mejores cartas del juego. Tocá TRUCO [T] para subir la apuesta.";
  }

  useEffect(() => {
    if (!completedStepRef.current.has(stepNumber)) {
      completedStepRef.current.add(stepNumber);
      if (stepNumber === 4) {
        trackEvent("demo_completed", { mode: "2V2" });
      } else if (stepNumber > 1) {
        trackEvent("demo_step_completed", { step: stepNumber });
      }
    }
  }, [stepNumber]);

  return (
    <aside
      aria-label="Guía de La Mano Perfecta"
      className="fixed top-3 left-3 z-30 w-[calc(100vw-24px)] max-w-[300px] sm:max-w-sm pulperia-panel rounded-xl border-[#8d603b] text-[#f5e6ca] shadow-2xl pointer-events-auto"
    >
      <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-[#8d603b]/40">
        <div className="flex items-center gap-2 min-w-0">
          <Sparkles className="w-4 h-4 text-[#ff9b54] shrink-0" />
          <div className="truncate">
            <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#ff9b54]">
              La Mano Perfecta · Paso {stepNumber}/4
            </div>
            <h1 className="text-base sm:text-lg font-display uppercase tracking-wide truncate text-[#f5e6ca]">{stepTitle}</h1>
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onRestart}
            disabled={isConnecting}
            title="Reiniciar Mano Perfecta"
            aria-label="Reiniciar Mano Perfecta"
            className="p-1.5 rounded-lg text-[#bfa984] hover:text-[#f3e6cc] hover:bg-[#2a1810] disabled:opacity-40 transition"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            aria-label={collapsed ? "Expandir guía" : "Minimizar guía"}
            className="p-1.5 rounded-lg text-[#bfa984] hover:text-[#f3e6cc] hover:bg-[#2a1810] transition"
          >
            {collapsed ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {!collapsed && (
        <div className="p-3.5 space-y-3 text-xs leading-relaxed">
          {errorMessage ? (
            <div className="p-2.5 rounded-xl bg-[#5e141e]/60 border border-[#c59b4f]/50 text-[#f3e6cc]">
              <p>{errorMessage}</p>
              <button
                type="button"
                onClick={onRestart}
                className="mt-2 px-3 py-1.5 rounded-lg bg-[#0f3b28] border border-[#c59b4f]/60 font-bold text-[11px]"
              >
                Reintentar conexión
              </button>
            </div>
          ) : isConnecting && !gameState ? (
            <p className="text-[#d7c6a5]">Preparando la mesa 2v2 con Don Renzo y repartiendo tus cartas...</p>
          ) : (
            <>
              <p className="text-[#e7d9bd]">{stepBody}</p>

              {!roundEnded && (
                <div className="px-2.5 py-1.5 rounded-xl bg-[#1a0f0a]/80 border border-[#c59b4f]/30 text-[11px] font-mono text-[#e3be74]">
                  {isMyTurn
                    ? "Tu turno: elegí un canto abajo o tocá una carta."
                    : "Esperando jugada de los bots en la mesa..."}
                </div>
              )}

              <div className="flex flex-wrap gap-2 pt-1">
                <Link
                  href="/jugar"
                  onClick={() => trackEvent("demo_cta_jugar_clicked", { step: stepNumber })}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-b from-[#164f36] to-[#0b2a1c] border border-[#c59b4f] text-[#f3e6cc] font-bold text-[11px] hover:brightness-110 transition"
                >
                  <Play className="w-3 h-3" />
                  <span>Jugar Partida Real</span>
                </Link>
                <Link
                  href="/reglas-del-truco"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#271710] border border-[#c59b4f]/45 text-[#e3be74] font-semibold text-[11px] hover:bg-[#362016] transition"
                >
                  <BookOpen className="w-3 h-3" />
                  <span>Academia</span>
                </Link>
              </div>
            </>
          )}
        </div>
      )}
    </aside>
  );
};
