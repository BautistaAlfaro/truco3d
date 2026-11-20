export interface SearchTicket {
  searchId: string; socketId: string; token: string; displayName: string;
  mode: "1V1" | "2V2"; targetScore: 15 | 30; rating: number; startedAt: number;
}

export const ratingWindow = (elapsedMs: number): number => Math.min(3000, 100 + Math.floor(Math.max(0, elapsedMs) / 10000) * 100);

interface RatingRegistryOptions {
  now?: () => number;
  ttlMs?: number;
  capacity?: number;
  receiptCapacity?: number;
  protectedTokens?: () => ReadonlySet<string>;
}

/** Bounded process-local server observations, never imported account/profile ratings. */
export class SessionRatings {
  private readonly ratings = new Map<string, { rating: number; touchedAt: number }>();
  private readonly completed = new Map<object, number>();
  private readonly disposed = new WeakSet<object>();
  private readonly now: () => number;
  private readonly ttlMs: number;
  private readonly capacity: number;
  private readonly receiptCapacity: number;
  private readonly protectedTokens: () => ReadonlySet<string>;
  constructor(options: RatingRegistryOptions = {}) {
    this.now = options.now ?? Date.now;
    this.ttlMs = options.ttlMs ?? 30 * 60 * 1000;
    this.capacity = options.capacity ?? 10000;
    this.receiptCapacity = options.receiptCapacity ?? 100000;
    this.protectedTokens = options.protectedTokens ?? (() => new Set());
    if (![this.ttlMs, this.capacity, this.receiptCapacity].every(n => Number.isSafeInteger(n) && n > 0)) throw new Error("Invalid rating registry limits");
  }
  get size(): number { return this.ratings.size; }
  get receiptCount(): number { return this.completed.size; }
  prune(): void {
    const active = this.protectedTokens();
    const now = this.now();
    for (const [token, entry] of this.ratings) {
      if (active.has(token)) entry.touchedAt = now;
      else if (now - entry.touchedAt >= this.ttlMs) this.ratings.delete(token);
    }
  }
  private reserve(tokens: string[]): boolean {
    this.prune();
    const requested = new Set(tokens);
    const missing = [...requested].filter(token => !this.ratings.has(token)).length;
    if (requested.size > this.capacity) return false;
    const protectedTokens = this.protectedTokens();
    const removable = [...this.ratings].filter(([token]) => !requested.has(token) && !protectedTokens.has(token)).sort((a,b) => a[1].touchedAt - b[1].touchedAt);
    while (this.ratings.size + missing > this.capacity && removable.length) this.ratings.delete(removable.shift()![0]);
    if (this.ratings.size + missing > this.capacity) return false;
    for (const token of requested) {
      const entry = this.ratings.get(token);
      if (entry) entry.touchedAt = this.now();
      else this.ratings.set(token, { rating: 1000, touchedAt: this.now() });
    }
    return true;
  }
  issue(token: string): boolean { return token.length > 0 && this.reserve([token]); }
  trusted(token: string): boolean {
    this.prune();
    const entry = this.ratings.get(token);
    if (!entry) return false;
    entry.touchedAt = this.now();
    return true;
  }
  get(token: string): number {
    this.prune();
    return this.ratings.get(token)?.rating ?? 1000;
  }
  disposeRoom(room: object): void {
    this.completed.delete(room);
    this.disposed.add(room);
    this.prune();
  }
  complete(room: object, generation: number, teams: string[][], winner: number, eligible: boolean): boolean {
    if (!eligible || this.disposed.has(room) || (this.completed.get(room) ?? -1) >= generation || !Number.isSafeInteger(generation) || generation < 0 || teams.length !== 2 || !teams.every(t => t.length > 0) || (winner !== 0 && winner !== 1)) return false;
    if (!this.completed.has(room) && this.completed.size >= this.receiptCapacity) return false;
    const tokens = teams.flat();
    if (tokens.some(t => !t) || new Set(tokens).size !== tokens.length || !this.reserve(tokens)) return false;
    // One monotonic receipt per live room cannot expire while replay is still possible.
    this.completed.set(room, generation);
    const averages = teams.map(t => t.reduce((sum, token) => sum + this.ratings.get(token)!.rating, 0) / t.length);
    const expected = 1 / (1 + 10 ** ((averages[1] - averages[0]) / 400));
    const delta = Math.round(24 * ((winner === 0 ? 1 : 0) - expected));
    teams.forEach((team, index) => team.forEach(token => {
      const entry = this.ratings.get(token)!;
      entry.rating = Math.max(0, Math.min(3000, entry.rating + (index === 0 ? delta : -delta)));
      entry.touchedAt = this.now();
    }));
    return true;
  }
}

export class MatchQueue {
  private readonly tickets = new Map<string, SearchTicket>();
  get size(): number { return this.tickets.size; }
  values(): SearchTicket[] { return [...this.tickets.values()]; }
  add(ticket: SearchTicket): void {
    if (this.tickets.size >= 1000) throw new Error("La cola está llena. Intentá más tarde.");
    if (this.tickets.has(ticket.socketId) || this.values().some(t => t.token === ticket.token)) throw new Error("Ya hay una búsqueda activa.");
    this.tickets.set(ticket.socketId, ticket);
  }
  cancel(socketId: string, searchId?: string): boolean {
    const ticket = this.tickets.get(socketId);
    if (!ticket || (searchId !== undefined && ticket.searchId !== searchId)) return false;
    return this.tickets.delete(socketId);
  }
  next(now: number): SearchTicket[] | null {
    const tickets = this.values();
    for (const oldest of tickets) {
      const needed = oldest.mode === "1V1" ? 2 : 4;
      const candidates = tickets.filter(t => t.mode === oldest.mode && t.targetScore === oldest.targetScore && Math.abs(t.rating - oldest.rating) <= Math.min(ratingWindow(now - oldest.startedAt), ratingWindow(now - t.startedAt)));
      if (candidates.length < needed) continue;
      let group = candidates.slice(0, needed);
      // Seats alternate teams. Among four participants pair strongest with weakest.
      if (needed === 4) { group = group.sort((a,b) => a.rating-b.rating); group = [group[0], group[1], group[3], group[2]]; }
      group.forEach(t => this.tickets.delete(t.socketId));
      return group;
    }
    return null;
  }
}
