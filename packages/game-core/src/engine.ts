import { applyFlor, openingFlor, florPending, FlorOperation } from "./flor.js";
﻿import { Card } from "./card.js";
import { createSpanishDeck, RngFunction, shuffleDeck } from "./deck.js";
import { calculateEnvido, calculateFaltaEnvidoPoints } from "./envido.js";
import { GameError, GameErrorCode } from "./errors.js";
import { GameCommand } from "./game-command.js";
import { GameDomainEvent } from "./game-event.js";
import {
  EnvidoCall,
  GamePhase,
  InternalGameState,
  MatchConfig,
  PlayerGameView,
  RoundState,
  TrickCard,
  TrickResult,
  TrucoCall
} from "./game-state.js";
import { Player, PlayerId } from "./player.js";
import { evaluateTrick, resolveRoundWinner } from "./round-resolver.js";
import { buildPlayerView } from "./sanitizer.js";
import { Team, TeamId } from "./team.js";

export class TrucoEngine {
  private state: InternalGameState;
  private readonly rng: RngFunction;

  constructor(initialState: InternalGameState, rng: RngFunction = Math.random) {
    this.state = initialState;
    this.rng = rng;
  }

  public static createMatch(
    roomId: string,
    players: readonly Player[],
    teams: readonly Team[],
    config: MatchConfig,
    rng: RngFunction = Math.random
  ): TrucoEngine {
    if (players.length < 2) {
      throw new GameError(GameErrorCode.ROOM_NOT_FOUND, "A match requires at least 2 players");
    }

    const sortedPlayers = [...players].sort((a, b) => a.seat - b.seat);
    const dealer = sortedPlayers[0];
    const mano = sortedPlayers.length > 1 ? sortedPlayers[1] : sortedPlayers[0];

    const initialRound: RoundState = {
      roundNumber: 0,
      trickNumber: 1,
      tricks: [],
      currentTrickCards: [],
      roundWinnerTeamId: null
    };

    const initialHands: Record<PlayerId, Card[]> = {};
    for (const player of players) {
      initialHands[player.id] = [];
    }

    const initialState: InternalGameState = {
      roomId,
      phase: GamePhase.STARTING,
      config,
      players: sortedPlayers,
      teams: [...teams],
      dealerPlayerId: dealer.id,
      manoPlayerId: mano.id,
      currentTurnPlayerId: null,
      deck: [],
      hands: initialHands,
      currentRound: initialRound,
      envido: {
        status: "IDLE",
        calls: [],
        callerPlayerId: null,
        callerTeamId: null,
        responderTeamId: null,
        pointsAtStake: 0,
        pointsIfDeclined: 0,
        pointsAwardedToTeamId: null,
        winnerPlayerId: null,
        declaredValues: {}
      },
      truco: {
        level: "NONE",
        status: "IDLE",
        calledByPlayerId: null,
        calledByTeamId: null,
        awaitingResponseFromTeamId: null,
        pointsAtStake: 1,
        pointsIfDeclined: 1
      },
      pendingCall: null,
      punishment: null,
      roundNumber: 0,
      winnerTeamId: null,
      version: 1
    };

    return new TrucoEngine(initialState, rng);
  }

  public getState(): InternalGameState {
    return this.state;
  }

  public getPlayerView(playerId: PlayerId): PlayerGameView {
    return buildPlayerView(this.state, playerId);
  }

