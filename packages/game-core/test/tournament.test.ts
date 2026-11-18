import { describe, it, expect } from "vitest";
import {
  addTournamentParticipant,
  advanceTournamentMatch,
  createTournamentBracket
} from "../src/tournament.js";

describe("LT-078 — Deterministic Tournament Bracket Engine", () => {
  it("runs a 4-player knockout bracket from registration through final champion", () => {
    let bracket = createTournamentBracket("t_1", "Copa Pulpería", 4, 15);
    expect(bracket.status).toBe("OPEN");
    expect(bracket.rounds).toHaveLength(2);

    bracket = addTournamentParticipant(bracket, "p1", "Bauti");
    bracket = addTournamentParticipant(bracket, "p2", "Don Renzo");
    bracket = addTournamentParticipant(bracket, "p3", "El Carpincho");
    expect(bracket.status).toBe("OPEN");

    bracket = addTournamentParticipant(bracket, "p4", "La Lechuza");
    expect(bracket.status).toBe("IN_PROGRESS");
    expect(bracket.rounds[0]![0]!.status).toBe("READY");
    expect(bracket.rounds[0]![0]!.playerA?.id).toBe("p1");
    expect(bracket.rounds[0]![0]!.playerB?.id).toBe("p4");
    expect(bracket.rounds[0]![1]!.playerA?.id).toBe("p2");
    expect(bracket.rounds[0]![1]!.playerB?.id).toBe("p3");

    bracket = advanceTournamentMatch(bracket, "t_1_r0_m0", "p1");
    expect(bracket.rounds[1]![0]!.status).toBe("PENDING");
    expect(bracket.rounds[1]![0]!.playerA?.id).toBe("p1");

    bracket = advanceTournamentMatch(bracket, "t_1_r0_m1", "p2");
    expect(bracket.rounds[1]![0]!.status).toBe("READY");
    expect(bracket.rounds[1]![0]!.playerB?.id).toBe("p2");

    bracket = advanceTournamentMatch(bracket, "t_1_r1_m0", "p1");
    expect(bracket.status).toBe("FINISHED");
    expect(bracket.championId).toBe("p1");
  });

  it("rejects invalid winner IDs and prevents joining a full tournament", () => {
    let bracket = createTournamentBracket("t_2", "Copa 4", 4, 30);
    bracket = addTournamentParticipant(bracket, "a", "A");
    bracket = addTournamentParticipant(bracket, "b", "B");
    bracket = addTournamentParticipant(bracket, "c", "C");
    bracket = addTournamentParticipant(bracket, "d", "D");

    expect(() => addTournamentParticipant(bracket, "e", "E")).toThrow();
    expect(() => advanceTournamentMatch(bracket, "t_2_r0_m0", "z")).toThrow();
  });
});
