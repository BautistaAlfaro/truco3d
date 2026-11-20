import type { RematchVoteSnapshot } from "@liars-truco/shared";

export function getRematchReadiness(snapshot: RematchVoteSnapshot | null, playerId: string | null) {
  const eligible = !!playerId && !!snapshot?.eligiblePlayerIds.includes(playerId);
  return {
    eligible,
    ready: !!playerId && !!snapshot?.readyPlayerIds.includes(playerId),
    readyCount: snapshot?.readyPlayerIds.length ?? 0,
    total: snapshot?.eligiblePlayerIds.length ?? 0
  };
}
