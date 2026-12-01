import crypto from "node:crypto";
import type {
  AuthSessionRequest,
  LeaderboardEntry,
  MatchHistoryPage,
  PersistedMatchSummary
} from "@liars-truco/shared";

export type AuthProvider = AuthSessionRequest["provider"];

export interface VerifiedSession {
  readonly userId: string;
  readonly displayName: string;
  readonly provider: AuthProvider;
  readonly isGuest: boolean;
  readonly expiresAt: number;
}

export interface IssuedAuthSession extends VerifiedSession {
  readonly sessionToken: string;
  readonly rating: number;
  readonly unverifiedLocalPoints?: number;
}

export interface MatchParticipantRecord {
  readonly seat: number;
  readonly userId: string | null;
  readonly playerId: string;
  readonly displayName: string;
  readonly teamId: "team_a" | "team_b";
  readonly isBot: boolean;
  readonly abandoned: boolean;
}

export interface MatchClosureInput {
  readonly closureReceipt: string;
  readonly roomId: string;
  readonly matchGeneration: number;
  readonly roomKind: string;
  readonly mode: "1V1" | "2V2";
  readonly targetScore: 15 | 30;
  readonly rulesVersion: string;
  readonly winnerTeamId: "team_a" | "team_b" | null;
  readonly scoreTeamA: number;
  readonly scoreTeamB: number;
  readonly startedAt: number;
  readonly finishedAt: number;
  readonly competitiveEligible: boolean;
  readonly participants: readonly MatchParticipantRecord[];
}

export interface MatchClosureResult {
  readonly matchId: string;
  readonly applied: boolean;
  readonly duplicate: boolean;
  readonly pendingClosure: boolean;
}

export interface AbandonmentRecordInput {
  readonly roomId: string;
  readonly matchGeneration: number;
  readonly userId: string | null;
  readonly playerId: string;
  readonly roundNumber: number;
  readonly recordedAt: number;
}

export interface UnverifiedLocalStatsInput {
  readonly matchesPlayed: number;
  readonly matchesWon: number;
  readonly envidos33Count: number;
}

export interface PersistenceStore {
  readonly kind: "memory" | "postgres";
  readonly pendingClosuresCount: number;
  init(): Promise<void>;
  checkReady(): Promise<boolean>;
  issueAuthSession(input: AuthSessionRequest): Promise<IssuedAuthSession>;
  verifyAuthSession(rawToken: string): Promise<VerifiedSession | null>;
  revokeAuthSession(rawToken: string): Promise<boolean>;
  quarantineUnverifiedStats(userId: string, stats: UnverifiedLocalStatsInput): Promise<void>;
  recordMatchClosure(input: MatchClosureInput): Promise<MatchClosureResult>;
  recordAbandonment(input: AbandonmentRecordInput): Promise<void>;
  getLeaderboard(limit?: number): Promise<LeaderboardEntry[]>;
  getProfileHistory(userId: string, limit?: number, offset?: number): Promise<MatchHistoryPage>;
  close(): Promise<void>;
}

export function hashSessionToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

export function buildIdentityKey(input: AuthSessionRequest): { provider: AuthProvider; subject: string; isGuest: boolean } {
  if (input.provider === "guest") {
    return {
      provider: "guest",
      subject: input.guestId?.trim() || `guest_${crypto.randomUUID()}`,
      isGuest: true
    };
  }
  const subject = input.email ? input.email.trim().toLowerCase() : input.guestId?.trim();
  if (!subject) {
    throw new Error("Se requiere un identificador verificado para iniciar sesión.");
  }
  return {
    provider: input.provider,
    subject,
    isGuest: false
  };
}

export function computeEloDeltas(
  teamARating: number,
  teamBRating: number,
  winnerTeamId: "team_a" | "team_b" | null
): { deltaA: number; deltaB: number } {
  if (!winnerTeamId) return { deltaA: 0, deltaB: 0 };
  const expectedA = 1 / (1 + 10 ** ((teamBRating - teamARating) / 400));
  const actualA = winnerTeamId === "team_a" ? 1 : 0;
  const deltaA = Math.round(24 * (actualA - expectedA));
  return { deltaA, deltaB: -deltaA };
}

export function clampRating(rating: number): number {
  return Math.max(0, Math.min(3000, Math.round(rating)));
}

const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

interface MemoryUser {
  id: string;
  displayName: string;
  isGuest: boolean;
  createdAt: number;
  updatedAt: number;
}

interface MemorySession {
  tokenHash: string;
  userId: string;
  provider: AuthProvider;
  issuedAt: number;
  expiresAt: number;
  revokedAt: number | null;
}

interface MemoryMatch extends MatchClosureInput {
  matchId: string;
}