  public startNewRound(options?: {
    seededHands?: Record<PlayerId, Card[]>;
    firstDealerPlayerId?: PlayerId;
  }): { state: InternalGameState; events: GameDomainEvent[] } {
    if (this.state.winnerTeamId !== null) {
      throw new GameError(GameErrorCode.MATCH_ALREADY_FINISHED, "Match has already finished");
    }

    const events: GameDomainEvent[] = [];
    const nextRoundNumber = this.state.roundNumber + 1;

    // Rotate dealer and mano if not round 1
    let dealerIndex: number;
    let manoIndex: number;

    if (this.state.roundNumber === 0) {
      dealerIndex = options?.firstDealerPlayerId
        ? this.state.players.findIndex(player => player.id === options.firstDealerPlayerId)
        : 0;
      if (dealerIndex < 0) throw new GameError(GameErrorCode.PLAYER_NOT_FOUND, "Opening dealer not found");
      manoIndex = (dealerIndex + 1) % this.state.players.length;
    } else {
      const currentDealerIdx = this.state.players.findIndex(p => p.id === this.state.dealerPlayerId);
      dealerIndex = (currentDealerIdx + 1) % this.state.players.length;
      manoIndex = (dealerIndex + 1) % this.state.players.length;
    }

    const dealer = this.state.players[dealerIndex];
    const mano = this.state.players[manoIndex];

    // Build deck, reserving any seeded demo hands without duplicates
    const fullDeck = createSpanishDeck();
    const hands: Record<PlayerId, Card[]> = {};
    const seededCardIds = new Set<string>();

    if (options?.seededHands) {
      for (const player of this.state.players) {
        const seeded = options.seededHands[player.id];
        if (!seeded) continue;
        if (seeded.length !== 3) {
          throw new GameError(GameErrorCode.INVALID_GAME_PHASE, "Seeded hand must contain exactly 3 cards");
        }
        const validatedCards: Card[] = [];
        for (const card of seeded) {
          const match = fullDeck.find(d => d.id === card.id);
          if (!match || seededCardIds.has(match.id)) {
            throw new GameError(GameErrorCode.INVALID_GAME_PHASE, `Invalid or duplicate seeded card: ${card.id}`);
          }
          seededCardIds.add(match.id);
          validatedCards.push(match);
        }
        hands[player.id] = validatedCards;
      }
    }

    const availableDeck = fullDeck.filter(c => !seededCardIds.has(c.id));
    const shuffled = shuffleDeck(availableDeck, this.rng);
    let deckIndex = 0;

    // Deal 3 cards starting from mano in seat order for unseeded players
    for (let i = 0; i < this.state.players.length; i++) {
      const playerIdx = (manoIndex + i) % this.state.players.length;
      const player = this.state.players[playerIdx];
      if (!hands[player.id]) {
        hands[player.id] = shuffled.slice(deckIndex, deckIndex + 3);
        deckIndex += 3;
      }
    }

    const remainingDeck = shuffled.slice(deckIndex);

    events.push({
      type: "ROUND_STARTED",
      roundNumber: nextRoundNumber,
      manoPlayerId: mano.id
    });
    events.push({
      type: "CARDS_DEALT",
      roundNumber: nextRoundNumber
    });

    const newRound: RoundState = {
      roundNumber: nextRoundNumber,
      trickNumber: 1,
      tricks: [],
      currentTrickCards: [],
      roundWinnerTeamId: null
    };

    this.state = {
      ...this.state,
      phase: GamePhase.PLAYING_HAND,
      roundNumber: nextRoundNumber,
      dealerPlayerId: dealer.id,
      manoPlayerId: mano.id,
      currentTurnPlayerId: mano.id,
      deck: remainingDeck,
      hands,
      currentRound: newRound,
      envido: {
        status: "IDLE",
        calls: [],
        callerPlayerId: null,
        callerTeamId: null,
        responderTeamId: null,
        pointsAtStake: 0,
        pointsIfDeclined: 0,
        pointsAwardedToTeamId: null,
        winnerPlayerId: null,
        declaredValues: {}
      },
      truco: {
        level: "NONE",
        status: "IDLE",
        calledByPlayerId: null,
        calledByTeamId: null,
        awaitingResponseFromTeamId: null,
        pointsAtStake: 1,
        pointsIfDeclined: 1
      },
      ...(this.state.config.withFlor ? {flor:openingFlor()} : {}),
      pendingCall: this.state.config.withFlor ? {type:"FLOR",call:"FLOR"} : null,
      version: this.state.version + 1
    };

    return { state: this.state, events };
  }

