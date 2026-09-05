import {
  AvailableActions,
  GamePhase,
  InternalGameState,
  PlayerGameView
} from "./game-state.js";
import { PlayerId, PlayerPublicDto } from "./player.js";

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
  const publicPlayers: PlayerPublicDto[] = state.players.map(p => ({
    id: p.id,
    displayName: p.displayName,
    teamId: p.teamId,
    seat: p.seat,
    connected: p.connected,
    ready: p.ready,
    cardCount: (state.hands[p.id] || []).length
  }));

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

  // Envido rules: only in 1st trick, before or at my turn, status IDLE, and Truco not active
  const isTrickOne = state.currentRound.trickNumber === 1;
  const envidoIdle = state.envido.status === "IDLE";
  const canInitiateEnvido =
    isPlayingHand &&
    isTrickOne &&
    envidoIdle &&
    !hasPendingCall &&
    state.truco.level === "NONE" &&
    isMyTurn;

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
