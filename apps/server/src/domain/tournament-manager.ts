import crypto from "crypto";
import {
  addTournamentParticipant,
  advanceTournamentMatch,
  createTournamentBracket,
  TournamentBracket
} from "@liars-truco/game-core";

export class TournamentManager {
  private readonly tournaments: Map<string, TournamentBracket> = new Map();

  public createTournament(
    name: string,
    maxPlayers: 4 | 8,
    targetScore: 15 | 30,
    organizerId: string,
    organizerName: string
  ): TournamentBracket {
    const id = `trn_${crypto.randomUUID().substring(0, 8)}`;
    let bracket = createTournamentBracket(id, name, maxPlayers, targetScore);
    bracket = addTournamentParticipant(bracket, organizerId, organizerName);
    this.tournaments.set(id, bracket);
    return bracket;
  }

  public joinTournament(
    tournamentId: string,
    participantId: string,
    displayName: string
  ): TournamentBracket {
    const existing = this.tournaments.get(tournamentId);
    if (!existing) {
      throw new Error("Torneo no encontrado.");
    }
    const updated = addTournamentParticipant(existing, participantId, displayName);
    this.tournaments.set(tournamentId, updated);
    return updated;
  }

  public reportMatchWinner(
    tournamentId: string,
    matchId: string,
    winnerId: string
  ): TournamentBracket {
    const existing = this.tournaments.get(tournamentId);
    if (!existing) {
      throw new Error("Torneo no encontrado.");
    }
    const updated = advanceTournamentMatch(existing, matchId, winnerId);
    this.tournaments.set(tournamentId, updated);
    return updated;
  }

  public getTournament(tournamentId: string): TournamentBracket | undefined {
    return this.tournaments.get(tournamentId);
  }

  public listTournaments(): TournamentBracket[] {
    return Array.from(this.tournaments.values());
  }
}
