import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Pool, PoolClient } from "pg";
import type {
  AuthSessionRequest,
  LeaderboardEntry,
  MatchHistoryPage,
  PersistedMatchSummary
} from "@liars-truco/shared";
import {
  AbandonmentRecordInput,
  buildIdentityKey,
  clampRating,
  computeEloDeltas,
  hashSessionToken,
  IssuedAuthSession,
  MatchClosureInput,
  MatchClosureResult,
  PersistenceStore,
  UnverifiedLocalStatsInput,
  VerifiedSession
} from "./persistence-store.js";

const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_MIGRATIONS_DIR = path.resolve(__dirname, "../../migrations");

export class PostgresPersistenceStore implements PersistenceStore {
  public readonly kind = "postgres" as const;
  private readonly pool: Pool;
  private readonly migrationsDir: string;
  public pendingClosuresCount = 0;

  constructor(options: {
    connectionString: string;
    ssl?: boolean;
    maxPool?: number;
    migrationsDir?: string;
  }) {
    this.pool = new Pool({
      connectionString: options.connectionString,
      max: options.maxPool ?? 10,
      connectionTimeoutMillis: 4000,
      idleTimeoutMillis: 30000,
      ssl: options.ssl ? { rejectUnauthorized: false } : undefined
    });
    this.migrationsDir = options.migrationsDir ?? DEFAULT_MIGRATIONS_DIR;
  }

