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

export function createServer(): ServerInstance {
  const app = express();
  // Do not disclose the framework and bound unauthenticated JSON uploads.
  app.disable("x-powered-by");
  const clientOrigin = process.env.CLIENT_ORIGIN || "http://localhost:3000";

  app.use(cors({
    origin: clientOrigin,
    credentials: true
  }));
  app.use(express.json({ limit: "16kb", strict: true }));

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
      origin: clientOrigin,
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
