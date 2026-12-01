import crypto from "node:crypto";
import http from "node:http";
import cors from "cors";
import express, { Express } from "express";
import { Server as SocketIOServer } from "socket.io";
import { z } from "zod";
import {
  AuthRevokeRequestSchema,
  AuthSessionRequestSchema
} from "@liars-truco/shared";
import { RoomManager } from "./domain/room-manager.js";
import { SocketGateway } from "./network/socket-gateway.js";
import { isAllowedBrowserOrigin, parseAllowedOrigins } from "./origin-policy.js";
import { InMemoryPersistenceStore, PersistenceStore } from "./persistence/persistence-store.js";
import { PostgresPersistenceStore } from "./persistence/postgres-persistence-store.js";

export interface ServerInstance {
  app: Express;
  httpServer: http.Server;
  io: SocketIOServer;
  roomManager: RoomManager;
  socketGateway: SocketGateway;
  persistenceStore: PersistenceStore;
}

export { parseAllowedOrigins } from "./origin-policy.js";

const MigratedStatsSchema = z
  .object({
    matchesPlayed: z.number().int().min(0).max(1_000_000).default(0),
    matchesWon: z.number().int().min(0).max(1_000_000).default(0),
    currentStreak: z.number().int().min(0).max(1_000_000).default(0),
    bestStreak: z.number().int().min(0).max(1_000_000).default(0),
    envidos33Count: z.number().int().min(0).max(1_000_000).default(0),
    updatedAt: z.number().finite().min(0).optional()
  })
  .strict();

const AuthMigratePayloadSchema = z
  .object({
    guestId: z.string().trim().min(3).max(64),
    provider: z.enum(["google", "discord", "email"]),
    displayName: z.string().trim().min(1).max(24),
    email: z.string().trim().email().max(120).optional(),
    stats: MigratedStatsSchema.optional()
  })
  .strict();

interface MigratedAccountRecord {
  readonly id: string;
  readonly displayName: string;
  readonly provider: "google" | "discord" | "email";
  readonly points: number;
  readonly rankLabel: string;
  readonly migratedFromGuestId: string;
  readonly updatedAt: number;
}

const MAX_MIGRATED_ACCOUNTS = 2000;

function computeRankLabel(points: number): string {
  if (points >= 1700) return "Leyenda de Pulpería";
  if (points >= 1400) return "Maestro del Paño";
  if (points >= 1100) return "Tahúr de Arrabal";
  return "Parroquiano";
}