  public playCard(playerId: PlayerId, cardId: string): { state: InternalGameState; events: GameDomainEvent[] } {
    if (this.state.phase !== GamePhase.PLAYING_HAND) {
      throw new GameError(GameErrorCode.INVALID_GAME_PHASE, `Cannot play card in phase ${this.state.phase}`);
    }

    if (this.state.pendingCall !== null) {
      throw new GameError(GameErrorCode.CALL_ALREADY_PENDING, "Cannot play card while a call is pending resolution");
    }

    if (this.state.currentTurnPlayerId !== playerId) {
      throw new GameError(GameErrorCode.NOT_YOUR_TURN, "It is not your turn to play");
    }

    const playerHand = this.state.hands[playerId] || [];
    const cardIndex = playerHand.findIndex(c => c.id === cardId);
    if (cardIndex === -1) {
      throw new GameError(GameErrorCode.CARD_NOT_IN_HAND, `Card ${cardId} is not in player hand`);
    }

    const player = this.state.players.find(p => p.id === playerId);
    if (!player) {
      throw new GameError(GameErrorCode.PLAYER_NOT_FOUND, `Player ${playerId} not found`);
    }

    const playedCard = playerHand[cardIndex];
    const newHand = playerHand.filter((_, idx) => idx !== cardIndex);
    const newHands = {
      ...this.state.hands,
      [playerId]: newHand
    };

    const trickCard: TrickCard = {
      playerId,
      teamId: player.teamId,
      card: playedCard,
      playedAt: Date.now()
    };

    const newCurrentTrickCards = [...this.state.currentRound.currentTrickCards, trickCard];
    const events: GameDomainEvent[] = [
      {
        type: "CARD_PLAYED",
        playerId,
        card: playedCard,
        trickNumber: this.state.currentRound.trickNumber
      }
    ];

    // Check if trick is complete
    const isTrickComplete = newCurrentTrickCards.length === this.state.players.length;

    if (!isTrickComplete) {
      // Advance turn to next seat
      const currentSeatIndex = this.state.players.findIndex(p => p.id === playerId);
      const nextSeatIndex = (currentSeatIndex + 1) % this.state.players.length;
      const nextTurnPlayer = this.state.players[nextSeatIndex];

      this.state = {
        ...this.state,
        hands: newHands,
        currentTurnPlayerId: nextTurnPlayer.id,
        currentRound: {
          ...this.state.currentRound,
          currentTrickCards: newCurrentTrickCards
        },
        version: this.state.version + 1
      };

      return { state: this.state, events };
    }

    // Evaluate completed trick
    const evaluatedTrick = evaluateTrick(
      newCurrentTrickCards.map(tc => ({
        playerId: tc.playerId,
        teamId: tc.teamId,
        card: tc.card
      }))
    );

    const completedTrickResult: TrickResult = {
      trickNumber: this.state.currentRound.trickNumber,
      cards: newCurrentTrickCards,
      winnerPlayerId: evaluatedTrick.winnerPlayerId,
      winnerTeamId: evaluatedTrick.winnerTeamId
    };

    const newTricks = [...this.state.currentRound.tricks, completedTrickResult];
    events.push({
      type: "TRICK_COMPLETED",
      trickNumber: this.state.currentRound.trickNumber,
      winnerTeamId: evaluatedTrick.winnerTeamId,
      winnerPlayerId: evaluatedTrick.winnerPlayerId
    });

    // Check if round winner is decided
    const manoPlayer = this.state.players.find(p => p.id === this.state.manoPlayerId);
    const manoTeamId = manoPlayer ? manoPlayer.teamId : this.state.teams[0].id;
    const roundWinnerTeamId = resolveRoundWinner(
      newTricks.map(t => t.winnerTeamId),
      manoTeamId
    );

    if (roundWinnerTeamId === null && this.state.currentRound.trickNumber < 3) {
      // Next trick
      const nextTrickNumber = (this.state.currentRound.trickNumber + 1) as 1 | 2 | 3;

      // Determine who plays first in next trick:
      // If trick was won by a player, that player plays first.
      // If tied (parda), the player who played FIRST in the tied trick plays first again.
      let nextTurnPlayerId: PlayerId;
      if (evaluatedTrick.winnerPlayerId !== null) {
        nextTurnPlayerId = evaluatedTrick.winnerPlayerId;
      } else {
        nextTurnPlayerId = newCurrentTrickCards[0].playerId;
      }

      this.state = {
        ...this.state,
        hands: newHands,
        currentTurnPlayerId: nextTurnPlayerId,
        currentRound: {
          ...this.state.currentRound,
          trickNumber: nextTrickNumber,
          tricks: newTricks,
          currentTrickCards: []
        },
        version: this.state.version + 1
      };

      return { state: this.state, events };
    }

    // Round has ended!
    const decidedWinnerTeamId = roundWinnerTeamId || manoTeamId;
    const pointsAwarded = this.state.truco.pointsAtStake;

    const newTeams = this.state.teams.map(t => {
      if (t.id === decidedWinnerTeamId) {
        return { ...t, score: t.score + pointsAwarded };
      }
      return t;
    });

    events.push({
      type: "ROUND_COMPLETED",
      roundNumber: this.state.roundNumber,
      winnerTeamId: decidedWinnerTeamId,
      pointsAwarded
    });

    // Check match completion
    const matchWinnerTeamId = this.resolveMatchEndIfReached(newTeams, events);
    const newPhase: GamePhase = matchWinnerTeamId ? GamePhase.MATCH_END : GamePhase.ROUND_END;

    this.state = {
      ...this.state,
      phase: newPhase,
      hands: newHands,
      teams: newTeams,
      currentTurnPlayerId: null,
      winnerTeamId: matchWinnerTeamId,
      currentRound: {
        ...this.state.currentRound,
        tricks: newTricks,
        currentTrickCards: [],
        roundWinnerTeamId: decidedWinnerTeamId
      },
      version: this.state.version + 1
    };

    return { state: this.state, events };
  }

