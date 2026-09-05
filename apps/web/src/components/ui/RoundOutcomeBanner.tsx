"use client";

import React from "react";
import { useGameStore } from "../../store/game-store";

const SUIT_LABELS: Record<string, string> = {
  ESPADA: "Espada",
  BASTO: "Basto",
  ORO: "Oro",
  COPA: "Copa"
};

export const RoundOutcomeBanner: React.FC = () => {
  const gameState = useGameStore((s) => s.gameState);
  const playerId = useGameStore((s) => s.playerId);

  if (!gameState) return null;

  const isRoundEnd = gameState.phase === "ROUND_END";
  const isMatchEnd = gameState.phase === "MATCH_END";

  if (!isRoundEnd && !isMatchEnd) return null;

  const localPlayer = gameState.players.find((p) => p.id === playerId);
  const localTeamId = localPlayer?.teamId ?? "team_a";

  const currentRound = gameState.currentRound;
  const tricks = currentRound?.tricks || [];

  const roundWinnerTeamId = currentRound?.roundWinnerTeamId;
  const wonRound = roundWinnerTeamId === localTeamId;
  const isRoundTie = roundWinnerTeamId === null;

  const matchWinnerTeamId = gameState.winnerTeamId;
  const wonMatch = matchWinnerTeamId === localTeamId;

  // Truco points at stake
  const trucoPoints = gameState.truco.pointsAtStake || 1;

  // Envido results
  const envidoState = gameState.envido;
  const envidoPlayed = envidoState.status === "ACCEPTED" || envidoState.status === "REJECTED";
  const envidoWinnerTeamId = envidoState.pointsAwardedToTeamId;
  const envidoWonByMe = envidoWinnerTeamId === localTeamId;
  const envidoPoints = envidoState.pointsAtStake || envidoState.pointsIfDeclined || 0;

  // Teams score
  const teamA = gameState.teams.find((t) => t.id === "team_a");
  const teamB = gameState.teams.find((t) => t.id === "team_b");
  const myTeamScore = localTeamId === "team_a" ? teamA?.score ?? 0 : teamB?.score ?? 0;
  const oppTeamScore = localTeamId === "team_a" ? teamB?.score ?? 0 : teamA?.score ?? 0;

  return (
    <div className="absolute inset-x-0 top-6 z-30 flex justify-center pointer-events-none select-none px-4 animate-in fade-in slide-in-from-top-4 duration-300">
      <div className="bg-slate-950/92 backdrop-blur-2xl border border-slate-700/80 rounded-2xl shadow-2xl p-5 max-w-lg w-full text-white pointer-events-auto border-t-2 border-t-amber-400/80">
        {/* Header Title */}
        <div className="text-center mb-3">
          {isMatchEnd ? (
            <div>
              <span
                className={`text-2xl font-black tracking-wider uppercase ${
                  wonMatch ? "text-emerald-400" : "text-rose-500"
                }`}
              >
                {wonMatch ? "¡PARTIDA GANADA! 🏆" : "¡PARTIDA PERDIDA!"}
              </span>
              <p className="text-xs text-slate-300 mt-0.5">
                Fin del encuentro a {gameState.config.targetScore} puntos
              </p>
            </div>
          ) : (
            <div>
              <span
                className={`text-xl font-extrabold tracking-wide uppercase ${
                  wonRound ? "text-emerald-400" : isRoundTie ? "text-amber-400" : "text-rose-400"
                }`}
              >
                {wonRound
                  ? `¡MANO GANADA! (+${trucoPoints} ${trucoPoints === 1 ? "pto" : "pts"})`
                  : isRoundTie
                  ? "¡MANO EMPATADA!"
                  : `¡MANO PERDIDA! (+${trucoPoints} ${trucoPoints === 1 ? "pto" : "pts"} para Ellos)`}
              </span>
              <p className="text-xs text-slate-400 mt-0.5">
                Mano #{gameState.roundNumber} completada
              </p>
            </div>
          )}
        </div>

        {/* Bazas Breakdown */}
        <div className="bg-slate-900/80 rounded-xl p-3 border border-slate-800 space-y-2 mb-3">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
            Resultado de las Bazas:
          </span>
          <div className="grid grid-cols-3 gap-2 text-center">
            {[1, 2, 3].map((bazaNum) => {
              const trick = tricks.find((t) => t.trickNumber === bazaNum);
              if (!trick) {
                return (
                  <div
                    key={bazaNum}
                    className="bg-slate-950/50 border border-slate-800/60 rounded-lg p-2 text-slate-600 text-xs flex flex-col justify-center"
                  >
                    <span className="font-semibold">{bazaNum}ª Baza</span>
                    <span className="text-[10px] italic">No jugada</span>
                  </div>
                );
              }

              const isTie = trick.winnerTeamId === "TIE";
              const isLocalTrickWin = trick.winnerTeamId === localTeamId;
              const winnerPlayer = gameState.players.find((p) => p.id === trick.winnerPlayerId);
              const winningTrickCard = trick.cards.find((c) => c.playerId === trick.winnerPlayerId);

              const cardText = winningTrickCard
                ? `${winningTrickCard.card.value} de ${SUIT_LABELS[winningTrickCard.card.suit] || winningTrickCard.card.suit}`
                : null;

              return (
                <div
                  key={bazaNum}
                  className={`border rounded-lg p-2 flex flex-col justify-center text-xs transition-colors ${
                    isTie
                      ? "bg-amber-950/30 border-amber-600/50 text-amber-300"
                      : isLocalTrickWin
                      ? "bg-emerald-950/40 border-emerald-500/50 text-emerald-300"
                      : "bg-rose-950/40 border-rose-500/50 text-rose-300"
                  }`}
                >
                  <span className="font-bold text-[11px]">{bazaNum}ª Baza</span>
                  <span className="font-semibold text-xs mt-0.5">
                    {isTie ? "Parda" : isLocalTrickWin ? "Nosotros" : "Ellos"}
                  </span>
                  {cardText && (
                    <span className="text-[10px] opacity-80 truncate" title={cardText}>
                      ({cardText})
                    </span>
                  )}
                  {winnerPlayer && !isTie && (
                    <span className="text-[9px] text-slate-400 truncate mt-0.5">
                      {winnerPlayer.displayName}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Envido / Extra Points Summary */}
        {envidoPlayed && envidoPoints > 0 && (
          <div className="bg-slate-900/50 border border-slate-800 rounded-lg px-3 py-1.5 mb-3 flex items-center justify-between text-xs">
            <span className="text-slate-400 font-medium">Envido:</span>
            <span
              className={`font-semibold ${
                envidoWonByMe ? "text-emerald-400" : "text-rose-400"
              }`}
            >
              {envidoWonByMe ? `+${envidoPoints} pts para Nosotros` : `+${envidoPoints} pts para Ellos`}
            </span>
          </div>
        )}

        {/* Score Summary Bar */}
        <div className="flex items-center justify-between pt-2 border-t border-slate-800 text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-emerald-400">Nosotros: {myTeamScore}</span>
            <span>vs</span>
            <span className="font-semibold text-rose-400">Ellos: {oppTeamScore}</span>
          </div>
          <span className="text-[11px] text-amber-400/90 font-mono font-medium animate-pulse">
            {isMatchEnd ? "Partida finalizada" : "Mezclando y repartiendo..."}
          </span>
        </div>
      </div>
    </div>
  );
};
