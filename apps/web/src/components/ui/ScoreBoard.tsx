"use client";

import React from "react";
import { Settings } from "lucide-react";
import { useGameStore } from "../../store/game-store";
import { formatTrucoCall } from "../../network/socket-client";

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

  const turnPlayer = gameState.players.find(
    (p) => p.id === gameState.currentTurnPlayerId
  );
  const isMyTurn = gameState.currentTurnPlayerId === playerId;

  const getStageLabel = (pts: number) => {
    if (target === 30) {
      return pts > 15 ? "BUENAS" : "MALAS";
    }
    return "A 15";
  };

  const trucoLevel = gameState.truco.level;
  const trucoStatus = gameState.truco.status;

  return (
    <aside
      aria-label="Tanteador de la Partida"
      className="fixed top-4 right-4 z-20 flex flex-col gap-2 select-none pointer-events-auto"
    >
      <div className="pulperia-panel rounded-2xl p-3.5 text-[#f3e6cc] min-w-[260px]">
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

        {/* Hand / Round Pips (Bazas) */}
        <div className="mt-2.5 pt-2.5 border-t border-[#c59b4f]/20 flex items-center justify-between">
          <span className="text-[10px] font-mono uppercase tracking-[0.18em] text-[#bfa984]">
            Mano #{gameState.roundNumber} · Bazas
          </span>
          <div className="flex items-center gap-2" aria-label="Bazas de la mano">
            {[1, 2, 3].map((bazaNum) => {
              const trick = tricks.find((t) => t.trickNumber === bazaNum);
              let pipClass = "bg-[#120a06] border-[#c59b4f]/30";
              let pipTitle = `Baza ${bazaNum}: Pendiente`;

              if (trick) {
                if (trick.winnerTeamId === localTeamId) {
                  pipClass =
                    "bg-[#185a3e] border-emerald-300 shadow-[0_0_8px_rgba(52,211,153,0.65)]";
                  pipTitle = `Baza ${bazaNum}: Ganada por Nosotros`;
                } else if (trick.winnerTeamId === oppTeamId) {
                  pipClass =
                    "bg-[#8f2532] border-rose-300 shadow-[0_0_8px_rgba(244,63,94,0.6)]";
                  pipTitle = `Baza ${bazaNum}: Ganada por Ellos`;
                } else {
                  pipClass =
                    "bg-[#c59b4f] border-[#f3e6cc] shadow-[0_0_8px_rgba(197,155,79,0.65)]";
                  pipTitle = `Baza ${bazaNum}: Parda`;
                }
              }

              return (
                <div
                  key={bazaNum}
                  title={pipTitle}
                  aria-label={pipTitle}
                  className={`w-3.5 h-3.5 rounded-full border transition-all ${pipClass}`}
                />
              );
            })}
          </div>
        </div>

        {/* Turn & Stake Strip */}
        <div className="mt-2 pt-2 border-t border-[#c59b4f]/15 flex items-center justify-between gap-2 text-[10px] font-mono">
          <span
            className={`truncate font-bold ${
              isMyTurn ? "text-emerald-300" : "text-[#bfa984]"
            }`}
          >
            {isMyTurn
              ? "● TU TURNO"
              : turnPlayer
              ? `○ Turno: ${turnPlayer.displayName}`
              : "En espera"}
          </span>

          {trucoLevel !== "NONE" && trucoStatus !== "REJECTED" && (
            <span className="px-1.5 py-0.5 rounded bg-[#2a1810] border border-[#c59b4f]/45 text-[#e3be74] shrink-0">
              {formatTrucoCall(trucoLevel)} ({gameState.truco.pointsAtStake})
            </span>
          )}
        </div>
      </div>
    </aside>
  );
};
