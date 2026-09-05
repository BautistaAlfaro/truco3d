import { createServer } from "./server.js";

const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3001;
const { httpServer } = createServer();

httpServer.listen(PORT, () => {
  console.log(`[Liar's Truco Server] listening on http://localhost:${PORT}`);
});
