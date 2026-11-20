import { BotSkillTier, GameDomainEvent, getTrucoRank, PlayerGameView } from "@liars-truco/shared";

type CallKind = "ENVIDO" | "TRUCO";
type Evidence = "bluff" | "truthful" | "unknown";
export interface BluffRead { bluffs: number; truthful: number; unknown: number }
type PublicEvidenceView = Pick<PlayerGameView, "roundNumber" | "currentRound" | "envido">;

export class BluffMemory {
  private readonly history = new Map<string, { teamId: string; ENVIDO: Evidence[]; TRUCO: Evidence[] }>();
  private readonly pending = new Map<string, { playerId: string; kind: CallKind; settled: boolean }>();
  private round: number | null = null;

  public beginMatch(): void { this.pending.clear(); this.round = null; }
  public clear(): void { this.history.clear(); this.beginMatch(); }

  public observe(view: PublicEvidenceView, events: readonly GameDomainEvent[], humans: readonly { id: string; teamId: string }[]): void {
    const allowed = humans.slice(0, 4);
    for (const id of this.history.keys()) if (!allowed.some(player => player.id === id)) this.history.delete(id);
    if (this.round !== view.roundNumber) { this.pending.clear(); this.round = view.roundNumber; }
    for (const event of events) {
      if (event.type !== "ENVIDO_CALLED" && event.type !== "TRUCO_CALLED") continue;
      const player = allowed.find(candidate => candidate.id === event.callerPlayerId);
      if (!player) continue;
      if (!this.history.has(player.id)) this.history.set(player.id, { teamId: player.teamId, ENVIDO: [], TRUCO: [] });
      const kind: CallKind = event.type === "ENVIDO_CALLED" ? "ENVIDO" : "TRUCO";
      const key = `${kind}:${player.id}`;
      if (!this.pending.has(key)) this.pending.set(key, { playerId: player.id, kind, settled: false });
    }
    const roundEnded = events.some(event => event.type === "ROUND_COMPLETED" || event.type === "MATCH_COMPLETED");
    for (const call of this.pending.values()) {
      if (call.settled) continue;
      let evidence: Evidence | null = null;
      if (call.kind === "ENVIDO") {
        const value = view.envido.declaredValues[call.playerId];
        if (view.envido.status === "ACCEPTED" && Number.isFinite(value)) evidence = value < 24 ? "bluff" : value >= 27 ? "truthful" : "unknown";
        else if (view.envido.status === "REJECTED" || roundEnded) evidence = "unknown";
      } else if (roundEnded) {
        const publicCards = [...view.currentRound.tricks.flatMap(trick => trick.cards), ...view.currentRound.currentTrickCards]
          .filter(card => card.playerId === call.playerId).map(play => play.card);
        const unique = [...new Map(publicCards.map(card => [card.id, card])).values()];
        if (unique.length === 3) {
          const top = Math.max(...unique.map(getTrucoRank));
          evidence = top < 8 ? "bluff" : top >= 11 ? "truthful" : "unknown";
        } else evidence = "unknown";
      }
      if (evidence) {
        const samples = this.history.get(call.playerId)?.[call.kind];
        if (samples) { samples.push(evidence); if (samples.length > 12) samples.shift(); }
        call.settled = true;
      }
    }
  }

  public read(playerId: string, kind: CallKind): BluffRead {
    const samples = this.history.get(playerId)?.[kind] ?? [];
    return { bluffs: samples.filter(value => value === "bluff").length, truthful: samples.filter(value => value === "truthful").length, unknown: samples.filter(value => value === "unknown").length };
  }

  public readRivals(teamId: string, kind: CallKind, callerId?: string): BluffRead {
    const total: BluffRead = { bluffs: 0, truthful: 0, unknown: 0 };
    for (const [id, profile] of this.history) {
      if (profile.teamId === teamId || (callerId && id !== callerId)) continue;
      const read = this.read(id, kind);
      total.bluffs += read.bluffs; total.truthful += read.truthful; total.unknown += read.unknown;
    }
    return total;
  }
}

export function memoryAdjustments(tier: BotSkillTier, read: BluffRead) {
  const known = read.bluffs + read.truthful;
  const bias = (tier === "TAIMADO" || tier === "LEYENDA") && known >= 2 ? (read.bluffs - read.truthful) / known : 0;
  return { envidoThreshold: bias === 0 ? 0 : -Math.round(bias * 3), acceptChance: bias * 0.2, counterBluff: bias * 0.12 };
}