export class InMemoryPersistenceStore implements PersistenceStore {
  public readonly kind = "memory" as const;
  private readonly now: () => number;
  private readonly failNextClosureHook?: () => boolean;
  private readonly users = new Map<string, MemoryUser>();
  private readonly identities = new Map<string, string>(); // `${provider}:${subject}` -> userId
  private readonly sessions = new Map<string, MemorySession>(); // tokenHash -> MemorySession
  private readonly matches = new Map<string, MemoryMatch>(); // matchId -> MemoryMatch
  private readonly closureReceipts = new Map<string, string>(); // receipt -> matchId
  private readonly abandonments: AbandonmentRecordInput[] = [];
  private readonly ratings = new Map<string, { rating: number; wins: number; losses: number; matchesPlayed: number; updatedAt: number }>();
  private readonly ratingChanges: Array<{ matchId: string; userId: string; delta: number }> = [];
  private readonly unverifiedLocalStats = new Map<string, { points: number; matchesPlayed: number; matchesWon: number }>();
  public pendingClosuresCount = 0;

  constructor(options: { now?: () => number; failNextClosureHook?: () => boolean } = {}) {
    this.now = options.now ?? Date.now;
    this.failNextClosureHook = options.failNextClosureHook;
  }

  public async init(): Promise<void> {}

  public async checkReady(): Promise<boolean> {
    return true;
  }

  public async issueAuthSession(input: AuthSessionRequest): Promise<IssuedAuthSession> {
    const t = this.now();
    const { provider, subject, isGuest } = buildIdentityKey(input);
    const identityKey = `${provider}:${subject}`;
    let userId = this.identities.get(identityKey);

    // Verified upgrade from an active guest token only when linkFromGuestToken is valid
    if (!userId && !isGuest && input.linkFromGuestToken) {
      const guestSession = await this.verifyAuthSession(input.linkFromGuestToken);
      if (guestSession && guestSession.isGuest) {
        const existingGuest = this.users.get(guestSession.userId);
        if (existingGuest) {
          userId = existingGuest.id;
          existingGuest.displayName = input.displayName;
          existingGuest.isGuest = false;
          existingGuest.updatedAt = t;
          this.identities.set(identityKey, userId);
        }
      }
    }

    if (!userId) {
      userId = `usr_${crypto.createHash("sha256").update(identityKey).digest("hex").slice(0, 16)}`;
      this.users.set(userId, {
        id: userId,
        displayName: input.displayName,
        isGuest,
        createdAt: t,
        updatedAt: t
      });
      this.identities.set(identityKey, userId);
    } else {
      const user = this.users.get(userId)!;
      user.displayName = input.displayName;
      user.isGuest = isGuest && user.isGuest;
      user.updatedAt = t;
    }

    if (!this.ratings.has(userId)) {
      this.ratings.set(userId, {
        rating: 1000,
        wins: 0,
        losses: 0,
        matchesPlayed: 0,
        updatedAt: t
      });
    }

    const rawToken = `lt_${crypto.randomBytes(24).toString("hex")}`;
    const tokenHash = hashSessionToken(rawToken);
    const expiresAt = t + SESSION_TTL_MS;
    this.sessions.set(tokenHash, {
      tokenHash,
      userId,
      provider,
      issuedAt: t,
      expiresAt,
      revokedAt: null
    });

    const user = this.users.get(userId)!;
    const ratingRow = this.ratings.get(userId)!;
    const unverified = this.unverifiedLocalStats.get(userId);

    return {
      sessionToken: rawToken,
      userId: user.id,
      displayName: user.displayName,
      provider,
      isGuest: user.isGuest,
      expiresAt,
      rating: ratingRow.rating,
      ...(unverified ? { unverifiedLocalPoints: unverified.points } : {})
    };
  }

  public async verifyAuthSession(rawToken: string): Promise<VerifiedSession | null> {
    if (!rawToken || rawToken.length < 16) return null;
    const session = this.sessions.get(hashSessionToken(rawToken));
    if (!session || session.revokedAt !== null || session.expiresAt <= this.now()) {
      return null;
    }
    const user = this.users.get(session.userId);
    if (!user) return null;
    return {
      userId: user.id,
      displayName: user.displayName,
      provider: session.provider,
      isGuest: user.isGuest,
      expiresAt: session.expiresAt
    };
  }

  public async revokeAuthSession(rawToken: string): Promise<boolean> {
    if (!rawToken) return false;
    const session = this.sessions.get(hashSessionToken(rawToken));
    if (!session) return false;
    if (session.revokedAt === null) {
      session.revokedAt = this.now();
    }
    return true;
  }

  public async quarantineUnverifiedStats(
    userId: string,
    stats: UnverifiedLocalStatsInput
  ): Promise<void> {
    const points = 1000 + stats.matchesWon * 25 + stats.envidos33Count * 15;
    this.unverifiedLocalStats.set(userId, {
      points,
      matchesPlayed: stats.matchesPlayed,
      matchesWon: stats.matchesWon
    });
  }

