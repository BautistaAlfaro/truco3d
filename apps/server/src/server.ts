import http from "node:http";
import cors from "cors";
import express, { Express } from "express";
import { Server as SocketIOServer } from "socket.io";
import { RoomManager } from "./domain/room-manager.js";
import { SocketGateway } from "./network/socket-gateway.js";

export interface ServerInstance {
  app: Express;
  httpServer: http.Server;
  io: SocketIOServer;
  roomManager: RoomManager;
  socketGateway: SocketGateway;
}

export function parseAllowedOrigins(rawOrigin?: string): string[] {
  if (!rawOrigin || !rawOrigin.trim()) {
    return ["http://localhost:3000"];
  }
  return rawOrigin
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
}

export function createServer(): ServerInstance {
  const app = express();
  const allowedOrigins = parseAllowedOrigins(process.env.CLIENT_ORIGIN);
  const corsOrigin = allowedOrigins.length === 1 ? allowedOrigins[0] : allowedOrigins;

  app.use(cors({
    origin: corsOrigin,
    credentials: true
  }));
  app.use(express.json());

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

  const httpServer = http.createServer(app);

  const io = new SocketIOServer(httpServer, {
    cors: {
      origin: corsOrigin,
      methods: ["GET", "POST"],
      credentials: true
    },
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