  private resolveMatchEndIfReached(newTeams: Team[], events: GameDomainEvent[]): TeamId | null {
    const matchWinnerTeam = newTeams.find(t => t.score >= this.state.config.targetScore);
    if (!matchWinnerTeam) return null;

    const finalScoreRecord: Record<TeamId, number> = {};
    for (const t of newTeams) {
      finalScoreRecord[t.id] = t.score;
    }

    events.push({
      type: "MATCH_COMPLETED",
      winnerTeamId: matchWinnerTeam.id,
      finalScore: finalScoreRecord
    });

    return matchWinnerTeam.id;
  }

  private getPendingCallAfterEnvido(matchWinnerTeamId: TeamId | null): InternalGameState["pendingCall"] {
    const pendingTruco = this.state.truco;
    if (matchWinnerTeamId || pendingTruco.status !== "PENDING_RESPONSE" || pendingTruco.level === "NONE") {
      return null;
    }

    return { type: "TRUCO", call: pendingTruco.level };
  }

  private getOriginalEnvidoHand(playerId: PlayerId): Card[] {
    const playedCards = [
      ...this.state.currentRound.tricks.flatMap(trick => trick.cards),
      ...this.state.currentRound.currentTrickCards
    ]
      .filter(play => play.playerId === playerId)
      .map(play => play.card);

    const cardsById = new Map((this.state.hands[playerId] || []).map(card => [card.id, card]));
    for (const card of playedCards) {
      cardsById.set(card.id, card);
    }

    return [...cardsById.values()];
  }