  public async init(): Promise<void> {
    const sqlPath = path.join(this.migrationsDir, "001_initial_persistence.sql");
    const sql = await fs.readFile(sqlPath, "utf8");
    const client = await this.pool.connect();
    try {
      await client.query("BEGIN");
      await client.query(sql);
      await client.query(
        `INSERT INTO schema_migrations (version) VALUES ($1) ON CONFLICT (version) DO NOTHING`,
        ["001_initial_persistence"]
      );
      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }

  public async checkReady(): Promise<boolean> {
    try {
      await this.pool.query("SELECT 1");
      return true;
    } catch {
      return false;
    }
  }

  public async issueAuthSession(input: AuthSessionRequest): Promise<IssuedAuthSession> {
    const now = Date.now();
    const { provider, subject, isGuest } = buildIdentityKey(input);
    const client = await this.pool.connect();

    try {
      await client.query("BEGIN");

      const foundIdentity = await client.query<{ user_id: string }>(
        `SELECT user_id FROM auth_identities WHERE provider = $1 AND subject = $2`,
        [provider, subject]
      );
      let userId = foundIdentity.rows[0]?.user_id;

      if (!userId && !isGuest && input.linkFromGuestToken) {
        const guestHash = hashSessionToken(input.linkFromGuestToken);
        const guestSession = await client.query<{ user_id: string; is_guest: boolean }>(
          `SELECT s.user_id, u.is_guest
           FROM sessions s
           JOIN users u ON u.id = s.user_id
           WHERE s.token_hash = $1 AND s.revoked_at IS NULL AND s.expires_at > $2`,
          [guestHash, now]
        );
        if (guestSession.rows[0]?.is_guest) {
          userId = guestSession.rows[0].user_id;
          await client.query(
            `UPDATE users SET display_name = $2, is_guest = FALSE, updated_at = $3 WHERE id = $1`,
            [userId, input.displayName, now]
          );
          await client.query(
            `INSERT INTO auth_identities (provider, subject, user_id, created_at)
             VALUES ($1, $2, $3, $4)
             ON CONFLICT (provider, subject) DO NOTHING`,
            [provider, subject, userId, now]
          );
        }
      }

      if (!userId) {
        userId = `usr_${crypto.createHash("sha256").update(`${provider}:${subject}`).digest("hex").slice(0, 16)}`;
        await client.query(
          `INSERT INTO users (id, display_name, is_guest, created_at, updated_at)
           VALUES ($1, $2, $3, $4, $4)
           ON CONFLICT (id) DO UPDATE SET display_name = EXCLUDED.display_name, updated_at = EXCLUDED.updated_at`,
          [userId, input.displayName, isGuest, now]
        );
        await client.query(
          `INSERT INTO auth_identities (provider, subject, user_id, created_at)
           VALUES ($1, $2, $3, $4)
           ON CONFLICT (provider, subject) DO NOTHING`,
          [provider, subject, userId, now]
        );
      } else {
        await client.query(
          `UPDATE users SET display_name = $2, updated_at = $3 WHERE id = $1`,
          [userId, input.displayName, now]
        );
      }

      await client.query(
        `INSERT INTO player_ratings (user_id, rating, wins, losses, matches_played, updated_at)
         VALUES ($1, 1000, 0, 0, 0, $2)
         ON CONFLICT (user_id) DO NOTHING`,
        [userId, now]
      );

      const rawToken = `lt_${crypto.randomBytes(24).toString("hex")}`;
      const expiresAt = now + SESSION_TTL_MS;
      await client.query(
        `INSERT INTO sessions (token_hash, user_id, issued_at, expires_at, revoked_at)
         VALUES ($1, $2, $3, $4, NULL)`,
        [hashSessionToken(rawToken), userId, now, expiresAt]
      );

      const userRow = await client.query<{ display_name: string; is_guest: boolean }>(
        `SELECT display_name, is_guest FROM users WHERE id = $1`,
        [userId]
      );
      const ratingRow = await client.query<{ rating: number }>(
        `SELECT rating FROM player_ratings WHERE user_id = $1`,
        [userId]
      );

      await client.query("COMMIT");

      return {
        sessionToken: rawToken,
        userId,
        displayName: userRow.rows[0]?.display_name ?? input.displayName,
        provider,
        isGuest: userRow.rows[0]?.is_guest ?? isGuest,
        expiresAt,
        rating: ratingRow.rows[0]?.rating ?? 1000
      };
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }

  public async verifyAuthSession(rawToken: string): Promise<VerifiedSession | null> {
    if (!rawToken || rawToken.length < 16) return null;
    const res = await this.pool.query<{
      user_id: string;
      display_name: string;
      is_guest: boolean;
      expires_at: string;
      provider: string;
    }>(
      `SELECT s.user_id, u.display_name, u.is_guest, s.expires_at,
              COALESCE((SELECT provider FROM auth_identities WHERE user_id = u.id LIMIT 1), 'guest') AS provider
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = $1 AND s.revoked_at IS NULL AND s.expires_at > $2`,
      [hashSessionToken(rawToken), Date.now()]
    );
    const row = res.rows[0];
    if (!row) return null;
    return {
      userId: row.user_id,
      displayName: row.display_name,
      provider: row.provider as VerifiedSession["provider"],
      isGuest: row.is_guest,
      expiresAt: Number(row.expires_at)
    };
  }

  public async revokeAuthSession(rawToken: string): Promise<boolean> {
    if (!rawToken) return false;
    const res = await this.pool.query(
      `UPDATE sessions SET revoked_at = $2 WHERE token_hash = $1 AND revoked_at IS NULL`,
      [hashSessionToken(rawToken), Date.now()]
    );
    return (res.rowCount ?? 0) > 0;
  }

  public async quarantineUnverifiedStats(_userId: string, _stats: UnverifiedLocalStatsInput): Promise<void> {
    // Competitive player_ratings strictly ignore client-submitted local stats.
  }

  public async recordMatchClosure(input: MatchClosureInput): Promise<MatchClosureResult> {
    let lastError: unknown;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        return await this.runMatchClosureTx(input);
      } catch (error) {
        lastError = error;
        const msg = error instanceof Error ? error.message : String(error);
        if (msg.includes("Duplicate") || attempt === 2) break;
        await new Promise((r) => setTimeout(r, 80 * (attempt + 1)));
      }
    }
    this.pendingClosuresCount += 1;
    throw lastError;
  }

