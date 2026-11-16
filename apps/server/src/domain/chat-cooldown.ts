/**
 * Best-effort per-player message spacing, not an authentication or IP quota.
 * Retains cooldown across socket reconnects using stable player IDs.
 */
export class ChatCooldown {
  private readonly last = new Map<string, number>();

  constructor(private readonly intervalMs = 850, private readonly clock: () => number = Date.now) {
    if (!Number.isFinite(intervalMs) || intervalMs <= 0) throw new Error("Invalid cooldown");
  }

  allow(playerId: string): boolean {
    const now = this.clock();
    const previous = this.last.get(playerId);
    if (previous !== undefined && now - previous < this.intervalMs) return false;
    this.last.delete(playerId);
    this.last.set(playerId, now);
    // Bound memory even if bots/malicious clients create many short-lived players.
    if (this.last.size > 2048) {
      for (const [id, lastSent] of this.last) {
        if (now - lastSent >= this.intervalMs) this.last.delete(id);
      }
      while (this.last.size > 2048) {
        const oldest = this.last.keys().next().value;
        if (oldest === undefined) break;
        this.last.delete(oldest);
      }
    }
    return true;
  }
}