  public async recordMatchClosure(input: MatchClosureInput): Promise<MatchClosureResult> {
    const existingMatchId = this.closureReceipts.get(input.closureReceipt);
    if (existingMatchId) {
      return { matchId: existingMatchId, applied: false, duplicate: true, pendingClosure: false };
    }

    // Snapshot for atomic rollback semantics
    const snapshotRatings = new Map(
      [...this.ratings.entries()].map(([k, v]) => [k, { ...v }])
    );
    const prevChangesLen = this.ratingChanges.length;
    const matchId = `m_${crypto.randomUUID()}`;

    try {
      const seenUsers = new Set<string>();
      const seenSeats = new Set<number>();
      for (const p of input.participants) {
        if (seenSeats.has(p.seat)) {
          throw new Error(`Duplicate seat ${p.seat} for match ${matchId}`);
        }
        seenSeats.add(p.seat);
        if (p.userId) {
          if (seenUsers.has(p.userId)) {
            throw new Error(`Duplicate user ${p.userId} for match ${matchId}`);
          }
          seenUsers.add(p.userId);
        }
      }

      if (this.failNextClosureHook?.()) {
        throw new Error("Simulated transactional persistence failure");
      }

      this.closureReceipts.set(input.closureReceipt, matchId);
      this.matches.set(matchId, { ...input, matchId });

      if (input.competitiveEligible && input.winnerTeamId) {
        const teamAUsers = input.participants.filter((p) => p.teamId === "team_a" && !p.isBot && p.userId);
        const teamBUsers = input.participants.filter((p) => p.teamId === "team_b" && !p.isBot && p.userId);

        if (teamAUsers.length > 0 && teamBUsers.length > 0) {
          const avg = (list: typeof teamAUsers) =>
            list.reduce((sum, p) => sum + (this.ratings.get(p.userId!)?.rating ?? 1000), 0) / list.length;
          const { deltaA, deltaB } = computeEloDeltas(avg(teamAUsers), avg(teamBUsers), input.winnerTeamId);

          for (const p of input.participants) {
            if (p.isBot || !p.userId) continue;
            const prev = this.ratings.get(p.userId) ?? {
              rating: 1000,
              wins: 0,
              losses: 0,
              matchesPlayed: 0,
              updatedAt: input.finishedAt
            };
            const delta = p.teamId === "team_a" ? deltaA : deltaB;
            const won = input.winnerTeamId === p.teamId;
            const nextRating = clampRating(prev.rating + delta);
            this.ratings.set(p.userId, {
              rating: nextRating,
              wins: prev.wins + (won ? 1 : 0),
              losses: prev.losses + (won ? 0 : 1),
              matchesPlayed: prev.matchesPlayed + 1,
              updatedAt: input.finishedAt
            });
            this.ratingChanges.push({ matchId, userId: p.userId, delta: nextRating - prev.rating });
          }
        }
      }

      return { matchId, applied: true, duplicate: false, pendingClosure: false };
    } catch (error) {
      // Atomic rollback
      this.closureReceipts.delete(input.closureReceipt);
      this.matches.delete(matchId);
      this.ratings.clear();
      for (const [k, v] of snapshotRatings) this.ratings.set(k, v);
      this.ratingChanges.length = prevChangesLen;
      this.pendingClosuresCount += 1;
      throw error;
    }
  }

  public async recordAbandonment(input: AbandonmentRecordInput): Promise<void> {
    this.abandonments.push(input);
  }

  public async getLeaderboard(limit = 20): Promise<LeaderboardEntry[]> {
    const safeLimit = Math.max(1, Math.min(100, limit));
    return [...this.ratings.entries()]
      .filter(([, r]) => r.matchesPlayed > 0)
      .map(([userId, r]) => ({
        userId,
        displayName: this.users.get(userId)?.displayName ?? "Parroquiano",
        rating: r.rating,
        wins: r.wins,
        losses: r.losses,
        matchesPlayed: r.matchesPlayed,
        updatedAt: r.updatedAt
      }))
      .sort((a, b) => b.rating - a.rating || b.wins - a.wins)
      .slice(0, safeLimit);
  }

  public async getProfileHistory(userId: string, limit = 20, offset = 0): Promise<MatchHistoryPage> {
    const safeLimit = Math.max(1, Math.min(50, limit));
    const safeOffset = Math.max(0, offset);
    const matching = [...this.matches.values()]
      .filter((m) => m.participants.some((p) => p.userId === userId))
      .sort((a, b) => b.finishedAt - a.finishedAt);

    const slice: PersistedMatchSummary[] = matching.slice(safeOffset, safeOffset + safeLimit).map((m) => {
      const part = m.participants.find((p) => p.userId === userId)!;
      const change = this.ratingChanges.find((c) => c.matchId === m.matchId && c.userId === userId);
      return {
        matchId: m.matchId,
        roomId: m.roomId,
        mode: m.mode,
        targetScore: m.targetScore,
        winnerTeamId: m.winnerTeamId,
        scoreTeamA: m.scoreTeamA,
        scoreTeamB: m.scoreTeamB,
        finishedAt: m.finishedAt,
        eloDelta: change?.delta ?? 0,
        abandoned: part.abandoned
      };
    });

    return {
      userId,
      rating: this.ratings.get(userId)?.rating ?? 1000,
      matches: slice,
      totalCount: matching.length
    };
  }

  public async close(): Promise<void> {}
}
