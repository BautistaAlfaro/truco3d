export interface VoiceBurstDecision {
  readonly allowed: boolean;
  readonly reason?: string;
}

interface BurstState {
  burstId: string;
  startedAt: number;
  lastSeq: number;
}

export class VoiceBurstGate {
  private readonly now: () => number;
  private readonly maxBurstMs: number;
  private readonly cooldownMs: number;
  private readonly maxChunksPerBurst: number;
  private readonly activeBursts = new Map<string, BurstState>();
  private readonly cooldownUntil = new Map<string, number>();

  constructor(options: {
    now?: () => number;
    maxBurstMs?: number;
    cooldownMs?: number;
    maxChunksPerBurst?: number;
  } = {}) {
    this.now = options.now ?? Date.now;
    this.maxBurstMs = options.maxBurstMs ?? 4500;
    this.cooldownMs = options.cooldownMs ?? 6000;
    this.maxChunksPerBurst = options.maxChunksPerBurst ?? 45;
  }

  public allowChunk(
    playerId: string,
    burstId: string,
    seq: number,
    isFinal = false
  ): VoiceBurstDecision {
    const t = this.now();
    const blockedUntil = this.cooldownUntil.get(playerId) ?? 0;
    const current = this.activeBursts.get(playerId);

    if (!current || current.burstId !== burstId) {
      if (t < blockedUntil) {
        return {
          allowed: false,
          reason: "Cooldown de micrófono activo; esperá unos segundos."
        };
      }
      if (seq > 1) {
        return {
          allowed: false,
          reason: "Ráfaga de voz fuera de secuencia."
        };
      }
      this.activeBursts.set(playerId, { burstId, startedAt: t, lastSeq: seq });
      if (isFinal) {
        this.activeBursts.delete(playerId);
        this.cooldownUntil.set(playerId, t + this.cooldownMs);
      }
      return { allowed: true };
    }

    if (seq <= current.lastSeq || seq > this.maxChunksPerBurst) {
      return { allowed: false, reason: "Secuencia de voz inválida." };
    }

    if (t - current.startedAt > this.maxBurstMs) {
      this.activeBursts.delete(playerId);
      this.cooldownUntil.set(playerId, t + this.cooldownMs);
      return {
        allowed: false,
        reason: "Tiempo máximo por ráfaga alcanzado (4.5s)."
      };
    }

    current.lastSeq = seq;
    if (isFinal) {
      this.activeBursts.delete(playerId);
      this.cooldownUntil.set(playerId, t + this.cooldownMs);
    }
    return { allowed: true };
  }

  public clear(playerId: string): void {
    this.activeBursts.delete(playerId);
    this.cooldownUntil.delete(playerId);
  }
}
