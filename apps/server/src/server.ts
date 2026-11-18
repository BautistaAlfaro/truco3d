import crypto from "node:crypto";
import http from "node:http";
import cors from "cors";
import express, { Express } from "express";
import { Server as SocketIOServer } from "socket.io";
import { z } from "zod";
import { RoomManager } from "./domain/room-manager.js";
import { SocketGateway } from "./network/socket-gateway.js";
import { isAllowedBrowserOrigin, parseAllowedOrigins } from "./origin-policy.js";

export interface ServerInstance {
  app: Express;
  httpServer: http.Server;
  io: SocketIOServer;
  roomManager: RoomManager;
  socketGateway: SocketGateway;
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

export function createServer(): ServerInstance {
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

  app.get("/health", (_req, res) => {
    // Never cache a status response that can become stale between requests.
    res.setHeader("Cache-Control", "no-store");
    res.json({
      status: "ok",
      version: "0.2.0-beta",
      activeRooms: roomManager.getActiveRoomCount(),
      uptimeSeconds: Math.floor(process.uptime()),
      timestamp: Date.now()
    });
  });

  // Readiness is deliberately separate from /health for deployment health checks.
  // In-memory game state does not depend on a database; do not claim external
  // services are ready here.
  app.get("/ready", (_req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.status(200).json({ ready: true, service: "liars-truco-server" });
  });

  app.get("/rooms", (_req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.json({ rooms: roomManager.listPublicRooms() });
  });

  app.post("/auth/migrate", (req, res) => {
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
    const identityKey = email
      ? `${provider}:${email.toLowerCase()}`
      : `${provider}:${guestId}`;
    const accountId = `usr_${crypto
      .createHash("sha256")
      .update(identityKey)
      .digest("hex")
      .slice(0, 12)}`;

    const matchesWon = stats?.matchesWon ?? 0;
    const envidos33Count = stats?.envidos33Count ?? 0;
    const points = 1000 + matchesWon * 25 + envidos33Count * 15;
    const rankLabel = computeRankLabel(points);

    const record: MigratedAccountRecord = {
      id: accountId,
      displayName,
      provider,
      points,
      rankLabel,
      migratedFromGuestId: guestId,
      updatedAt: Date.now()
    };

    if (!migratedAccounts.has(accountId) && migratedAccounts.size >= MAX_MIGRATED_ACCOUNTS) {
      const oldestKey = migratedAccounts.keys().next().value;
      if (oldestKey) {
        migratedAccounts.delete(oldestKey);
      }
    }
    migratedAccounts.set(accountId, record);

    res.status(200).json({
      success: true,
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

  const socketGateway = new SocketGateway(io, roomManager);

  return {
    app,
    httpServer,
    io,
    roomManager,
    socketGateway
  };
}
