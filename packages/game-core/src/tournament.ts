export interface TournamentParticipant {
  readonly id: string;
  readonly displayName: string;
  readonly seed: number;
}

export type TournamentMatchStatus = "PENDING" | "READY" | "COMPLETED";

export interface TournamentMatch {
  readonly matchId: string;
  readonly roundIndex: number;
  readonly matchIndex: number;
  readonly playerA: TournamentParticipant | null;
  readonly playerB: TournamentParticipant | null;
  readonly winnerId: string | null;
  readonly status: TournamentMatchStatus;
}

export type TournamentStatus = "OPEN" | "IN_PROGRESS" | "FINISHED";

export interface TournamentBracket {
  readonly id: string;
  readonly name: string;
  readonly maxPlayers: 4 | 8;
  readonly targetScore: 15 | 30;
  readonly status: TournamentStatus;
  readonly participants: readonly TournamentParticipant[];
  readonly rounds: readonly (readonly TournamentMatch[])[];
  readonly championId: string | null;
}

export function createTournamentBracket(
  id: string,
  name: string,
  maxPlayers: 4 | 8 = 4,
  targetScore: 15 | 30 = 15
): TournamentBracket {
  const totalRounds = maxPlayers === 4 ? 2 : 3;
  const rounds: TournamentMatch[][] = [];
  for (let r = 0; r < totalRounds; r++) {
    const matchCount = maxPlayers / Math.pow(2, r + 1);
    const roundMatches: TournamentMatch[] = [];
    for (let m = 0; m < matchCount; m++) {
      roundMatches.push({
        matchId: `${id}_r${r}_m${m}`,
        roundIndex: r,
        matchIndex: m,
        playerA: null,
        playerB: null,
        winnerId: null,
        status: "PENDING"
      });
    }
    rounds.push(roundMatches);
  }

  return {
    id,
    name,
    maxPlayers,
    targetScore,
    status: "OPEN",
    participants: [],
    rounds,
    championId: null
  };
}

export function addTournamentParticipant(
  bracket: TournamentBracket,
  id: string,
  displayName: string
): TournamentBracket {
  if (bracket.status !== "OPEN") {
    throw new Error("El torneo ya no acepta inscripciones.");
  }
  if (bracket.participants.some((p) => p.id === id)) {
    return bracket;
  }
  if (bracket.participants.length >= bracket.maxPlayers) {
    throw new Error("El torneo alcanzó el cupo máximo.");
  }

  const nextParticipants: TournamentParticipant[] = [
    ...bracket.participants,
    { id, displayName, seed: bracket.participants.length + 1 }
  ];

  if (nextParticipants.length < bracket.maxPlayers) {
    return {
      ...bracket,
      participants: nextParticipants
    };
  }

  // Fill round 0 deterministically: 1 vs N, 2 vs N-1, ...
  const firstRoundCount = bracket.maxPlayers / 2;
  const firstRound: TournamentMatch[] = [];
  for (let m = 0; m < firstRoundCount; m++) {
    const playerA = nextParticipants[m]!;
    const playerB = nextParticipants[bracket.maxPlayers - 1 - m]!;
    firstRound.push({
      matchId: `${bracket.id}_r0_m${m}`,
      roundIndex: 0,
      matchIndex: m,
      playerA,
      playerB,
      winnerId: null,
      status: "READY"
    });
  }

  return {
    ...bracket,
    status: "IN_PROGRESS",
    participants: nextParticipants,
    rounds: [firstRound, ...bracket.rounds.slice(1)]
  };
}

export function advanceTournamentMatch(
  bracket: TournamentBracket,
  matchId: string,
  winnerId: string
): TournamentBracket {
  if (bracket.status !== "IN_PROGRESS") {
    throw new Error("El torneo no está en curso.");
  }

  let targetRound = -1;
  let targetMatchIdx = -1;
  let targetMatch: TournamentMatch | null = null;

  for (let r = 0; r < bracket.rounds.length; r++) {
    const idx = bracket.rounds[r]!.findIndex((m) => m.matchId === matchId);
    if (idx !== -1) {
      targetRound = r;
      targetMatchIdx = idx;
      targetMatch = bracket.rounds[r]![idx]!;
      break;
    }
  }

  if (!targetMatch) {
    throw new Error(`Partido de torneo no encontrado: ${matchId}`);
  }
  if (targetMatch.status !== "READY") {
    throw new Error("El partido todavía no está listo o ya finalizó.");
  }

  const winnerParticipant =
    targetMatch.playerA?.id === winnerId
      ? targetMatch.playerA
      : targetMatch.playerB?.id === winnerId
        ? targetMatch.playerB
        : null;

  if (!winnerParticipant) {
    throw new Error("El ganador indicado no pertenece a este cruce.");
  }

  const nextRounds = bracket.rounds.map((round) => round.map((m) => ({ ...m })));
  nextRounds[targetRound]![targetMatchIdx] = {
    ...targetMatch,
    winnerId,
    status: "COMPLETED"
  };

  const isFinal = targetRound === nextRounds.length - 1;
  if (isFinal) {
    return {
      ...bracket,
      status: "FINISHED",
      rounds: nextRounds,
      championId: winnerId
    };
  }

  const nextRoundIdx = targetRound + 1;
  const nextMatchIdx = Math.floor(targetMatchIdx / 2);
  const existingNext = nextRounds[nextRoundIdx]![nextMatchIdx]!;
  const isSlotA = targetMatchIdx % 2 === 0;
  const updatedNext: TournamentMatch = {
    ...existingNext,
    playerA: isSlotA ? winnerParticipant : existingNext.playerA,
    playerB: isSlotA ? existingNext.playerB : winnerParticipant
  };
  nextRounds[nextRoundIdx]![nextMatchIdx] = {
    ...updatedNext,
    status: updatedNext.playerA && updatedNext.playerB ? "READY" : "PENDING"
  };

  return {
    ...bracket,
    rounds: nextRounds
  };
}