  public callEnvido(playerId: PlayerId, call: EnvidoCall): { state: InternalGameState; events: GameDomainEvent[] } {
    if (this.state.flor && this.state.flor.status !== "NONE") throw new GameError(GameErrorCode.INVALID_CALL, "Flor takes priority over Envido");
    if (this.state.phase !== GamePhase.PLAYING_HAND) {
      throw new GameError(GameErrorCode.INVALID_GAME_PHASE, "Cannot call envido outside PLAYING_HAND phase");
    }

    if (
      this.state.currentRound.trickNumber !== 1 ||
      this.state.currentRound.tricks.length > 0
    ) {
      throw new GameError(GameErrorCode.CANNOT_CALL_ENVIDO, "Envido can only be called during the first trick");
    }

    const player = this.state.players.find(p => p.id === playerId);
    if (!player) {
      throw new GameError(GameErrorCode.PLAYER_NOT_FOUND, `Player ${playerId} not found`);
    }

    if (this.state.currentRound.currentTrickCards.some(card => card.playerId === playerId)) {
      throw new GameError(GameErrorCode.CANNOT_CALL_ENVIDO, "A player cannot call Envido after playing their first card");
    }

    if (this.state.players.length === 4) {
      const manoIdx = this.state.players.findIndex(p => p.id === this.state.manoPlayerId);
      const playerIdx = this.state.players.findIndex(p => p.id === playerId);
      const roundOffset = (playerIdx - manoIdx + 4) % 4;
      if (roundOffset < 2) {
        throw new GameError(GameErrorCode.CANNOT_CALL_ENVIDO, "In 2v2, only the last two players (pies) can call Envido");
      }
    }

    const isInterruptingTruco = this.state.pendingCall?.type === "TRUCO";
    if (this.state.envido.status !== "IDLE" || (this.state.pendingCall && !isInterruptingTruco)) {
      throw new GameError(GameErrorCode.CANNOT_CALL_ENVIDO, "Envido cannot be called while another call is pending or after Envido has resolved");
    }

    if (isInterruptingTruco) {
      if (this.state.truco.status !== "PENDING_RESPONSE") {
        throw new GameError(GameErrorCode.CANNOT_CALL_ENVIDO, "Envido can only interrupt a Truco awaiting response");
      }
      if (this.state.truco.awaitingResponseFromTeamId !== player.teamId) {
        throw new GameError(GameErrorCode.NOT_CALL_RESPONDER, "Only the challenged team can interrupt Truco with Envido");
      }
    } else {
      if (this.state.truco.level !== "NONE") {
        throw new GameError(GameErrorCode.CANNOT_CALL_ENVIDO, "Envido must be called before Truco is accepted");
      }
      if (this.state.currentTurnPlayerId !== playerId) {
        throw new GameError(GameErrorCode.NOT_YOUR_TURN, "Only the player whose turn it is can call Envido");
      }
    }

    const opposingTeam = this.state.teams.find(t => t.id !== player.teamId);
    if (!opposingTeam) {
      throw new GameError(GameErrorCode.INVALID_CALL, "Cannot determine opposing team");
    }

    // Points at stake calculation
    let pointsAtStake = 2;
    let pointsIfDeclined = 1;

    if (call === "REAL_ENVIDO") {
      pointsAtStake = 3;
      pointsIfDeclined = 1;
    } else if (call === "FALTA_ENVIDO") {
      pointsAtStake = calculateFaltaEnvidoPoints(
        this.state.config.targetScore,
        this.state.teams[0].score,
        this.state.teams[1].score
      );
      pointsIfDeclined = 1;
    }

    const events: GameDomainEvent[] = [
      {
        type: "ENVIDO_CALLED",
        callerPlayerId: playerId,
        call,
        pointsAtStake
      }
    ];

    this.state = {
      ...this.state,
      pendingCall: { type: "ENVIDO", call },
      envido: {
        ...this.state.envido,
        status: "PENDING_RESPONSE",
        calls: [...this.state.envido.calls, call],
        callerPlayerId: playerId,
        callerTeamId: player.teamId,
        responderTeamId: opposingTeam.id,
        pointsAtStake,
        pointsIfDeclined
      },
      version: this.state.version + 1
    };

    return { state: this.state, events };
  }

