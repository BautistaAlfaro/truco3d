import { calculateFlor } from "./envido.js";
import { florPending } from "./flor.js";
﻿import {
  AvailableActions,
  GamePhase,
  InternalGameState,
  PlayerGameView
} from "./game-state.js";
import { PlayerId, PlayerPublicDto } from "./player.js";

function buildPublicPlayers(state: InternalGameState): PlayerPublicDto[] {
  return state.players.map((p) => ({
    id: p.id,
    displayName: p.displayName,
    teamId: p.teamId,
    seat: p.seat,
    connected: p.connected,
    ready: p.ready,
    cardCount: (state.hands[p.id] || []).length
  }));
}

export function buildSpectatorView(state: InternalGameState): PlayerGameView {
  return {
    roomId: state.roomId,
    phase: state.phase,
    config: state.config,
    players: buildPublicPlayers(state),
    teams: state.teams,
    dealerPlayerId: state.dealerPlayerId,
    manoPlayerId: state.manoPlayerId,
    currentTurnPlayerId: state.currentTurnPlayerId,
    myHand: [],
    currentRound: state.currentRound,
    ...(state.flor ? {flor:state.flor} : {}),
    envido: state.envido,
    truco: state.truco,
    pendingCall: state.pendingCall,
    punishment: state.punishment,
    roundNumber: state.roundNumber,
    winnerTeamId: state.winnerTeamId,
    version: state.version,
    availableActions: {
      ...(state.config.withFlor ? {canCallFlor:false,canPassFlor:false,canCallContraflor:false,canCallContraflorAlResto:false} : {}),
      canPlayCard: false,
      playableCardIds: [],
      canCallEnvido: false,
      canCallRealEnvido: false,
      canCallFaltaEnvido: false,
      canCallTruco: false,
      canCallRetruco: false,
      canCallValeCuatro: false,
      canAcceptCall: false,
      canRejectCall: false,
      canFold: false
    }
  };
}