  private async runMatchClosureTx(input: MatchClosureInput): Promise<MatchClosureResult> {
    const client = await this.pool.connect();
    try {
      await client.query("BEGIN");

      const matchId = `m_${crypto.randomUUID()}`;
      const inserted = await client.query<{ match_id: string }>(
        `INSERT INTO matches (
           match_id, closure_receipt, room_id, match_generation, room_kind,
           mode, target_score, rules_version, winner_team_id,
           score_team_a, score_team_b, started_at, finished_at
         ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
         ON CONFLICT (closure_receipt) DO NOTHING
         RETURNING match_id`,
        [
          matchId,
          input.closureReceipt,
          input.roomId,
          input.matchGeneration,
          input.roomKind,
          input.mode,
          input.targetScore,
          input.rulesVersion,
          input.winnerTeamId,
          input.scoreTeamA,
          input.scoreTeamB,
          input.startedAt,
          input.finishedAt
        ]
      );

      if (inserted.rows.length === 0) {
        const existing = await client.query<{ match_id: string }>(
          `SELECT match_id FROM matches WHERE closure_receipt = $1`,
          [input.closureReceipt]
        );
        await client.query("COMMIT");
        return {
          matchId: existing.rows[0]?.match_id ?? matchId,
          applied: false,
          duplicate: true,
          pendingClosure: false
        };
      }

      for (const p of input.participants) {
        await client.query(
          `INSERT INTO match_participants (
             match_id, seat, user_id, player_id, display_name, team_id, is_bot, abandoned
           ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
          [matchId, p.seat, p.userId, p.playerId, p.displayName, p.teamId, p.isBot, p.abandoned]
        );
      }

      if (input.competitiveEligible && input.winnerTeamId) {
        await this.applyRatingsInTx(client, matchId, input);
      }

      await client.query("COMMIT");
      return { matchId, applied: true, duplicate: false, pendingClosure: false };
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }

  private async applyRatingsInTx(
    client: PoolClient,
    matchId: string,
    input: MatchClosureInput
  ): Promise<void> {
    const humanIds = input.participants
      .filter((p) => !p.isBot && p.userId)
      .map((p) => p.userId!);
    if (humanIds.length === 0) return;

    for (const uid of humanIds) {
      await client.query(
        `INSERT INTO player_ratings (user_id, rating, wins, losses, matches_played, updated_at)
         VALUES ($1, 1000, 0, 0, 0, $2) ON CONFLICT (user_id) DO NOTHING`,
        [uid, input.finishedAt]
      );
    }

    const locked = await client.query<{ user_id: string; rating: number; wins: number; losses: number; matches_played: number }>(
      `SELECT user_id, rating, wins, losses, matches_played
       FROM player_ratings
       WHERE user_id = ANY($1::text[])
       ORDER BY user_id ASC
       FOR UPDATE`,
      [humanIds]
    );
    const map = new Map(locked.rows.map((r) => [r.user_id, r]));

    const teamA = input.participants.filter((p) => p.teamId === "team_a" && !p.isBot && p.userId);
    const teamB = input.participants.filter((p) => p.teamId === "team_b" && !p.isBot && p.userId);
    if (teamA.length === 0 || teamB.length === 0) return;

    const avg = (list: typeof teamA) =>
      list.reduce((s, p) => s + (map.get(p.userId!)?.rating ?? 1000), 0) / list.length;
    const { deltaA, deltaB } = computeEloDeltas(avg(teamA), avg(teamB), input.winnerTeamId);

    for (const p of input.participants) {
      if (p.isBot || !p.userId) continue;
      const cur = map.get(p.userId);
      if (!cur) continue;
      const delta = p.teamId === "team_a" ? deltaA : deltaB;
      const nextRating = clampRating(cur.rating + delta);
      const won = input.winnerTeamId === p.teamId;
      await client.query(
        `UPDATE player_ratings
         SET rating = $2,
             wins = wins + $3,
             losses = losses + $4,
             matches_played = matches_played + 1,
             updated_at = $5
         WHERE user_id = $1`,
        [p.userId, nextRating, won ? 1 : 0, won ? 0 : 1, input.finishedAt]
      );
      await client.query(
        `INSERT INTO rating_changes (id, match_id, user_id, rating_before, rating_after, delta, created_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7)`,
        [
          `rc_${crypto.randomUUID()}`,
          matchId,
          p.userId,
          cur.rating,
          nextRating,
          nextRating - cur.rating,
          input.finishedAt
        ]
      );
    }
  }

  public async recordAbandonment(input: AbandonmentRecordInput): Promise<void> {
    await this.pool.query(
      `INSERT INTO match_abandonments (id, room_id, match_generation, match_id, user_id, player_id, round_number, recorded_at)
       VALUES ($1,$2,$3,NULL,$4,$5,$6,$7)`,
      [
        `ab_${crypto.randomUUID()}`,
        input.roomId,
        input.matchGeneration,
        input.userId,
        input.playerId,
        input.roundNumber,
        input.recordedAt
      ]
    );
  }

  public async getLeaderboard(limit = 20): Promise<LeaderboardEntry[]> {
    const safeLimit = Math.max(1, Math.min(100, limit));
    const res = await this.pool.query<{
      user_id: string;
      display_name: string;
      rating: number;
      wins: number;
      losses: number;
      matches_played: number;
      updated_at: string;
    }>(
      `SELECT r.user_id, u.display_name, r.rating, r.wins, r.losses, r.matches_played, r.updated_at
       FROM player_ratings r
       JOIN users u ON u.id = r.user_id
       WHERE r.matches_played > 0
       ORDER BY r.rating DESC, r.wins DESC
       LIMIT $1`,
      [safeLimit]
    );
    return res.rows.map((r) => ({
      userId: r.user_id,
      displayName: r.display_name,
      rating: r.rating,
      wins: r.wins,
      losses: r.losses,
      matchesPlayed: r.matches_played,
      updatedAt: Number(r.updated_at)
    }));
  }

  public async getProfileHistory(userId: string, limit = 20, offset = 0): Promise<MatchHistoryPage> {
    const safeLimit = Math.max(1, Math.min(50, limit));
    const safeOffset = Math.max(0, offset);
    const ratingRes = await this.pool.query<{ rating: number }>(
      `SELECT rating FROM player_ratings WHERE user_id = $1`,
      [userId]
    );
    const countRes = await this.pool.query<{ cnt: string }>(
      `SELECT COUNT(*)::text AS cnt FROM match_participants WHERE user_id = $1`,
      [userId]
    );
    const matchesRes = await this.pool.query<{
      match_id: string;
      room_id: string;
      mode: "1V1" | "2V2";
      target_score: 15 | 30;
      winner_team_id: string | null;
      score_team_a: number;
      score_team_b: number;
      finished_at: string;
      abandoned: boolean;
      delta: number | null;
    }>(
      `SELECT m.match_id, m.room_id, m.mode, m.target_score, m.winner_team_id,
              m.score_team_a, m.score_team_b, m.finished_at, mp.abandoned, rc.delta
       FROM match_participants mp
       JOIN matches m ON m.match_id = mp.match_id
       LEFT JOIN rating_changes rc ON rc.match_id = m.match_id AND rc.user_id = mp.user_id
       WHERE mp.user_id = $1
       ORDER BY m.finished_at DESC
       LIMIT $2 OFFSET $3`,
      [userId, safeLimit, safeOffset]
    );

    const matches: PersistedMatchSummary[] = matchesRes.rows.map((r) => ({
      matchId: r.match_id,
      roomId: r.room_id,
      mode: r.mode,
      targetScore: r.target_score,
      winnerTeamId: r.winner_team_id,
      scoreTeamA: r.score_team_a,
      scoreTeamB: r.score_team_b,
      finishedAt: Number(r.finished_at),
      eloDelta: r.delta ?? 0,
      abandoned: r.abandoned
    }));

    return {
      userId,
      rating: ratingRes.rows[0]?.rating ?? 1000,
      matches,
      totalCount: Number(countRes.rows[0]?.cnt ?? 0)
    };
  }

  public async close(): Promise<void> {
    await this.pool.end();
  }
}