  public callTruco(playerId: PlayerId, call: TrucoCall): { state: InternalGameState; events: GameDomainEvent[] } {
    if(florPending(this.state))throw new GameError(GameErrorCode.CALL_ALREADY_PENDING,"Resolve Flor first");
    if (this.state.phase !== GamePhase.PLAYING_HAND) {
      throw new GameError(GameErrorCode.INVALID_GAME_PHASE, "Cannot call truco outside PLAYING_HAND phase");
    }

    const player = this.state.players.find(p => p.id === playerId);
    if (!player) {
      throw new GameError(GameErrorCode.PLAYER_NOT_FOUND, `Player ${playerId} not found`);
    }

    const opposingTeam = this.state.teams.find(t => t.id !== player.teamId);
    if (!opposingTeam) {
      throw new GameError(GameErrorCode.INVALID_CALL, "Cannot determine opposing team");
    }

    let pointsAtStake = 2;
    let pointsIfDeclined = 1;

    if (call === "RETRUCO") {
      if (this.state.truco.level !== "TRUCO") {
        throw new GameError(GameErrorCode.INVALID_CALL, "Cannot call Retruco without Truco");
      }
      pointsAtStake = 3;
      pointsIfDeclined = 2;
    } else if (call === "VALE_CUATRO") {
      if (this.state.truco.level !== "RETRUCO") {
        throw new GameError(GameErrorCode.INVALID_CALL, "Cannot call Vale Cuatro without Retruco");
      }
      pointsAtStake = 4;
      pointsIfDeclined = 3;
    }

    const events: GameDomainEvent[] = [
      {
        type: "TRUCO_CALLED",
        callerPlayerId: playerId,
        call,
        pointsAtStake
      }
    ];

    this.state = {
      ...this.state,
      pendingCall: { type: "TRUCO", call },
      truco: {
        ...this.state.truco,
        level: call,
        status: "PENDING_RESPONSE",
        calledByPlayerId: playerId,
        calledByTeamId: player.teamId,
        awaitingResponseFromTeamId: opposingTeam.id,
        pointsAtStake,
        pointsIfDeclined
      },
      version: this.state.version + 1
    };

    return { state: this.state, events };
  }

  public acceptCall(playerId: PlayerId): { state: InternalGameState; events: GameDomainEvent[] } {
    if(this.state.pendingCall?.type === "FLOR") return this.executeFlor(playerId,"ACCEPT_CALL");
    if (!this.state.pendingCall) {
      throw new GameError(GameErrorCode.NO_PENDING_CALL, "No call pending to accept");
    }

    const player = this.state.players.find(p => p.id === playerId);
    if (!player) {
      throw new GameError(GameErrorCode.PLAYER_NOT_FOUND, `Player ${playerId} not found`);
    }

    const events: GameDomainEvent[] = [];

    if (this.state.pendingCall.type === "ENVIDO") {
      if (this.state.envido.responderTeamId !== player.teamId) {
        throw new GameError(GameErrorCode.NOT_CALL_RESPONDER, "Only the challenged team can accept the call");
      }

      events.push({
        type: "ENVIDO_ACCEPTED",
        responderPlayerId: playerId
      });

      // Calculate envido scores for all players with cards
      const declaredValues: Record<PlayerId, number> = {};
      let highestEnvido = -1;
      let winnerPlayer: Player = this.state.players[0];

      // Mano player has priority in tie
      const manoPlayer = this.state.players.find(p => p.id === this.state.manoPlayerId) || this.state.players[0];

      // Check player values in mano order
      const manoIndex = this.state.players.findIndex(p => p.id === manoPlayer.id);
      for (let i = 0; i < this.state.players.length; i++) {
        const pIdx = (manoIndex + i) % this.state.players.length;
        const p = this.state.players[pIdx];
        const originalHand = this.getOriginalEnvidoHand(p.id);
        const score = calculateEnvido(originalHand);
        declaredValues[p.id] = score;

        if (score > highestEnvido) {
          highestEnvido = score;
          winnerPlayer = p;
        }
      }

      const pointsWon = this.state.envido.pointsAtStake;
      const winnerTeamId = winnerPlayer.teamId;

      const newTeams = this.state.teams.map(t => {
        if (t.id === winnerTeamId) {
          return { ...t, score: t.score + pointsWon };
        }
        return t;
      });

      events.push({
        type: "ENVIDO_RESOLVED",
        winnerPlayerId: winnerPlayer.id,
        winnerTeamId,
        points: pointsWon
      });

      const matchWinnerTeamId = this.resolveMatchEndIfReached(newTeams, events);

      this.state = {
        ...this.state,
        phase: matchWinnerTeamId ? GamePhase.MATCH_END : this.state.phase,
        teams: newTeams,
        pendingCall: this.getPendingCallAfterEnvido(matchWinnerTeamId),
        currentTurnPlayerId: matchWinnerTeamId ? null : this.state.currentTurnPlayerId,
        winnerTeamId: matchWinnerTeamId ?? this.state.winnerTeamId,
        envido: {
          ...this.state.envido,
          status: "ACCEPTED",
          winnerPlayerId: winnerPlayer.id,
          pointsAwardedToTeamId: winnerTeamId,
          declaredValues
        },
        version: this.state.version + 1
      };

      return { state: this.state, events };
    }

    if (this.state.pendingCall.type === "TRUCO") {
      if (this.state.truco.awaitingResponseFromTeamId !== player.teamId) {
        throw new GameError(GameErrorCode.NOT_CALL_RESPONDER, "Only the challenged team can accept truco");
      }

      events.push({
        type: "TRUCO_ACCEPTED",
        responderPlayerId: playerId,
        level: this.state.truco.level as TrucoCall
      });

      this.state = {
        ...this.state,
        pendingCall: null,
        truco: {
          ...this.state.truco,
          status: "ACCEPTED",
          awaitingResponseFromTeamId: null
        },
        version: this.state.version + 1
      };

      return { state: this.state, events };
    }

    return { state: this.state, events };
  }

