"use client";

import React from "react";
import { SpectatorRoster } from "./SpectatorRoster";
import { HelpCircle, Settings, Users } from "lucide-react";
import { useGameStore } from "../../store/game-store";
import {
  formatEnvidoCall,
  formatTrucoCall
} from "../../network/socket-client";

export const ScoreBoard: React.FC = () => {
  const gameState = useGameStore((s) => s.gameState);
  const playerId = useGameStore((s) => s.playerId);
  const roomCode = useGameStore((s) => s.roomCode);
  const connected = useGameStore((s) => s.connected);
  const latencyMs = useGameStore((s) => s.latencyMs);
  const setSettingsOpen = useGameStore((s) => s.setSettingsOpen);
  const setShortcutsOpen = useGameStore((s) => s.setShortcutsOpen);
  const setCharacterModalOpen = useGameStore((s) => s.setCharacterModalOpen);

  if (!gameState) return null;

  const connectionBadge = !connected ? (
    <span
      role="status"
      aria-label="Reconectando"
      className="text-[9px] px-1.5 py-0.5 rounded border font-mono font-bold whitespace-nowrap shrink-0 bg-rose-950/90 border-rose-400/70 text-rose-200 animate-pulse"
    >
      Reconectando...
    </span>
  ) : latencyMs !== null ? (
    <span
      aria-label={`Latencia ${latencyMs} ms`}
      className={`text-[9px] px-1.5 py-0.5 rounded border font-mono font-bold tabular-nums whitespace-nowrap shrink-0 ${
        latencyMs < 150
          ? "bg-emerald-950/80 border-emerald-400/50 text-emerald-300"
          : latencyMs <= 250
          ? "bg-amber-950/80 border-amber-400/60 text-amber-300"
          : "bg-rose-950/90 border-rose-400/70 text-rose-200 animate-pulse"
      }`}
    >
      {latencyMs}ms
    </span>
  ) : null;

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
    <>
      <SpectatorRoster />
      {/* Mobile Compact Single-Line Top Bar (<768px) */}
      <aside
        aria-label="Marcador Compacto"
        className="md:hidden fixed top-3 inset-x-3 h-11 z-20 rounded-xl bg-[#140e0a]/95 backdrop-blur-md border border-[#C8A96A]/45 px-2.5 flex items-center justify-between gap-2 text-[#f3e6cc] select-none pointer-events-auto shadow-lg"
      >
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="text-[10px] font-mono font-bold text-[#C8A96A] tracking-wider truncate">
            {roomCode || "—"} · {target}P
          </span>
          {connectionBadge}
        </div>

        <div className="flex items-center gap-1.5 font-mono text-xs font-black tabular-nums shrink-0">
          <span className="text-emerald-300">NOS {myScore}</span>
          <span className="text-[#bfa984]">-</span>
          <span className="text-[#e3be74]">{oppScore} ELL</span>
        </div>

        <div className="flex items-center gap-1 shrink-0" aria-label="Bazas">
          {[1, 2, 3].map((bazaNum) => {
            const trick = tricks.find((t) => t.trickNumber === bazaNum);
            const isCurrent =
              !trick &&
              activeTrickNumber === bazaNum &&
              gameState.phase === "PLAYING_HAND";
            let dotClass = "bg-[#3a281a] border-[#C8A96A]/25";
            if (trick) {
              if (trick.winnerTeamId === localTeamId) {
                dotClass = "bg-emerald-400 border-emerald-200";
              } else if (trick.winnerTeamId === oppTeamId) {
                dotClass = "bg-rose-400 border-rose-200";
              } else {
                dotClass = "bg-[#C8A96A] border-[#f3e6cc]";
              }
            } else if (isCurrent) {
              dotClass = "bg-[#ff9b54] border-[#fcd34d] animate-pulse";
            }
            return (
              <span
                key={bazaNum}
                className={`w-2.5 h-2.5 rounded-full border ${dotClass}`}
              />
            );
          })}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            aria-label="Elenco"
            onClick={() => setCharacterModalOpen(true)}
            className="p-1.5 rounded-lg text-[#C8A96A] hover:bg-white/5 transition"
          >
            <Users className="w-4 h-4" />
          </button>
          <button
            type="button"
            aria-label="Configuración móvil"
            onClick={() => setSettingsOpen(true)}
            className="p-1.5 rounded-lg text-[#bfa984] hover:text-[#f3e6cc] hover:bg-white/5 transition"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </aside>

      {/* Mobile Floating Turn Pill above cards in hand */}
      {isMyTurn && gameState.phase === "PLAYING_HAND" && (
        <div className="md:hidden fixed bottom-[174px] left-1/2 -translate-x-1/2 z-20 px-3 py-1 rounded-full bg-[#140e0a]/95 backdrop-blur-md border border-[#C8A96A]/65 text-[11px] font-bold text-[#f3e6cc] flex items-center gap-1.5 shadow-md whitespace-nowrap pointer-events-none">
          <span className="w-1.5 h-1.5 rounded-full bg-[#ff9b54] animate-pulse" />
          <span>{turnHeadline}</span>
        </div>
      )}

      {/* Desktop Full Scoreboard (>=768px) */}
      <aside
        aria-label="Tanteador de la Partida"
        className="hidden md:flex fixed top-4 right-4 z-20 flex-col gap-2 select-none pointer-events-auto"
      >
        <div className="pulperia-panel rounded-xl p-3.5 text-[#f5e6ca] w-[280px]">
          {/* Header */}
          <div className="flex items-center justify-between gap-1.5 border-b border-[#8d603b]/40 pb-2 mb-2.5">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="text-[10px] tracking-[0.2em] text-[#ff9b54] font-bold uppercase truncate">
                Sala {roomCode || "—"}
              </span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#18110d] border border-[#8d603b]/60 text-[#f5e6ca] font-bold tabular-nums shrink-0">
                {target} PTS
              </span>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {connectionBadge}
              <button
                type="button"
                aria-label="Atajos de teclado"
                title="Atajos de teclado (?)"
                onClick={() => setShortcutsOpen(true)}
                className="p-1 rounded-lg text-[#c1b7a5] hover:text-[#f5e6ca] hover:bg-[#312015] transition"
              >
                <HelpCircle className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="Configuración"
                title="Configuración"
                onClick={() => setSettingsOpen(true)}
                className="p-1 rounded-lg text-[#c1b7a5] hover:text-[#f5e6ca] hover:bg-[#312015] transition"
              >
                <Settings className="w-4 h-4" />
              </button>
            </div>
          </div>

        {/* Prominent Active Turn Banner */}
        <div
          role="status"
          aria-live="polite"
          className={`mb-2.5 px-2.5 py-1.5 rounded-lg border flex items-center justify-between gap-2 text-[11px] transition-colors ${
            isMyTurn && gameState.phase === "PLAYING_HAND"
              ? "bg-[#193225]/90 border-[#ff9b54]/80 text-[#f5e6ca] shadow-[0_0_16px_rgba(255,155,84,0.22)]"
              : "bg-[#100c0a]/90 border-[#8d603b]/45 text-[#ff9b54]"
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`w-2 h-2 rounded-full shrink-0 ${
                isMyTurn && gameState.phase === "PLAYING_HAND"
                  ? "bg-[#ff9b54] animate-pulse shadow-[0_0_8px_rgba(255,155,84,0.9)]"
                  : isTurnTeamMine
                  ? "bg-emerald-400/80"
                  : "bg-[#a1744c]"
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
          <div className="flex flex-col border-r border-[#8d603b]/35 pr-2">
            <div className="flex items-center justify-center gap-1">
              <span className="text-[11px] tracking-[0.12em] font-bold text-[#ff9b54]">
                NOSOTROS
              </span>
              <span className="text-[9px] text-[#c1b7a5]">
                ({getStageLabel(myScore)})
              </span>
            </div>
            <span className="text-4xl font-display tabular-nums text-[#f5e6ca] mt-0.5 leading-none">
              {myScore}
            </span>
          </div>

          <div className="flex flex-col pl-2">
            <div className="flex items-center justify-center gap-1">
              <span className="text-[11px] tracking-[0.12em] font-bold text-[#c1b7a5]">
                ELLOS
              </span>
              <span className="text-[9px] text-[#c1b7a5]">
                ({getStageLabel(oppScore)})
              </span>
            </div>
            <span className="text-4xl font-display tabular-nums text-[#dec69f] mt-0.5 leading-none">
              {oppScore}
            </span>
          </div>
        </div>

        {/* Hand / Trick Winner Breakdown (Baza 1 / 2 / 3) */}
        <div className="mt-2.5 pt-2.5 border-t border-[#8d603b]/35">
          <div className="flex items-center justify-between mb-1.5 text-[10px] uppercase tracking-[0.16em] text-[#c1b7a5]">
            <span>Mano #{gameState.roundNumber}</span>
            <span className="text-[#ff9b54] font-bold">Bazas</span>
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
    </>
  );
};