export function createServer(options: { persistenceStore?: PersistenceStore } = {}): ServerInstance {
  const app = express();
  // Do not disclose the framework and bound unauthenticated JSON uploads.
  app.disable("x-powered-by");
  const clientOrigins = parseAllowedOrigins(process.env.CLIENT_ORIGIN, process.env.NODE_ENV === "production");

  app.use(cors({
    origin: clientOrigins,
    credentials: true
  }));
  app.use(express.json({ limit: "16kb", strict: true }));

  const roomManager = new RoomManager();
  const migratedAccounts = new Map<string, MigratedAccountRecord>();
  const persistenceStore: PersistenceStore =
    options.persistenceStore ??
    (process.env.DATABASE_URL
      ? new PostgresPersistenceStore({
          connectionString: process.env.DATABASE_URL,
          ssl: process.env.DATABASE_SSL === "true"
        })
      : new InMemoryPersistenceStore());

  void persistenceStore.init().catch((err) => {
    console.error("[PersistenceStore] failed to initialize:", err);
  });

  app.get("/health", (_req, res) => {
    // Never cache a status response that can become stale between requests.
    res.setHeader("Cache-Control", "no-store");
    res.json({
      status: "ok",
      version: "0.2.0-beta",
      activeRooms: roomManager.getActiveRoomCount(),
      persistence: persistenceStore.kind,
      pendingClosures: persistenceStore.pendingClosuresCount,
      uptimeSeconds: Math.floor(process.uptime()),
      timestamp: Date.now()
    });
  });

  // Readiness verifies persistence connectivity when Postgres is configured.
  app.get("/ready", async (_req, res) => {
    res.setHeader("Cache-Control", "no-store");
    const dbReady = await persistenceStore.checkReady();
    if (!dbReady) {
      res.status(503).json({ ready: false, service: "liars-truco-server" });
      return;
    }
    res.status(200).json({ ready: true, service: "liars-truco-server" });
  });

  app.get("/rooms", (_req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.json({ rooms: roomManager.listPublicRooms() });
  });

  app.post("/auth/session", async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    const parsed = AuthSessionRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ success: false, message: "Solicitud de sesión inválida." });
      return;
    }
    try {
      const issued = await persistenceStore.issueAuthSession(parsed.data);
      res.status(200).json({
        success: true,
        sessionToken: issued.sessionToken,
        user: {
          id: issued.userId,
          displayName: issued.displayName,
          provider: issued.provider,
          isGuest: issued.isGuest,
          points: issued.rating,
          rankLabel: computeRankLabel(issued.rating),
          expiresAt: issued.expiresAt
        }
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error instanceof Error ? error.message : "No se pudo emitir la sesión."
      });
    }
  });

  app.post("/auth/revoke", async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    const parsed = AuthRevokeRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ success: false, message: "Token inválido." });
      return;
    }
    const revoked = await persistenceStore.revokeAuthSession(parsed.data.sessionToken);
    res.status(200).json({ success: true, revoked });
  });

  app.get("/api/leaderboard", async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    const limit = Number(req.query.limit ?? 20);
    const entries = await persistenceStore.getLeaderboard(Number.isFinite(limit) ? limit : 20);
    res.status(200).json({ entries });
  });

  app.get("/api/profile/history", async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    const authHeader = req.headers.authorization;
    const rawToken = authHeader?.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
    const session = await persistenceStore.verifyAuthSession(rawToken);
    if (!session) {
      res.status(401).json({ success: false, message: "Sesión requerida o revocada." });
      return;
    }
    const limit = Number(req.query.limit ?? 20);
    const offset = Number(req.query.offset ?? 0);
    const page = await persistenceStore.getProfileHistory(
      session.userId,
      Number.isFinite(limit) ? limit : 20,
      Number.isFinite(offset) ? offset : 0
    );
    res.status(200).json({ success: true, ...page });
  });

  app.post("/auth/migrate", async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    const parsed = AuthMigratePayloadSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        success: false,
        code: "INVALID_MIGRATION_PAYLOAD",
        message: "Datos de migración de sesión inválidos."
      });
      return;
    }

    const { guestId, provider, displayName, email, stats } = parsed.data;
    const issued = await persistenceStore.issueAuthSession({
      provider,
      displayName,
      email,
      guestId
    });
    if (stats) {
      // Quarantined as unverified local history; competitive ELO remains 1000.
      await persistenceStore.quarantineUnverifiedStats(issued.userId, {
        matchesPlayed: stats.matchesPlayed,
        matchesWon: stats.matchesWon,
        envidos33Count: stats.envidos33Count
      });
    }

    const points = issued.rating;
    const rankLabel = computeRankLabel(points);

    const record: MigratedAccountRecord = {
      id: issued.userId,
      displayName: issued.displayName,
      provider,
      points,
      rankLabel,
      migratedFromGuestId: guestId,
      updatedAt: Date.now()
    };

    if (!migratedAccounts.has(issued.userId) && migratedAccounts.size >= MAX_MIGRATED_ACCOUNTS) {
      const oldestKey = migratedAccounts.keys().next().value;
      if (oldestKey) {
        migratedAccounts.delete(oldestKey);
      }
    }
    migratedAccounts.set(issued.userId, record);

    res.status(200).json({
      success: true,
      sessionToken: issued.sessionToken,
      user: record
    });
  });

  const httpServer = http.createServer(app);

  const io = new SocketIOServer(httpServer, {
    cors: {
      origin: clientOrigins,
      methods: ["GET", "POST"],
      credentials: true
    },
    // A Truco command is tiny: reject unbounded Engine.IO packets before parsing.
    maxHttpBufferSize: 16 * 1024,
    perMessageDeflate: false,
    // Engine.IO can upgrade to WebSocket; the CORS response alone does not reject origins.
    allowRequest: (req, callback) => callback(null, isAllowedBrowserOrigin(req.headers.origin, clientOrigins)),
    pingInterval: 10000,
    pingTimeout: 5000
  });

  const socketGateway = new SocketGateway(io, roomManager, persistenceStore);

  return {
    app,
    httpServer,
    io,
    roomManager,
    socketGateway,
    persistenceStore
  };
}
