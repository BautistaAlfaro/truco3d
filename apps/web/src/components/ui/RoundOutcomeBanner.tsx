"use client";

import React, { useEffect, useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, Film, ShieldCheck, Trophy, XCircle } from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import { useGameStore } from "../../store/game-store";
import {
  clearPersistedSession,
  formatTrucoCall,
  socketClient
} from "../../network/socket-client";
import { trackEvent } from "../../lib/analytics";
import { recordMatchOutcome } from "../../lib/player-stats";
import { viralClipRecorder } from "../../lib/viral-clip-recorder";
import { pickTrucoQuip } from "../../presentation/truco-quips";
import { RematchControls } from "./RematchControls";
import { AuthModal } from "./AuthModal";

const SUIT_LABELS: Record<string, string> = {
  ESPADA: "Espada",
  BASTO: "Basto",
  ORO: "Oro",
  COPA: "Copa"
};

export const RoundOutcomeBanner: React.FC = () => {
  const gameState = useGameStore((s) => s.gameState);
  const playerId = useGameStore((s) => s.playerId);
  const resetGame = useGameStore((s) => s.resetGame);
  const { user, openAuthModal } = useAuth();
  const recordedMatchKeyRef = useRef<string | null>(null);
  const [clipStatus, setClipStatus] = useState<string | null>(null);

  useEffect(() => {
    if (!gameState || gameState.phase !== "MATCH_END") return;
    const key = `${gameState.roomId}_${gameState.version}`;
    if (recordedMatchKeyRef.current === key) return;
    recordedMatchKeyRef.current = key;
    const localPlayer = gameState.players.find((p) => p.id === playerId);
    const localTeamId = localPlayer?.teamId ?? "team_a";
    const won = gameState.winnerTeamId === localTeamId;
    const had33 =
      playerId != null && gameState.envido.declaredValues?.[playerId] === 33;
    recordMatchOutcome(won, had33);
  }, [gameState, playerId]);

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

  const trucoPoints = gameState.truco.pointsAtStake || 1;
  const trucoLevelLabel =
    gameState.truco.level !== "NONE"
      ? formatTrucoCall(gameState.truco.level)
      : "Mano simple";

  const envidoState = gameState.envido;
  const envidoPlayed =
    envidoState.status === "ACCEPTED" || envidoState.status === "REJECTED";
  const envidoWinnerTeamId = envidoState.pointsAwardedToTeamId;
  const envidoWonByMe = envidoWinnerTeamId === localTeamId;
  const envidoPoints =
    envidoState.pointsAtStake || envidoState.pointsIfDeclined || 0;
  const declaredEntries = Object.entries(envidoState.declaredValues || {});

  const teamA = gameState.teams.find((t) => t.id === "team_a");
  const teamB = gameState.teams.find((t) => t.id === "team_b");
  const myTeamScore =
    localTeamId === "team_a" ? teamA?.score ?? 0 : teamB?.score ?? 0;
  const oppTeamScore =
    localTeamId === "team_a" ? teamB?.score ?? 0 : teamA?.score ?? 0;

  const handleReturnToLobby = () => {
    if (!isMatchEnd) {
      trackEvent("match_abandoned", {
        mode: gameState.config.mode,
        stage: "round_end"
      });
    }
    clearPersistedSession();
    socketClient.disconnect();
    resetGame();
    socketClient.connect();
  };

  const isVictoryBanner = isMatchEnd ? wonMatch : wonRound;
  const topBorderClass = isVictoryBanner
    ? "border-t-emerald-400"
    : isRoundTie && !isMatchEnd
    ? "border-t-[#c59b4f]"
    : "border-t-rose-500";

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-x-0 top-4 z-30 flex justify-center pointer-events-none select-none px-4"
    >
      <div
        className={`pulperia-panel rounded-2xl p-4 sm:p-5 max-w-md w-full text-[#f3e6cc] pointer-events-auto border-t-2 ${topBorderClass}`}
      >
        <div className="text-center mb-3">
          {isMatchEnd ? (
            <div>
              <div className="flex items-center justify-center gap-2 mb-1">
                {wonMatch ? (
                  <Trophy className="w-6 h-6 text-[#e3be74]" />
                ) : (
                  <AlertTriangle className="w-6 h-6 text-rose-400" />
                )}
                <span
                  className={`text-2xl font-serif font-black tracking-wider uppercase ${
                    wonMatch ? "text-[#e3be74]" : "text-rose-300"
                  }`}
                >
                  {wonMatch ? "¡PARTIDA GANADA!" : "¡PARTIDA PERDIDA!"}
                </span>
              </div>
              <p className="text-xs text-[#bfa984] font-serif">
                Fin del encuentro a {gameState.config.targetScore} puntos
              </p>
            </div>
          ) : (
            <div>
              <div className="flex items-center justify-center gap-2">
                {wonRound ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                ) : !isRoundTie ? (
                  <XCircle className="w-5 h-5 text-rose-400" />
                ) : null}
                <span
                  className={`text-lg font-serif font-extrabold tracking-wide uppercase ${
                    wonRound
                      ? "text-emerald-300"
                      : isRoundTie
                      ? "text-[#e3be74]"
                      : "text-rose-300"
                  }`}
                >
                  {wonRound
                    ? "¡MANO GANADA!"
                    : isRoundTie
                    ? "¡MANO EMPATADA!"
                    : "¡MANO PERDIDA!"}
                </span>
              </div>

              <div className="mt-1.5 flex items-center justify-center gap-2 text-[10px]">
                <span className="px-2 py-0.5 rounded bg-[#18110d] border border-[#8d603b]/60 text-[#c1b7a5]">
                  Mano #{gameState.roundNumber} · {trucoLevelLabel}
                </span>
                {!isRoundTie && (
                  <span
                    className={`px-2 py-0.5 rounded border font-bold ${
                      wonRound
                        ? "bg-[#193225] border-emerald-400/50 text-emerald-200"
                        : "bg-[#4f1219] border-rose-400/50 text-rose-200"
                    }`}
                  >
                    +{trucoPoints} {trucoPoints === 1 ? "pto" : "pts"}{" "}
                    {wonRound ? "Nosotros" : "Ellos"}
                  </span>
                )}
              </div>
              {!isRoundTie && (
                <p className="mt-2 text-[11px] italic text-[#dec69f]">
                  &ldquo;{pickTrucoQuip(wonRound ? "ROUND_WIN" : "ROUND_LOSS", gameState.roundNumber)}&rdquo;
                </p>
              )}
            </div>
          )}
        </div>

        {/* Bazas Breakdown */}
        <div className="pulperia-card-inset rounded-xl p-3 space-y-2 mb-3">
          <span className="text-[10px] font-bold text-[#ff9b54] uppercase tracking-[0.2em] block">
            Resultado de las Bazas
          </span>
          <div className="grid grid-cols-3 gap-2 text-center">
            {[1, 2, 3].map((bazaNum) => {
              const trick = tricks.find((t) => t.trickNumber === bazaNum);
              if (!trick) {
                return (
                  <div
                    key={bazaNum}
                    className="bg-[#120a06]/80 border border-[#c59b4f]/15 rounded-lg p-2 text-[#bfa984]/60 text-xs flex flex-col justify-center"
                  >
                    <span className="font-semibold text-[11px]">
                      {bazaNum}ª Baza
                    </span>
                    <span className="text-[10px] italic">No jugada</span>
                  </div>
                );
              }

              const isTie = trick.winnerTeamId === "TIE";
              const isLocalTrickWin = trick.winnerTeamId === localTeamId;
              const winnerPlayer = gameState.players.find(
                (p) => p.id === trick.winnerPlayerId
              );
              const winningTrickCard = trick.cards.find(
                (c) => c.playerId === trick.winnerPlayerId
              );

              const cardText = winningTrickCard
                ? `${winningTrickCard.card.value} de ${
                    SUIT_LABELS[winningTrickCard.card.suit] ||
                    winningTrickCard.card.suit
                  }`
                : null;

              return (
                <div
                  key={bazaNum}
                  className={`border rounded-lg p-2 flex flex-col justify-center text-xs ${
                    isTie
                      ? "bg-[#382711]/70 border-[#c59b4f]/60 text-[#e3be74]"
                      : isLocalTrickWin
                      ? "bg-[#0f3b28]/75 border-emerald-400/50 text-emerald-200"
                      : "bg-[#4f1219]/75 border-rose-400/50 text-rose-200"
                  }`}
                >
                  <span className="font-bold text-[10px] font-mono">
                    {bazaNum}ª BAZA
                  </span>
                  <span className="font-bold text-xs mt-0.5">
                    {isTie
                      ? "Parda (Empate)"
                      : isLocalTrickWin
                      ? "Nosotros"
                      : "Ellos"}
                  </span>
                  {cardText && (
                    <span
                      className="text-[10px] opacity-85 truncate font-serif"
                      title={cardText}
                    >
                      ({cardText})
                    </span>
                  )}
                  {winnerPlayer && !isTie && (
                    <span className="text-[9px] text-[#f3e6cc]/75 truncate mt-0.5 font-mono">
                      {winnerPlayer.displayName}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Envido Summary */}
        {envidoPlayed && envidoPoints > 0 && (
          <div className="pulperia-card-inset rounded-lg px-3 py-2 mb-3 text-xs space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-[#bfa984] font-medium">Tanto Envido:</span>
              <span
                className={`font-semibold ${
                  envidoWonByMe ? "text-emerald-300" : "text-rose-300"
                }`}
              >
                {envidoWonByMe
                  ? `+${envidoPoints} pts para Nosotros`
                  : `+${envidoPoints} pts para Ellos`}
              </span>
            </div>
            {declaredEntries.length > 0 && (
              <div className="flex flex-wrap gap-2 text-[10px] font-mono text-[#e3be74]/90">
                {declaredEntries.map(([pid, pts]) => {
                  const pName =
                    gameState.players.find((p) => p.id === pid)?.displayName ||
                    "Jugador";
                  return (
                    <span
                      key={pid}
                      className="px-1.5 py-0.5 rounded bg-[#120a06] border border-[#c59b4f]/25"
                    >
                      {pName}: {pts}
                    </span>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Score Summary Bar */}
        <div className="flex items-center justify-between pt-2 border-t border-[#c59b4f]/20 text-xs text-[#bfa984]">
          <div className="flex items-center gap-2 font-mono">
            <span className="font-bold text-emerald-300">
              Nosotros: {myTeamScore}
            </span>
            <span className="text-[#c59b4f]/60">vs</span>
            <span className="font-bold text-rose-300">Ellos: {oppTeamScore}</span>
          </div>
          <span className="text-[10px] text-[#e3be74] font-mono font-medium">
            {isMatchEnd ? "Encuentro concluido" : "Repartiendo siguiente mano..."}
          </span>
        </div>

        {isMatchEnd && !user && (
          <div className="mt-3 rounded-xl bg-black/55 border border-[#C8A96A]/25 px-3 py-2.5 flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2 min-w-0">
              <ShieldCheck className="w-4 h-4 text-[#C8A96A] shrink-0" />
              <div className="min-w-0">
                <p className="text-[11px] font-display tracking-wider uppercase text-[#f5e6ca] truncate">
                  ¿Querés guardar esta partida?
                </p>
                <p className="text-[10px] text-stone-400 truncate">
                  Migrá tus victorias y racha sin perder el progreso.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                openAuthModal(
                  "Iniciá sesión para conservar tus victorias, rachas y puntos de esta partida."
                )
              }
              className="px-2.5 py-1.5 rounded-lg bg-[#C8A96A]/20 hover:bg-[#C8A96A]/35 border border-[#C8A96A]/45 text-[#f5e6ca] font-display text-[11px] tracking-wider uppercase transition shrink-0"
            >
              Guardar progreso
            </button>
          </div>
        )}

        {isMatchEnd && (
          <div className="mt-4 pt-3 border-t border-[#c59b4f]/25 flex flex-col gap-2">
            <RematchControls />
            <button
              type="button"
              onClick={() => {
                const caption = wonMatch ? "¡VICTORIA EN LA PULPERÍA!" : "¡PARTIDA DE INFARTO!";
                setClipStatus("Procesando clip 9:16...");
                void viralClipRecorder.exportVerticalClip(caption).then((ok) => {
                  setClipStatus(ok ? "Clip 9:16 descargado." : "Sin buffer de video disponible.");
                });
              }}
              className="w-full py-2 px-4 rounded-xl bg-[#26160d] hover:bg-[#382114] border border-[#c59b4f]/45 text-[#e3be74] font-mono text-xs flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <Film className="w-3.5 h-3.5" />
              <span>Guardar Clip Viral 9:16 (15s)</span>
            </button>
            {clipStatus && (
              <p className="text-center text-[10px] font-mono text-[#e3be74]/85">{clipStatus}</p>
            )}
            <button
              type="button"
              onClick={handleReturnToLobby}
              className="w-full py-2.5 px-4 rounded-xl pulperia-baize-surface hover:brightness-110 text-[#f3e6cc] font-serif font-black text-xs transition tracking-[0.16em] uppercase"
            >
              Volver al Salón Principal
            </button>
          </div>
        )}
      </div>
      {isMatchEnd && <AuthModal />}
    </div>
  );
};
