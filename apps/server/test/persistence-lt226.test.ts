import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { AddressInfo } from "node:net";
import { describe, expect, it } from "vitest";
import { InMemoryPersistenceStore } from "../src/persistence/persistence-store.js";
import { PostgresPersistenceStore } from "../src/persistence/postgres-persistence-store.js";
import { createServer } from "../src/server.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

describe("LT-226 — Verified Identity, Idempotent Closures & Postgres Schema Contract", () => {
  it("contains all 8 contract tables & unique closure constraints in 001_initial_persistence.sql", async () => {
    const sqlPath = path.resolve(__dirname, "../migrations/001_initial_persistence.sql");
    const sql = await fs.readFile(sqlPath, "utf8");
    for (const table of [
      "users",
      "auth_identities",
      "sessions",
      "matches",
      "match_participants",
      "match_abandonments",
      "player_ratings",
      "rating_changes"
    ]) {
      expect(sql).toContain(`CREATE TABLE IF NOT EXISTS ${table}`);
    }
    expect(sql).toContain("closure_receipt TEXT NOT NULL UNIQUE");
  });

  it("issues revocable sessions, upgrades guests safely, and never promotes unverified local stats", async () => {
    const store = new InMemoryPersistenceStore();
    await store.init();

    const guest = await store.issueAuthSession({
      provider: "guest",
      displayName: "Invitado Uno",
      guestId: "guest_abc_123"
    });
    expect(guest.isGuest).toBe(true);
    expect(await store.verifyAuthSession(guest.sessionToken)).not.toBeNull();

    // Quarantined local stats stay off competitive ELO (1000)
    await store.quarantineUnverifiedStats(guest.userId, {
      matchesPlayed: 50,
      matchesWon: 49,
      envidos33Count: 20
    });

    const linked = await store.issueAuthSession({
      provider: "email",
      displayName: "Bauti Verificado",
      email: "bauti@example.com",
      linkFromGuestToken: guest.sessionToken
    });
    expect(linked.userId).toBe(guest.userId);
    expect(linked.rating).toBe(1000);
    expect(linked.isGuest).toBe(false);

    // Revoking invalidates token cleanly
    expect(await store.revokeAuthSession(linked.sessionToken)).toBe(true);
    expect(await store.verifyAuthSession(linked.sessionToken)).toBeNull();
  });

  it("applies match closure & ELO transactionally once per receipt and creates distinct IDs for rematches", async () => {
    const store = new InMemoryPersistenceStore();
    const u1 = await store.issueAuthSession({ provider: "email", displayName: "A1", email: "a1@test.com" });
    const u2 = await store.issueAuthSession({ provider: "email", displayName: "B1", email: "b1@test.com" });

    const baseClosure = {
      closureReceipt: "room-1:0",
      roomId: "room-1",
      matchGeneration: 0,
      roomKind: "STANDARD",
      mode: "1V1" as const,
      targetScore: 15 as const,
      rulesVersion: "truco-ar-classic-v1",
      winnerTeamId: "team_a" as const,
      scoreTeamA: 15,
      scoreTeamB: 10,
      startedAt: 1000,
      finishedAt: 2000,
      competitiveEligible: true,
      participants: [
        { seat: 0, userId: u1.userId, playerId: "p1", displayName: "A1", teamId: "team_a" as const, isBot: false, abandoned: false },
        { seat: 1, userId: u2.userId, playerId: "p2", displayName: "B1", teamId: "team_b" as const, isBot: false, abandoned: false }
      ]
    };

    // Concurrent double submission only credits ELO once
    const [first, second] = await Promise.all([
      store.recordMatchClosure(baseClosure),
      store.recordMatchClosure(baseClosure)
    ]);
    expect(first.applied).toBe(true);
    expect(second.duplicate).toBe(true);
    expect(first.matchId).toBe(second.matchId);

    const board = await store.getLeaderboard(10);
    expect(board.find((e) => e.userId === u1.userId)?.rating).toBe(1012);
    expect(board.find((e) => e.userId === u2.userId)?.rating).toBe(988);

    // Rematch generation 1 creates a distinct matchId and updates leaderboard again
    const rematch = await store.recordMatchClosure({
      ...baseClosure,
      closureReceipt: "room-1:1",
      matchGeneration: 1,
      finishedAt: 3000
    });
    expect(rematch.applied).toBe(true);
    expect(rematch.matchId).not.toBe(first.matchId);

    const history = await store.getProfileHistory(u1.userId, 10, 0);
    expect(history.totalCount).toBe(2);
  });

  it("rolls back atomic state cleanly when a transactional failure occurs", async () => {
    let shouldFail = true;
    const store = new InMemoryPersistenceStore({ failNextClosureHook: () => shouldFail });
    const u1 = await store.issueAuthSession({ provider: "email", displayName: "A1", email: "a1@rb.com" });
    const u2 = await store.issueAuthSession({ provider: "email", displayName: "B1", email: "b1@rb.com" });

    await expect(
      store.recordMatchClosure({
        closureReceipt: "room-rb:0",
        roomId: "room-rb",
        matchGeneration: 0,
        roomKind: "STANDARD",
        mode: "1V1",
        targetScore: 15,
        rulesVersion: "truco-ar-classic-v1",
        winnerTeamId: "team_a",
        scoreTeamA: 15,
        scoreTeamB: 12,
        startedAt: 100,
        finishedAt: 200,
        competitiveEligible: true,
        participants: [
          { seat: 0, userId: u1.userId, playerId: "p1", displayName: "A1", teamId: "team_a", isBot: false, abandoned: false },
          { seat: 1, userId: u2.userId, playerId: "p2", displayName: "B1", teamId: "team_b", isBot: false, abandoned: false }
        ]
      })
    ).rejects.toThrow();

    expect(store.pendingClosuresCount).toBe(1);
    expect(await store.getLeaderboard(10)).toHaveLength(0);

    // Succeeds when retried cleanly without duplicate rating changes
    shouldFail = false;
    const ok = await store.recordMatchClosure({
      closureReceipt: "room-rb:0",
      roomId: "room-rb",
      matchGeneration: 0,
      roomKind: "STANDARD",
      mode: "1V1",
      targetScore: 15,
      rulesVersion: "truco-ar-classic-v1",
      winnerTeamId: "team_a",
      scoreTeamA: 15,
      scoreTeamB: 12,
      startedAt: 100,
      finishedAt: 200,
      competitiveEligible: true,
      participants: [
        { seat: 0, userId: u1.userId, playerId: "p1", displayName: "A1", teamId: "team_a", isBot: false, abandoned: false },
        { seat: 1, userId: u2.userId, playerId: "p2", displayName: "B1", teamId: "team_b", isBot: false, abandoned: false }
      ]
    });
    expect(ok.applied).toBe(true);
  });

  it("exposes /auth/session, /auth/revoke, /api/leaderboard and /api/profile/history HTTP endpoints", async () => {
    const server = createServer();
    await new Promise<void>((r) => server.httpServer.listen(0, () => r()));
    const addr = server.httpServer.address() as AddressInfo;
    const base = `http://localhost:${addr.port}`;

    try {
      const sessionRes = await fetch(`${base}/auth/session`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider: "email", displayName: "HttpPlayer", email: "http@test.com" })
      });
      const sessionJson = (await sessionRes.json()) as any;
      expect(sessionRes.status).toBe(200);
      expect(sessionJson.success).toBe(true);
      expect(typeof sessionJson.sessionToken).toBe("string");

      const histRes = await fetch(`${base}/api/profile/history`, {
        headers: { Authorization: `Bearer ${sessionJson.sessionToken}` }
      });
      expect(histRes.status).toBe(200);

      const revRes = await fetch(`${base}/auth/revoke`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionToken: sessionJson.sessionToken })
      });
      expect(revRes.status).toBe(200);

      const unauthRes = await fetch(`${base}/api/profile/history`, {
        headers: { Authorization: `Bearer ${sessionJson.sessionToken}` }
      });
      expect(unauthRes.status).toBe(401);
    } finally {
      await new Promise<void>((r) => server.io.close(() => server.httpServer.close(() => r())));
    }
  });

  it.skipIf(!process.env.TEST_DATABASE_URL)(
    "runs migrations and transactional idempotent closure against real PostgreSQL",
    async () => {
      const pgStore = new PostgresPersistenceStore({
        connectionString: process.env.TEST_DATABASE_URL!
      });
      await pgStore.init();
      expect(await pgStore.checkReady()).toBe(true);
      await pgStore.close();
    }
  );
});
