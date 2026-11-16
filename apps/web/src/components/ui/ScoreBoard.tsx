"use client";

import React from "react";
import { Settings } from "lucide-react";
import { useGameStore } from "../../store/game-store";
import {
  formatEnvidoCall,
  formatTrucoCall
} from "../../network/socket-client";

export const ScoreBoard: React.FC = () => {
  const gameState = useGameStore((s) => s.gameState);
  const playerId = useGameStore((s) => s.playerId);
  const roomCode = useGameStore((s) => s.roomCode);
  const setSettingsOpen = useGameStore((s) => s.setSettingsOpen);

  if (!gameState) return null;

  const localPlayer = gameState.players.find((p) => p.id === playerId);
  const localTeamId = localPlayer?.teamId ?? "team_a";
  const oppTeamId = localTeamId === "team_a" ? "team_b" : "team_a";

  const myTeam = gameState.teams.find((t) => t.id === localTeamId);
  const oppTeam = gameState.teams.find((t) => t.id === oppTeamId);

  const myScore = myTeam?.score ?? 0;
  const oppScore = oppTeam?.score ?? 0;
  const target = gameState.config.targetScore;

  const currentRound = gameState.currentRound;
  const tricks = currentRound?.tricks || [];
  const activeTrickNumber = currentRound?.trickNumber ?? 1;

  const turnPlayer = gameState.players.find(
    (p) => p.id === gameState.currentTurnPlayerId
  );
  const isMyTurn = gameState.currentTurnPlayerId === playerId;
  const isTurnTeamMine = turnPlayer?.teamId === localTeamId;

  const getStageLabel = (pts: number) => {
    if (target === 30) {
      return pts > 15 ? "BUENAS" : "MALAS";
    }
    return "A 15";
  };

  const truco = gameState.truco;
  const envido = gameState.envido;

  const activeEnvidoLabel =
    envido.calls.length > 0
      ? formatEnvidoCall(envido.calls[envido.calls.length - 1])
      : "Envido";

  const envidoBadgeText =
    envido.status === "PENDING_RESPONSE"
      ? `${activeEnvidoLabel} · Pendiente`
      : envido.status === "ACCEPTED"
      ? `Envido ${
          envido.pointsAwardedToTeamId === localTeamId ? "Nos" : "Ellos"
        } (+${envido.pointsAtStake})`
      : envido.status === "REJECTED"
      ? `Envido No (+${envido.pointsIfDeclined})`
      : null;

  const trucoBadgeText =
    truco.level !== "NONE"
      ? truco.status === "PENDING_RESPONSE"
        ? `${formatTrucoCall(truco.level)} · Pendiente (${truco.pointsAtStake} pts)`
        : truco.status === "REJECTED"
        ? `${formatTrucoCall(truco.level)} · No Quiero`
        : `${formatTrucoCall(truco.level)} · ${truco.pointsAtStake} pts`
      : null;

  const turnHeadline =
    gameState.phase === "ROUND_END"
      ? "Mano finalizada"
      : gameState.phase === "MATCH_END"
      ? "Partida concluida"
      : gameState.phase === "DEALING"
      ? "Repartiendo naipes..."
      : isMyTurn
      ? gameState.availableActions.canAcceptCall ||
        gameState.availableActions.canRejectCall
        ? "Tu turno · Respondé el canto"
        : "Tu turno · Jugá o cantá"
      : turnPlayer
      ? `Turno de ${turnPlayer.displayName}`
      : "En espera";

  return (
    <aside
      aria-label="Tanteador de la Partida"
      className="fixed top-4 right-4 z-20 flex flex-col gap-2 select-none pointer-events-auto"
    >
      <div className="pulperia-panel rounded-2xl p-3.5 text-[#f3e6cc] w-[280px]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#c59b4f]/25 pb-2 mb-2.5">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono tracking-[0.2em] text-[#c59b4f] font-bold uppercase">
              Sala {roomCode || "—"}
            </span>
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#0f3b28] border border-[#c59b4f]/40 text-[#f3e6cc] font-mono">
              {target} PTS
            </span>
          </div>

          <button
            type="button"
            aria-label="Configuración"
            title="Configuración"
            onClick={() => setSettingsOpen(true)}
            className="p-1 rounded-lg text-[#bfa984] hover:text-[#f3e6cc] hover:bg-[#2a1810] transition"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>

        {/* Prominent Active Turn Banner */}
        <div
          role="status"
          aria-live="polite"
          className={`mb-2.5 px-2.5 py-1.5 rounded-xl border flex items-center justify-between gap-2 text-[11px] font-mono transition-colors ${
            isMyTurn && gameState.phase === "PLAYING_HAND"
              ? "bg-[#0f3b28]/90 border-[#c59b4f] text-[#f3e6cc] shadow-[0_0_16px_rgba(197,155,79,0.28)]"
              : "bg-[#120a06]/85 border-[#c59b4f]/30 text-[#e3be74]"
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`w-2 h-2 rounded-full shrink-0 ${
                isMyTurn && gameState.phase === "PLAYING_HAND"
                  ? "bg-emerald-400 animate-pulse shadow-[0_0_8px_rgba(52,211,153,0.9)]"
                  : isTurnTeamMine
                  ? "bg-emerald-400/70"
                  : "bg-[#c59b4f]"
              }`}
            />
            <span className="truncate font-bold">{turnHeadline}</span>
          </div>
          {!isMyTurn && turnPlayer && gameState.phase === "PLAYING_HAND" && (
            <span
              className={`text-[9px] px-1.5 py-0.5 rounded shrink-0 border ${
                isTurnTeamMine
                  ? "bg-[#0f3b28]/70 border-emerald-400/40 text-emerald-200"
                  : "bg-[#4f1219]/70 border-rose-400/40 text-rose-200"
              }`}
            >
              {isTurnTeamMine ? "Nos" : "Ellos"}
            </span>
          )}
        </div>

        {/* Nos vs Ellos Scores */}
        <div className="grid grid-cols-2 gap-3 text-center">
          <div className="flex flex-col border-r border-[#c59b4f]/20 pr-2">
            <div className="flex items-center justify-center gap-1">
              <span className="text-[11px] tracking-wider font-bold text-emerald-300">
                NOSOTROS
              </span>
              <span className="text-[9px] font-mono text-[#bfa984]">
                ({getStageLabel(myScore)})
              </span>
            </div>
            <span className="text-3xl font-serif font-black tabular-nums text-[#f3e6cc] mt-0.5">
              {myScore}
            </span>
          </div>

          <div className="flex flex-col pl-2">
            <div className="flex items-center justify-center gap-1">
              <span className="text-[11px] tracking-wider font-bold text-rose-300">
                ELLOS
              </span>
              <span className="text-[9px] font-mono text-[#bfa984]">
                ({getStageLabel(oppScore)})
              </span>
            </div>
            <span className="text-3xl font-serif font-black tabular-nums text-[#d7c6a5] mt-0.5">
              {oppScore}
            </span>
          </div>
        </div>

        {/* Hand / Trick Winner Breakdown (Baza 1 / 2 / 3) */}
        <div className="mt-2.5 pt-2.5 border-t border-[#c59b4f]/20">
          <div className="flex items-center justify-between mb-1.5 text-[10px] font-mono uppercase tracking-[0.16em] text-[#bfa984]">
            <span>Mano #{gameState.roundNumber}</span>
            <span className="text-[#c59b4f]">Bazas</span>
          </div>

          <div className="grid grid-cols-3 gap-1.5" aria-label="Bazas de la mano">
            {[1, 2, 3].map((bazaNum) => {
              const trick = tricks.find((t) => t.trickNumber === bazaNum);
              const isCurrent =
                !trick &&
                activeTrickNumber === bazaNum &&
                gameState.phase === "PLAYING_HAND";

              let boxClass =
                "bg-[#120a06]/80 border-[#c59b4f]/20 text-[#bfa984]/60";
              let winnerText = isCurrent ? "En juego" : "—";
              let ariaText = `Baza ${bazaNum}: ${
                isCurrent ? "En juego" : "Pendiente"
              }`;

              if (trick) {
                if (trick.winnerTeamId === localTeamId) {
                  boxClass =
                    "bg-[#0f3b28]/85 border-emerald-400/60 text-emerald-200";
                  winnerText = "Nosotros";
                  ariaText = `Baza ${bazaNum}: Ganada por Nosotros`;
                } else if (trick.winnerTeamId === oppTeamId) {
                  boxClass =
                    "bg-[#4f1219]/85 border-rose-400/60 text-rose-200";
                  winnerText = "Ellos";
                  ariaText = `Baza ${bazaNum}: Ganada por Ellos`;
                } else {
                  boxClass =
                    "bg-[#3b2810]/85 border-[#c59b4f]/80 text-[#f3e6cc]";
                  winnerText = "Parda";
                  ariaText = `Baza ${bazaNum}: Parda (Empate)`;
                }
              } else if (isCurrent) {
                boxClass =
                  "bg-[#1c100a] border-[#c59b4f]/55 border-dashed text-[#e3be74]";
              }

              return (
                <div
                  key={bazaNum}
                  title={ariaText}
                  aria-label={ariaText}
                  className={`rounded-lg border px-1.5 py-1 text-center transition-all ${boxClass}`}
                >
                  <span className="block text-[9px] font-mono opacity-80">
                    {bazaNum}ª Baza
                  </span>
                  <span className="block text-[10px] font-bold truncate">
                    {winnerText}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Active Truco & Envido Stake Badges */}
        {(trucoBadgeText || envidoBadgeText) && (
          <div className="mt-2 pt-2 border-t border-[#c59b4f]/15 flex flex-wrap items-center gap-1.5 text-[10px] font-mono">
            {trucoBadgeText && (
              <span
                className={`px-2 py-0.5 rounded border ${
                  truco.status === "PENDING_RESPONSE"
                    ? "bg-[#3b2810] border-[#e3be74] text-[#f3e6cc] animate-pulse"
                    : "bg-[#2a1810] border-[#c59b4f]/50 text-[#e3be74]"
                }`}
              >
                {trucoBadgeText}
              </span>
            )}
            {envidoBadgeText && (
              <span
                className={`px-2 py-0.5 rounded border ${
                  envido.status === "PENDING_RESPONSE"
                    ? "bg-[#0f3b28] border-[#e3be74] text-[#f3e6cc] animate-pulse"
                    : envido.pointsAwardedToTeamId === localTeamId
                    ? "bg-[#0f3b28]/70 border-emerald-400/45 text-emerald-200"
                    : "bg-[#261410] border-[#c59b4f]/35 text-[#bfa984]"
                }`}
              >
                {envidoBadgeText}
              </span>
            )}
          </div>
        )}
      </div>
    </aside>
  );
};
