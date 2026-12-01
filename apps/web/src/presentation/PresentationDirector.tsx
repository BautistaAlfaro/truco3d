"use client";

import React, { useEffect, useRef } from "react";
import { useGameStore } from "../store/game-store";
import { presentationBus, TrucoCallLevel, EnvidoCallType } from "./presentation-bus";

export const PresentationDirector: React.FC = () => {
  const gameState = useGameStore((s) => s.gameState);
  const localPlayerId = useGameStore((s) => s.playerId);

  const prevTurnRef = useRef<string | null>(null);
  const prevRoundNumberRef = useRef<number | null>(null);
  const prevTrickCardCountRef = useRef<number>(0);
  const prevTricksCountRef = useRef<number>(0);
  const prevTrucoLevelRef = useRef<string>("NONE");
  const prevTrucoStatusRef = useRef<string>("IDLE");
  const prevEnvidoCallsLengthRef = useRef<number>(0);
  const prevEnvidoStatusRef = useRef<string>("IDLE");
  const prevRoundWinnerRef = useRef<string | null>(null);
  const prevMatchWinnerRef = useRef<string | null>(null);
  const prevPunishmentStageRef = useRef<string | null>(null);
  const prevValeCuatroAcceptedRef = useRef<boolean>(false);
  const prevEnvido33RoundRef = useRef<number | null>(null);
  const clipCueTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (clipCueTimerRef.current) {
        clearTimeout(clipCueTimerRef.current);
        clipCueTimerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!gameState) return;

    const round = gameState.currentRound;

    // 1. Round Started / New Deal
    if (gameState.roundNumber !== prevRoundNumberRef.current) {
      prevRoundNumberRef.current = gameState.roundNumber;
      prevTrickCardCountRef.current = 0;
      prevTricksCountRef.current = 0;
      prevTrucoLevelRef.current = "NONE";
      prevTrucoStatusRef.current = "IDLE";
      prevEnvidoCallsLengthRef.current = 0;
      prevEnvidoStatusRef.current = "IDLE";
      prevRoundWinnerRef.current = null;
      prevValeCuatroAcceptedRef.current = false;

      presentationBus.emit("ROUND_STARTED", {
        roundNumber: gameState.roundNumber,
        dealerPlayerId: gameState.dealerPlayerId,
        manoPlayerId: gameState.manoPlayerId
      });

      presentationBus.emit("CARD_DEALT", {
        roundNumber: gameState.roundNumber
      });
    }

    // 2. Turn Change
    if (gameState.currentTurnPlayerId && gameState.currentTurnPlayerId !== prevTurnRef.current) {
      const prevTurn = prevTurnRef.current;
      prevTurnRef.current = gameState.currentTurnPlayerId;

      presentationBus.emit("TURN_CHANGED", {
        previousTurnPlayerId: prevTurn,
        currentTurnPlayerId: gameState.currentTurnPlayerId,
        isLocalTurn: gameState.currentTurnPlayerId === localPlayerId
      });
    }

    if (round) {
      // 3. Card Played onto Table
      const currentTrickCards = round.currentTrickCards || [];
      if (currentTrickCards.length > prevTrickCardCountRef.current) {
        const newlyPlayed = currentTrickCards[currentTrickCards.length - 1];
        if (newlyPlayed) {
          presentationBus.emit("CARD_PLAYED", {
            playerId: newlyPlayed.playerId,
            card: newlyPlayed.card,
            trickNumber: round.trickNumber,
            isLocalPlayer: newlyPlayed.playerId === localPlayerId
          });
        }
      }
      prevTrickCardCountRef.current = currentTrickCards.length;

      // 4. Trick Resolved
      const tricks = round.tricks || [];
      if (tricks.length > prevTricksCountRef.current) {
        const newlyResolvedTrick = tricks[tricks.length - 1];
        if (newlyResolvedTrick) {
          const isTie = newlyResolvedTrick.winnerTeamId === "TIE";
          presentationBus.emit("TRICK_RESOLVED", {
            trickNumber: newlyResolvedTrick.trickNumber,
            winnerPlayerId: newlyResolvedTrick.winnerPlayerId,
            winnerTeamId: isTie ? null : newlyResolvedTrick.winnerTeamId,
            isTie
          });
        }
      }
      prevTricksCountRef.current = tricks.length;

      // 5. Round Winner / Round Outcome
      if (round.roundWinnerTeamId && round.roundWinnerTeamId !== prevRoundWinnerRef.current) {
        prevRoundWinnerRef.current = round.roundWinnerTeamId;
        presentationBus.emit("ROUND_OUTCOME", {
          winnerTeamId: round.roundWinnerTeamId,
          pointsAwarded: gameState.truco?.pointsAtStake || 1
        });
      }
    }

    // 6. Truco State Transitions
    const truco = gameState.truco;
    if (truco) {
      if (truco.level !== "NONE" && truco.level !== prevTrucoLevelRef.current) {
        prevTrucoLevelRef.current = truco.level;
        let level: TrucoCallLevel = "truco";
        if (truco.level === "RETRUCO") level = "retruco";
        if (truco.level === "VALE_CUATRO") level = "vale_cuatro";

        const callerId = truco.calledByPlayerId || "";
        presentationBus.emit("TRUCO_CALLED", {
          callerPlayerId: callerId,
          level,
          isLocalPlayer: callerId === localPlayerId
        });
      }

      if (truco.status !== prevTrucoStatusRef.current) {
        if (truco.status === "ACCEPTED" || truco.status === "REJECTED") {
          presentationBus.emit("CALL_RESPONSE", {
            responderPlayerId: gameState.currentTurnPlayerId || "",
            accepted: truco.status === "ACCEPTED",
            callCategory: "truco"
          });
        }
        prevTrucoStatusRef.current = truco.status;
      }
    }

    // 7. Envido State Transitions
    const envido = gameState.envido;
    if (envido) {
      const calls = envido.calls || [];
      if (calls.length > prevEnvidoCallsLengthRef.current) {
        const lastCall = calls[calls.length - 1];
        let callType: EnvidoCallType = "envido";
        if (lastCall === "REAL_ENVIDO") callType = "real_envido";
        if (lastCall === "FALTA_ENVIDO") callType = "falta_envido";

        const callerId = envido.callerPlayerId || "";
        presentationBus.emit("ENVIDO_CALLED", {
          callerPlayerId: callerId,
          callType,
          isLocalPlayer: callerId === localPlayerId
        });
      }
      prevEnvidoCallsLengthRef.current = calls.length;

      if (envido.status !== prevEnvidoStatusRef.current) {
        if (envido.status === "ACCEPTED" || envido.status === "REJECTED") {
          presentationBus.emit("CALL_RESPONSE", {
            responderPlayerId: gameState.currentTurnPlayerId || "",
            accepted: envido.status === "ACCEPTED",
            callCategory: "envido"
          });
        }
        prevEnvidoStatusRef.current = envido.status;
      }
    }

    // 8. Match Outcome
    if (gameState.winnerTeamId && gameState.winnerTeamId !== prevMatchWinnerRef.current) {
      prevMatchWinnerRef.current = gameState.winnerTeamId;
      const teamA = gameState.teams.find((t) => t.id === "team_a");
      const teamB = gameState.teams.find((t) => t.id === "team_b");
      presentationBus.emit("MATCH_OUTCOME", {
        winnerTeamId: gameState.winnerTeamId,
        scoreTeamA: teamA?.score || 0,
        scoreTeamB: teamB?.score || 0
      });
    }

    // 9. Russian Roulette Punishment Stage
    if (gameState.punishment && gameState.punishment.animationStage !== prevPunishmentStageRef.current) {
      prevPunishmentStageRef.current = gameState.punishment.animationStage;
      presentationBus.emit("PUNISHMENT_TRIGGERED", {
        targetPlayerId: gameState.punishment.targetPlayerId,
        stage: gameState.punishment.animationStage,
        result: gameState.punishment.result
      });
      if (gameState.punishment.animationStage === "TRIGGER_PULLED") {
        const caption =
          gameState.punishment.result === "ELIMINATED"
            ? "¡RULETA RUSA FATAL!"
            : "¡SOBREVIÓ AL TAMBOR!";
        if (clipCueTimerRef.current) clearTimeout(clipCueTimerRef.current);
        clipCueTimerRef.current = setTimeout(() => {
          useGameStore.getState().setViralClipCue({ caption, triggeredAt: Date.now() });
        }, 3000);
      }
    }

    // 10. Viral Clip Peak Triggers (3s delayed cue for Vale Cuatro accepted & Envido 33)
    const valeCuatroAccepted =
      gameState.truco?.level === "VALE_CUATRO" && gameState.truco?.status === "ACCEPTED";
    if (valeCuatroAccepted && !prevValeCuatroAcceptedRef.current) {
      prevValeCuatroAcceptedRef.current = true;
      if (clipCueTimerRef.current) clearTimeout(clipCueTimerRef.current);
      clipCueTimerRef.current = setTimeout(() => {
        useGameStore
          .getState()
          .setViralClipCue({ caption: "¡QUIERO VALE CUATRO!", triggeredAt: Date.now() });
      }, 3000);
    }

    const declared33 =
      gameState.envido?.declaredValues &&
      Object.values(gameState.envido.declaredValues).some((v) => v === 33);
    if (declared33 && prevEnvido33RoundRef.current !== gameState.roundNumber) {
      prevEnvido33RoundRef.current = gameState.roundNumber;
      if (clipCueTimerRef.current) clearTimeout(clipCueTimerRef.current);
      clipCueTimerRef.current = setTimeout(() => {
        useGameStore
          .getState()
          .setViralClipCue({ caption: "¡33 DE ENVIDO!", triggeredAt: Date.now() });
      }, 3000);
    }
  }, [gameState, localPlayerId]);

  return null;
};
