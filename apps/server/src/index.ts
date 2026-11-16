import { createServer } from "./server.js";

const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3001;
const { httpServer, io } = createServer();

httpServer.listen(PORT, () => {
  console.log(`[Liar's Truco Server] listening on http://localhost:${PORT}`);
});

let isShuttingDown = false;
function shutdown(signal: string) {
  if (isShuttingDown) return;
  isShuttingDown = true;
  console.log(`[Liar's Truco Server] received ${signal}, closing connections...`);
  io.close(() => {
    httpServer.close(() => {
      process.exit(0);
    });
  });
  setTimeout(() => process.exit(0), 5000).unref();
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
