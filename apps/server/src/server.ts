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

export function createServer(): ServerInstance {
  const app = express();
  const clientOrigins = parseAllowedOrigins(process.env.CLIENT_ORIGIN, process.env.NODE_ENV === "production");

  app.use(cors({
    origin: clientOrigins,
    credentials: true
  }));
  app.use(express.json());

  const roomManager = new RoomManager();

  app.get("/health", (_req, res) => {
    res.json({
      status: "ok",
      activeRooms: roomManager.getActiveRoomCount(),
      timestamp: Date.now()
    });
  });

  const httpServer = http.createServer(app);

  const io = new SocketIOServer(httpServer, {
    cors: {
      origin: clientOrigins,
      methods: ["GET", "POST"],
      credentials: true
    },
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
