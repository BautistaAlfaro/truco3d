import { createServer } from "./server.js";

const PORT = process.env.PORT ? Number.parseInt(process.env.PORT, 10) : 3001;
if (!Number.isInteger(PORT) || PORT < 0 || PORT > 65535) {
  throw new Error("PORT must be an integer between 0 and 65535");
}

const { httpServer, io } = createServer();
let shuttingDown = false;

async function shutdown(signal: string): Promise<void> {
  if (shuttingDown) return;
  shuttingDown = true;
  console.info(`[Liar's Truco] Received ${signal}: closing sockets and HTTP server`);

  // Railway/Render can terminate a service while matches are active. Rooms are
  // currently in-memory and are intentionally not claimed to survive restarts.
  const deadline = setTimeout(() => {
    console.error("[Liar's Truco] Shutdown timed out; exiting to honor host termination");
    process.exit(1);
  }, 10_000);
  deadline.unref();

  try {
    await new Promise<void>((resolve, reject) => {
      // Socket.IO close also closes the underlying Node HTTP server.
      io.close((error?: Error) => error ? reject(error) : resolve());
    });
    clearTimeout(deadline);
    process.exit(0);
  } catch (error) {
    clearTimeout(deadline);
    console.error("[Liar's Truco] Graceful shutdown error:", error);
    process.exit(1);
  }
}

process.once("SIGTERM", () => { void shutdown("SIGTERM"); });
process.once("SIGINT", () => { void shutdown("SIGINT"); });
httpServer.once("error", error => {
  console.error("[Liar's Truco] Could not start HTTP server:", error);
  process.exitCode = 1;
});

httpServer.listen(PORT, "0.0.0.0", () => {
  const address = httpServer.address();
  const actualPort = typeof address === "object" && address !== null ? address.port : PORT;
  console.info(`[Liar's Truco] Listening on 0.0.0.0:${actualPort}`);
});