  public rejectCall(playerId: PlayerId): { state: InternalGameState; events: GameDomainEvent[] } {
    if(this.state.pendingCall?.type === "FLOR") return this.executeFlor(playerId,"REJECT_CALL");
    if (!this.state.pendingCall) {
      throw new GameError(GameErrorCode.NO_PENDING_CALL, "No call pending to reject");
    }

    const player = this.state.players.find(p => p.id === playerId);
    if (!player) {
      throw new GameError(GameErrorCode.PLAYER_NOT_FOUND, `Player ${playerId} not found`);
    }

    const events: GameDomainEvent[] = [];

    if (this.state.pendingCall.type === "ENVIDO") {
      if (this.state.envido.responderTeamId !== player.teamId) {
        throw new GameError(GameErrorCode.NOT_CALL_RESPONDER, "Only challenged team can reject envido");
      }

      const winningTeamId = this.state.envido.callerTeamId!;
      const pointsWon = this.state.envido.pointsIfDeclined;

      const newTeams = this.state.teams.map(t => {
        if (t.id === winningTeamId) {
          return { ...t, score: t.score + pointsWon };
        }
        return t;
      });

      events.push({
        type: "ENVIDO_REJECTED",
        responderPlayerId: playerId,
        pointsAwarded: pointsWon,
        winnerTeamId: winningTeamId
      });

      const matchWinnerTeamId = this.resolveMatchEndIfReached(newTeams, events);

      this.state = {
        ...this.state,
        phase: matchWinnerTeamId ? GamePhase.MATCH_END : this.state.phase,
        teams: newTeams,
        pendingCall: this.getPendingCallAfterEnvido(matchWinnerTeamId),
        currentTurnPlayerId: matchWinnerTeamId ? null : this.state.currentTurnPlayerId,
        winnerTeamId: matchWinnerTeamId ?? this.state.winnerTeamId,
        envido: {
          ...this.state.envido,
          status: "REJECTED",
          pointsAwardedToTeamId: winningTeamId
        },
        version: this.state.version + 1
      };

      return { state: this.state, events };
    }

    if (this.state.pendingCall.type === "TRUCO") {
      if (this.state.truco.awaitingResponseFromTeamId !== player.teamId) {
        throw new GameError(GameErrorCode.NOT_CALL_RESPONDER, "Only challenged team can reject truco");
      }

      const winningTeamId = this.state.truco.calledByTeamId!;
      const pointsWon = this.state.truco.pointsIfDeclined;

      const newTeams = this.state.teams.map(t => {
        if (t.id === winningTeamId) {
          return { ...t, score: t.score + pointsWon };
        }
        return t;
      });

      events.push({
        type: "TRUCO_REJECTED",
        responderPlayerId: playerId,
        pointsAwarded: pointsWon,
        winnerTeamId: winningTeamId
      });

      // Rejecting Truco ends the round immediately
      events.push({
        type: "ROUND_COMPLETED",
        roundNumber: this.state.roundNumber,
        winnerTeamId: winningTeamId,
        pointsAwarded: pointsWon
      });

      const matchWinnerTeamId = this.resolveMatchEndIfReached(newTeams, events);

      this.state = {
        ...this.state,
        phase: matchWinnerTeamId ? GamePhase.MATCH_END : GamePhase.ROUND_END,
        teams: newTeams,
        pendingCall: null,
        currentTurnPlayerId: null,
        winnerTeamId: matchWinnerTeamId ?? this.state.winnerTeamId,
        truco: {
          ...this.state.truco,
          status: "REJECTED"
        },
        currentRound: {
          ...this.state.currentRound,
          roundWinnerTeamId: winningTeamId
        },
        version: this.state.version + 1
      };

      return { state: this.state, events };
    }

    return { state: this.state, events };
  }

