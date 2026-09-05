import { describe, expect, it } from "vitest";
import { createCard, Suit } from "../src/card.js";
import { evaluateTrick, resolveRoundWinner, TrickOutcome, TrickPlay } from "../src/round-resolver.js";

describe("Round & Trick Resolution (Pardas / Ties)", () => {
  const teamA = "team_a";
  const teamB = "team_b";

  describe("evaluateTrick", () => {
    it("should award trick to the player with the highest card", () => {
      const plays: TrickPlay[] = [
        { playerId: "p1", teamId: teamA, card: createCard(Suit.ESPADA, 4) },
        { playerId: "p2", teamId: teamB, card: createCard(Suit.ESPADA, 1) }
      ];
      const result = evaluateTrick(plays);
      expect(result.winnerPlayerId).toBe("p2");
      expect(result.winnerTeamId).toBe(teamA === "team_a" ? teamB : teamA);
    });

    it("should mark trick as TIE when highest cards from opposing teams match", () => {
      const plays: TrickPlay[] = [
        { playerId: "p1", teamId: teamA, card: createCard(Suit.ESPADA, 3) },
        { playerId: "p2", teamId: teamB, card: createCard(Suit.ORO, 3) }
      ];
      const result = evaluateTrick(plays);
      expect(result.winnerPlayerId).toBeNull();
      expect(result.winnerTeamId).toBe("TIE");
    });
  });

  describe("resolveRoundWinner (Argentine Truco canon)", () => {
    it("should award round when a team wins 2 tricks directly (A, A)", () => {
      const tricks: TrickOutcome[] = [teamA, teamA];
      expect(resolveRoundWinner(tricks, teamA)).toBe(teamA);
    });

    it("should award round when 1st trick tied and 2nd trick won by A (TIE, A)", () => {
      const tricks: TrickOutcome[] = ["TIE", teamA];
      expect(resolveRoundWinner(tricks, teamA)).toBe(teamA);
    });

    it("should award round when 1st trick won by A and 2nd trick tied (A, TIE)", () => {
      const tricks: TrickOutcome[] = [teamA, "TIE"];
      expect(resolveRoundWinner(tricks, teamB)).toBe(teamA);
    });

    it("should decide on 3rd trick when 1-1 (A, B, A)", () => {
      const tricks: TrickOutcome[] = [teamA, teamB, teamA];
      expect(resolveRoundWinner(tricks, teamB)).toBe(teamA);
    });

    it("should award round to winner of 1st trick when 3rd trick is tied (A, B, TIE)", () => {
      // Canon: 'Parda la tercera, define la primera'
      const tricksAFirst: TrickOutcome[] = [teamA, teamB, "TIE"];
      expect(resolveRoundWinner(tricksAFirst, teamB)).toBe(teamA);

      const tricksBFirst: TrickOutcome[] = [teamB, teamA, "TIE"];
      expect(resolveRoundWinner(tricksBFirst, teamA)).toBe(teamB);
    });

    it("should award round to mano team in case of triple parda (TIE, TIE, TIE)", () => {
      const tricks: TrickOutcome[] = ["TIE", "TIE", "TIE"];
      expect(resolveRoundWinner(tricks, teamA)).toBe(teamA);
      expect(resolveRoundWinner(tricks, teamB)).toBe(teamB);
    });

    it("should return null if round is not yet decided", () => {
      expect(resolveRoundWinner([teamA], teamA)).toBeNull();
      expect(resolveRoundWinner(["TIE"], teamA)).toBeNull();
      expect(resolveRoundWinner([teamA, teamB], teamA)).toBeNull();
      expect(resolveRoundWinner(["TIE", "TIE"], teamA)).toBeNull();
    });
  });
});
