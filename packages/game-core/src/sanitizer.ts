import {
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
    envido: state.envido,
    truco: state.truco,
    pendingCall: state.pendingCall,
    punishment: state.punishment,
    roundNumber: state.roundNumber,
    winnerTeamId: state.winnerTeamId,
    version: state.version,
    availableActions: {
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
    envidoIdle &&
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
    envido: state.envido,
    truco: state.truco,
    pendingCall: state.pendingCall,
    punishment: state.punishment,
    roundNumber: state.roundNumber,
    winnerTeamId: state.winnerTeamId,
    version: state.version,
    availableActions
  };
}