export function buildPlayerView(
  state: InternalGameState,
  playerId: PlayerId
): PlayerGameView {
  const player = state.players.find(p => p.id === playerId);
  if (!player) {
    throw new Error(`Player ${playerId} not found in game state`);
  }

  const myHand = state.hands[playerId] || [];
  const playerTeamId = player.teamId;

  // Build public player list (card counts only, never private cards)
  const publicPlayers = buildPublicPlayers(state);

  const isMyTurn = state.currentTurnPlayerId === playerId;
  const isPlayingHand = state.phase === GamePhase.PLAYING_HAND;
  const hasPendingCall = state.pendingCall !== null;

  // Check if my team is the one awaiting response
  const isAwaitingMyTeam =
    (state.pendingCall?.type === "ENVIDO" && state.envido.responderTeamId === playerTeamId) ||
    (state.pendingCall?.type === "TRUCO" && state.truco.awaitingResponseFromTeamId === playerTeamId);

  // Play card rules
  const canPlayCard = isPlayingHand && isMyTurn && !hasPendingCall && myHand.length > 0;
  const playableCardIds = canPlayCard ? myHand.map(c => c.id) : [];

  // Envido remains available to a player until that player has played their
  // first card in trick one. The challenged team may also interrupt Truco.
  const isTrickOne = state.currentRound.trickNumber === 1;
  const noPreviousTricks = state.currentRound.tricks.length === 0;
  const hasPlayedFirstCard = state.currentRound.currentTrickCards.some(card => card.playerId === playerId);
  const isPieIn2v2 =
    state.players.length !== 4 ||
    (() => {
      const manoIdx = state.players.findIndex(p => p.id === state.manoPlayerId);
      const playerIdx = state.players.findIndex(p => p.id === playerId);
      return manoIdx >= 0 && playerIdx >= 0 && (playerIdx - manoIdx + 4) % 4 >= 2;
    })();
  const envidoIdle = state.envido.status === "IDLE";
  const canInterruptPendingTrucoWithEnvido =
    state.pendingCall?.type === "TRUCO" &&
    state.truco.status === "PENDING_RESPONSE" &&
    state.truco.awaitingResponseFromTeamId === playerTeamId &&
    !hasPlayedFirstCard;
  const canInitiateEnvido =
    isPlayingHand &&
    isTrickOne &&
    noPreviousTricks &&
    !hasPlayedFirstCard &&
    isPieIn2v2 &&
    envidoIdle &&
    (!state.flor || state.flor.status === "NONE") &&
    ((!hasPendingCall && state.truco.level === "NONE" && isMyTurn) || canInterruptPendingTrucoWithEnvido);

  const canCallEnvido = canInitiateEnvido;
  const canCallRealEnvido = canInitiateEnvido;
  const canCallFaltaEnvido = canInitiateEnvido;

  // Truco calls:
  const canInitiateTruco =
    isPlayingHand &&
    !hasPendingCall &&
    state.truco.level === "NONE" &&
    isMyTurn;

  const canCallRetruco =
    isPlayingHand &&
    ((hasPendingCall && state.pendingCall.type === "TRUCO" && isAwaitingMyTeam && state.truco.level === "TRUCO") ||
      (!hasPendingCall && state.truco.level === "TRUCO" && state.truco.calledByTeamId !== playerTeamId && isMyTurn));

  const canCallValeCuatro =
    isPlayingHand &&
    ((hasPendingCall && state.pendingCall.type === "TRUCO" && isAwaitingMyTeam && state.truco.level === "RETRUCO") ||
      (!hasPendingCall && state.truco.level === "RETRUCO" && state.truco.calledByTeamId !== playerTeamId && isMyTurn));

  const canAcceptCall = hasPendingCall && isAwaitingMyTeam;
  const canRejectCall = hasPendingCall && isAwaitingMyTeam;
  const canFold = isPlayingHand && !hasPendingCall && isMyTurn;

  const availableActions: AvailableActions = {
    canPlayCard,
    playableCardIds,
    canCallEnvido,
    canCallRealEnvido,
    canCallFaltaEnvido,
    canCallTruco: canInitiateTruco,
    canCallRetruco,
    canCallValeCuatro,
    canAcceptCall,
    canRejectCall,
    canFold
  };

  let florActions: Partial<AvailableActions> = {};
  if(state.config.withFlor) {
    florActions={canCallFlor:false,canPassFlor:false,canCallContraflor:false,canCallContraflorAlResto:false};
    if(florPending(state)) {
      florActions={...Object.fromEntries(Object.keys(availableActions).map(key=>[key,key==="playableCardIds"?[]:false])),...florActions};
      if(state.flor!.status==="DECLARING" && isMyTurn) {
        const eligible=calculateFlor(myHand)!==null;
        florActions={...florActions,canCallFlor:eligible,canPassFlor:!eligible};
      } else if(state.flor!.status==="PENDING_RESPONSE" && state.flor!.responderTeamId===playerTeamId && state.flor!.declaredPlayerIds.includes(playerId)) {
        florActions={...florActions,canAcceptCall:true,canRejectCall:true,canCallContraflor:state.flor!.stage==="FLOR",canCallContraflorAlResto:state.flor!.stage!=="CONTRAFLOR_AL_RESTO"};
      }
    }
  }

  return {
    roomId: state.roomId,
    phase: state.phase,
    config: state.config,
    players: publicPlayers,
    teams: state.teams,
    dealerPlayerId: state.dealerPlayerId,
    manoPlayerId: state.manoPlayerId,
    currentTurnPlayerId: state.currentTurnPlayerId,
    myHand,
    currentRound: state.currentRound,
    ...(state.flor ? {flor:state.flor} : {}),
    envido: state.envido,
    truco: state.truco,
    pendingCall: state.pendingCall,
    punishment: state.punishment,
    roundNumber: state.roundNumber,
    winnerTeamId: state.winnerTeamId,
    version: state.version,
    availableActions: {...availableActions,...florActions}
  };
}
