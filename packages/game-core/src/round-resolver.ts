import { Card } from "./card.js";
import { PlayerId } from "./player.js";
import { TeamId } from "./team.js";
import { compareCards, CardComparisonResult } from "./truco-rank.js";

export interface TrickPlay {
  readonly playerId: PlayerId;
  readonly teamId: TeamId;
  readonly card: Card;
}

export interface EvaluatedTrick {
  readonly winnerPlayerId: PlayerId | null;
  readonly winnerTeamId: TeamId | "TIE";
}

export function evaluateTrick(plays: readonly TrickPlay[]): EvaluatedTrick {
  if (plays.length === 0) {
    throw new Error("Cannot evaluate empty trick");
  }

  let bestPlays: TrickPlay[] = [plays[0]];

  for (let i = 1; i < plays.length; i++) {
    const current = plays[i];
    const comparison = compareCards(current.card, bestPlays[0].card);

    if (comparison === CardComparisonResult.A_WINS) {
      bestPlays = [current];
    } else if (comparison === CardComparisonResult.TIE) {
      bestPlays.push(current);
    }
  }

  if (bestPlays.length > 1) {
    const firstTeam = bestPlays[0].teamId;
    const sameTeam = bestPlays.every(p => p.teamId === firstTeam);
    if (sameTeam) {
      return {
        winnerPlayerId: bestPlays[0].playerId,
        winnerTeamId: firstTeam
      };
    }
    return {
      winnerPlayerId: null,
      winnerTeamId: "TIE"
    };
  }

  return {
    winnerPlayerId: bestPlays[0].playerId,
    winnerTeamId: bestPlays[0].teamId
  };
}

export type TrickOutcome = TeamId | "TIE";

export function resolveRoundWinner(
  trickOutcomes: readonly TrickOutcome[],
  manoTeamId: TeamId
): TeamId | null {
  if (trickOutcomes.length === 0 || trickOutcomes.length === 1) {
    return null;
  }

  const [t1, t2, t3] = trickOutcomes;

  if (trickOutcomes.length === 2) {
    if (t1 !== "TIE" && t1 === t2) {
      return t1;
    }
    if (t1 !== "TIE" && t2 === "TIE") {
      return t1;
    }
    if (t1 === "TIE" && t2 !== "TIE") {
      return t2;
    }
    return null;
  }

  if (trickOutcomes.length === 3) {
    if (t1 === "TIE" && t2 === "TIE") {
      if (t3 === "TIE") {
        return manoTeamId;
      }
      return t3;
    }

    if (t1 === "TIE" && t2 !== "TIE") {
      return t2;
    }

    if (t1 !== "TIE" && t2 !== "TIE" && t1 !== t2) {
      if (t3 === "TIE") {
        return t1;
      }
      return t3;
    }

    if (t1 !== "TIE" && t2 === "TIE") {
      return t1;
    }

    if (t1 !== "TIE" && t1 === t2) {
      return t1;
    }
  }

  return null;
}