  public fold(playerId: PlayerId): { state: InternalGameState; events: GameDomainEvent[] } {
    if(florPending(this.state))throw new GameError(GameErrorCode.CALL_ALREADY_PENDING,"Resolve Flor first");
    if (this.state.phase !== GamePhase.PLAYING_HAND) {
      throw new GameError(GameErrorCode.INVALID_GAME_PHASE, "Cannot fold outside PLAYING_HAND phase");
    }

    const player = this.state.players.find(p => p.id === playerId);
    if (!player) {
      throw new GameError(GameErrorCode.PLAYER_NOT_FOUND, `Player ${playerId} not found`);
    }

    const opposingTeam = this.state.teams.find(t => t.id !== player.teamId);
    if (!opposingTeam) {
      throw new GameError(GameErrorCode.INVALID_CALL, "Cannot determine opposing team");
    }

    const pointsAwarded = this.state.truco.status === "ACCEPTED" ? this.state.truco.pointsAtStake : 1;

    const newTeams = this.state.teams.map(t => {
      if (t.id === opposingTeam.id) {
        return { ...t, score: t.score + pointsAwarded };
      }
      return t;
    });

    const events: GameDomainEvent[] = [
      {
        type: "PLAYER_FOLDED",
        playerId,
        pointsAwarded,
        winnerTeamId: opposingTeam.id
      },
      {
        type: "ROUND_COMPLETED",
        roundNumber: this.state.roundNumber,
        winnerTeamId: opposingTeam.id,
        pointsAwarded
      }
    ];

    const matchWinnerTeamId = this.resolveMatchEndIfReached(newTeams, events);

    this.state = {
      ...this.state,
      phase: matchWinnerTeamId ? GamePhase.MATCH_END : GamePhase.ROUND_END,
      teams: newTeams,
      currentTurnPlayerId: null,
      pendingCall: null,
      winnerTeamId: matchWinnerTeamId ?? this.state.winnerTeamId,
      currentRound: {
        ...this.state.currentRound,
        roundWinnerTeamId: opposingTeam.id
      },
      version: this.state.version + 1
    };

    return { state: this.state, events };
  }

  private executeFlor(playerId: string, operation: FlorOperation) {
    const result=applyFlor(this.state,playerId,operation);this.state=result.state;return result;
  }

  public executeCommand(command: GameCommand): { state: InternalGameState; events: GameDomainEvent[] } {
    switch (command.type) {
      case "CALL_FLOR": case "PASS_FLOR": case "CALL_CONTRAFLOR": case "CALL_CONTRAFLOR_AL_RESTO":
        return this.executeFlor(command.playerId,command.type);
      case "PLAY_CARD":
        return this.playCard(command.playerId, command.cardId);
      case "CALL_ENVIDO":
        return this.callEnvido(command.playerId, "ENVIDO");
      case "CALL_REAL_ENVIDO":
        return this.callEnvido(command.playerId, "REAL_ENVIDO");
      case "CALL_FALTA_ENVIDO":
        return this.callEnvido(command.playerId, "FALTA_ENVIDO");
      case "CALL_TRUCO":
        return this.callTruco(command.playerId, "TRUCO");
      case "CALL_RETRUCO":
        return this.callTruco(command.playerId, "RETRUCO");
      case "CALL_VALE_CUATRO":
        return this.callTruco(command.playerId, "VALE_CUATRO");
      case "ACCEPT_CALL":
        return this.acceptCall(command.playerId);
      case "REJECT_CALL":
        return this.rejectCall(command.playerId);
      case "FOLD":
        return this.fold(command.playerId);
      default: {
        const exhaustiveCheck: never = command;
        throw new Error(`Unhandled command: ${JSON.stringify(exhaustiveCheck)}`);
      }
    }
  }
}
