import http from "node:http";
import cors from "cors";
import express, { Express } from "express";
import { Server as SocketIOServer } from "socket.io";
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
